import { Router, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { studiosCollection } from "../db";
import {
  verifyToken,
  getOptionalUser,
  AuthRequest,
} from "../middleware/verifyToken";
import {
  ALLOWED_CATEGORIES,
  StudioCategory,
  escapeRegex,
  parseCreateStudioPayload,
  parseUpdateStudioPayload,
} from "../lib/validation";

const router = Router();

function toPublicStudio(
  studio: Record<string, unknown>,
  requesterEmail?: string,
) {
  const isOwner = Boolean(
    requesterEmail && studio.ownerEmail === requesterEmail,
  );
  if (isOwner) {
    return { ...studio, isOwner: true };
  }
  const { ownerEmail: _hidden, ...publicFields } = studio;
  void _hidden;
  return { ...publicFields, isOwner: false };
}

// GET authenticated host's own studios
router.get("/mine", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const studios = await studiosCollection
      .find({ ownerEmail: req.user!.email })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(
      studios.map((studio) =>
        toPublicStudio(studio as Record<string, unknown>, req.user!.email),
      ),
    );
  } catch (error) {
    console.error("Error fetching host studios:", error);
    res.status(500).json({ message: "Failed to fetch your studios" });
  }
});

// GET all studios (supports ?category=... & ?limit=6 & ?search=...)
router.get("/", async (req: Request, res: Response) => {
  try {
    const { category, limit, search } = req.query;
    const query: Record<string, unknown> = {};

    if (
      typeof category === "string" &&
      category !== "All" &&
      ALLOWED_CATEGORIES.includes(category as StudioCategory)
    ) {
      query.category = category;
    }

    if (typeof search === "string" && search.trim()) {
      const safeSearch = escapeRegex(search.trim().slice(0, 100));
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
      ];
    }

    let cursor = studiosCollection.find(query).sort({ createdAt: -1 });
    if (limit !== undefined) {
      const parsedLimit = Number(limit);
      if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
        cursor = cursor.limit(Math.min(parsedLimit, 100));
      }
    }

    const studios = await cursor.toArray();
    const requester = getOptionalUser(req);
    res.json(
      studios.map((studio) =>
        toPublicStudio(studio as Record<string, unknown>, requester?.email),
      ),
    );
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

    const requester = getOptionalUser(req);
    res.json(
      toPublicStudio(studio as Record<string, unknown>, requester?.email),
    );
  } catch (error) {
    console.error("Error fetching studio:", error);
    res.status(500).json({ message: "Failed to fetch studio details" });
  }
});

// POST create a new studio (Protected with verifyToken)
router.post("/", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = parseCreateStudioPayload(
      (req.body || {}) as Record<string, unknown>,
      req.user!,
    );
    if (parsed.error || !parsed.data) {
      return res.status(400).json({ message: parsed.error || "Invalid input" });
    }

    const result = await studiosCollection.insertOne(parsed.data);
    res.status(201).json({
      _id: result.insertedId,
      ...parsed.data,
      isOwner: true,
    });
  } catch (error) {
    console.error("Error creating studio:", error);
    res.status(500).json({ message: "Failed to create studio" });
  }
});

// PATCH update an existing studio (Owner only)
router.patch("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const existing = await studiosCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).json({ message: "Studio not found" });
    }
    if (existing.ownerEmail !== req.user!.email) {
      return res
        .status(403)
        .json({ message: "Forbidden: You can only edit your own studios" });
    }

    const parsed = parseUpdateStudioPayload(
      (req.body || {}) as Record<string, unknown>,
    );
    if (parsed.error || !parsed.data) {
      return res.status(400).json({ message: parsed.error || "Invalid input" });
    }

    await studiosCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: parsed.data },
    );

    res.json({ success: true, message: "Studio updated successfully" });
  } catch (error) {
    console.error("Error updating studio:", error);
    res.status(500).json({ message: "Failed to update studio" });
  }
});

// DELETE a studio (Owner only)
router.delete("/:id", verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const existing = await studiosCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).json({ message: "Studio not found" });
    }
    if (existing.ownerEmail !== req.user!.email) {
      return res
        .status(403)
        .json({ message: "Forbidden: You can only delete your own studios" });
    }

    await studiosCollection.deleteOne({ _id: new ObjectId(id) });
    res.json({ success: true, message: "Studio deleted successfully" });
  } catch (error) {
    console.error("Error deleting studio:", error);
    res.status(500).json({ message: "Failed to delete studio" });
  }
});

export default router;
