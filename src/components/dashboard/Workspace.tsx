"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useAudio } from "@/context/AudioContext";
import { ChunkResult } from "@/types/audio";
import ConfidenceGauge from "./ConfidenceGauge";
import TimelineTracker from "./TimelineTracker";
import Spectogram from "./Spectogram";
interface WorkspaceProps {
  callId: string;
  onVerdictReady?: (isSynthetic: boolean, confidence: number) => void;
  onAlertTriggered?: (active: boolean) => void;
}

const phaseDurations = [10, 15, 8];

export default function Workspace({
  callId,
  onVerdictReady,
  onAlertTriggered,
}: WorkspaceProps) {
  const [currentPhase, setCurrentPhase] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [confidence, setConfidence] = useState(0);
  // Only analyzing when there is real live data incoming
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // Track whether verdict has already been emitted for current session
  const verdictEmittedRef = useRef(false);

  const {
    chunkResults,
    runningConfidence,
    setChunkResults,
    setRunningConfidence,
    melData,
    setMelData,
  } = useAudio();

  const hasLiveData = chunkResults.length > 0;
  useEffect(() => {
    if (!hasLiveData) return;

    const len = chunkResults.length;
    if (len === 1) {
      setCurrentPhase(0);
      setPhaseElapsed(5);
      setConfidence(runningConfidence);
      setIsAnalyzing(true);
      verdictEmittedRef.current = false;
    } else if (len === 2) {
      setCurrentPhase(1);
      setPhaseElapsed(0);
      setConfidence(runningConfidence);
      setIsAnalyzing(true);
    } else if (len === 3) {
      setCurrentPhase(1);
      setPhaseElapsed(7);
      setConfidence(runningConfidence);
      setIsAnalyzing(true);
    } else if (len === 4) {
      setCurrentPhase(2);
      setPhaseElapsed(0);
      setConfidence(runningConfidence);
      setIsAnalyzing(true);
    } else if (len >= 5) {
      setCurrentPhase(2);
      setPhaseElapsed(8);
      setConfidence(runningConfidence);
      setIsAnalyzing(false);

      if (!verdictEmittedRef.current) {
        verdictEmittedRef.current = true;
        // Use majority vote from actual chunk results — not a threshold bias
        const syntheticCount = chunkResults.filter((r) => r.isSynthetic).length;
        const isSynthetic = syntheticCount > chunkResults.length / 2;
        if (isSynthetic && onAlertTriggered) onAlertTriggered(true);
        if (onVerdictReady) onVerdictReady(isSynthetic, runningConfidence);
      }
    }
  }, [
    hasLiveData,
    chunkResults,
    runningConfidence,
    onAlertTriggered,
    onVerdictReady,
  ]);

  // Derive status text based on current phase and elapsed time
  const messages = [
    [
      "Capturing acoustic signature...",
      "Analyzing noise floor spectrum...",
      "Isolating vocal formants...",
    ],
    [
      "Running neural inference...",
      "Comparing artifact patterns...",
      "Deep spectral analysis in progress...",
    ],
    [
      "Aggregating confidence vectors...",
      "Finalizing threat assessment...",
      "Compiling forensic report...",
    ],
  ];

  let statusText = hasLiveData
    ? "Analysis complete. Verdict ready."
    : "Awaiting live session data from the Simulation Engine.";
  if (isAnalyzing && hasLiveData) {
    if (currentPhase === 0 && phaseElapsed <= 5) {
      statusText = "Initializing acoustic capture...";
    } else if (currentPhase < 3) {
      const phaseMessages = messages[currentPhase];
      const msgIndex = Math.min(
        Math.floor(phaseElapsed / 4),
        phaseMessages.length - 1,
      );
      statusText = phaseMessages[msgIndex];
    }
  }

  // Reset handler
  const handleRestart = useCallback(() => {
    setCurrentPhase(0);
    setPhaseElapsed(0);
    setConfidence(0);
    setIsAnalyzing(false);
    setChunkResults([]);
    setRunningConfidence(0);
    verdictEmittedRef.current = false;
    if (onAlertTriggered) onAlertTriggered(false);
  }, [onAlertTriggered, setChunkResults, setRunningConfidence]);

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="font-sans text-[24px] font-medium leading-[1.3] text-primary">
            Investigation Workspace
          </h2>
          <p className="font-sans text-[13px] text-secondary mt-0.5">
            Active stream:{" "}
            <span className="font-mono text-on-surface">{callId}</span>
          </p>
        </div>
        <button
          onClick={handleRestart}
          className="flex items-center gap-2 bg-surface-container hover:bg-surface-container-high text-primary px-5 py-2.5 rounded-full font-sans text-[13px] font-medium transition-all duration-150 active:scale-95 border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          NEW SCAN
        </button>
      </div>

      {/* Audio visualizer */}
      <div className="glass-panel rounded-card p-6 ambient-glow">
        <div className="flex justify-between items-center mb-4">
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary uppercase">
            Live Audio Stream
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${isAnalyzing ? "bg-primary animate-pulse" : "bg-outline-variant"}`}
            />
            <span className="font-mono text-[12px] text-secondary">
              {isAnalyzing ? "ACTIVE" : "IDLE"}
            </span>
          </div>
        </div>
        <Spectogram data={melData} />
        <p className="font-mono text-[12px] text-secondary mt-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-[14px]">
            terminal
          </span>
          {statusText}
        </p>
      </div>

      {/* Analysis grid: Timeline + Confidence */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
        {/* Timeline */}
        <div className="glass-panel rounded-card p-6 ambient-glow">
          <TimelineTracker currentPhase={currentPhase} elapsed={phaseElapsed} />
        </div>

        {/* Confidence gauge */}
        <div className="glass-panel rounded-card p-6 ambient-glow flex flex-col items-center justify-center">
          <ConfidenceGauge value={confidence} label="SYNTHETIC RISK" />
        </div>
      </div>

      {/* Chunk history bar (renders if we have captured data) */}
      {chunkResults.length > 0 ? (
        <ChunkHistoryBar chunkResults={chunkResults} />
      ) : (
        <div className="glass-panel rounded-card p-6 ambient-glow flex flex-col items-center justify-center min-h-/[120px] text-center border-2 border-dashed border-outline-variant/20">
          <span className="material-symbols-outlined text-secondary text-[32px] mb-2 animate-pulse">
            history
          </span>
          <p className="font-sans text-[13px] text-secondary">
            No live simulation telemetry captured yet. Run a session in the{" "}
            <Link
              href="/live"
              className="text-primary hover:underline font-semibold"
            >
              Live Simulation Engine
            </Link>{" "}
            to stream real-time detection data.
          </p>
        </div>
      )}

      {/* Forensic metadata */}
      <div className="glass-panel rounded-card p-6 ambient-glow">
        <h3 className="font-sans text-[12px] font-medium tracking-wider text-secondary uppercase mb-4">
          Forensic Metadata
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "SAMPLE RATE", value: "48kHz" },
            { label: "BIT DEPTH", value: "24-bit" },
            { label: "CODEC", value: "Opus/WebRTC" },
            { label: "ENCLAVE NODE", value: "Node 7" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-1">
              <span className="font-sans text-[11px] font-medium tracking-wider text-secondary">
                {item.label}
              </span>
              <span className="font-mono text-[14px] text-on-surface">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChunkHistoryBar({ chunkResults }: { chunkResults: ChunkResult[] }) {
  // Directional synthetic risk per chunk: if synthetic → confidence, else → 100 - confidence
  const risks = chunkResults.map((r) =>
    r.isSynthetic ? r.confidence : 100 - r.confidence,
  );
  const avgRisk =
    risks.length > 0
      ? Math.round(risks.reduce((s, v) => s + v, 0) / risks.length)
      : 0;

  return (
    <div className="glass-panel rounded-card p-6 ambient-glow">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-sans text-[12px] font-medium tracking-wider text-secondary uppercase">
          Chunk Analysis History
        </h3>
        <span className="font-mono text-[12px] text-secondary">
          {chunkResults.length} {chunkResults.length === 1 ? "chunk" : "chunks"}{" "}
          processed
        </span>
      </div>

      <div className="space-y-4">
        {chunkResults.map((chunk, idx) => {
          const risk = risks[idx];
          const filledBars = Math.round(risk / 10);
          const emptyBars = 10 - filledBars;
          const barStr = "█".repeat(filledBars) + "░".repeat(emptyBars);

          return (
            <div
              key={chunk.chunkIndex}
              className="grid grid-cols-12 gap-4 items-center font-mono text-[13px]"
            >
              <div className="col-span-3 text-secondary">
                {chunk.chunkIndex * 3}s – {(chunk.chunkIndex + 1) * 3}s
              </div>
              <div
                className={`col-span-4 tracking-widest font-bold ${chunk.isSynthetic ? "text-error" : "text-primary"}`}
              >
                {barStr}
              </div>
              <div className="col-span-2 text-right font-semibold text-on-surface">
                {risk}%
              </div>
              <div className="col-span-3 text-right">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${chunk.isSynthetic ? "bg-error-container/20 text-error border-error/10" : "bg-primary-container/20 text-primary border-primary/10"}`}
                >
                  {chunk.isSynthetic ? "SYNTHETIC" : "BIOLOGICAL"}
                </span>
              </div>
            </div>
          );
        })}

        {chunkResults.length > 0 && (
          <>
            <div className="border-t border-outline-variant/30 my-4" />
            <div className="grid grid-cols-12 gap-4 items-center font-mono text-[13px] font-bold">
              <div className="col-span-3 text-on-surface">RISK AVG</div>
              <div
                className={`col-span-4 tracking-widest ${avgRisk > 50 ? "text-error" : "text-primary"}`}
              >
                {"█".repeat(Math.round(avgRisk / 10)) +
                  "░".repeat(10 - Math.round(avgRisk / 10))}
              </div>
              <div className="col-span-2 text-right text-on-surface">
                {avgRisk}%
              </div>
              <div className="col-span-3 text-right">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${avgRisk > 50 ? "bg-error text-on-error" : "bg-primary text-on-primary"}`}
                >
                  {avgRisk > 50 ? "HIGH RISK" : "CLEAN"}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
