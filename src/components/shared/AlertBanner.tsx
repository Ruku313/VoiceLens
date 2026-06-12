"use client";

interface AlertBannerProps {
  active: boolean;
  onTerminate: () => void;
}

export default function AlertBanner({ active, onTerminate }: AlertBannerProps) {
  return (
    <div
      className={`fixed left-0 right-0 w-full z-40 bg-error-container/95 border-b border-error/25 text-on-error-container px-margin-x py-3 flex justify-between items-center shadow-lg transition-transform duration-500 ease-in-out ${
        active ? "translate-y-[72px]" : "-translate-y-full"
      }`}
      style={{ top: 0 }}
    >
      <div className="flex items-center gap-3 max-w-container-max w-full mx-auto justify-between">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-error font-medium" aria-hidden="true">
            warning
          </span>
          <span className="font-sans text-[14px] font-semibold tracking-wider text-error">
            HIGH RISK INTERCEPT: SYNTHETIC ARTIFACTS DETECTED IN ACTIVE STREAM
          </span>
        </div>
        <button
          onClick={onTerminate}
          className="bg-error text-on-error px-5 py-1.5 rounded-full font-sans text-[13px] font-semibold hover:bg-error/90 active:scale-95 transition-all duration-150 shadow-sm"
        >
          TERMINATE STREAM
        </button>
      </div>
    </div>
  );
}
