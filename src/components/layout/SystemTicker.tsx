"use client";

interface SystemTickerProps {
  logs?: string[];
}

export default function SystemTicker({ logs }: SystemTickerProps) {
  const defaultLogs = [
    "Initializing secure enclave...",
    "Stream #AX-402 connected via Node 7.",
    "Buffer ingested (0-3s).",
    "Acoustic fingerprinting: Noise floor analyzed.",
    "Deep analysis phase initiated.",
    "Neural network parsing frequency anomalies.",
    "Comparing artifacts against known synthetic DB.",
    "Compiling final verdict score.",
    "Secure audit hash verified: 0x9f82d1a3c74e",
    "GPU cluster workload optimized for DSP load.",
  ];

  const activeLogs = logs && logs.length > 0 ? logs : defaultLogs;

  // Duplicate to ensure seamless looping
  const tickerItems = [...activeLogs, ...activeLogs];

  return (
    <div className="fixed bottom-0 left-0 right-0 w-full h-12 bg-primary-container text-on-primary flex items-center overflow-hidden z-45 border-t border-outline/25 select-none">
      <div className="px-4 font-sans text-[12px] font-semibold tracking-wider text-on-primary flex-shrink-0 border-r border-outline/30 bg-primary-container z-10 h-full flex items-center">
        SYSTEM AUDIT
      </div>
      <div className="flex-1 overflow-hidden relative h-full flex items-center">
        <div className="animate-ticker flex gap-16 font-mono text-[12px] text-on-primary-container/85 py-1">
          {tickerItems.map((log, index) => (
            <div key={index} className="flex items-center gap-2 flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed/50"></span>
              <span>{log}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
