"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import ConfidenceGauge from "./ConfidenceGauge";
import TimelineTracker from "./TimelineTracker";

interface WorkspaceProps {
  callId: string;
  onVerdictReady?: (isSynthetic: boolean, confidence: number) => void;
  onAlertTriggered?: (active: boolean) => void;
}

const phaseDurations = [10, 15, 8];//changed

export default function Workspace({ callId, onVerdictReady, onAlertTriggered }: WorkspaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [confidence, setConfidence] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [statusText, setStatusText] = useState("Initializing acoustic capture...");

  // const phaseDurations = [10, 15, 8]; // seconds for each phase

  // Audio visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const barCount = 64;
    const heights = new Float32Array(barCount);
    const targets = new Float32Array(barCount);

    const drawFrame = () => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);

      const barWidth = width / barCount;
      const gap = 2;

      for (let i = 0; i < barCount; i++) {
        // Generate wave-like targets
        targets[i] =
          Math.sin(Date.now() * 0.003 + i * 0.3) * 0.3 +
          Math.sin(Date.now() * 0.005 + i * 0.15) * 0.2 +
          Math.random() * 0.15 +
          0.1;

        // Smooth interpolation
        heights[i] += (targets[i] - heights[i]) * 0.08;

        const barHeight = heights[i] * height * 0.85;
        const x = i * barWidth + gap / 2;
        const y = (height - barHeight) / 2;

        // Color based on intensity and theme
        const intensity = heights[i];
        const isDark = document.documentElement.classList.contains("dark");
        const r = isDark ? Math.floor(200 + intensity * 30) : Math.floor(28 + intensity * 10);
        const g = isDark ? Math.floor(198 + intensity * 25) : Math.floor(27 + intensity * 5);
        const b = isDark ? Math.floor(197 + intensity * 25) : Math.floor(27 + intensity * 5);
        const alpha = 0.5 + intensity * 0.5;

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth - gap, barHeight, 2);
        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(drawFrame);
    };

    drawFrame();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  // Phase progression timer
  // useEffect(() => {
  //   if (!isAnalyzing) return;

  //   const interval = setInterval(() => {
  //     setPhaseElapsed((prev) => {
  //       const nextElapsed = prev + 1;
  //       if (nextElapsed >= phaseDurations[currentPhase]) {
  //         // Move to next phase
  //         if (currentPhase < 2) {
  //           setCurrentPhase((p) => p + 1);
  //           return 0;
  //         } else {
  //           // Analysis complete
  //           setIsAnalyzing(false);
  //           const finalConfidence = Math.floor(Math.random() * 40) + 55; // 55-94%
  //           setConfidence(finalConfidence);
  //           const isSynthetic = finalConfidence > 60;
  //           if (isSynthetic && onAlertTriggered) onAlertTriggered(true);
  //           if (onVerdictReady) onVerdictReady(isSynthetic, finalConfidence);
  //           return prev;
  //         }
  //       }
  //       return nextElapsed;
  //     });
  //   }, 1000);

  //   return () => clearInterval(interval);
  // }, [isAnalyzing, currentPhase, onVerdictReady, onAlertTriggered]);


// 1. Pure time-keeper: Only increments elapsed time
  useEffect(() => {
    if (!isAnalyzing) return;

    const interval = setInterval(() => {
      setPhaseElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // 2. Side-effect handler: Watches time and triggers alerts safely
  useEffect(() => {
    if (!isAnalyzing) return;

    if (phaseElapsed >= phaseDurations[currentPhase]) {
      if (currentPhase < 2) {
        // Move to next phase
        setCurrentPhase((p) => p + 1);
        setPhaseElapsed(0);
      } else {
        // Analysis complete
        setIsAnalyzing(false);
        const finalConfidence = Math.floor(Math.random() * 40) + 55; // 55-94%
        setConfidence(finalConfidence);
        const isSynthetic = finalConfidence > 60;
        
        if (isSynthetic && onAlertTriggered) onAlertTriggered(true);
        if (onVerdictReady) onVerdictReady(isSynthetic, finalConfidence);
      }
    }
  }, [phaseElapsed, currentPhase, isAnalyzing, onAlertTriggered, onVerdictReady]);



  // Confidence ramp during analysis
  useEffect(() => {
    if (!isAnalyzing) return;
    const totalElapsed = phaseDurations.slice(0, currentPhase).reduce((a, b) => a + b, 0) + phaseElapsed;
    const totalDuration = phaseDurations.reduce((a, b) => a + b, 0);
    const progress = totalElapsed / totalDuration;
    setConfidence(Math.floor(progress * 50 + Math.random() * 10));
  }, [currentPhase, phaseElapsed, isAnalyzing]);

  // Status text updates
  useEffect(() => {
    const messages = [
      ["Capturing acoustic signature...", "Analyzing noise floor spectrum...", "Isolating vocal formants..."],
      ["Running neural inference...", "Comparing artifact patterns...", "Deep spectral analysis in progress..."],
      ["Aggregating confidence vectors...", "Finalizing threat assessment...", "Compiling forensic report..."],
    ];
    if (isAnalyzing && currentPhase < 3) {
      const phaseMessages = messages[currentPhase];
      const msgIndex = Math.min(Math.floor(phaseElapsed / 4), phaseMessages.length - 1);
      setStatusText(phaseMessages[msgIndex]);
    } else {
      setStatusText("Analysis complete. Verdict ready.");
    }
  }, [currentPhase, phaseElapsed, isAnalyzing]);

  // Reset handler
  const handleRestart = useCallback(() => {
    setCurrentPhase(0);
    setPhaseElapsed(0);
    setConfidence(0);
    setIsAnalyzing(true);
    setStatusText("Initializing acoustic capture...");
    if (onAlertTriggered) onAlertTriggered(false);
  }, [onAlertTriggered]);

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="font-sans text-[24px] font-medium leading-[1.3] text-primary">
            Investigation Workspace
          </h2>
          <p className="font-sans text-[13px] text-secondary mt-0.5">
            Active stream: <span className="font-mono text-on-surface">{callId}</span>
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
            <span className={`w-2 h-2 rounded-full ${isAnalyzing ? "bg-primary animate-pulse" : "bg-outline-variant"}`} />
            <span className="font-mono text-[12px] text-secondary">
              {isAnalyzing ? "ACTIVE" : "IDLE"}
            </span>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          className="w-full h-[140px] rounded-lg"
          style={{ imageRendering: "auto" }}
        />
        <p className="font-mono text-[12px] text-secondary mt-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-[14px]">terminal</span>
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
          <ConfidenceGauge value={confidence} />
        </div>
      </div>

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
