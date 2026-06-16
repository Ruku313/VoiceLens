import { useSession } from "next-auth/react";
import { supabase } from "@/lib/supabaseClient";
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import SystemTicker from "@/components/layout/SystemTicker";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { useAudioSimulation } from "@/hooks/useAudioSimulation";
import { SimulationMode } from "@/types/audio";
import { useAudio } from "@/context/AudioContext";

interface LiveStreamPageProps {
  onRecordingComplete?: (wavBlob: Blob) => void;
}

export default function LiveStreamPage({ onRecordingComplete }: LiveStreamPageProps) {
  const {
    audioType,
    setAudioType,
    acousticDegradation,
    setAcousticDegradation,
    networkJitter,
    setNetworkJitter,
    noiseFloor,
    setNoiseFloor,
    packetLoss,
    setPacketLoss,
    wavBlob,
    setWavBlob,
    wavUrl,
    setWavUrl,
  } = useAudio();

  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);



// 1. Grab the current user session from NextAuth
  const { data: session } = useSession();

  // 2. Define the Database Sync Handler
  const saveToDatabase = async () => {
    // If no one is logged in, exit the function silently
    if (!session?.user?.email) {
      console.log("No user logged in, skipping database sync.");
      return;
    }

    try {
      // Upsert: Updates the user if they exist, or inserts them if they are new
      const { data: userData, error: userError } = await supabase
        .from('users')
        .upsert({ 
          user_email: session.user.email,
          user_name: session.user.name || "Unknown User",
          is_active: true 
        }, { onConflict: 'user_email' })
        .select('user_id')
        .single();

      if (userError || !userData) throw userError;

      console.log("✅ Successfully synced user to Supabase! User ID:", userData.user_id);
      console.log("⏸️ ML Pipeline offline. Skipping audio_analyses insertion.");

    } catch (error) {
      console.error("❌ Failed to sync user to database:", error);
    }
  };





  // File upload state
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Set up Audio Simulation Hook
  // const {
  //   isSimulating,
  //   countdown: simulationCountdown,
  //   error: simulationError,
  //   startSyntheticSimulation,
  //   stopSyntheticSimulation,
  //   processRecordedAudio,
  //   stopSimulationTimer,
  // } = useAudioSimulation({
  //   onSimulationComplete: (blob) => {
  //     setWavBlob(blob);
  //     const url = URL.createObjectURL(blob);
  //     setWavUrl(url);
      
  //     console.log("Audio simulation complete. WAV blob generated:", blob);
  //     if (onRecordingComplete) {
  //       onRecordingComplete(blob);
  //     }
  //   },
  // });



