import { useState, useEffect, useRef, useCallback } from "react";
import { SimulationMode, SimulationParams } from "@/types/audio";
import { encodeWAV } from "@/utils/wav";
import { useAudio } from "@/context/AudioContext"; // Adjust path as needed
// Helper DSP functions
function applyJitter(input: Float32Array, jitterMs: number, sampleRate: number): Float32Array {
  const output = new Float32Array(input.length);
  const maxDelay = (jitterMs / 1000) * sampleRate;
  
  let currentDelay = 0;
  let targetDelay = 0;
  let stepsToTarget = 0;
  
  for (let i = 0; i < input.length; i++) {
    if (stepsToTarget <= 0) {
      targetDelay = Math.random() * maxDelay;
      stepsToTarget = Math.max(1, Math.floor((0.05 + Math.random() * 0.15) * sampleRate));
    }
    
    const delayIncrement = (targetDelay - currentDelay) / stepsToTarget;
    currentDelay += delayIncrement;
    stepsToTarget--;
    
    const readIdx = i - currentDelay;
    if (readIdx >= 0 && readIdx < input.length) {
      const idxInteger = Math.floor(readIdx);
      const fraction = readIdx - idxInteger;
      const left = input[idxInteger];
      const right = idxInteger + 1 < input.length ? input[idxInteger + 1] : left;
      output[i] = left + fraction * (right - left);
    } else {
      output[i] = 0;
    }
  }
  return output;
}

function applyNoise(input: Float32Array, noiseValue: number): Float32Array {
  const output = new Float32Array(input.length);
  const amplitude = (noiseValue / 100) * 0.08;
  for (let i = 0; i < input.length; i++) {
    const noise = (Math.random() * 2 - 1) * amplitude;
    const val = input[i] + noise;
    output[i] = Math.max(-1, Math.min(1, val));
  }
  return output;
}

function applyPacketLoss(input: Float32Array, lossPercent: number, sampleRate: number): Float32Array {
  const output = new Float32Array(input);
  const blockSizeMs = 30; // 30ms packets
  const blockSize = Math.floor((blockSizeMs / 1000) * sampleRate);
  const p = lossPercent / 100;
  
  for (let i = 0; i < input.length; i += blockSize) {
    if (Math.random() < p) {
      const end = Math.min(i + blockSize, input.length);
      for (let j = i; j < end; j++) {
        output[j] = 0;
      }
    }
  }
  return output;
}

interface UseAudioSimulationProps {
  onSimulationComplete?: (wavBlob: Blob) => void;
  onChunkReady?: (wavBlob: Blob, chunkIndex: number) => void;
}

