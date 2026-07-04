"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { SimulationMode, ChunkResult } from "@/types/audio";

interface AudioContextType {
  audioType: SimulationMode;
  setAudioType: (mode: SimulationMode) => void;

  simulationData: Blob | null;
  setSimulationData: (blob: Blob | null) => void;

  acousticDegradation: number;
  setAcousticDegradation: (val: number) => void;

  networkJitter: number;
  setNetworkJitter: (val: number) => void;

  noiseFloor: number;
  setNoiseFloor: (val: number) => void;

  packetLoss: number;
  setPacketLoss: (val: number) => void;

  wavBlob: Blob | null;
  setWavBlob: (blob: Blob | null) => void;

  wavUrl: string | null;
  setWavUrl: (url: string | null) => void;

  chunkResults: ChunkResult[];
  setChunkResults: (results: ChunkResult[]) => void;
  runningConfidence: number;
  setRunningConfidence: (val: number) => void;

  melData: number[][] | null;
  setMelData: (data: number[][] | null) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used within an AudioProvider");
  }
  return context;
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [audioType, setAudioType] = useState<SimulationMode>("synthetic");
  const [acousticDegradation, setAcousticDegradation] = useState(35);
  const [networkJitter, setNetworkJitter] = useState(15);
  const [noiseFloor, setNoiseFloor] = useState(60);
  const [packetLoss, setPacketLoss] = useState(5);
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [simulationData, setSimulationData] = useState<Blob | null>(null);

  const [chunkResults, setChunkResults] = useState<ChunkResult[]>([]);
  const [runningConfidence, setRunningConfidence] = useState(0);
  const [melData, setMelData] = useState<number[][] | null>(null);
  // Clean up URL on unmount of the Provider
  useEffect(() => {
    return () => {
      if (wavUrl) {
        URL.revokeObjectURL(wavUrl);
      }
    };
  }, [wavUrl]);

  return (
    <AudioContext.Provider
      value={{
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
        chunkResults,
        setChunkResults,
        runningConfidence,
        setRunningConfidence,
        melData,
        setMelData,
        simulationData,
        setSimulationData,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}