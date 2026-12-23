/**
 * Watchlify Email Service
 * Handles transactional emails such as Welcome Emails and Study Reminders via Resend.
 */

function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "https://watchlify.online";
}

export interface WelcomeEmailOptions {
  to: string;
  displayName?: string | null;
}

/**
 * Generate high-converting, dark-themed responsive HTML for the welcome email.
 */
export function generateWelcomeEmailHtml({
  displayName,
  siteUrl,
}: {
  displayName?: string | null;
  siteUrl: string;
}): string {
  const firstName = displayName && displayName.trim() ? displayName.trim().split(" ")[0] : "Learner";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Watchlify</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0d11; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f8fafc;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0b0d11; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #13161c; border: 1px solid #222734; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 48px rgba(0, 0, 0, 0.65);">
          
          <!-- Header with Logo -->
          <tr>
            <td style="padding: 24px 32px; background: linear-gradient(180deg, #181d27 0%, #13161c 100%); border-bottom: 1px solid #222734;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align: middle; padding-right: 12px;">
                          <img src="${siteUrl}/icon.svg" width="34" height="34" alt="Watchlify" style="display: block; border-radius: 8px; border: 1px solid #222734;" />
                        </td>
                        <td style="vertical-align: middle;">
                          <span style="font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">
                            Watch<span style="color: #10b981;">lify</span>
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 700; color: #10b981; background-color: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px;">
                      Welcome 🚀
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero Greeting -->
          <tr>
            <td style="padding: 36px 32px 28px;">
              <h1 style="margin: 0 0 12px; font-size: 24px; font-weight: 800; color: #f8fafc; line-height: 1.3; letter-spacing: -0.02em;">
                Welcome aboard, ${firstName}! 👋
              </h1>
              <p style="margin: 0 0 20px; font-size: 15px; line-height: 24px; color: #94a3b8;">
                The best education in the world is already on YouTube. But regular YouTube is engineered to distract you with endless shorts and recommendations.
              </p>
              <p style="margin: 0 0 24px; font-size: 15px; line-height: 24px; color: #cbd5e1;">
                <strong>Watchlify is your distraction-free workspace</strong> — designed to help you turn scattered playlists into structured courses and actually finish what you start.
              </p>

              <!-- Highlight Box: 3 Quick Steps -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 28px; background-color: #0b0d11; border: 1px solid #222734; border-radius: 12px; padding: 20px;">
                <tr>
                  <td>
                    <span style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #10b981; font-weight: 800; margin-bottom: 14px;">
                      ✦ 3 Steps to Get Started
                    </span>

                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
                      <tr>
                        <td width="28" style="vertical-align: top; font-size: 16px;">1️⃣</td>
                        <td style="font-size: 14px; line-height: 20px; color: #e2e8f0;">
                          <strong style="color: #ffffff;">Paste any YouTube URL:</strong> Copy a playlist or single video and paste it in your dashboard search bar.
                        </td>
                      </tr>
                    </table>

                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
                      <tr>
                        <td width="28" style="vertical-align: top; font-size: 16px;">2️⃣</td>
                        <td style="font-size: 14px; line-height: 20px; color: #e2e8f0;">
                          <strong style="color: #ffffff;">Take Timestamped Notes:</strong> Click any note to jump directly to that second in the lesson.
                        </td>
                      </tr>
                    </table>

                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="28" style="vertical-align: top; font-size: 16px;">3️⃣</td>
                        <td style="font-size: 14px; line-height: 20px; color: #e2e8f0;">
                          <strong style="color: #ffffff;">Keep your Streak Alive:</strong> Study just 15 minutes a day to build an unbreakable learning habit.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Primary CTA -->
              <div style="text-align: center; margin: 0 0 16px;">
                <a href="${siteUrl}/dashboard" style="display: inline-block; width: 100%; box-sizing: border-box; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #0b0d11; font-size: 15px; font-weight: 800; text-decoration: none; text-align: center; padding: 15px 24px; border-radius: 10px; box-shadow: 0 4px 18px rgba(16, 185, 129, 0.4); letter-spacing: 0.02em;">
                  Open Your Study Workspace →
                </a>
              </div>
            </td>
          </tr>

          <!-- Value Features Card -->
          <tr>
            <td style="padding: 0 32px 28px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border-top: 1px dashed #222734; padding-top: 20px;">
                <tr>
                  <td style="font-size: 13px; color: #64748b; line-height: 22px;">
                    🎯 <strong style="color: #94a3b8;">100% Free Forever:</strong> No hidden subscriptions, no credit cards. Just focused learning.
                  </td>
                </tr>
                <tr>
                  <td style="font-size: 13px; color: #64748b; line-height: 22px; padding-top: 4px;">
                    📱 <strong style="color: #94a3b8;">Works on Any Device:</strong> Study seamlessly on phone, tablet, or desktop with instant sync.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #0b0d11; border-top: 1px solid #222734; text-align: center; font-size: 12px; line-height: 18px; color: #64748b;">
              Have questions or feedback? Reply directly to this email or reach us at
              <a href="mailto:contact.watchlify@gmail.com" style="color: #10b981; text-decoration: none;">contact.watchlify@gmail.com</a>.<br>
              <span style="display: inline-block; margin-top: 8px;">
                <a href="${siteUrl}/dashboard" style="color: #94a3b8; text-decoration: underline; margin: 0 6px;">Dashboard</a> &bull;
                <a href="${siteUrl}/planner" style="color: #94a3b8; text-decoration: underline; margin: 0 6px;">Study Planner</a> &bull;
                <a href="${siteUrl}/study-hubs" style="color: #94a3b8; text-decoration: underline; margin: 0 6px;">Study Hubs</a>
              </span>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function getResendSender(): { apiKey: string | null; from: string; error?: string } {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  let from = process.env.RESEND_FROM;
  if (!from || from.includes("yourdomain.com")) {
    from = "Watchlify <notifications@watchlify.online>";
  }
  if (!apiKey) {
    return {
      apiKey: null,
      from,
      error: "RESEND_API_KEY is not configured in environment variables (Vercel / .env).",
    };
  }
  return { apiKey, from };
}

async function sendResendEmail({
  to,
  subject,
  html,
  logContext,
}: {
  to: string;
  subject: string;
  html: string;
  logContext: string;
}): Promise<{ success: boolean; error?: string; details?: any }> {
  if (!to || !to.includes("@")) {
    return { success: false, error: "Invalid recipient email" };
  }

  const { apiKey, from, error } = getResendSender();
  if (!apiKey) {
    console.warn(`[${logContext}] ${error} Skipped sending email to ${to}.`);
    return { success: false, error };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`[${logContext} Error] Resend returned ${res.status}:`, errorText);
      return { success: false, error: `Resend error (${res.status}): ${errorText}` };
    }

    const data = await res.json();
    console.log(`[${logContext} Sent] To: ${to}, Resend ID: ${data?.id}`);
    return { success: true, details: data };
  } catch (err: any) {
    console.error(`[${logContext} Exception]`, err);
    return { success: false, error: err?.message || "Unknown error" };
  }
}

