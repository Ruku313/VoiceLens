"use client";

import { useEffect, useState } from "react";

interface Phase {
  name: string;
  label: string;
  duration: number; // seconds
}

interface TimelineTrackerProps {
  currentPhase: number; // 0, 1, or 2
  elapsed: number; // seconds elapsed in current phase
}

export default function TimelineTracker({ currentPhase, elapsed }: TimelineTrackerProps) {
  const phases: Phase[] = [
    { name: "PHASE 1", label: "Acoustic Fingerprinting", duration: 10 },
    { name: "PHASE 2", label: "Deep Neural Analysis", duration: 15 },
    { name: "PHASE 3", label: "Verdict Compilation", duration: 8 },
  ];

  return (
    <div className="flex flex-col gap-5 w-full">
      <h3 className="font-sans text-[12px] font-medium tracking-wider text-secondary uppercase">
        Analysis Timeline
      </h3>
      <div className="flex flex-col gap-4">
        {phases.map((phase, index) => {
          const isCompleted = index < currentPhase;
          const isActive = index === currentPhase;
          const progress = isCompleted
            ? 100
            : isActive
            ? Math.min((elapsed / phase.duration) * 100, 100)
            : 0;

          return (
            <div key={phase.name} className="flex items-start gap-4">
              {/* Step indicator */}
              <div className="flex flex-col items-center pt-0.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-medium border transition-all duration-500 ${
                    isCompleted
                      ? "bg-primary text-on-primary border-primary"
                      : isActive
                      ? "bg-surface border-primary text-primary"
                      : "bg-surface border-outline-variant text-secondary"
                  }`}
                >
                  {isCompleted ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    index + 1
                  )}
                </div>
                {index < phases.length - 1 && (
                  <div
                    className={`w-[2px] h-8 mt-1 transition-colors duration-500 ${
                      isCompleted ? "bg-primary" : "bg-outline-variant/30"
                    }`}
                  />
                )}
              </div>

              {/* Phase content */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-1.5">
                  <span
                    className={`font-sans text-[12px] font-semibold tracking-wider transition-colors duration-300 ${
                      isActive ? "text-primary" : isCompleted ? "text-on-surface" : "text-secondary"
                    }`}
                  >
                    {phase.name}
                  </span>
                  {isActive && (
                    <span className="font-mono text-[11px] text-secondary">
                      {Math.round(progress)}%
                    </span>
                  )}
                  {isCompleted && (
                    <span className="font-mono text-[11px] text-primary">
                      COMPLETE
                    </span>
                  )}
                </div>
                <span
                  className={`font-sans text-[13px] block mb-2 ${
                    isActive ? "text-on-surface" : "text-secondary"
                  }`}
                >
                  {phase.label}
                </span>
                {/* Progress bar */}
                <div className="w-full h-1 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
