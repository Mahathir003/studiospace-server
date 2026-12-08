import { Router, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { studiosCollection } from "../db";
import { verifyToken, AuthRequest } from "../middleware/verifyToken";

const router = Router();

// GET all studios (supports ?category=... & ?ownerEmail=... & ?limit=6 & ?search=...)
router.get("/", async (req: Request, res: Response) => {
  try {
    const { category, ownerEmail, limit, search } = req.query;
    const query: Record<string, unknown> = {};

    if (category && category !== "All") {
      query.category = category as string;
    }
    if (ownerEmail) {
      query.ownerEmail = ownerEmail as string;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search as string, $options: "i" } },
        { location: { $regex: search as string, $options: "i" } },
      ];
    }

    let cursor = studiosCollection.find(query).sort({ createdAt: -1 });
    if (limit) {
      cursor = cursor.limit(Number(limit));
    }

    const studios = await cursor.toArray();
    res.json(studios);
  } catch (error) {
    console.error("Error fetching studios:", error);
    res.status(500).json({ message: "Failed to fetch studios" });
  }
});

// GET single studio by ID
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const studio = await studiosCollection.findOne({ _id: new ObjectId(id) });
    if (!studio) {
      return res.status(404).json({ message: "Studio not found" });
    }

    res.json(studio);
  } catch (error) {
    console.error("Error fetching studio:", error);
    res.status(500).json({ message: "Failed to fetch studio details" });
  }
});

// POST create a new studio (Protected with verifyToken)
router.post("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const studioData = {
      ...req.body,
      hourlyRate: Number(req.body.hourlyRate),
      securityDeposit: Number(req.body.securityDeposit || 0),
      maxCapacity: Number(req.body.maxCapacity || 1),
      rating: req.body.rating || 4.9,
      reviews: req.body.reviews || [],
      createdAt: new Date().toISOString(),
    };

    const result = await studiosCollection.insertOne(studioData);
    res.status(201).json({
      _id: result.insertedId,
      ...studioData,
    });
  } catch (error) {
    console.error("Error creating studio:", error);
    res.status(500).json({ message: "Failed to create studio" });
  }
});

// PATCH update an existing studio (Protected with verifyToken)
router.patch("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const { _id, ...updateFields } = req.body;
    if (updateFields.hourlyRate !== undefined) {
      updateFields.hourlyRate = Number(updateFields.hourlyRate);
    }
    if (updateFields.securityDeposit !== undefined) {
      updateFields.securityDeposit = Number(updateFields.securityDeposit);
    }
    if (updateFields.maxCapacity !== undefined) {
      updateFields.maxCapacity = Number(updateFields.maxCapacity);
    }

    const result = await studiosCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Studio not found" });
    }

    res.json({ success: true, message: "Studio updated successfully" });
  } catch (error) {
    console.error("Error updating studio:", error);
    res.status(500).json({ message: "Failed to update studio" });
  }
});

// DELETE a studio (Protected with verifyToken)
router.delete("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const result = await studiosCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Studio not found" });
    }

    res.json({ success: true, message: "Studio deleted successfully" });
  } catch (error) {
    console.error("Error deleting studio:", error);
    res.status(500).json({ message: "Failed to delete studio" });
  }
});

export default router;
