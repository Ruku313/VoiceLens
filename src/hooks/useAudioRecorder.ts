import { useState, useRef, useEffect, useCallback } from "react";
import { RecorderState } from "@/types/audio";

interface UseAudioRecorderProps {
  onRecordStop?: (audioBuffer: AudioBuffer) => void;
}

export function useAudioRecorder({ onRecordStop }: UseAudioRecorderProps = {}) {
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

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setState("processing");
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
          const arrayBuffer = await audioBlob.arrayBuffer();

          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          const audioContext = audioContextRef.current;
          
          // Decode raw audio to AudioBuffer
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          setState("completed");
          if (onRecordStop) {
            onRecordStop(audioBuffer);
          }
        } catch (err: any) {
          console.error("Error decoding audio data:", err);
          setError("Failed to process recorded audio. Please try again.");
          setState("error");
        }
      };

      mediaRecorder.start();

      // 3. Start 15s countdown
      let timeLeft = 15;
      timerRef.current = setInterval(() => {
        timeLeft -= 1;
        setCountdown(timeLeft);
        if (timeLeft <= 0) {
          stopRecording();
        }
      }, 1000);

    } catch (err: any) {
      console.error("Microphone access error:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setError("Microphone access denied. Please enable microphone permissions in your browser settings.");
      } else {
        setError("Could not access microphone: " + (err.message || "Unknown error"));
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
