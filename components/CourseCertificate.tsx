"use client";

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WatchlifyIcon } from "@/components/BrandLogo";
import HexagonalCertBadge from "@/components/HexagonalCertBadge";

const LazyCertificateMedal3D = lazy(() => import("@/components/cert/CertificateMedal3D"));

export interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
  channelTitle?: string | null;
  userName: string;
  totalLessons: number;
  completedLessons?: number;
  isCompleted: boolean;
}

export function CertificateModal({
  isOpen,
  onClose,
  courseTitle,
  channelTitle,
  userName,
  totalLessons,
  completedLessons = 0,
  isCompleted,
}: CertificateModalProps) {
  const certRef = useRef<HTMLDivElement>(null);
  const [certTheme, setCertTheme] = useState<"auto" | "light" | "dark">("auto");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("cert-modal-open");
      return () => {
        document.body.classList.remove("cert-modal-open");
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const issueDate = isCompleted
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date())
    : "Upon 100% Completion";

  const certId = isCompleted
    ? `WCH-${Math.abs(courseTitle.split("").reduce((a, b) => (a << 5) - a + b.charCodeAt(0), 0)).toString(36).toUpperCase().padStart(8, "0")}`
    : "LOCKED-PREVIEW";

  const handlePrint = () => {
    if (!isCompleted || !certRef.current) return;

    // Use an isolated hidden iframe so ONLY the certificate prints (NO background webpage or dashboard)
    const existingIframe = document.getElementById("cert-print-iframe");
    if (existingIframe) {
      existingIframe.remove();
    }

    const iframe = document.createElement("iframe");
    iframe.id = "cert-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    // Collect all loaded styles from the main document
    const styles = Array.from(document.querySelectorAll("link[rel='stylesheet'], style"))
      .map((el) => el.outerHTML)
      .join("\n");

    const certHtml = certRef.current.outerHTML;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html class="${certTheme === "dark" ? "dark" : certTheme === "light" ? "light" : ""}">
        <head>
          <title>${courseTitle} - Certificate of Completion</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          ${styles}
          <style>
            @page {
              size: landscape;
              margin: 8mm;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              min-height: 100vh !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .certificate-frame {
              margin: 0 auto !important;
              box-shadow: none !important;
              page-break-inside: avoid !important;
              max-width: 980px !important;
              width: 100% !important;
            }
          </style>
        </head>
        <body>
          ${certHtml}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        iframe.remove();
      }, 3000);
    }, 400);
  };

  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const modalContent = (
    <div className="certificate-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="certificate-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cert-modal-header no-print">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <strong className="text-slate-900 dark:text-white text-base font-bold">Certificate of Completion</strong>
              {isCompleted ? (
                <span className="cert-unlocked-badge">✓ Verified & Unlocked</span>
              ) : (
                <span className="cert-locked-badge">🔒 Locked Preview</span>
              )}
            </div>
            <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
              {isCompleted
                ? "Congratulations! Your verified certificate is ready to download and share."
                : `Complete all ${totalLessons} lessons to unlock this verified credential & enable PDF download.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCertTheme((prev) => {
                  if (prev === "dark") return "light";
                  if (prev === "light") return "dark";
                  const isCurrentlyLight =
                    typeof document !== "undefined" &&
                    document.documentElement.classList.contains("light");
                  return isCurrentlyLight ? "dark" : "light";
                })
              }
              className="cert-theme-toggle-btn text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5"
              title="Switch between Classic Ivory and Obsidian Dark certificate styles"
            >
              <span>🎨</span>
              <span>
                {certTheme === "dark"
                  ? "Obsidian Dark"
                  : certTheme === "light"
                  ? "Classic Ivory"
                  : "Switch Style"}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cert-modal-close text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Certificate Canvas */}
        <div
          ref={certRef}
          className={`certificate-frame relative ${
            certTheme === "dark"
              ? "theme-dark"
              : certTheme === "light"
              ? "theme-light"
              : ""
          } ${!isCompleted ? "locked-preview" : ""}`}
        >
          {/* Watermark & Lock Overlay for Incomplete Courses */}
          {!isCompleted && (
            <>
              <div className="cert-watermark-overlay no-print" aria-hidden="true">
                <span className="cert-watermark-text">PREVIEW ONLY • LOCKED • NOT VERIFIED</span>
                <span className="cert-watermark-text">PREVIEW ONLY • LOCKED • NOT VERIFIED</span>
                <span className="cert-watermark-text">PREVIEW ONLY • LOCKED • NOT VERIFIED</span>
              </div>

              <div className="cert-lock-banner no-print">
                <div className="cert-lock-card">
                  <div className="cert-lock-icon-circle">🔒</div>
                  <h3 className="cert-lock-title">CERTIFICATE LOCKED</h3>
                  <p className="cert-lock-desc">
                    You can preview how your certificate will look. Complete all lessons ({completedLessons}/{totalLessons}) to unlock full verified credentials and enable downloading.
                  </p>
                  <div className="cert-lock-progress-track">
                    <div
                      className="cert-lock-progress-fill"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="cert-lock-progress-label">
                    {progressPercent}% Complete ({completedLessons}/{totalLessons} lessons)
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="certificate-inner-border">
            {/* Certificate Header */}
            <div className="certificate-brand-top">
              <WatchlifyIcon size={34} />
              <span className="cert-brand-name">WATCHLIFY</span>
            </div>

            <div className="cert-title-block">
              <span className="cert-pre-title">CERTIFICATE OF ACHIEVEMENT</span>
              <h1 className="cert-main-heading">Proof of Completion</h1>
              <p className="cert-subtext">This is proudly presented to</p>
            </div>

            <div className="cert-recipient-name">
              {userName || "Dedicated Learner"}
            </div>

            <p className="cert-congrats-text">
              for successfully completing all <strong>{totalLessons} lessons</strong> of the structured learning path
            </p>

            <div className="cert-course-name">
              "{courseTitle}"
            </div>

            {channelTitle && (
              <p className="cert-instructor-line">
                Curriculum by <strong>{channelTitle}</strong>
              </p>
            )}

            {/* Certificate Footer */}
            <div className="certificate-footer-grid">
              <div className="cert-footer-col">
                <span className="cert-col-val">{issueDate}</span>
                <span className="cert-col-lbl">DATE ISSUED</span>
              </div>

              <div className="cert-seal-col">
                <div className="no-print flex flex-col items-center">
                  <Suspense
                    fallback={
                      <HexagonalCertBadge
                        status={isCompleted ? "completed" : "locked"}
                        percent={progressPercent}
                        size="lg"
                      />
                    }
                  >
                    <LazyCertificateMedal3D
                      isCompleted={isCompleted}
                      percent={progressPercent}
                      size={84}
                    />
                  </Suspense>
                </div>
                {isCompleted ? (
                  <div className="cert-gold-seal hidden print:flex">
                    <span>★</span>
                    <small>VERIFIED</small>
                  </div>
                ) : (
                  <div className="cert-gold-seal locked hidden print:flex" title="Complete course to verify">
                    <span>🔒</span>
                    <small>LOCKED</small>
                  </div>
                )}
              </div>

              <div className="cert-footer-col">
                <span className="cert-col-val font-mono">{certId}</span>
                <span className="cert-col-lbl">CREDENTIAL ID</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className="cert-actions-bar no-print">
          {isCompleted ? (
            <>
              <button
                type="button"
                onClick={handlePrint}
                className="cert-print-btn"
                title="Print or Save Certificate as PDF"
              >
                🖨️ Print / Save as PDF
              </button>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  `I just completed "${courseTitle}" on @Watchlify! 🎓🔥 Check it out:`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="cert-share-btn"
              >
                Share on X / Twitter
              </a>
            </>
          ) : (
            <div className="cert-locked-action-footer">
              <div className="cert-locked-footer-hint">
                <span className="cert-locked-hint-icon">🔒</span>
                <span className="text-slate-600 dark:text-slate-300">
                  Download is locked until all <strong>{totalLessons} lessons</strong> are marked completed.
                </span>
              </div>
              <button
                type="button"
                disabled
                className="cert-print-btn locked"
                title="Complete course to enable PDF download"
              >
                🔒 Download Locked
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return mounted ? createPortal(modalContent, document.body) : modalContent;
}

interface Props {
  courseTitle: string;
  channelTitle?: string | null;
  userName: string;
  totalLessons: number;
  completedLessons?: number;
  isCompleted: boolean;
}

export default function CourseCertificate({
  courseTitle,
  channelTitle,
  userName,
  totalLessons,
  completedLessons = 0,
  isCompleted,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`course-certificate-btn ${isCompleted ? "unlocked" : "preview"}`}
        title={isCompleted ? "Claim and download your certificate" : "Preview course certificate (Locked)"}
      >
        <span className="cert-btn-icon">{isCompleted ? "🎓" : "🔒"}</span>
        <span>{isCompleted ? "Claim Certificate of Completion" : "Preview Certificate"}</span>
        {isCompleted ? (
          <span className="cert-unlocked-badge">✓ Unlocked</span>
        ) : (
          <span className="cert-locked-badge">🔒 Locked</span>
        )}
      </button>

      <CertificateModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        courseTitle={courseTitle}
        channelTitle={channelTitle}
        userName={userName}
        totalLessons={totalLessons}
        completedLessons={completedLessons}
        isCompleted={isCompleted}
      />
    </>
  );
}
