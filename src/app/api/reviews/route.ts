import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ClientReview, ReviewGate, ReviewStatus } from "@/types/review";
import { calculateReviewStats, getSeedReviews } from "@/data/reviews";

const reviewSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  service: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(800),
  contact: z.string().trim().max(120).optional().default(""),
  locale: z.enum(["en", "es"]).optional().default("en"),
  // Honeypot anti-spam field — bots fill this in, real users never see it
  website: z.string().optional().default(""),
});

function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}

export async function GET(request: NextRequest) {
  const locale = request.nextUrl.searchParams.get("locale") === "es" ? "es" : "en";
  const sheetsUrl = process.env.GOOGLE_SHEETS_REVIEWS_URL?.trim();
  const seedReviews = getSeedReviews(locale);

  if (!sheetsUrl) {
    const stats = calculateReviewStats(seedReviews);
    return NextResponse.json(
      {
        reviews: seedReviews,
        averageRating: stats.averageRating,
        totalCount: stats.totalCount,
        connected: false,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(`${sheetsUrl}${sheetsUrl.includes("?") ? "&" : "?"}action=list`, {
      method: "GET",
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Sheets responded with ${res.status}`);
    }

    const data = await res.json();
    const rawRows: unknown[] = Array.isArray(data?.reviews) ? data.reviews : [];

    const sheetReviews: ClientReview[] = rawRows
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((row, idx): ClientReview => ({
        id: String(row.id || `sheet-${idx}`),
        name: sanitizeText(String(row.name || "Verified Client")),
        city: sanitizeText(String(row.city || "Central Texas")),
        service: sanitizeText(String(row.service || "Remodeling")),
        rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
        comment: sanitizeText(String(row.comment || "")),
        createdAt: String(row.createdAt || new Date().toISOString()),
        verified: true,
        locale: row.locale === "es" ? "es" : "en",
        source: "sheet",
      }))
      .filter((r) => r.comment.length >= 5 && r.rating >= 4);

    // Combine newest approved Sheet reviews first, followed by base reviews
    const combined = [...sheetReviews, ...seedReviews];
    const stats = calculateReviewStats(combined);

    return NextResponse.json(
      {
        reviews: combined,
        averageRating: stats.averageRating,
        totalCount: stats.totalCount,
        connected: true,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("[/api/reviews GET] Fallback to seed reviews:", err);
    const stats = calculateReviewStats(seedReviews);
    return NextResponse.json({
      reviews: seedReviews,
      averageRating: stats.averageRating,
      totalCount: stats.totalCount,
      connected: false,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = reviewSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid review data",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Silent honeypot trap for bots
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        gate: "public",
        status: "pending",
        mode: "local_demo",
      });
    }

    // Smart Review Gate:
    // 4-5 stars -> public review (pending moderation or auto-approved if env flag is true)
    // 1-3 stars -> private feedback sent to owner so they can resolve the issue directly
    const isPublic = data.rating >= 4;
    const gate: ReviewGate = isPublic ? "public" : "private";
    const autoApprove = process.env.REVIEWS_AUTO_APPROVE === "true";
    const status: ReviewStatus = isPublic
      ? autoApprove
        ? "approved"
        : "pending"
      : "private";

    const reviewRecord: ClientReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: sanitizeText(data.name),
      city: sanitizeText(data.city),
      service: sanitizeText(data.service),
      rating: data.rating,
      comment: sanitizeText(data.comment),
      createdAt: new Date().toISOString(),
      verified: false,
      locale: data.locale,
      source: "sheet",
    };

    const sheetsUrl = process.env.GOOGLE_SHEETS_REVIEWS_URL?.trim();
    const sharedSecret = process.env.REVIEWS_SHARED_SECRET?.trim() || "";
    const formEndpoint = process.env.NEXT_PUBLIC_FORM_ENDPOINT?.trim();

    let savedToSheets = false;

    if (sheetsUrl) {
      const sheetPayload = {
        secret: sharedSecret,
        id: reviewRecord.id,
        createdAt: reviewRecord.createdAt,
        name: reviewRecord.name,
        city: reviewRecord.city,
        service: reviewRecord.service,
        rating: reviewRecord.rating,
        comment: reviewRecord.comment,
        gate,
        status,
        contact: sanitizeText(data.contact || ""),
        locale: data.locale,
      };

      const res = await fetch(sheetsUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Accept: "application/json",
        },
        body: JSON.stringify(sheetPayload),
        redirect: "follow",
      });

      if (!res.ok) {
        console.error("[/api/reviews POST] Google Sheets write failed:", res.status);
        return NextResponse.json(
          { ok: false, error: "Could not save review right now. Please try again." },
          { status: 502 }
        );
      }
      savedToSheets = true;
    }

    // For private feedback (1-3 stars), also notify owner via configured form gateway (e.g. Web3Forms)
    if (!isPublic && formEndpoint) {
      try {
        await fetch(formEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: process.env.NEXT_PUBLIC_FORM_ACCESS_KEY || undefined,
            subject: `[Private Feedback - ${data.rating}★] ${reviewRecord.name} (${reviewRecord.city})`,
            name: reviewRecord.name,
            city: reviewRecord.city,
            service: reviewRecord.service,
            rating: `${data.rating} / 5`,
            contact: sanitizeText(data.contact || "Not provided"),
            message: reviewRecord.comment,
          }),
        });
      } catch (notifyErr) {
        console.error("[/api/reviews POST] Private notification failed:", notifyErr);
      }
    }

    return NextResponse.json(
      {
        ok: true,
        gate,
        status,
        mode: savedToSheets ? "sheets" : "local_demo",
        review: isPublic ? { ...reviewRecord, source: savedToSheets ? "sheet" : "local" } : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[/api/reviews POST] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Unexpected error processing review." },
      { status: 500 }
    );
  }
}