// Set up Audio Simulation Hook
  const {
    isSimulating,
    countdown: simulationCountdown,
    error: simulationError,
    startSyntheticSimulation,
    stopSyntheticSimulation,
    processRecordedAudio,
    stopSimulationTimer,
  } = useAudioSimulation({
    onSimulationComplete: (blob) => {
      setWavBlob(blob);
      const url = URL.createObjectURL(blob);
      setWavUrl(url);
      
      console.log("Audio simulation complete. WAV blob generated:", blob);
      
      // TRIGGER THE DATABASE SYNC HERE
      saveToDatabase();
      
      if (onRecordingComplete) {
        onRecordingComplete(blob);
      }
    },
  });





  // Set up Audio Recorder Hook
  const {
    state: recorderState,
    countdown: recordCountdown,
    error: recorderError,
    startRecording,
    stopRecording,
    resetRecorder,
  } = useAudioRecorder({
    onRecordStop: (audioBuffer) => {
      processRecordedAudio(audioBuffer, audioType, {
        acousticDegradation,
        networkJitter,
        noiseFloor,
        packetLoss,
      });
    },
  });

  const isStreaming = recorderState === "recording" || isSimulating;
  const activeCountdown = audioType === "synthetic" ? simulationCountdown : recordCountdown;

  // ── File Upload Handler ────────────────────────────────────────────────────
  const processUploadedFile = async (file: File) => {
    const ACCEPTED = [
      "audio/wav", "audio/wave", "audio/x-wav",
      "audio/mp3", "audio/mpeg",
      "audio/ogg", "audio/webm",
      "audio/aac", "audio/flac", "audio/x-flac",
      "audio/mp4",
    ];

    if (!ACCEPTED.includes(file.type) && !file.name.match(/\.(wav|mp3|ogg|webm|aac|flac|m4a)$/i)) {
      setUploadError("Unsupported format. Please upload a WAV, MP3, OGG, FLAC, AAC or WebM file.");
      return;
    }

    setUploadError(null);
    setUploadedFileName(file.name);
    setIsProcessingUpload(true);

    // Clear previous output
    setWavBlob(null);
    if (wavUrl) { URL.revokeObjectURL(wavUrl); setWavUrl(null); }
    setIsPlaying(false);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const decoded = await audioCtx.decodeAudioData(arrayBuffer);
      await processRecordedAudio(decoded, "synthetic", {
        acousticDegradation,
        networkJitter,
        noiseFloor,
        packetLoss,
      });
    } catch (err: any) {
      console.error("Upload processing error:", err);
      setUploadError("Could not decode the audio file. Try a different format.");
    } finally {
      setIsProcessingUpload(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processUploadedFile(file);
    // reset so same file can be re-picked
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processUploadedFile(file);
  };

  const handleToggleStream = () => {
    if (isStreaming) {
      if (audioType === "synthetic") {
        stopSyntheticSimulation({
          acousticDegradation,
          networkJitter,
          noiseFloor,
          packetLoss,
        });
      } else {
        stopRecording();
      }
    } else {
      // Clear previous outputs
      setWavBlob(null);
      if (wavUrl) {
        URL.revokeObjectURL(wavUrl);
        setWavUrl(null);
      }
      setIsPlaying(false);
      resetRecorder();
      stopSimulationTimer();

      if (audioType === "synthetic") {
        startSyntheticSimulation({
          acousticDegradation,
          networkJitter,
          noiseFloor,
          packetLoss,
        });
      } else {
        startRecording();
      }
    }
  };

  // Playback Preview Player state management
  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, [wavUrl]);

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Navigation */}
      <Navbar />

      {/* Main Content */}
      <main
        className="flex-1 w-full"
        style={{
          paddingTop: "calc(72px + 32px)",
          paddingBottom: "calc(48px + 32px)",
        }}
      >
        <div className="max-w-[1440px] mx-auto px-10">
          <header className="mb-16">
            <h1 className="font-sans text-[64px] font-semibold leading-[1.1] tracking-[-0.02em] text-on-surface mb-2">
              Live Simulation Engine
            </h1>
            <p className="font-sans text-[16px] leading-[1.6] text-on-surface-variant max-w-2xl">
              Configure and stream controlled synthetic vs authentic audio samples to
              evaluate real-time detection telemetry.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Controls */}
            <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
              {/* Simulation Control Center */}
              <div className="glass-panel rounded-card p-[32px] ambient-glow">
                <h3 className="font-sans text-[24px] font-medium leading-[1.3] mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">hub</span>
                  Simulation Control Center
                </h3>
                <div className="space-y-4">
                  <label
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer hover:bg-surface-variant/20 transition-colors ${
                      audioType === "synthetic"
                        ? "border-primary/20 bg-surface-variant/10"
                        : "border-outline-variant/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="audio_type"
                      value="synthetic"
                      checked={audioType === "synthetic"}
                      onChange={() => {
                        if (!isStreaming) setAudioType("synthetic");
                      }}
                      disabled={isStreaming}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                    <div>
                      <div className="font-sans text-[16px] font-medium text-on-surface">
                        Synthetic Audio Stream
                      </div>
                      <div className="font-sans text-[14px] text-on-surface-variant mt-1">
                        AI-generated deepfake voice vector
                      </div>
                    </div>
                  </label>

                  {/* ── File Upload (Synthetic only) ── */}
                  {audioType === "synthetic" && (
                    <div className="mt-1">
                      {/* Hidden native file input */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={handleFileInputChange}
                      />

                      {/* Drop Zone */}
                      <div
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => !isStreaming && !isProcessingUpload && fileInputRef.current?.click()}
                        className={`relative flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed transition-all duration-200 select-none
                          ${ isDragging
                            ? "border-primary bg-primary/5 scale-[1.01]"
                            : "border-outline-variant/40 hover:border-primary/40 hover:bg-surface-variant/10"
                          }
                          ${ isStreaming || isProcessingUpload ? "opacity-50 cursor-not-allowed" : "cursor-pointer" }
                        `}
                      >
                        {isProcessingUpload ? (
                          <>
                            <span className="material-symbols-outlined text-[28px] text-primary animate-spin">progress_activity</span>
                            <span className="font-sans text-[13px] text-on-surface-variant">Converting to WAV…</span>
                          </>
                        ) : uploadedFileName ? (
                          <>
                            <span className="material-symbols-outlined text-[28px] text-primary">audio_file</span>
                            <span className="font-sans text-[13px] font-medium text-on-surface truncate max-w-full px-2 text-center">{uploadedFileName}</span>
                            <span className="font-sans text-[11px] text-on-surface-variant">Click to replace</span>
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[28px] text-on-surface-variant">upload_file</span>
                            <span className="font-sans text-[13px] font-medium text-on-surface">Upload Audio File</span>
                            <span className="font-sans text-[11px] text-on-surface-variant text-center">WAV · MP3 · OGG · FLAC · AAC<br/>Drag & drop or click to browse</span>
                          </>
                        )}
                      </div>

                      {/* Upload error */}
                      {uploadError && (
                        <p className="mt-2 font-sans text-[12px] text-error flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">error</span>
                          {uploadError}
                        </p>
                      )}
                    </div>
                  )}

                  <label
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer hover:bg-surface-variant/20 transition-colors ${
                      audioType === "biological"
                        ? "border-primary/20 bg-surface-variant/10"
                        : "border-outline-variant/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="audio_type"
                      value="biological"
                      checked={audioType === "biological"}
                      onChange={() => {
                        if (!isStreaming) setAudioType("biological");
                      }}
                      disabled={isStreaming}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                    <div>
                      <div className="font-sans text-[16px] font-medium text-on-surface">
                        Biological Audio Stream
                      </div>
                      <div className="font-sans text-[14px] text-on-surface-variant mt-1">
                        Authentic human baseline recording
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer hover:bg-surface-variant/20 transition-colors ${
                      audioType === "hybrid"
                        ? "border-primary/20 bg-surface-variant/10"
                        : "border-outline-variant/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="audio_type"
                      value="hybrid"
                      checked={audioType === "hybrid"}
                      onChange={() => {
                        if (!isStreaming) setAudioType("hybrid");
                      }}
                      disabled={isStreaming}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                    <div>
                      <div className="font-sans text-[16px] font-medium text-on-surface">
                        Hybrid Signal (Mixed)
                      </div>
                      <div className="font-sans text-[14px] text-on-surface-variant mt-1">
                        Composite synthetic/biological vector
                      </div>
                    </div>
                  </label>
                </div>

                <button
                  onClick={handleToggleStream}
                  disabled={audioType === "synthetic"}
                  className={`w-full mt-6 font-sans text-[14px] font-medium py-4 rounded-full transition-all duration-150 shadow-sm flex items-center justify-center gap-2 ${
                    audioType === "synthetic"
                      ? "bg-surface-container text-on-surface-variant border border-outline-variant/30 cursor-not-allowed opacity-50"
                      : isStreaming
                      ? "bg-primary text-on-primary hover:bg-primary/90 active:scale-95 cursor-pointer"
                      : "bg-error text-on-error hover:bg-error/90 active:scale-95 cursor-pointer"
                  }`}
                >
                  <span className="material-symbols-outlined">
                    {audioType === "synthetic"
                      ? "upload_file"
                      : isStreaming ? "stop"
                      : wavBlob ? "replay"
                      : "play_circle"}
                  </span>
                  {audioType === "synthetic"
                    ? "Use Upload Above"
                    : isStreaming
                    ? "Stop Stream Execution"
                    : wavBlob
                    ? "Restart Stream Execution"
                    : "Start Stream Execution"}
                </button>
              </div>

              {/* Real-time Configuration */}
              <div className="glass-panel rounded-card p-[32px] ambient-glow">
                <h3 className="font-sans text-[24px] font-medium leading-[1.3] mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">tune</span>
                  Real-time Configuration
                </h3>
                <div className="space-y-8">
                  <div>
                    <label className="block font-sans text-[12px] font-medium tracking-wider text-on-surface-variant uppercase mb-2">
                      Acoustic Degradation
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={acousticDegradation}
                      onChange={(e) => setAcousticDegradation(Number(e.target.value))}
                      className="w-full accent-primary text-primary"
                    />
                    <div className="flex justify-between font-sans text-[12px] font-medium tracking-wider text-on-surface-variant mt-1">
                      <span>0 dB</span>
                      <span className="font-mono text-primary">{Math.round((acousticDegradation / 100) * 48)} dB</span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-sans text-[12px] font-medium tracking-wider text-on-surface-variant uppercase mb-2">
                      Network Jitter Injection
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="800"
                      value={networkJitter}
                      onChange={(e) => setNetworkJitter(Number(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between font-sans text-[12px] font-medium tracking-wider text-on-surface-variant mt-1">
                      <span>0ms</span>
                      <span className="font-mono text-primary">{networkJitter}ms</span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-sans text-[12px] font-medium tracking-wider text-on-surface-variant uppercase mb-2">
                      Noise Floor Injection
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={noiseFloor}
                      onChange={(e) => setNoiseFloor(Number(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between font-sans text-[12px] font-medium tracking-wider text-on-surface-variant mt-1">
                      <span>Silent</span>
                      <span className="font-mono text-primary">{noiseFloor}%</span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-sans text-[12px] font-medium tracking-wider text-on-surface-variant uppercase mb-2">
                      Packet Loss Simulation
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="20"
                      value={packetLoss}
                      onChange={(e) => setPacketLoss(Number(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between font-sans text-[12px] font-medium tracking-wider text-on-surface-variant mt-1">
                      <span>Stable</span>
                      <span className="font-mono text-primary">{packetLoss}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Monitor & Handover */}
            <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
              {/* Execution Monitor */}
              <div className="glass-panel rounded-card p-[32px] ambient-glow relative overflow-hidden flex-1 flex flex-col min-h-[500px]">
                <div className="flex justify-between items-start mb-6 z-10">
                  <div>
                    <h3 className="font-sans text-[24px] font-medium leading-[1.3]">
                      Execution Monitor
                    </h3>
                    <p className="font-sans text-[14px] text-on-surface-variant">
                      {isStreaming
                        ? "Streaming Audio Vector..."
                        : recorderState === "processing"
                        ? "Processing & Degrading Audio..."
                        : wavBlob
                        ? "Simulation Generation Complete"
                        : "Live Simulation Stream Generation"}
                    </p>
                  </div>
                  <div className={`px-4 py-2 rounded-full font-sans text-[12px] font-medium tracking-wider uppercase flex items-center gap-2 border ${
                    isStreaming
                      ? "bg-error-container/30 text-error border-error/20"
                      : wavBlob
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-surface-variant/20 text-on-surface-variant border-outline-variant/20"
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${
                      isStreaming ? "bg-error animate-pulse" : wavBlob ? "bg-primary" : "bg-outline"
                    }`}></span>
                    {isStreaming
                      ? `Streaming: ${audioType} Profile`
                      : wavBlob
                      ? "Stream Captured"
                      : "Idle"}
                  </div>
                </div>

                {/* Error Banner */}
                {(recorderError || simulationError) && (
                  <div className="z-10 bg-error-container/30 text-error border border-error/20 p-4 rounded-xl font-sans text-[14px] mb-6 flex items-start gap-3">
                    <span className="material-symbols-outlined shrink-0 mt-0.5">error</span>
                    <div>
                      <div className="font-semibold">Microphone / Audio Error</div>
                      <div className="mt-1 text-on-error-container/80">{recorderError || simulationError}</div>
                    </div>
                  </div>
                )}

                {/* Floating Countdown Badge */}
                {isStreaming && (
                  <div className="absolute top-24 right-8 z-10 font-mono text-[24px] font-bold text-on-surface bg-surface-container/80 backdrop-blur px-4 py-2 rounded-full border border-outline-variant/30 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px] animate-spin text-primary">progress_activity</span>
                    00:{activeCountdown < 10 ? `0${activeCountdown}` : activeCountdown}
                  </div>
                )}

                {/* Visualizer Area */}
                <div className="flex-1 relative w-full flex items-center justify-center opacity-80 z-10 h-full min-h-[300px]">
                  {/* Voice Recording Animation */}
                  <div className="flex items-center justify-center gap-2 md:gap-3 h-24 md:h-32">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
                      <div
                        key={i}
                        className="w-2 md:w-3 rounded-full transition-all duration-300"
                        style={{
                          backgroundColor:
                            audioType === "synthetic"
                              ? "var(--color-error)"
                              : audioType === "biological"
                              ? "var(--color-primary)"
                              : "var(--color-secondary)",
                          animation: isStreaming
                            ? `voice-bar ${0.6 + (i % 4) * 0.15}s ease-in-out infinite alternate`
                            : "none",
                          animationDelay: `${(i % 5) * 0.1}s`,
                          height: isStreaming ? "100%" : "15%",
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Audio Output Player */}
                {wavUrl && (
                  <audio ref={audioRef} src={wavUrl} className="hidden" />
                )}

                {wavBlob && wavUrl && (
                  <div className="mt-auto z-10 bg-surface-container/60 backdrop-blur rounded-2xl p-6 border border-outline-variant/40 animate-fade-in flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={handlePlayPause}
                        className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary/90 active:scale-95 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[24px]">
                          {isPlaying ? "pause" : "play_arrow"}
                        </span>
                      </button>
                      <div>
                        <div className="font-sans text-[15px] font-semibold text-on-surface">
                          Processed Stream Output
                        </div>
                        <div className="font-mono text-[12px] text-on-surface-variant flex items-center gap-3 mt-1">
                          <span>16 kHz, Mono, 16-bit WAV</span>
                          <span>•</span>
                          <span>{(wavBlob.size / 1024).toFixed(1)} KB</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-3 w-full md:w-auto">
                      <a
                        href={wavUrl}
                        download={`voicelens_${audioType}_simulation.wav`}
                        className="flex-1 md:flex-none bg-surface-container hover:bg-surface-container-high text-primary px-6 py-3 rounded-full font-sans text-[13px] font-medium transition-all duration-150 active:scale-95 border border-outline-variant/30 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">download</span>
                        DOWNLOAD WAV
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Target Handover */}
              <div className="glass-panel rounded-card p-[32px] ambient-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="max-w-md">
                  <h4 className="font-sans text-[24px] font-medium leading-[1.3] mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">
                      arrow_forward_ios
                    </span>
                    Target Handover
                  </h4>
                  <p className="font-sans text-[14px] text-on-surface-variant">
                    Results from this simulation session are continuously piped to the
                    Forensics engine for deep pattern analysis and confidence scoring.
                  </p>
                </div>
                <Link
                  href="/"
                  className="bg-primary text-on-primary font-sans text-[14px] font-medium py-4 px-8 rounded-full hover:bg-primary/90 active:scale-95 transition-all duration-150 shadow-sm flex items-center justify-center gap-2 shrink-0"
                >
                  Return to Dashboard
                  <span className="material-symbols-outlined">open_in_new</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* System audit ticker */}
      <SystemTicker />

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes voice-bar {
          0% {
            transform: scaleY(0.2);
          }
          100% {
            transform: scaleY(1);
          }
        }
      ` }} />
    </div>
  );
}