export function useAudioSimulation({ onSimulationComplete, onChunkReady }: UseAudioSimulationProps = {}) {
  const { setSimulationData, setChunkResults } = useAudio();
  const [isSimulating, setIsSimulating] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const syntheticBufferRef = useRef<AudioBuffer | null>(null);

  // Stop simulation timer
  const stopSimulationTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsSimulating(false);
  }, []);

  // DSP Pipeline runner
  const processPipeline = useCallback(async (
    inputBuffer: AudioBuffer,
    mode: SimulationMode,
    params: SimulationParams
  ): Promise<Blob> => {
    const targetSampleRate = 16000;
    const duration = inputBuffer.duration;
    const numSamples = Math.round(duration * targetSampleRate);

    // If Biological, no processing, just convert to mono 16kHz WAV
    if (mode === "biological") {
      const offlineCtx = new OfflineAudioContext(1, numSamples, targetSampleRate);
      const source = offlineCtx.createBufferSource();
      source.buffer = inputBuffer;
      source.connect(offlineCtx.destination);
      source.start(0);

      const renderedBuffer = await offlineCtx.startRendering();
      const monoSamples = renderedBuffer.getChannelData(0);
      return encodeWAV(monoSamples, targetSampleRate);
    }

    // Hybrid or Synthetic - apply full degradation pipeline
    const offlineCtx = new OfflineAudioContext(1, numSamples, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = inputBuffer;

    let lastNode: AudioNode = source;

    // 1. Acoustic Degradation via highpass and lowpass filters
    if (params.acousticDegradation > 0) {
      const lpFilter = offlineCtx.createBiquadFilter();
      lpFilter.type = "lowpass";
      // 100 -> 800Hz, 0 -> 20000Hz (linear mapping)
      const lpFreq = 20000 - (params.acousticDegradation / 100) * 19200;
      lpFilter.frequency.setValueAtTime(Math.min(lpFreq,8000), 0);

      const hpFilter = offlineCtx.createBiquadFilter();
      hpFilter.type = "highpass";
      // 100 -> 400Hz, 0 -> 20Hz
      const hpFreq = 20 + (params.acousticDegradation / 100) * 380;
      hpFilter.frequency.setValueAtTime(hpFreq, 0);

      lastNode.connect(hpFilter);
      hpFilter.connect(lpFilter);
      lastNode = lpFilter;
    }

    lastNode.connect(offlineCtx.destination);
    source.start(0);

    const filteredBuffer = await offlineCtx.startRendering();
    let samples: Float32Array = filteredBuffer.getChannelData(0);

    // 2. Network Jitter Simulation
    if (params.networkJitter > 0) {
      samples = applyJitter(samples, params.networkJitter, targetSampleRate);
    }

    // 3. Noise Floor Injection
    if (params.noiseFloor > 0) {
      samples = applyNoise(samples, params.noiseFloor);
    }

    // 4. Packet Loss Simulation
    if (params.packetLoss > 0) {
      samples = applyPacketLoss(samples, params.packetLoss, targetSampleRate);
    }

    // 5. Encode to WAV
    return encodeWAV(samples, targetSampleRate);
  }, []);

  // Pre-load synthetic voice sample
  const preloadSyntheticSample = useCallback(async (): Promise<AudioBuffer> => {
    if (syntheticBufferRef.current) {
      return syntheticBufferRef.current;
    }

    const response = await fetch("/audio/synthetic.wav");
    if (!response.ok) {
      throw new Error("Failed to load local synthetic voice sample.");
    }
    const arrayBuffer = await response.arrayBuffer();

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
    }
    const audioCtx = audioContextRef.current;
    const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    syntheticBufferRef.current = decodedBuffer;
    return decodedBuffer;
  }, []);

  // Stop synthetic stream simulation, slice the buffer based on elapsed time, and process
  const stopSyntheticSimulation = useCallback(async (params: SimulationParams) => {
    stopSimulationTimer();

    try {
      const elapsedMs = Date.now() - startTimeRef.current;
      const elapsedSeconds = Math.max(1, Math.min(15, elapsedMs / 1000));

      const cleanBuffer = await preloadSyntheticSample();
      
      // Slice the synthetic buffer to the elapsed duration
      const sampleRate = cleanBuffer.sampleRate;
      const elapsedSamples = Math.round(elapsedSeconds * sampleRate);

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
      }
      const audioCtx = audioContextRef.current;
      const slicedBuffer = audioCtx.createBuffer(
        cleanBuffer.numberOfChannels,
        elapsedSamples,
        sampleRate
      );

      for (let ch = 0; ch < cleanBuffer.numberOfChannels; ch++) {
        const inputData = cleanBuffer.getChannelData(ch);
        const slicedData = slicedBuffer.getChannelData(ch);
        slicedData.set(inputData.subarray(0, elapsedSamples));
      }

      // Process sliced buffer through pipeline
      const wavBlob = await processPipeline(slicedBuffer, "synthetic", params);

      setSimulationData(wavBlob);

      if (onSimulationComplete) {
        onSimulationComplete(wavBlob);
      }
    } catch (err) {
      console.error("Error in synthetic simulation processing:", err);
      setError("Failed to process synthetic audio stream.");
    }
  }, [stopSimulationTimer, preloadSyntheticSample, processPipeline, onSimulationComplete]);

  // Start synthetic stream simulation (which triggers a countdown timer)
  const startSyntheticSimulation = useCallback(async (params: SimulationParams) => {
    setError(null);
    setCountdown(15);
    setIsSimulating(true);
    startTimeRef.current = Date.now();

    try {
      // Preload voice sample to verify availability
      await preloadSyntheticSample();

      let timeLeft = 15;
      let lastChunkIdx = -1;
      timerRef.current = setInterval(async () => {
        timeLeft -= 1;
        setCountdown(timeLeft);

        const elapsed = 15 - timeLeft;
        if (elapsed > 0 && elapsed % 3 === 0) {
          const chunkIdx = Math.floor(elapsed / 3) - 1;
          if (chunkIdx > lastChunkIdx) {
            lastChunkIdx = chunkIdx;
            try {
              const cleanBuffer = await preloadSyntheticSample();
              const sampleRate = cleanBuffer.sampleRate;
              const startSec = chunkIdx * 3;
              const endSec = (chunkIdx + 1) * 3;
              const startSample = Math.round(startSec * sampleRate);
              const endSample = Math.round(endSec * sampleRate);
              const durationSamples = endSample - startSample;

              if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
              }
              const audioCtx = audioContextRef.current;

              const slicedBuffer = audioCtx.createBuffer(
                cleanBuffer.numberOfChannels,
                durationSamples,
                sampleRate
              );

              for (let ch = 0; ch < cleanBuffer.numberOfChannels; ch++) {
                const inputData = cleanBuffer.getChannelData(ch);
                const slicedData = slicedBuffer.getChannelData(ch);
                slicedData.set(inputData.subarray(startSample, endSample));
              }

              // Run slicedBuffer through processPipeline to apply acoustic degradation, jitter, noise, packet loss
              const chunkWavBlob = await processPipeline(slicedBuffer, "synthetic", params);

              if (onChunkReady) {
                onChunkReady(chunkWavBlob, chunkIdx);
              }
            } catch (err) {
              console.error("Error processing simulated chunk:", err);
            }
          }
        }

        if (timeLeft <= 0) {
          await stopSyntheticSimulation(params);
        }
      }, 1000);

    } catch (err) {
      console.error("Simulation initialization error:", err);
      const errMsg = err instanceof Error ? err.message : "Failed to initialize synthetic audio stream.";
      setError(errMsg);
      setIsSimulating(false);
    }
  }, [preloadSyntheticSample, stopSyntheticSimulation]);

  // Process a recorded buffer (for biological / hybrid modes)
  const processRecordedAudio = useCallback(async (
    recordedBuffer: AudioBuffer,
    mode: SimulationMode,
    params: SimulationParams
  ) => {
    setError(null);
    setIsSimulating(true);
    try {
      const wavBlob = await processPipeline(recordedBuffer, mode, params);
      setSimulationData(wavBlob);
      setIsSimulating(false);
      if (onSimulationComplete) {
        onSimulationComplete(wavBlob);
      }
    } catch (err) {
      console.error("Error processing recorded audio:", err);
      setError("Failed to process audio simulation.");
      setIsSimulating(false);
    }
  }, [processPipeline, onSimulationComplete]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return {
    isSimulating,
    countdown,
    error,
    startSyntheticSimulation,
    stopSyntheticSimulation,
    processRecordedAudio,
    stopSimulationTimer,
  };
}
