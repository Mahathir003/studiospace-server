import { Router, Response } from "express";
import { ObjectId } from "mongodb";
import { bookingsCollection } from "../db";
import { verifyToken, AuthRequest } from "../middleware/verifyToken";

const router = Router();

// GET bookings for a specific user (?email=...)
router.get("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const email = (req.query.email as string) || req.user?.email;
    if (!email) {
      return res.status(400).json({ message: "User email is required" });
    }

    const bookings = await bookingsCollection
      .find({ userEmail: email })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
});

// POST create a booking with Double-Booking Prevention (Challenge 2)
router.post("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const {
      studioId,
      studioTitle,
      studioImage,
      studioLocation,
      hourlyRate,
      userName,
      userEmail,
      date,
      startTime,
      endTime,
      totalHours,
      totalCost,
    } = req.body;

    if (!studioId || !date || !startTime || !endTime) {
      return res
        .status(400)
        .json({ message: "Missing required booking fields." });
    }

    if (startTime >= endTime) {
      return res
        .status(400)
        .json({ message: "End time must be strictly after start time." });
    }

    // Challenge 2: Check for time overlap against existing "Confirmed" bookings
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

    const newBooking = {
      studioId,
      studioTitle,
      studioImage,
      studioLocation,
      hourlyRate: Number(hourlyRate),
      userName,
      userEmail: userEmail || req.user?.email,
      date,
      startTime,
      endTime,
      totalHours: Number(totalHours),
      totalCost: Number(totalCost),
      status: "Pending",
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

// PATCH update booking status (e.g., Cancel a Pending booking)
router.patch("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const allowedStatuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid booking status" });
    }

    const result = await bookingsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({ success: true, message: `Booking marked as ${status}` });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ message: "Failed to update booking" });
  }
});

export default router;
