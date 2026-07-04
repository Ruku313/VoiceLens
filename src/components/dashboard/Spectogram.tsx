"use client";

import React from "react";
import dynamic from "next/dynamic";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

export function Spectogram({ data }: { data: number[][] | null }) {
  const hasData = data && data.length > 0 && data[0].length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] rounded-xl bg-surface-container/30 border border-outline-variant/20 relative overflow-hidden backdrop-blur-sm">
        {/* Animated grid background */}
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />
        
        {/* Glowing aura */}
        <div className="absolute w-40 h-40 rounded-full bg-primary/5 blur-3xl animate-pulse" />
        
        {/* Pulse scale effect */}
        <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-surface-container/50 border border-outline-variant/30 mb-4 shadow-inner">
          <span className="material-symbols-outlined text-[32px] text-secondary animate-pulse">
            graphic_eq
          </span>
        </div>
        
        <h4 className="font-sans text-[13px] font-semibold tracking-wider text-secondary uppercase">
          Awaiting Spectral Signature
        </h4>
        <p className="font-sans text-[11px] text-on-surface-variant max-w-[280px] text-center mt-1">
          Stream or upload audio to compile real-time frequency telemetry
        </p>
      </div>
    );
  }

  return (
    <Plot
      data={[
        {
          z: data,
          type: "heatmap",
          colorscale: "Inferno",
        },
      ]}
      layout={{
        margin: {
          l: 40,
          r: 10,
          t: 10,
          b: 30,
        },
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
        xaxis: {
          showgrid: false,
          zeroline: false,
        },
        yaxis: {
          title: "Mel Bands",
        },
      }}
      style={{
        width: "100%",
        height: "300px",
      }}
      config={{
        displayModeBar: false,
      }}
    />
  );
}

export default Spectogram;
