"use client";


import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import SystemTicker from "@/components/layout/SystemTicker";
import { supabase } from "@/lib/supabaseClient";
interface AnalysisRecord {
  analysis_id: string;
  user_id: string;
  record_start_time: string;
  record_end_time: string;
  ml_score: number | null;
  is_ai: boolean | null;
  created_at: string;
}

function formatDate(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(isoString));
}

function formatTime(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(isoString));
}

function deriveFlag(record: AnalysisRecord): string {
  if (!record.is_ai) return "Confirmed Biological Voice";
  const score = record.ml_score ?? 0;
  if (score > 90) return "Deepfake Vector Match";
  if (score > 80) return "High Vocoder Artifacts";
  if (score > 65) return "Spectral Flatness Alert";
  return "Phase Discontinuity Detected";
}

function shortId(uuid: string): string {
  return `#${uuid.slice(0, 6).toUpperCase()}`;
}

export default function ArchivePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Redirect unauthenticated users to sign in
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/api/auth/signin");
    }
  }, [status, router]);

  // Fetch analyses for the current user once we have a session
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.email) return;

    const fetchRecords = async () => {
      setIsLoading(true);
      setFetchError(null);

      try {
        // First, get the user_id for the logged-in user
        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("user_id")
          .eq("user_email", session.user!.email!)
          .maybeSingle();
        console.log("Session email:", session.user?.email);
        console.log("User data:", userData);
        console.log("User error:", userError);

        if (userError) throw userError;
        if (!userData) {
          // User not yet synced — no records to show
          setRecords([]);
          return;
        }

        // Fetch all audio analyses for this user, newest first
        const { data: analysisData, error: analysisError } = await supabase
          .from("audio_analyses")
          .select("*")
          .eq("user_id", userData.user_id)
          .order("created_at", { ascending: false });
        console.log("Analysis Data:", analysisData);
        console.log("Analysis Error:", analysisError);

        if (analysisError) throw analysisError;
        setRecords(analysisData ?? []);
      } catch (err: any) {
        console.error("Failed to fetch archive records:", err);
        setFetchError("Failed to load your archive. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecords();
  }, [status, session]);

  // Show nothing while redirecting
  if (status === "unauthenticated") return null;


//delete function -->
  const handleDeleteRecord = async (analysisId: string) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this threat record?");
    if (!confirmDelete) return;

    // Optimistically update the UI to make it feel instant
    setRecords((prev) => prev.filter((record) => record.analysis_id !== analysisId));

    try {
      const response = await fetch(`/api/archive?id=${analysisId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete from database');
      }

      router.refresh(); 
    } catch (error) {
      console.error(error);
      alert("Error deleting record. Please refresh the page.");
    }
  };


  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Navigation */}
      <Navbar />

      {/* Main Content */}
      <main
        className="flex-1 w-full"
        style={{
          paddingTop: "calc(72px + 32px)",
          paddingBottom: "calc(48px + 32px)",
        }}
      >
        <div className="max-w-[1440px] mx-auto px-10">
          <header className="mb-12">
            <h1 className="font-sans text-[64px] font-semibold leading-[1.1] tracking-[-0.02em] text-on-surface mb-2">
              Threat Archive
            </h1>
            <p className="font-sans text-[16px] leading-[1.6] text-on-surface-variant max-w-2xl">
              Historical repository of all calls analysed by the forensics engine for your account.
            </p>
          </header>

          <div className="glass-panel rounded-card p-[32px] ambient-glow">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-sans text-[24px] font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  folder_special
                </span>
                Analysis Records
              </h3>
              <div className="font-sans text-[12px] font-medium uppercase tracking-wider text-on-surface-variant bg-surface-variant/20 px-4 py-2 rounded-full border border-outline-variant/30">
                Total Records: {records.length}
              </div>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center py-20 gap-3 text-on-surface-variant">
                <span className="material-symbols-outlined animate-spin text-primary">
                  progress_activity
                </span>
                <span className="font-sans text-[14px]">Loading your archive…</span>
              </div>
            )}

            {/* Error State */}
            {!isLoading && fetchError && (
              <div className="flex items-center gap-3 py-10 text-error">
                <span className="material-symbols-outlined">error</span>
                <span className="font-sans text-[14px]">{fetchError}</span>
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !fetchError && records.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 gap-4 text-on-surface-variant">
                <span className="material-symbols-outlined text-[48px] opacity-40">
                  folder_open
                </span>
                <p className="font-sans text-[16px]">No analyses found for your account yet.</p>
                <p className="font-sans text-[13px] opacity-60">Run a live scan to see records appear here.</p>
              </div>
            )}

            {/* Records Table */}
            {!isLoading && !fetchError && records.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/20">
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant">
                        Session ID
                      </th>
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant">
                        Date &amp; Time
                      </th>
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant">
                        Verdict
                      </th>
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant">
                        Primary Flag
                      </th>
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant text-right">
                        AI Score
                      </th>
                      <th className="py-4 px-6 font-sans text-[12px] font-medium tracking-wider uppercase text-on-surface-variant text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr
                        key={record.analysis_id}
                        className="border-b border-outline-variant/10 hover:bg-surface-variant/10 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <span
                              className={`material-symbols-outlined text-[20px] ${record.is_ai ? "text-error" : "text-primary"}`}
                            >
                              {record.is_ai ? "warning" : "verified"}
                            </span>
                            <span className="font-sans text-[16px] font-medium text-on-surface">
                              {shortId(record.analysis_id)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-sans text-[14px] text-on-surface">
                            {record.created_at ? formatDate(record.created_at) : "—"}
                          </div>
                          <div className="font-sans text-[12px] text-on-surface-variant">
                            {record.created_at ? formatTime(record.created_at) : "—"}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div
                            className={`inline-flex items-center gap-1 font-sans text-[12px] font-semibold px-3 py-1 rounded-full border ${record.is_ai
                              ? "bg-error-container/20 text-error border-error/20"
                              : "bg-primary/10 text-primary border-primary/20"
                              }`}
                          >
                            {record.is_ai ? "AI Detected" : "Human"}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="inline-flex items-center gap-2 font-sans text-[12px] font-medium bg-surface-variant/20 text-on-surface-variant px-3 py-1 rounded-full border border-outline-variant/20">
                            {deriveFlag(record)}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div
                            className={`inline-flex items-center justify-center w-12 h-12 rounded-full border-[3px] font-sans text-[14px] font-bold text-on-surface ${record.is_ai
                              ? "border-error/80"
                              : "border-primary/60"
                              }`}
                          >
                            {record.ml_score !== null
                              ? `${Math.round(record.ml_score)}%`
                              : "—"}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => handleDeleteRecord(record.analysis_id)}
                            className="text-on-surface-variant hover:text-error transition-colors p-2 rounded-full hover:bg-error/10 active:scale-95"
                            title="Delete Record"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              delete
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* System audit ticker */}
      <SystemTicker />
    </div>
  );
}
