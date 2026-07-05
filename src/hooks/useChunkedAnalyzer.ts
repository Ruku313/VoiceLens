import { useState, useCallback } from "react";
import { SimulationMode, ChunkResult } from "@/types/audio";
import { useAudio } from "@/context/AudioContext";
const MODEL_URL = process.env.NEXT_PUBLIC_MODEL_URL ?? "http://localhost:8000";

export function useChunkedAnalyzer() {
  const { melData, setMelData } = useAudio();
  const [chunkResults, setChunkResults] = useState<ChunkResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Directional synthetic-risk score:
  //   - If chunk is synthetic  → risk contribution = confidence   (model is X% sure it's AI)
  //   - If chunk is biological → risk contribution = 100 - confidence (model is X% sure it's human → low risk)
  const runningConfidence =
    chunkResults.length > 0
      ? Math.round(
        chunkResults.reduce(
          (s, r) => s + (r.isSynthetic ? r.confidence : 100 - r.confidence),
          0,
        ) / chunkResults.length,
      )
      : 0;

  const analyzeChunk = useCallback(
    async (wavBlob: Blob, chunkIndex: number, mode: SimulationMode) => {
      setIsAnalyzing(true);
      try {
        const formData = new FormData();
        // The backend server.py expects 'file' as the parameter name
        formData.append("file", wavBlob, `chunk_${chunkIndex}.wav`);

        const res = await fetch(`${MODEL_URL}/predict`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          throw new Error(`Model returned ${res.status}`);
        }

        const data = await res.json();
        console.log("Backend response:", data);
        if (data.mel_data) {
          setMelData(data.mel_data);
          console.log("Received mel data:", data.mel_data);
        }
        // Expected response format from server.py: { prediction: "AI" | "Human", confidence: number }
        // Determine flags based on prediction / confidence
        // const flags: string[] = [];
        // if (data.prediction === "AI") {
        //   if (data.confidence > 80) {
        //     flags.push("High Vocoder Artifacts");
        //   } else {
        //     flags.push("Spectral Flatness Alert");
        //   }
        //   flags.push("Phase Discontinuity");
        // } else {
        //   if (data.confidence < 20) {
        //     flags.push("Natural Formant Flow");
        //   }
        // }

        // const result: ChunkResult = {
        //   chunkIndex,
        //   confidence: data.confidence,
        //   isSynthetic: data.prediction === "AI",
        //   flags,
        //   processedAt: Date.now(),
        // };
//change -->
        // // Make absolutely sure we always have a number, even if the backend keys don't match perfectly
        // const safeConfidence = Number(data.confidence) || Number(data.score) || 0;
        // const safePrediction = data.prediction || data.label || "Human";

        // const flags: string[] = [];
        // if (safePrediction === "AI") {
        //   if (safeConfidence > 80) {
        //     flags.push("High Vocoder Artifacts");
        //   } else {
        //     flags.push("Spectral Flatness Alert");
        //   }
        //   flags.push("Phase Discontinuity");
        // } else {
        //   if (safeConfidence < 20) {
        //     flags.push("Natural Formant Flow");
        //   }
        // }

        // const result: ChunkResult = {
        //   chunkIndex,
        //   confidence: safeConfidence, // Now guaranteed to be a number
        //   isSynthetic: safePrediction === "AI",
        //   flags,
        //   processedAt: Date.now(),
        // };

        //change2 -->

        // change -->
        // 1. Grab the raw number safely
        const rawConfidence = Number(data.result?.confidence) || 0;
        
        // FIX: If the backend sends a decimal (like 0.99), multiply by 100 to make it a percentage (99).
        // If it already sends whole numbers (like 95), leave it alone.
        const safeConfidence = rawConfidence <= 1 ? Math.round(rawConfidence * 100) : Math.round(rawConfidence);

        // FIX: Standardize the text label to uppercase so 'ai', 'AI', or 'fake' all work perfectly
        const rawPrediction = String(data.result?.prediction || "Human").toUpperCase();
        const isSyntheticFlag = rawPrediction === "AI" || rawPrediction === "FAKE" || rawPrediction === "SYNTHETIC";

        const flags: string[] = [];
        if (isSyntheticFlag) {
          if (safeConfidence > 80) {
            flags.push("High Vocoder Artifacts");
          } else {
            flags.push("Spectral Flatness Alert");
          }
          flags.push("Phase Discontinuity");
        } else {
          // Changed from < 20 to > 80, because high confidence in a "Human" classification 
          // means it has natural formant flow!
          if (safeConfidence > 80) {
            flags.push("Natural Formant Flow");
          }
        }

        const result: ChunkResult = {
          chunkIndex,
          confidence: safeConfidence, // Now guaranteed to be a solid percentage integer!
          isSynthetic: isSyntheticFlag, // Now guaranteed to properly catch the AI flags!
          flags,
          processedAt: Date.now(),
        };

        setChunkResults((prev) => {
          // Prevent duplicate chunk index entries
          const filtered = prev.filter((r) => r.chunkIndex !== chunkIndex);
          return [...filtered, result].sort(
            (a, b) => a.chunkIndex - b.chunkIndex,
          );
        });

        return result;
      } catch (err) {
        console.error("[useChunkedAnalyzer] Model request failed:", err);
        // Fallback response so frontend doesn't break
        const fallbackResult: ChunkResult = {
          chunkIndex,
          confidence: mode === "synthetic" ? 85 : mode === "hybrid" ? 45 : 5,
          isSynthetic:
            mode === "synthetic" || (mode === "hybrid" && Math.random() > 0.5),
          flags:
            mode === "synthetic" ? ["Fallback Mock: Vocoder Artifacts"] : [],
          processedAt: Date.now(),
        };
        setChunkResults((prev) => {
          const filtered = prev.filter((r) => r.chunkIndex !== chunkIndex);
          return [...filtered, fallbackResult].sort(
            (a, b) => a.chunkIndex - b.chunkIndex,
          );
        });
        return fallbackResult;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setChunkResults([]);
    setIsAnalyzing(false);
  }, []);

  return {
    melData,
    setMelData,
    chunkResults,
    runningConfidence,
    isAnalyzing,
    analyzeChunk,
    reset,
  };
}
