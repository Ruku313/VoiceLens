"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

interface StreamCardProps {
  callId: string;
  status: string;
  elapsed: string;
  isActive?: boolean;
  onClick?: () => void;
}

function StreamCard({ callId, status, elapsed, isActive = false, onClick }: StreamCardProps) {
  return (
    <div
      onClick={onClick}
      className={`glass-panel rounded-card p-6 ambient-glow relative overflow-hidden cursor-pointer transition-all duration-300 group ${
        isActive
          ? "border-primary/20 bg-surface-container/50"
          : "hover:bg-surface-container-low"
      }`}
    >
      {/* Active indicator bar */}
      {isActive && (
        <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
      )}

      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary mb-1 block uppercase">
            CALL ID
          </span>
          <span
            className={`font-sans text-[24px] font-medium leading-[1.3] ${
              isActive ? "text-primary" : "text-secondary"
            }`}
          >
            {callId}
          </span>
        </div>
        <div
          className={`w-2.5 h-2.5 rounded-full mt-2 ${
            isActive ? "bg-primary animate-pulse" : "bg-outline-variant"
          }`}
        />
      </div>

      <div className="flex justify-between items-end mt-4">
        <div>
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary block uppercase">
            STATUS
          </span>
          <span
            className={`font-sans text-[14px] ${
              isActive ? "font-medium text-on-surface" : "text-secondary"
            }`}
          >
            {status}
          </span>
        </div>
        <div className="text-right">
          <span className="font-sans text-[12px] font-medium tracking-wider text-secondary block uppercase">
            ELAPSED
          </span>
          <span
            className={`font-mono text-[14px] ${
              isActive ? "text-on-surface" : "text-secondary"
            }`}
          >
            {elapsed}
          </span>
        </div>
      </div>
    </div>
  );
}

interface StreamSidebarProps {
  activeCallId: string;
  activeStatus: string;
  activeElapsed: string;
}

export default function StreamSidebar({
  activeCallId,
  activeStatus,
  activeElapsed,
}: StreamSidebarProps) {

    
    const [archives, setArchives] = useState<any[]>([]);
    useEffect(() => {
    const fetchRecentArchives = async () => {
      const { data, error } = await supabase
        .from("audio_analyses")
        .select("analysis_id, created_at, is_ai")
        .order("created_at", { ascending: false })
        .limit(5); // Only take the 5 most recent

      if (!error && data) {
        setArchives(data);
      }
    };

    fetchRecentArchives();
  }, []);

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="font-sans text-[24px] font-medium leading-[1.3] text-primary">
            Active Streams
          </h2>
          <p className="font-sans text-[13px] text-secondary mt-0.5">
            Monitoring active network
          </p>
        </div>
        <button className="material-symbols-outlined text-secondary text-[20px] hover:text-primary transition-colors" aria-label="Filter streams">
          filter_list
        </button>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto pr-1 pb-4 flex-1">
        {activeCallId && 
          (<StreamCard
          callId={activeCallId}
          status={activeStatus}
          elapsed={activeElapsed}
          isActive
        />)}
        {archives.map((stream) => (
          <StreamCard
            key={stream.analysis_id}
            callId={`#${stream.analysis_id.slice(0, 6).toUpperCase()}`}
            status={stream.is_ai ? "AI Detected" : "Human"}
            elapsed={new Date(stream.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          />
        ))}
      </div>
    </div>
  );
}
