"use client";

interface VerdictModalProps {
  active: boolean;
  isSynthetic: boolean;
  confidence: number;
  onDismiss: () => void;
  onAction: () => void;
}

export default function VerdictModal({
  active,
  isSynthetic,
  confidence,
  onDismiss,
  onAction,
}: VerdictModalProps) {
  if (!active) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 backdrop-blur-sm p-4">
      <div
        className="glass-panel rounded-card p-12 max-w-lg w-full ambient-glow bg-surface shadow-2xl border-outline-variant/50 relative overflow-hidden text-center"
        style={{ animation: "fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        {/* Accent bar */}
        <div
          className={`absolute top-0 left-0 w-full h-1.5 ${
            isSynthetic ? "bg-error" : "bg-primary"
          }`}
        />

        {/* Icon */}
        <div
          className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 border ${
            isSynthetic
              ? "bg-error-container/30 border-error/20"
              : "bg-surface-container border-outline-variant/30"
          }`}
        >
          <span
            className={`material-symbols-outlined text-4xl ${
              isSynthetic ? "text-error" : "text-primary"
            }`}
          >
            {isSynthetic ? "warning" : "verified_user"}
          </span>
        </div>

        {/* Title */}
        <h2
          className={`font-sans text-[40px] font-medium leading-[1.2] tracking-[-0.01em] mb-2 ${
            isSynthetic ? "text-error" : "text-primary"
          }`}
        >
          {isSynthetic ? "Synthetic Artifact Flagged" : "Biological Match Verified"}
        </h2>

        {/* Description */}
        <p className="font-sans text-[16px] leading-[1.6] text-secondary mb-10">
          {isSynthetic
            ? `High probability (${confidence}%) of voice cloning or generative audio detected.`
            : "Stream integrity intact. Confidence score indicates biological origin."}
        </p>

        {/* Actions */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={onDismiss}
            className="bg-surface-variant text-primary px-8 py-3 rounded-full font-sans text-[14px] font-medium hover:bg-outline-variant/60 active:scale-95 transition-all duration-150"
          >
            DISMISS
          </button>
          <button
            onClick={onAction}
            className={`px-8 py-3 rounded-full font-sans text-[14px] font-medium hover:opacity-90 active:scale-95 transition-all duration-150 ${
              isSynthetic
                ? "bg-error text-on-error"
                : "bg-primary text-on-primary"
            }`}
          >
            {isSynthetic ? "QUARANTINE STREAM" : "ARCHIVE SECURELY"}
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      ` }} />
    </div>
  );
}
