import { useState, useRef, useEffect, useCallback } from "react";
import { RecorderState } from "@/types/audio";
import { audioBufferToWavBlob } from "@/utils/wav";

interface UseAudioRecorderProps {
  onRecordStop?: (audioBuffer: AudioBuffer) => void;
  onChunkReady?: (wavBlob: Blob, chunkIndex: number) => void;
}

export function useAudioRecorder({ onRecordStop, onChunkReady }: UseAudioRecorderProps = {}) {
  const [state, setState] = useState<RecorderState>("idle");
  const [countdown, setCountdown] = useState(15);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    audioChunksRef.current = [];
    setCountdown(15);
    setState("recording");

    try {
      // 1. Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // 2. Initialize MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      let chunkIndex = 0;
      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
          
          if (onChunkReady) {
            try {
              // 1. Create a cumulative blob from all chunks so far (to have valid WebM headers)
              const cumulativeBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
              const arrayBuffer = await cumulativeBlob.arrayBuffer();
              
              if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
              }
              const audioCtx = audioContextRef.current;
              
              // 2. Decode the cumulative blob
              const fullBuffer = await audioCtx.decodeAudioData(arrayBuffer);
              
              // 3. Slice the last 3 seconds
              const startSec = chunkIndex * 3;
              const endSec = Math.min(fullBuffer.duration, (chunkIndex + 1) * 3);
              
              if (endSec > startSec) {
                const sampleRate = fullBuffer.sampleRate;
                const startSample = Math.round(startSec * sampleRate);
                const endSample = Math.round(endSec * sampleRate);
                const durationSamples = endSample - startSample;
                
                const slicedBuffer = audioCtx.createBuffer(
                  fullBuffer.numberOfChannels,
                  durationSamples,
                  sampleRate
                );
                
                for (let ch = 0; ch < fullBuffer.numberOfChannels; ch++) {
                  const inputData = fullBuffer.getChannelData(ch);
                  const slicedData = slicedBuffer.getChannelData(ch);
                  slicedData.set(inputData.subarray(startSample, endSample));
                }
                
                // 4. Convert slicedBuffer to WAV Blob and fire callback
                const wavBlob = await audioBufferToWavBlob(slicedBuffer);
                onChunkReady(wavBlob, chunkIndex);
              }
            } catch (err) {
              console.error("Error processing live chunk:", err);
            }
            chunkIndex++;
          }
        }
      };

      mediaRecorder.onstop = async () => {
        setState("processing");
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
          const arrayBuffer = await audioBlob.arrayBuffer();

          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
          }
          const audioContext = audioContextRef.current;
          
          // Decode raw audio to AudioBuffer
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          setState("completed");
          if (onRecordStop) {
            onRecordStop(audioBuffer);
          }
        } catch (err) {
          console.error("Error decoding audio data:", err);
          setError("Failed to process recorded audio. Please try again.");
          setState("error");
        }
      };

      mediaRecorder.start(3000); // Send chunks every 3 seconds

      // 3. Start 15s countdown
      let timeLeft = 15;
      timerRef.current = setInterval(() => {
        timeLeft -= 1;
        setCountdown(timeLeft);
        if (timeLeft <= 0) {
          stopRecording();
        }
      }, 1000);

    } catch (err) {
      console.error("Microphone access error:", err);
      const isPermissionError = err instanceof Error && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      if (isPermissionError) {
        setError("Microphone access denied. Please enable microphone permissions in your browser settings.");
      } else {
        const errMsg = err instanceof Error ? err.message : "Unknown error";
        setError("Could not access microphone: " + errMsg);
      }
      setState("error");
    }
  }, [stopRecording, onRecordStop]);

  const resetRecorder = useCallback(() => {
    stopRecording();
    setState("idle");
    setCountdown(15);
    setError(null);
  }, [stopRecording]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    state,
    countdown,
    error,
    startRecording,
    stopRecording,
    resetRecorder,
  };
}
