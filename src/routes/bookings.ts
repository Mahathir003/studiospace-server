import { Router, Response } from "express";
import { ObjectId } from "mongodb";
import { bookingsCollection, studiosCollection } from "../db";
import { verifyToken, AuthRequest } from "../middleware/verifyToken";
import {
  ALLOWED_BOOKING_STATUSES,
  BookingStatus,
  calculateBookingHours,
  isDateInPast,
  isValidDateString,
  isValidTimeString,
} from "../lib/validation";

const router = Router();

// GET bookings created by the authenticated user
router.get("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const requestedEmail = req.query.email;
    if (
      typeof requestedEmail === "string" &&
      requestedEmail &&
      requestedEmail !== req.user!.email
    ) {
      return res
        .status(403)
        .json({ message: "Forbidden: Cannot view another user's bookings" });
    }

    const bookings = await bookingsCollection
      .find({ userEmail: req.user!.email })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
});

// GET incoming booking requests for studios owned by the authenticated host
router.get(
  "/incoming",
  verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const hostStudios = await studiosCollection
        .find({ ownerEmail: req.user!.email }, { projection: { _id: 1 } })
        .toArray();

      const studioIds = hostStudios.map((studio) => studio._id.toString());
      if (studioIds.length === 0) {
        return res.json([]);
      }

      const bookings = await bookingsCollection
        .find({
          $or: [
            { ownerEmail: req.user!.email },
            { studioId: { $in: studioIds } },
          ],
        })
        .sort({ createdAt: -1 })
        .toArray();

      res.json(bookings);
    } catch (error) {
      console.error("Error fetching incoming bookings:", error);
      res.status(500).json({ message: "Failed to fetch booking requests" });
    }
  },
);

// POST create a booking using authoritative studio pricing and authenticated user identity
router.post("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const { studioId, date, startTime, endTime } = req.body || {};

    if (
      typeof studioId !== "string" ||
      typeof date !== "string" ||
      typeof startTime !== "string" ||
      typeof endTime !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Missing required booking fields." });
    }

    if (!ObjectId.isValid(studioId)) {
      return res.status(400).json({ message: "Invalid studio ID." });
    }
    if (!isValidDateString(date)) {
      return res
        .status(400)
        .json({ message: "Invalid booking date format (expected YYYY-MM-DD)." });
    }
    if (isDateInPast(date)) {
      return res
        .status(400)
        .json({ message: "Booking date cannot be in the past." });
    }
    if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
      return res
        .status(400)
        .json({ message: "Invalid time format (expected HH:MM)." });
    }

    const totalHours = calculateBookingHours(startTime, endTime);
    if (totalHours <= 0) {
      return res
        .status(400)
        .json({ message: "End time must be strictly after start time." });
    }

    const studio = await studiosCollection.findOne({
      _id: new ObjectId(studioId),
    });
    if (!studio) {
      return res.status(404).json({ message: "Studio not found." });
    }
    if (studio.ownerEmail === req.user!.email) {
      return res
        .status(400)
        .json({ message: "You cannot book your own studio listing." });
    }

    // Check for time overlap against existing "Confirmed" bookings
    const overlappingBooking = await bookingsCollection.findOne({
      studioId,
      date,
      status: "Confirmed",
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (overlappingBooking) {
      return res.status(409).json({
        message: `Time slot unavailable: This studio already has a Confirmed booking from ${overlappingBooking.startTime} to ${overlappingBooking.endTime} on ${date}.`,
      });
    }

    const hourlyRate = Number(studio.hourlyRate);
    const totalCost = Number((totalHours * hourlyRate).toFixed(2));

    const newBooking = {
      studioId,
      studioTitle: studio.title,
      studioImage: studio.imageUrl,
      studioLocation: studio.location,
      ownerEmail: studio.ownerEmail,
      hourlyRate,
      userName: req.user!.name || "Creator",
      userEmail: req.user!.email,
      date,
      startTime,
      endTime,
      totalHours,
      totalCost,
      status: "Pending" as BookingStatus,
      createdAt: new Date().toISOString(),
    };

    const result = await bookingsCollection.insertOne(newBooking);
    res.status(201).json({
      _id: result.insertedId,
      ...newBooking,
    });
  } catch (error) {
    console.error("Error creating booking:", error);
    res.status(500).json({ message: "Failed to create booking" });
  }
});

// PATCH update booking status with role-based ownership checks
router.patch("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status } = req.body || {};

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }
    if (
      typeof status !== "string" ||
      !ALLOWED_BOOKING_STATUSES.includes(status as BookingStatus)
    ) {
      return res.status(400).json({ message: "Invalid booking status" });
    }

    const booking = await bookingsCollection.findOne({ _id: new ObjectId(id) });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const userEmail = req.user!.email;
    const isBooker = booking.userEmail === userEmail;

    let isHost = booking.ownerEmail === userEmail;
    if (!isHost && typeof booking.studioId === "string" && ObjectId.isValid(booking.studioId)) {
      const studio = await studiosCollection.findOne(
        { _id: new ObjectId(booking.studioId) },
        { projection: { ownerEmail: 1 } },
      );
      isHost = studio?.ownerEmail === userEmail;
    }

    if (!isBooker && !isHost) {
      return res
        .status(403)
        .json({ message: "Forbidden: You do not have access to this booking" });
    }

    if (status === "Cancelled") {
      if (booking.status === "Completed" || booking.status === "Cancelled") {
        return res
          .status(400)
          .json({ message: `Cannot cancel a ${booking.status} booking.` });
      }
      if (isBooker && !isHost && booking.status !== "Pending") {
        return res.status(400).json({
          message: "Only pending bookings can be cancelled by guests.",
        });
      }
    } else if (status === "Confirmed") {
      if (!isHost) {
        return res
          .status(403)
          .json({ message: "Only the studio host can confirm bookings." });
      }
      if (booking.status !== "Pending") {
        return res
          .status(400)
          .json({ message: "Only pending bookings can be confirmed." });
      }

      const conflict = await bookingsCollection.findOne({
        _id: { $ne: new ObjectId(id) },
        studioId: booking.studioId,
        date: booking.date,
        status: "Confirmed",
        startTime: { $lt: booking.endTime },
        endTime: { $gt: booking.startTime },
      });

      if (conflict) {
        return res.status(409).json({
          message: `Cannot confirm: Overlaps with a confirmed booking from ${conflict.startTime} to ${conflict.endTime} on ${booking.date}.`,
        });
      }
    } else if (status === "Completed") {
      if (!isHost) {
        return res
          .status(403)
          .json({ message: "Only the studio host can complete bookings." });
      }
      if (booking.status !== "Confirmed") {
        return res
          .status(400)
          .json({ message: "Only confirmed bookings can be marked completed." });
      }
    } else {
      return res
        .status(400)
        .json({ message: "Bookings cannot be moved back to Pending." });
    }

    await bookingsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date().toISOString() } },
    );

    res.json({ success: true, status, message: `Booking marked as ${status}` });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ message: "Failed to update booking" });
  }
});

export default router;
