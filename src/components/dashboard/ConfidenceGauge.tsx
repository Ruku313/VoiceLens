"use client";

import { useEffect, useState } from "react";

interface ConfidenceGaugeProps {
  value: number; // 0-100
  label?: string;
}

export default function ConfidenceGauge({
  value,
  label = "SYNTHETIC CONFIDENCE",
}: ConfidenceGaugeProps) {
  const safeValue = Number(value) || 0;
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedValue(safeValue), 100);
    return () => clearTimeout(timer);
  }, [safeValue]);

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - ((Number(animatedValue) ||0)/ 100) * circumference;

  const getColor = (v: number) => {
    if (v < 30) return "#22c55e";
    if (v < 60) return "#eab308";
    if (v < 80) return "#f97316";
    return "#ba1a1a";
  };

  const getRiskLabel = (v: number) => {
    if (v < 30) return "LOW RISK";
    if (v < 60) return "MODERATE";
    if (v < 80) return "HIGH RISK";
    return "CRITICAL";
  };

  const color = getColor(animatedValue);

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative w-[180px] h-[180px]">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
          {/* Background circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-outline-variant/20"
          />
          {/* Progress circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition:
                "stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.5s ease",
            }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-sans text-[40px] font-medium leading-none tracking-tight"
            style={{ color, transition: "color 0.5s ease" }}
          >
            {Math.round(animatedValue)}
          </span>
          <span className="font-sans text-[11px] font-medium tracking-wider text-secondary mt-1">
            PERCENT
          </span>
        </div>
      </div>
      <div className="text-center">
        <span
          className="font-sans text-[13px] font-semibold tracking-wider block"
          style={{ color }}
        >
          {getRiskLabel(animatedValue)}
        </span>
        <span className="font-sans text-[11px] font-medium tracking-wider text-secondary mt-0.5 block">
          {label}
        </span>
      </div>
    </div>
  );
}
