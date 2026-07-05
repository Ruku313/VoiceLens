"use client";
import { useState, useCallback } from "react";
import Navbar from "@/components/layout/Navbar";
import SystemTicker from "@/components/layout/SystemTicker";
import StreamSidebar from "@/components/dashboard/StreamSidebar";
import Workspace from "@/components/dashboard/Workspace";
import AlertBanner from "@/components/shared/AlertBanner";
import VerdictModal from "@/components/shared/VerdictModal";

export default function Home() {
  const [alertActive, setAlertActive] = useState(false);
  const [verdictActive, setVerdictActive] = useState(false);
  const [verdictSynthetic, setVerdictSynthetic] = useState(false);
  const [verdictConfidence, setVerdictConfidence] = useState(0);

  const handleVerdictReady = useCallback(
    (isSynthetic: boolean, confidence: number) => {
      setVerdictSynthetic(isSynthetic);
      setVerdictConfidence(confidence);
      setTimeout(() => setVerdictActive(true), 800);
    },
    [],
  );

  const handleAlertTriggered = useCallback((active: boolean) => {
    setAlertActive(active);
  }, []);

  const handleDismissVerdict = useCallback(() => {
    setVerdictActive(false);
  }, []);

  const handleVerdictAction = useCallback(() => {
    setVerdictActive(false);
    setAlertActive(false);
  }, []);

  const handleTerminateStream = useCallback(() => {
    setAlertActive(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Navigation */}
      <Navbar />

      {/* Alert banner */}
      <AlertBanner active={alertActive} onTerminate={handleTerminateStream} />

      {/* Main content */}
      <main
        className="flex flex-1 w-full max-w-/[1440px] mx-auto gap-6 px-10"
        style={{
          paddingTop: "calc(72px + 32px)",
          paddingBottom: "calc(48px + 32px)",
        }}
      >
        {/* Left sidebar – Stream list */}
        <aside className="w-[320px] /flex-shrink-0 hidden lg:block">
          <StreamSidebar
            activeCallId="#AX-402"
            activeStatus="Analyzing"
            activeElapsed="01:23"
          />
        </aside>

        {/* Right workspace */}
        <section className="flex-1 min-w-0">
          <Workspace
            callId="#AX-402"
            onVerdictReady={handleVerdictReady}
            onAlertTriggered={handleAlertTriggered}
          />
        </section>
      </main>

      {/* System audit ticker */}
      <SystemTicker />

      {/* Verdict modal */}
      <VerdictModal
        active={verdictActive}
        isSynthetic={verdictSynthetic}
        confidence={verdictConfidence}
        onDismiss={handleDismissVerdict}
        onAction={handleVerdictAction}
      />
    </div>
  );
}
