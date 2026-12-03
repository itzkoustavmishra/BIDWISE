import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  TrendingUp,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Plus,
  Activity,
  ChevronRight,
  Search,
  Building2,
  RotateCcw,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { RecommendationBadge, AnalysisModeBadge } from "../components/StatusBadge";
import { healthCheck, getAnalyses, getProfiles } from "../services/api";
import type { SavedAnalysis } from "../types";

type RecFilter = "ALL" | "BID" | "REVIEW" | "NO_BID";
type ModeFilter = "ALL" | "live_ai" | "demo";
type SortOption = "newest" | "oldest" | "score_desc" | "score_asc";

export default function Dashboard() {
  const navigate = useNavigate();
  const [healthStatus, setHealthStatus] = useState<"checking" | "ok" | "error">("checking");
  const [healthMsg, setHealthMsg] = useState("Checking backend connection...");
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [profileCount, setProfileCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Interactive filter & search state
  const [searchQuery, setSearchQuery] = useState("");
  const [recFilter, setRecFilter] = useState<RecFilter>("ALL");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  useEffect(() => {
    checkBackend();
    loadDashboardData();
  }, []);

  async function checkBackend() {
    setHealthStatus("checking");
    try {
      const r = await healthCheck();
      setHealthStatus("ok");
      setHealthMsg(r.message);
    } catch {
      setHealthStatus("error");
      setHealthMsg("Backend not reachable. Start the FastAPI server on port 8000.");
    }
  }

  async function loadDashboardData() {
    setLoading(true);
    setLoadError("");
    try {
      const [analysesRes, profilesRes] = await Promise.allSettled([getAnalyses(), getProfiles()]);
      if (analysesRes.status === "fulfilled") {
        setAnalyses(analysesRes.value.analyses);
      } else {
        setLoadError("Unable to fetch saved analyses from backend.");
      }
      if (profilesRes.status === "fulfilled") {
        setProfileCount(profilesRes.value.count);
      }
    } finally {
      setLoading(false);
    }
  }

  const total = analyses.length;
  const bids = analyses.filter((a) => a.recommendation === "BID").length;
  const reviews = analyses.filter((a) => a.recommendation === "REVIEW").length;
  const noBids = analyses.filter((a) => a.recommendation === "NO_BID").length;
  const avgScore =
    total > 0
      ? Math.round(analyses.reduce((s, a) => s + (a.bid_score ?? 0), 0) / total)
      : null;

  const filteredAnalyses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = analyses.filter((a) => {
      const matchesQuery =
        !q ||
        a.tender_filename.toLowerCase().includes(q) ||
        a.company_name.toLowerCase().includes(q);
      const matchesRec = recFilter === "ALL" || a.recommendation === recFilter;
      const isDemoRow = Boolean(a.is_demo || a.analysis_mode === "demo");
      const matchesMode =
        modeFilter === "ALL" ||
        (modeFilter === "demo" && isDemoRow) ||
        (modeFilter === "live_ai" && !isDemoRow);
      return matchesQuery && matchesRec && matchesMode;
    });

    list.sort((a, b) => {
      if (sortBy === "oldest") return a.created_at.localeCompare(b.created_at);
      if (sortBy === "score_desc") return (b.bid_score ?? 0) - (a.bid_score ?? 0);
      if (sortBy === "score_asc") return (a.bid_score ?? 0) - (b.bid_score ?? 0);
      return b.created_at.localeCompare(a.created_at);
    });
    return list;
  }, [analyses, searchQuery, recFilter, modeFilter, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== "" || recFilter !== "ALL" || modeFilter !== "ALL";

  function resetFilters() {
    setSearchQuery("");
    setRecFilter("ALL");
    setModeFilter("ALL");
    setSortBy("newest");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E5D9] text-[#343C38]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-1">
              Executive Overview
            </p>
            <h1 className="font-editorial text-3xl font-bold text-[#183A32]">
              Bid Intelligence Dashboard
            </h1>
            <p className="text-sm text-[#56615C] mt-1">
              Review tender evaluations, filter bid verdicts, and manage company profiles.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F2EA] text-[#183A32] border border-[#183A32]/20 text-sm font-medium inline-flex items-center space-x-2 transition-colors cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-[#A6864C]" />
              <span>
                Company Profiles{profileCount !== null ? ` (${profileCount})` : ""}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/analyse")}
              className="px-4 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold inline-flex items-center space-x-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#C6A66B]" />
              <span>Analyse Tender</span>
            </button>
          </div>
        </div>

        {/* Backend Health Banner */}
        <div
          className={`px-4 py-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-sm ${
            healthStatus === "ok"
              ? "bg-[#A8B9A0]/25 border-[#183A32]/20 text-[#183A32]"
              : healthStatus === "error"
                ? "bg-[#8B3A3A]/10 border-[#8B3A3A]/35 text-[#7A2E2E]"
                : "bg-white/70 border-[#183A32]/15 text-[#343C38]"
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Activity className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{healthMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              checkBackend();
              loadDashboardData();
            }}
            className="text-xs font-semibold underline hover:no-underline cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {/* Interactive KPI Cards (click to filter) */}
        <section aria-label="Analysis metrics">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <KpiCard
              icon={<FileText className="w-5 h-5 text-[#183A32]" />}
              label="Total Analyses"
              value={String(total)}
              sub="Click to show all"
              active={recFilter === "ALL"}
              onClick={() => setRecFilter("ALL")}
            />
            <KpiCard
              icon={<CheckCircle2 className="w-5 h-5 text-[#183A32]" />}
              label="Recommend Bid"
              value={String(bids)}
              sub="Filter BID verdicts"
              active={recFilter === "BID"}
              onClick={() => setRecFilter(recFilter === "BID" ? "ALL" : "BID")}
            />
            <KpiCard
              icon={<HelpCircle className="w-5 h-5 text-[#8C6828]" />}
              label="Needs Review"
              value={String(reviews)}
              sub="Filter REVIEW verdicts"
              active={recFilter === "REVIEW"}
              onClick={() => setRecFilter(recFilter === "REVIEW" ? "ALL" : "REVIEW")}
            />
            <KpiCard
              icon={<XCircle className="w-5 h-5 text-[#8B3A3A]" />}
              label="Not Recommended"
              value={String(noBids)}
              sub="Filter NO BID verdicts"
              active={recFilter === "NO_BID"}
              onClick={() => setRecFilter(recFilter === "NO_BID" ? "ALL" : "NO_BID")}
            />
            <div className="col-span-2 lg:col-span-1 bw-card p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <TrendingUp className="w-5 h-5 text-[#A6864C]" />
                <span className="text-[11px] uppercase tracking-wider text-[#56615C] font-semibold">
                  Avg Score
                </span>
              </div>
              <div className="mt-3">
                <p className="text-2xl sm:text-3xl font-bold text-[#183A32] tabular-nums">
                  {avgScore !== null ? `${avgScore}/100` : "—"}
                </p>
                <p className="text-xs text-[#56615C] mt-0.5">Across saved evaluations</p>
              </div>
            </div>
          </div>
        </section>

        {/* Analyses History Panel */}
        <section className="bw-card overflow-hidden">
          {/* Header & Search/Filter Toolbar */}
          <div className="p-5 border-b border-[#183A32]/12 space-y-4 bg-white/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#183A32]">
                  Analysis History
                </h2>
                <p className="text-xs text-[#56615C] mt-0.5">
                  Showing {filteredAnalyses.length} of {analyses.length} saved evaluation
                  {analyses.length === 1 ? "" : "s"}
                </p>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="self-start sm:self-auto inline-flex items-center space-x-1.5 text-xs font-semibold text-[#183A32] hover:text-[#A6864C] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-[#56615C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by tender filename or company..."
                  aria-label="Search analyses"
                  className="bw-input !pl-9 text-sm"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={recFilter}
                  onChange={(e) => setRecFilter(e.target.value as RecFilter)}
                  aria-label="Filter by recommendation"
                  className="bw-input text-sm"
                >
                  <option value="ALL">All Verdicts</option>
                  <option value="BID">Recommend Bid (BID)</option>
                  <option value="REVIEW">Review Carefully (REVIEW)</option>
                  <option value="NO_BID">Do Not Bid (NO_BID)</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value as ModeFilter)}
                  aria-label="Filter by analysis mode"
                  className="bw-input text-sm"
                >
                  <option value="ALL">All Modes</option>
                  <option value="live_ai">Live AI Only</option>
                  <option value="demo">Demo Mode Only</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort analyses"
                  className="bw-input text-sm"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="score_desc">Highest Score</option>
                  <option value="score_asc">Lowest Score</option>
                </select>
              </div>
            </div>
          </div>

          {/* List Body */}
          {loading ? (
            <div className="p-12 text-center text-sm text-[#56615C]">
              Loading tender evaluations...
            </div>
          ) : loadError ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#7A2E2E] font-medium">{loadError}</p>
              <button
                type="button"
                onClick={loadDashboardData}
                className="px-4 py-2 rounded-lg bg-[#183A32] text-[#E9E5D9] text-sm font-medium cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : analyses.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#A8B9A0]/30 mx-auto flex items-center justify-center">
                <FileText className="w-7 h-7 text-[#183A32]" />
              </div>
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#183A32]">
                  No tender analyses yet
                </h3>
                <p className="text-sm text-[#56615C] mt-1 max-w-md mx-auto">
                  Upload a tender PDF and select your company profile to generate an evidence-based
                  bid suitability report.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/analyse")}
                className="px-5 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold inline-flex items-center space-x-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C6A66B]" />
                <span>Start First Analysis</span>
              </button>
            </div>
          ) : filteredAnalyses.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#56615C]">
                No analyses match your current search or filter criteria.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg border border-[#183A32]/25 text-[#183A32] text-sm font-medium hover:bg-white cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#183A32]/10">
              {filteredAnalyses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => navigate(`/results/${a.id}`)}
                  className="w-full text-left p-4 sm:px-6 sm:py-4 hover:bg-white/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#183A32]/8 border border-[#183A32]/15 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-[#183A32]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-[#183A32] truncate group-hover:underline">
                        {a.tender_filename}
                      </p>
                      <p className="text-xs text-[#56615C] mt-0.5 truncate">
                        {a.company_name} · {new Date(a.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap flex-shrink-0 pl-13 sm:pl-0">
                    <AnalysisModeBadge isDemo={a.is_demo} analysisMode={a.analysis_mode} />
                    <ScorePill score={a.bid_score} />
                    <RecommendationBadge rec={a.recommendation} />
                    <ChevronRight className="w-4 h-4 text-[#56615C] group-hover:text-[#183A32] hidden sm:block" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Legend */}
        <section className="bw-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-[#56615C] font-semibold mb-2.5">
            Evaluation Status Guide
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#343C38]">
            <span className="inline-flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#183A32]" />
              <span>
                <strong>MET</strong> — Profile satisfies requirement
              </span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <XCircle className="w-4 h-4 text-[#8B3A3A]" />
              <span>
                <strong>NOT MET</strong> — Requirement not satisfied
              </span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <HelpCircle className="w-4 h-4 text-[#8C6828]" />
              <span>
                <strong>VERIFY</strong> — Manual verification required
              </span>
            </span>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl p-4 border transition-all flex flex-col justify-between cursor-pointer ${
        active
          ? "bg-white border-[#183A32] ring-2 ring-[#C6A66B]/60 shadow-sm"
          : "bg-[#F5F2EA] border-[#183A32]/14 hover:border-[#C6A66B]"
      }`}
    >
      <div className="flex items-center justify-between">
        {icon}
        {active && (
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#183A32] text-[#E9E5D9] font-semibold">
            Active
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl sm:text-3xl font-bold text-[#183A32] tabular-nums">{value}</p>
        <p className="text-xs font-semibold text-[#343C38] mt-0.5">{label}</p>
        <p className="text-[11px] text-[#56615C] mt-0.5">{sub}</p>
      </div>
    </button>
  );
}

function ScorePill({ score }: { score: number }) {
  const rounded = Math.round(score ?? 0);
  const cls =
    rounded >= 65
      ? "text-[#183A32] bg-[#A8B9A0]/30 border-[#183A32]/20"
      : rounded >= 40
        ? "text-[#6F5320] bg-[#C6A66B]/25 border-[#C6A66B]/60"
        : "text-[#7A2E2E] bg-[#8B3A3A]/12 border-[#8B3A3A]/35";
  return (
    <span className={`px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums ${cls}`}>
      {rounded}/100
    </span>
  );
}
