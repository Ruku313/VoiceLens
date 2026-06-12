"use client";

interface StreamCardProps {
  callId: string;
  status: string;
  elapsed: string;
  isActive?: boolean;
  onClick?: () => void;
}

function StreamCard({ callId, status, elapsed, isActive = false, onClick }: StreamCardProps) {
  return (
    <div
      onClick={onClick}
      className={`glass-panel rounded-card p-6 ambient-glow relative overflow-hidden cursor-pointer transition-all duration-300 group ${
        isActive
          ? "border-primary/20 bg-surface-container/50"
          : "hover:bg-surface-container-low"
      }`}
    >
      {/* Active indicator bar */}
      {isActive && (
        <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
      )}

      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary mb-1 block uppercase">
            CALL ID
          </span>
          <span
            className={`font-sans text-[24px] font-medium leading-[1.3] ${
              isActive ? "text-primary" : "text-secondary"
            }`}
          >
            {callId}
          </span>
        </div>
        <div
          className={`w-2.5 h-2.5 rounded-full mt-2 ${
            isActive ? "bg-primary animate-pulse" : "bg-outline-variant"
          }`}
        />
      </div>

      <div className="flex justify-between items-end mt-4">
        <div>
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary block uppercase">
            STATUS
          </span>
          <span
            className={`font-sans text-[14px] ${
              isActive ? "font-medium text-on-surface" : "text-secondary"
            }`}
          >
            {status}
          </span>
        </div>
        <div className="text-right">
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary block uppercase">
            ELAPSED
          </span>
          <span
            className={`font-mono text-[14px] ${
              isActive ? "text-on-surface" : "text-secondary"
            }`}
          >
            {elapsed}
          </span>
        </div>
      </div>
    </div>
  );
}

interface StreamSidebarProps {
  activeCallId: string;
  activeStatus: string;
  activeElapsed: string;
}

export default function StreamSidebar({
  activeCallId,
  activeStatus,
  activeElapsed,
}: StreamSidebarProps) {
  const queuedStreams = [
    { callId: "#AX-399", status: "Queued", elapsed: "--:--" },
    { callId: "#AX-397", status: "Archived", elapsed: "01:42" },
    { callId: "#AX-395", status: "Archived", elapsed: "00:58" },
  ];

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="font-sans text-[24px] font-medium leading-[1.3] text-primary">
            Active Streams
          </h2>
          <p className="font-sans text-[13px] text-secondary mt-0.5">
            Monitoring active network
          </p>
        </div>
        <button className="material-symbols-outlined text-secondary text-[20px] hover:text-primary transition-colors" aria-label="Filter streams">
          filter_list
        </button>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto pr-1 pb-4 flex-1">
        <StreamCard
          callId={activeCallId}
          status={activeStatus}
          elapsed={activeElapsed}
          isActive
        />
        {queuedStreams.map((stream) => (
          <StreamCard
            key={stream.callId}
            callId={stream.callId}
            status={stream.status}
            elapsed={stream.elapsed}
          />
        ))}
      </div>
    </div>
  );
}
