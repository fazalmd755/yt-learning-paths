import { NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import {
  generateWatchlify2EmailHtml,
  sendWatchlify2Email,
} from "@/lib/email";

export const dynamic = "force-dynamic";

function isAuthorized(authHeader: string | null, secret: string | undefined): boolean {
  if (!secret || secret === "change-me") return false;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7);
  try {
    const a = Buffer.from(token, "utf-8");
    const b = Buffer.from(secret, "utf-8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * GET /api/email/broadcast-v2?preview=1
 *   -> Renders the Watchlify 2.0 announcement email HTML directly in the browser.
 * GET /api/email/broadcast-v2?test_to=you@gmail.com
 *   -> Sends a single test email to the specified address.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const preview = searchParams.get("preview");
  const testTo = searchParams.get("test_to");

  if (preview === "1") {
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://watchlify.online";
    const html = generateWatchlify2EmailHtml({ displayName: "Fazal", siteUrl });
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  if (testTo) {
    const result = await sendWatchlify2Email({ to: testTo, displayName: "Fazal" });
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }
    return NextResponse.json({
      success: true,
      message: `Test Watchlify 2.0 email sent to ${testTo}`,
      details: result.details,
    });
  }

  return NextResponse.json({
    status: "ready",
    resend_configured: Boolean(process.env.RESEND_API_KEY?.trim()),
    usage: {
      preview_html: "GET /api/email/broadcast-v2?preview=1",
      send_test: "GET /api/email/broadcast-v2?test_to=your@email.com",
      broadcast_all:
        "POST /api/email/broadcast-v2 with Authorization: Bearer <CRON_SECRET> and body { dryRun: false }",
    },
  });
}

/**
 * POST /api/email/broadcast-v2
 * Protected by Authorization: Bearer <CRON_SECRET>.
 * Body: { dryRun?: boolean } (defaults to true for safety!)
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!isAuthorized(req.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const dryRun = body?.dryRun !== false;

  if (!dryRun && !process.env.RESEND_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured in environment variables." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const recipients: Array<{ email: string; displayName: string }> = [];

  let page = 1;
  const perPage = 1000;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email) {
        const displayName =
          u.user_metadata?.display_name ||
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          "";
        recipients.push({ email: u.email, displayName });
      }
    }
    if (users.length < perPage) break;
    page += 1;
  }

  if (dryRun) {
    return NextResponse.json({
      dryRun: true,
      totalRecipients: recipients.length,
      sample: recipients.slice(0, 5).map((r) => r.email),
      message: "Dry run complete. Send { dryRun: false } to broadcast to all users.",
    });
  }

  let sent = 0;
  const failures: Array<{ email: string; error: string }> = [];

  for (const r of recipients) {
    const res = await sendWatchlify2Email({ to: r.email, displayName: r.displayName });
    if (res.success) {
      sent += 1;
    } else {
      failures.push({ email: r.email, error: res.error || "Unknown error" });
    }
    // Gentle 120ms pause to respect Resend rate limits
    await new Promise((resolve) => setTimeout(resolve, 120));
  }

  return NextResponse.json({
    dryRun: false,
    totalRecipients: recipients.length,
    sent,
    failed: failures.length,
    failures: failures.slice(0, 20),
  });
}