/**
 * Sends a welcome email to a new user via Resend.
 * Fails gracefully without throwing an error if configuration is missing.
 */
export async function sendWelcomeEmail({ to, displayName }: WelcomeEmailOptions): Promise<{ success: boolean; error?: string; details?: any }> {
  const siteUrl = getSiteUrl();
  const firstName = displayName && displayName.trim() ? displayName.trim().split(" ")[0] : "there";
  const subject = `Welcome to Watchlify, ${firstName}! 🚀 Your focused study space is ready`;
  const html = generateWelcomeEmailHtml({ displayName, siteUrl });

  return sendResendEmail({
    to,
    subject,
    html,
    logContext: "Welcome Email",
  });
}

/**
 * Checks if a user hasn't received the welcome email yet.
 * If eligible, sends the email and sets the metadata flag `welcome_email_sent: true`.
 */
export async function handleNewUserWelcome(user: {
  id: string;
  email?: string | null;
  created_at?: string;
  user_metadata?: Record<string, any>;
}) {
  if (!user || !user.id || !user.email) return;

  // 1. If already successfully sent, do nothing
  if (user.user_metadata?.welcome_email_sent) {
    return;
  }

  // 2. Send the welcome email
  const displayName =
    user.user_metadata?.display_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "";

  const result = await sendWelcomeEmail({
    to: user.email,
    displayName,
  });

  // 3. ONLY mark as sent if the email was actually successfully delivered by Resend!
  if (result.success) {
    try {
      const { createAdminClient } = await import("@/lib/supabase/server");
      const admin = createAdminClient();
      await admin.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...(user.user_metadata || {}),
          welcome_email_sent: true,
          welcome_email_sent_at: new Date().toISOString(),
        },
      });
      console.log(`[Welcome Email] Successfully delivered to ${user.email} and flagged.`);
    } catch (err) {
      console.error("[Welcome Email] Could not set welcome_email_sent metadata:", err);
    }
  } else {
    console.warn(`[Welcome Email] Did not set welcome_email_sent flag because delivery failed: ${result.error}`);
  }
}

