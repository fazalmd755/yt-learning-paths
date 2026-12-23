import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  generateWinterUpdateEmailHtml,
  sendWinterUpdateEmail,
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

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("preview") === "1") {
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://watchlify.online";
    const html = generateWinterUpdateEmailHtml({ siteUrl });
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return NextResponse.json({
    status: "ready",
    resend_configured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!isAuthorized(req.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const dryRun = body?.dryRun !== false;
  const testTo = typeof body?.testTo === "string" ? body.testTo.trim() : "";

  if (!dryRun && !process.env.RESEND_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured in environment variables." },
      { status: 400 }
    );
  }

  if (testTo) {
    if (dryRun) {
      return NextResponse.json({ dryRun: true, testTo, message: "Dry run for single recipient." });
    }
    const res = await sendWinterUpdateEmail({ to: testTo });
    return NextResponse.json(
      { success: res.success, testTo, error: res.error, details: res.details },
      { status: res.success ? 200 : 400 }
    );
  }

  const admin = createAdminClient();
  const recipients: string[] = [];

  let page = 1;
  const perPage = 1000;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email) recipients.push(u.email);
    }
    if (users.length < perPage) break;
    page += 1;
  }

  if (dryRun) {
    return NextResponse.json({
      dryRun: true,
      totalRecipients: recipients.length,
      message: "Dry run complete. Send { dryRun: false } to broadcast to all users.",
    });
  }

  let sent = 0;
  const failures: Array<{ email: string; error: string }> = [];

  for (const email of recipients) {
    const res = await sendWinterUpdateEmail({ to: email });
    if (res.success) {
      sent += 1;
    } else {
      failures.push({ email, error: res.error || "Unknown error" });
    }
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
