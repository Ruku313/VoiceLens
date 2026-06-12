export type SimulationMode = "biological" | "hybrid" | "synthetic";

export interface SimulationParams {
  acousticDegradation: number; // 0 - 100
  networkJitter: number;       // 0 - 800 (ms)
  noiseFloor: number;          // 0 - 100
  packetLoss: number;          // 0 - 20 (%)
}

export type RecorderState = "idle" | "recording" | "processing" | "completed" | "error";