/**
 * Generate executive, Obsidian-themed HTML for the "Watchlify 2.0 is Here" announcement email.
 */
export function generateWatchlify2EmailHtml({
  displayName,
  siteUrl,
}: {
  displayName?: string | null;
  siteUrl: string;
}): string {
  const firstName =
    displayName && displayName.trim() ? displayName.trim().split(" ")[0] : "Learner";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Watchlify 2.0 is Here</title>
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f4f4f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #111114; border: 1px solid #27272a; border-radius: 16px; overflow: hidden;">
          
          <!-- Header -->
          <tr>
            <td style="padding: 24px 32px; border-bottom: 1px solid #27272a;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align: middle; padding-right: 10px;">
                          <div style="width: 34px; height: 34px; background-color: #09090b; border: 1px solid #27272a; border-radius: 9px; display: inline-block; overflow: hidden;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="34" height="34" style="display: block;">
                              <rect width="512" height="512" rx="112" fill="#09090b"/>
                              <g transform="translate(0,14)">
                                <path d="M96 150 L176 366 L256 226" fill="none" stroke="#10B981" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M256 226 L336 366 L416 150" fill="none" stroke="#22D3EE" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M236 100 L236 172 L294 136 Z" fill="#22D3EE" stroke="#22D3EE" stroke-width="14" stroke-linejoin="round"/>
                              </g>
                            </svg>
                          </div>
                        </td>
                        <td style="vertical-align: middle;">
                          <span style="font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.4px;">
                            Watch<span style="color: #10b981;">lify</span>
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #f4f4f5; background-color: #18181b; border: 1px solid #27272a; border-radius: 999px; letter-spacing: 0.4px;">
                      2.0 RELEASE
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td style="padding: 36px 32px 28px;">
              <h1 style="margin: 0 0 14px; font-size: 26px; font-weight: 700; color: #f4f4f5; line-height: 1.25; letter-spacing: -0.025em;">
                Watchlify 2.0 is here.
              </h1>
              <p style="margin: 0 0 18px; font-size: 15px; line-height: 24px; color: #a1a1aa;">
                Hi ${firstName},
              </p>
              <p style="margin: 0 0 24px; font-size: 15px; line-height: 24px; color: #d4d4d8;">
                We just shipped our biggest upgrade yet — a calmer, faster, distraction-free study workspace built to help you finish every course you start.
              </p>

              <!-- What's New Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 28px; background-color: #09090b; border: 1px solid #27272a; border-radius: 12px; padding: 20px;">
                <tr>
                  <td>
                    <span style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.9px; color: #10b981; font-weight: 700; margin-bottom: 14px;">
                      What&apos;s New in 2.0
                    </span>

                    <p style="margin: 0 0 12px; font-size: 14px; line-height: 21px; color: #e4e4e7;">
                      <strong style="color: #ffffff;">Obsidian Studio UI &amp; 3D Experience</strong><br/>
                      <span style="color: #a1a1aa;">A refined monochrome dark workspace, cleaner Light mode, and interactive 3D landmarks across Home &amp; Roadmaps.</span>
                    </p>

                    <p style="margin: 0 0 12px; font-size: 14px; line-height: 21px; color: #e4e4e7;">
                      <strong style="color: #ffffff;">Smarter 24/7 AI Study Tutor</strong><br/>
                      <span style="color: #a1a1aa;">Pause-triggered explanations, 1-click AI Note Drafts at your exact timestamp, and quick comprehension quizzes.</span>
                    </p>

                    <p style="margin: 0; font-size: 14px; line-height: 21px; color: #e4e4e7;">
                      <strong style="color: #ffffff;">Zero-Friction Course Flow</strong><br/>
                      <span style="color: #a1a1aa;">Exact-second auto-resume, curated roadmaps, Study Hubs, and verified completion certificates.</span>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Primary CTA -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left">
                    <a href="${siteUrl}" style="display: inline-block; padding: 13px 26px; background-color: #ffffff; color: #09090b; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 999px;">
                      Explore Watchlify 2.0 &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #09090b; border-top: 1px solid #27272a;">
              <p style="margin: 0; font-size: 12px; line-height: 18px; color: #71717a;">
                You received this update because you have a Watchlify account.<br/>
                <a href="${siteUrl}/settings" style="color: #a1a1aa; text-decoration: underline;">Manage preferences</a> &middot; <a href="${siteUrl}" style="color: #a1a1aa; text-decoration: underline;">watchlify.online</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function sendWatchlify2Email({
  to,
  displayName,
}: {
  to: string;
  displayName?: string | null;
}): Promise<{ success: boolean; error?: string; details?: any }> {
  const siteUrl = getSiteUrl();
  const subject = "Watchlify 2.0 is here — A calmer way to finish YouTube courses";
  const html = generateWatchlify2EmailHtml({ displayName, siteUrl });

  return sendResendEmail({
    to,
    subject,
    html,
    logContext: "Watchlify 2.0 Email",
  });
}

/**
 * Generate frosted-winter Obsidian-themed HTML for the Winter Update announcement email.
 */
export function generateWinterUpdateEmailHtml({
  siteUrl,
}: {
  siteUrl: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Winter has arrived on Watchlify! ❄️☃️</title>
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f4f4f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #111114; border: 1px solid rgba(186, 230, 253, 0.25); border-radius: 18px; overflow: hidden; box-shadow: 0 20px 48px rgba(0, 0, 0, 0.6);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 22px 32px; background: linear-gradient(135deg, #111114 0%, #0f172a 100%); border-bottom: 1px solid rgba(186, 230, 253, 0.16);">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align: middle; padding-right: 10px;">
                          <div style="width: 34px; height: 34px; background-color: #09090b; border: 1px solid rgba(186, 230, 253, 0.25); border-radius: 9px; display: inline-block; overflow: hidden;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="34" height="34" style="display: block;">
                              <rect width="512" height="512" rx="112" fill="#09090b"/>
                              <g transform="translate(0,14)">
                                <path d="M96 150 L176 366 L256 226" fill="none" stroke="#10B981" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M256 226 L336 366 L416 150" fill="none" stroke="#22D3EE" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M236 100 L236 172 L294 136 Z" fill="#22D3EE" stroke="#22D3EE" stroke-width="14" stroke-linejoin="round"/>
                              </g>
                            </svg>
                          </div>
                        </td>
                        <td style="vertical-align: middle;">
                          <span style="font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.4px;">
                            Watch<span style="color: #10b981;">lify</span>
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; padding: 4px 11px; font-size: 11px; font-weight: 700; color: #bae6fd; background-color: rgba(56, 189, 248, 0.14); border: 1px solid rgba(186, 230, 253, 0.3); border-radius: 999px; letter-spacing: 0.4px;">
                      ❄️ WINTER UPDATE
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 34px 32px 28px;">
              <p style="margin: 0 0 12px; font-size: 16px; font-weight: 700; color: #e0f2fe;">
                Hey Watchlify Fam! 👋
              </p>

              <h1 style="margin: 0 0 14px; font-size: 25px; font-weight: 800; color: #ffffff; line-height: 1.28; letter-spacing: -0.02em;">
                Winter has arrived on Watchlify! ❄️☃️
              </h1>

              <p style="margin: 0 0 22px; font-size: 15px; line-height: 24px; color: #d4d4d8;">
                We&apos;ve brought a little winter magic to your learning experience.
              </p>

              <!-- What's New Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 22px; background-color: #09090b; border: 1px solid rgba(186, 230, 253, 0.22); border-radius: 14px; padding: 18px 20px;">
                <tr>
                  <td>
                    <span style="display: block; font-size: 13px; font-weight: 700; color: #7dd3fc; margin-bottom: 12px;">
                      ✨ What&apos;s New?
                    </span>
                    <p style="margin: 0 0 9px; font-size: 14px; line-height: 21px; color: #f4f4f5;">
                      &bull; ❄️ Beautiful snowfall animation
                    </p>
                    <p style="margin: 0 0 9px; font-size: 14px; line-height: 21px; color: #f4f4f5;">
                      &bull; 🧊 A cool winter-inspired experience
                    </p>
                    <p style="margin: 0; font-size: 14px; line-height: 21px; color: #f4f4f5;">
                      &bull; ☃️ A fresh seasonal vibe while you learn
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 16px; font-size: 15px; line-height: 24px; color: #d4d4d8;">
                Your learning journey doesn&apos;t stop when winter arrives. Keep watching, keep learning, and keep making progress!
              </p>

              <p style="margin: 0 0 24px; font-size: 15px; line-height: 24px; color: #d4d4d8;">
                Grab your favourite hot drink, get comfortable, and enjoy the snowy vibes on Watchlify. ☕
              </p>

              <p style="margin: 0 0 12px; font-size: 14px; font-weight: 700; color: #ffffff;">
                Experience the Winter Update Now:
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 24px;">
                <tr>
                  <td align="left">
                    <a href="${siteUrl}" style="display: inline-block; padding: 13px 24px; background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%); color: #09090b; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 999px;">
                      👉 ${siteUrl}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 18px; font-size: 15px; line-height: 24px; color: #f4f4f5; font-weight: 600;">
                Stay warm. Keep learning. Keep growing. ❤️
              </p>

              <p style="margin: 0; font-size: 14px; line-height: 22px; color: #a1a1aa;">
                With love,<br/>
                <strong style="color: #ffffff;">Team Watchlify</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 18px 32px; background-color: #09090b; border-top: 1px solid #27272a; font-size: 12px; line-height: 18px; color: #71717a;">
              You received this seasonal update because you have a Watchlify account.<br/>
              <a href="${siteUrl}/settings" style="color: #a1a1aa; text-decoration: underline;">Preferences &amp; Settings</a> &middot; <a href="${siteUrl}" style="color: #a1a1aa; text-decoration: underline;">watchlify.online</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function sendWinterUpdateEmail({
  to,
}: {
  to: string;
}): Promise<{ success: boolean; error?: string; details?: any }> {
  const siteUrl = getSiteUrl();
  const subject = "Winter has arrived on Watchlify! ❄️☃️";
  const html = generateWinterUpdateEmailHtml({ siteUrl });

  return sendResendEmail({
    to,
    subject,
    html,
    logContext: "Winter Update Email",
  });
}
