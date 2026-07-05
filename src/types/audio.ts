// export type SimulationMode = "biological" | "hybrid" | "synthetic";

// export interface SimulationParams {
//   acousticDegradation: number; // 0 - 100
//   networkJitter: number;       // 0 - 800 (ms)
//   noiseFloor: number;          // 0 - 100
//   packetLoss: number;          // 0 - 20 (%)
// }

// export type RecorderState = "idle" | "recording" | "processing" | "completed" | "error";


export type SimulationMode = "biological" | "hybrid" | "synthetic";

export interface SimulationParams {
  acousticDegradation: number; // 0 - 100
  networkJitter: number;       // 0 - 800 (ms)
  noiseFloor: number;          // 0 - 100
  packetLoss: number;          // 0 - 20 (%)
}

export type RecorderState = "idle" | "recording" | "processing" | "completed" | "error";

export interface ChunkResult {
  chunkIndex: number;     // 0-based
  confidence: number;     // 0-100, synthetic probability from Python model
  isSynthetic: boolean;
  flags: string[];        // e.g. ["Vocoder Artifacts", "Spectral Flatness"]
  processedAt: number;    // timestamp ms
}
