export const ALLOWED_CATEGORIES = [
  "Photo Studios",
  "Sound Stages",
  "Podcast Rooms",
  "Music Suites",
  "Art Workshops",
] as const;

export const ALLOWED_BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export type StudioCategory = (typeof ALLOWED_CATEGORIES)[number];
export type BookingStatus = (typeof ALLOWED_BOOKING_STATUSES)[number];

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function isDateInPast(value: string): boolean {
  const todayUtc = new Date().toISOString().slice(0, 10);
  return value < todayUtc;
}

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function calculateBookingHours(
  startTime: string,
  endTime: string,
): number {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const diff = eh + em / 60 - (sh + sm / 60);
  return Number(diff.toFixed(2));
}

export function sanitizeStringArray(value: unknown, maxItems = 25): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export function sanitizePositiveNumber(
  value: unknown,
  { min = 0, max = 1_000_000 }: { min?: number; max?: number } = {},
): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

interface OwnerInfo {
  email: string;
  name?: string;
  image?: string;
}

export function parseCreateStudioPayload(
  body: Record<string, unknown>,
  owner: OwnerInfo,
): { data?: Record<string, unknown>; error?: string } {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const location =
    typeof body.location === "string" ? body.location.trim() : "";
  const imageUrl =
    typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  const overview =
    typeof body.overview === "string" ? body.overview.trim() : "";

  if (!title || title.length < 3 || title.length > 120) {
    return { error: "Studio title must be between 3 and 120 characters." };
  }
  if (!ALLOWED_CATEGORIES.includes(category as StudioCategory)) {
    return { error: "Invalid studio category." };
  }
  if (!location || location.length < 3 || location.length > 200) {
    return { error: "Location must be between 3 and 200 characters." };
  }
  if (!imageUrl || !isValidHttpUrl(imageUrl)) {
    return { error: "A valid HTTP/HTTPS cover image URL is required." };
  }
  if (!overview || overview.length < 10 || overview.length > 4000) {
    return { error: "Overview must be between 10 and 4000 characters." };
  }

  const hourlyRate = sanitizePositiveNumber(body.hourlyRate, {
    min: 1,
    max: 50_000,
  });
  if (hourlyRate === null) {
    return { error: "Hourly rate must be a valid positive number." };
  }

  const securityDeposit = sanitizePositiveNumber(body.securityDeposit ?? 0, {
    min: 0,
    max: 100_000,
  });
  if (securityDeposit === null) {
    return { error: "Security deposit must be a non-negative number." };
  }

  const maxCapacity = sanitizePositiveNumber(body.maxCapacity ?? 1, {
    min: 1,
    max: 1_000,
  });
  if (maxCapacity === null || !Number.isInteger(maxCapacity)) {
    return { error: "Max capacity must be a positive whole number." };
  }

  const gallery = sanitizeStringArray(body.gallery, 10).filter(isValidHttpUrl);
  const amenities = sanitizeStringArray(body.amenities, 30);

  return {
    data: {
      title,
      category,
      hourlyRate,
      securityDeposit,
      maxCapacity,
      location,
      imageUrl,
      ...(gallery.length > 0 ? { gallery } : {}),
      amenities,
      overview,
      ownerName: owner.name?.trim() || "Studio Host",
      ownerEmail: owner.email,
      ownerPhoto: owner.image && isValidHttpUrl(owner.image) ? owner.image : "",
      rating: 0,
      reviews: [],
      createdAt: new Date().toISOString(),
    },
  };
}

export function parseUpdateStudioPayload(body: Record<string, unknown>): {
  data?: Record<string, unknown>;
  error?: string;
} {
  const updates: Record<string, unknown> = {};

  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length < 3 || title.length > 120) {
      return { error: "Studio title must be between 3 and 120 characters." };
    }
    updates.title = title;
  }

  if (body.category !== undefined) {
    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    if (!ALLOWED_CATEGORIES.includes(category as StudioCategory)) {
      return { error: "Invalid studio category." };
    }
    updates.category = category;
  }

  if (body.location !== undefined) {
    const location =
      typeof body.location === "string" ? body.location.trim() : "";
    if (!location || location.length < 3 || location.length > 200) {
      return { error: "Location must be between 3 and 200 characters." };
    }
    updates.location = location;
  }

  if (body.imageUrl !== undefined) {
    const imageUrl =
      typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    if (!imageUrl || !isValidHttpUrl(imageUrl)) {
      return { error: "A valid HTTP/HTTPS cover image URL is required." };
    }
    updates.imageUrl = imageUrl;
  }

  if (body.overview !== undefined) {
    const overview =
      typeof body.overview === "string" ? body.overview.trim() : "";
    if (!overview || overview.length < 10 || overview.length > 4000) {
      return { error: "Overview must be between 10 and 4000 characters." };
    }
    updates.overview = overview;
  }

  if (body.hourlyRate !== undefined) {
    const hourlyRate = sanitizePositiveNumber(body.hourlyRate, {
      min: 1,
      max: 50_000,
    });
    if (hourlyRate === null) {
      return { error: "Hourly rate must be a valid positive number." };
    }
    updates.hourlyRate = hourlyRate;
  }

  if (body.securityDeposit !== undefined) {
    const securityDeposit = sanitizePositiveNumber(body.securityDeposit, {
      min: 0,
      max: 100_000,
    });
    if (securityDeposit === null) {
      return { error: "Security deposit must be a non-negative number." };
    }
    updates.securityDeposit = securityDeposit;
  }

  if (body.maxCapacity !== undefined) {
    const maxCapacity = sanitizePositiveNumber(body.maxCapacity, {
      min: 1,
      max: 1_000,
    });
    if (maxCapacity === null || !Number.isInteger(maxCapacity)) {
      return { error: "Max capacity must be a positive whole number." };
    }
    updates.maxCapacity = maxCapacity;
  }

  if (body.amenities !== undefined) {
    updates.amenities = sanitizeStringArray(body.amenities, 30);
  }

  if (body.gallery !== undefined) {
    updates.gallery = sanitizeStringArray(body.gallery, 10).filter(
      isValidHttpUrl,
    );
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No valid fields provided to update." };
  }

  return { data: updates };
}
