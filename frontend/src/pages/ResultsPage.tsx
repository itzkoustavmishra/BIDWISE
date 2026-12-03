import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  FileText,
  Calendar,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  Shield,
  TrendingUp,
  BookOpen,
  Info,
  Printer,
  Plus,
  Search,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ModeBanner from "../components/ModeBanner";
import {
  RecommendationBadge,
  FindingStatusBadge,
  SeverityBadge,
} from "../components/StatusBadge";
import { getAnalysisById } from "../services/api";
import type {
  Finding,
  RiskWarning,
  DocumentChecklistItem,
  Deadline,
  AnalysisResult,
} from "../types";

type TabKey = "findings" | "risks" | "checklist" | "deadlines";
type FindingStatusFilter = "ALL" | "MET" | "NOT_MET" | "NEEDS_VERIFICATION";
type SeverityFilter = "ALL" | "HIGH" | "MEDIUM" | "LOW";
type ChecklistFilter = "ALL" | "MANDATORY" | "REMAINING";

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<{
    id: number;
    company_name: string;
    tender_filename: string;
    result: AnalysisResult;
    created_at: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("findings");

  // Interactive findings state
  const [findingStatusFilter, setFindingStatusFilter] = useState<FindingStatusFilter>("ALL");
  const [findingCategoryFilter, setFindingCategoryFilter] = useState<string>("ALL");
  const [findingQuery, setFindingQuery] = useState("");
  const [expandedFindings, setExpandedFindings] = useState<Record<number, boolean>>({});

  // Interactive risks & checklist state
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("ALL");
  const [checklistFilter, setChecklistFilter] = useState<ChecklistFilter>("ALL");
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const r = await getAnalysisById(Number(id));
        setData({
          id: r.id,
          company_name: r.company_name,
          tender_filename: r.tender_filename,
          result: r.result,
          created_at: r.created_at,
        });
        // Expand all findings initially for immediate readability
        const initialExpanded: Record<number, boolean> = {};
        (r.result?.findings ?? []).forEach((_, idx) => {
          initialExpanded[idx] = true;
        });
        setExpandedFindings(initialExpanded);

        // Restore checklist progress from localStorage if present
        try {
          const saved = localStorage.getItem(`bidwise_checklist_${r.id}`);
          if (saved) setCheckedDocs(JSON.parse(saved));
        } catch {
          // Ignore storage issues
        }
      } catch {
        setError("Could not load this tender analysis.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  function toggleDocCheck(index: number) {
    setCheckedDocs((prev) => {
      const next = { ...prev, [index]: !prev[index] };
      if (data?.id) {
        try {
          localStorage.setItem(`bidwise_checklist_${data.id}`, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }

  const r = data?.result;
  const findings = useMemo(() => r?.findings ?? [], [r]);
  const riskWarnings = useMemo(() => r?.risk_warnings ?? [], [r]);
  const documentChecklist = useMemo(() => r?.document_checklist ?? [], [r]);
  const deadlines = useMemo(() => r?.deadlines ?? [], [r]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    findings.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return Array.from(set);
  }, [findings]);

  const filteredFindings = useMemo(() => {
    const q = findingQuery.trim().toLowerCase();
    return findings
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const matchStatus =
          findingStatusFilter === "ALL" || item.status === findingStatusFilter;
        const matchCat =
          findingCategoryFilter === "ALL" || item.category === findingCategoryFilter;
        const matchQ =
          !q ||
          item.requirement.toLowerCase().includes(q) ||
          item.evidence_from_tender.toLowerCase().includes(q) ||
          item.company_position.toLowerCase().includes(q);
        return matchStatus && matchCat && matchQ;
      });
  }, [findings, findingStatusFilter, findingCategoryFilter, findingQuery]);

  const filteredRisks = useMemo(() => {
    return riskWarnings.filter(
      (w) => severityFilter === "ALL" || w.severity?.toUpperCase() === severityFilter,
    );
  }, [riskWarnings, severityFilter]);

  const filteredChecklist = useMemo(() => {
    return documentChecklist
      .map((doc, idx) => ({ doc, idx }))
      .filter(({ doc, idx }) => {
        if (checklistFilter === "MANDATORY") return doc.mandatory;
        if (checklistFilter === "REMAINING") return !checkedDocs[idx];
        return true;
      });
  }, [documentChecklist, checklistFilter, checkedDocs]);

  const checkedCount = documentChecklist.filter((_, idx) => checkedDocs[idx]).length;

  function setAllExpanded(expanded: boolean) {
    const next: Record<number, boolean> = {};
    findings.forEach((_, idx) => {
      next[idx] = expanded;
    });
    setExpandedFindings(next);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E9E5D9]">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <Loader2 className="w-10 h-10 text-[#183A32] animate-spin mx-auto" />
            <p className="text-sm text-[#56615C]">Loading bid analysis report...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data || !r) {
    return (
      <div className="min-h-screen flex flex-col bg-[#E9E5D9]">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bw-card p-8 text-center max-w-md space-y-4 bg-white">
            <AlertTriangle className="w-10 h-10 text-[#8B3A3A] mx-auto" />
            <p className="text-sm font-medium text-[#7A2E2E]">
              {error || "Analysis report not found."}
            </p>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-5 py-2.5 rounded-lg bg-[#183A32] text-[#E9E5D9] text-sm font-semibold cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const met = findings.filter((f) => f.status === "MET").length;
  const notMet = findings.filter((f) => f.status === "NOT_MET").length;
  const verify = findings.filter((f) => f.status === "NEEDS_VERIFICATION").length;
  const isDemo = Boolean(
    r.is_demo || r.analysis_mode === "demo" || r.tender_summary?.includes("DEMO MODE"),
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E5D9] text-[#343C38]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center space-x-1.5 text-sm font-semibold text-[#183A32] hover:text-[#A6864C] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg border border-[#183A32]/20 bg-white hover:bg-[#F5F2EA] text-[#183A32] text-xs font-semibold inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/analyse")}
              className="px-3.5 py-2 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-xs font-semibold inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C6A66B]" />
              <span>New Analysis</span>
            </button>
          </div>
        </div>

        {/* Live AI vs Simulated Demo Mode Banner */}
        <ModeBanner isDemo={isDemo} modelUsed={r.model_used} demoReason={r.demo_reason} />

        {/* Summary Header */}
        <section className="grid md:grid-cols-12 gap-5">
          <div className="md:col-span-4 bw-card bg-[#183A32] text-[#E9E5D9] p-6 flex flex-col items-center justify-center border-[#183A32]">
            <ScoreCircle score={r.bid_score} recommendation={r.recommendation} />
          </div>

          <div className="md:col-span-8 bw-card bg-white/85 p-6 flex flex-col justify-between space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.14em] text-[#A6864C] font-semibold">
                  Bid Suitability Report
                </p>
                <h1 className="font-editorial text-2xl font-bold text-[#183A32] mt-0.5">
                  {data.company_name}
                </h1>
                <p className="text-xs text-[#56615C] mt-0.5 break-words">
                  <span>{data.tender_filename}</span>
                  {" · "}
                  <span className="whitespace-nowrap">
                    {new Date(data.created_at).toLocaleString()}
                  </span>
                </p>
              </div>
              <RecommendationBadge rec={r.recommendation} />
            </div>

            <p className="text-sm text-[#343C38] leading-relaxed">{r.tender_summary}</p>

            {/* Interactive Stat Tiles (click to jump & filter findings) */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <MiniStat
                label="MET"
                value={met}
                tone="met"
                onClick={() => {
                  setActiveTab("findings");
                  setFindingStatusFilter("MET");
                }}
              />
              <MiniStat
                label="NOT MET"
                value={notMet}
                tone="not_met"
                onClick={() => {
                  setActiveTab("findings");
                  setFindingStatusFilter("NOT_MET");
                }}
              />
              <MiniStat
                label="VERIFY"
                value={verify}
                tone="verify"
                onClick={() => {
                  setActiveTab("findings");
                  setFindingStatusFilter("NEEDS_VERIFICATION");
                }}
              />
            </div>
          </div>
        </section>

        {/* Score Reasoning */}
        {r.recommendation_reasons?.length > 0 && (
          <section className="bw-card p-5 bg-white/75">
            <h2 className="text-xs uppercase tracking-[0.14em] text-[#183A32] font-semibold mb-3 flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-[#A6864C]" />
              <span>Decision &amp; Score Reasoning</span>
            </h2>
            <ul className="space-y-1.5">
              {r.recommendation_reasons.map((reason, i) => (
                <li key={i} className="text-sm text-[#343C38] flex items-start space-x-2.5">
                  <span className="text-[#C6A66B] font-bold">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Section Tabs */}
        <div className="no-print flex flex-wrap gap-1.5 bg-white/70 border border-[#183A32]/15 rounded-xl p-1.5 w-full sm:w-fit">
          {(["findings", "risks", "checklist", "deadlines"] as const).map((tab) => {
            const cfg: Record<TabKey, { label: string; icon: React.ReactNode; count: number }> = {
              findings: {
                label: "Findings",
                icon: <BookOpen className="w-3.5 h-3.5" />,
                count: findings.length,
              },
              risks: {
                label: "Risks",
                icon: <Shield className="w-3.5 h-3.5" />,
                count: riskWarnings.length,
              },
              checklist: {
                label: "Documents",
                icon: <FileText className="w-3.5 h-3.5" />,
                count: documentChecklist.length,
              },
              deadlines: {
                label: "Deadlines",
                icon: <Calendar className="w-3.5 h-3.5" />,
                count: deadlines.length,
              },
            };
            const { label, icon, count } = cfg[tab];
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 sm:flex-none flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#183A32] text-[#E9E5D9]"
                    : "text-[#343C38] hover:bg-[#E9E5D9]/70"
                }`}
              >
                {icon}
                <span>{label}</span>
                <span
                  className={`text-[11px] rounded-full px-1.5 py-0.5 tabular-nums ${
                    active ? "bg-[#C6A66B] text-[#183A32]" : "bg-[#E9E5D9] text-[#183A32]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Findings */}
        {activeTab === "findings" && (
          <section className="space-y-4">
            {findings.length > 0 && (
              <div className="no-print bw-card p-4 bg-white/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#56615C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={findingQuery}
                      onChange={(e) => setFindingQuery(e.target.value)}
                      placeholder="Search requirements or evidence..."
                      className="bw-input !pl-9 text-xs"
                    />
                  </div>
                  <select
                    value={findingStatusFilter}
                    onChange={(e) =>
                      setFindingStatusFilter(e.target.value as FindingStatusFilter)
                    }
                    aria-label="Filter findings by status"
                    className="bw-input text-xs"
                  >
                    <option value="ALL">All Statuses ({findings.length})</option>
                    <option value="MET">MET ({met})</option>
                    <option value="NOT_MET">NOT MET ({notMet})</option>
                    <option value="NEEDS_VERIFICATION">NEEDS VERIFICATION ({verify})</option>
                  </select>
                  <select
                    value={findingCategoryFilter}
                    onChange={(e) => setFindingCategoryFilter(e.target.value)}
                    aria-label="Filter findings by category"
                    className="bw-input text-xs"
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setAllExpanded(true)}
                    className="px-3 py-2 rounded-md border border-[#183A32]/20 bg-white hover:bg-[#F5F2EA] text-xs font-medium text-[#183A32] cursor-pointer"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllExpanded(false)}
                    className="px-3 py-2 rounded-md border border-[#183A32]/20 bg-white hover:bg-[#F5F2EA] text-xs font-medium text-[#183A32] cursor-pointer"
                  >
                    Collapse All
                  </button>
                </div>
              </div>
            )}

            {filteredFindings.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="w-7 h-7 text-[#56615C]" />}
                text={
                  findings.length === 0
                    ? "No findings extracted."
                    : "No findings match your current filters."
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredFindings.map(({ item, idx }) => (
                  <FindingCard
                    key={idx}
                    finding={item}
                    expanded={expandedFindings[idx] ?? true}
                    onToggle={() =>
                      setExpandedFindings((prev) => ({
                        ...prev,
                        [idx]: !(prev[idx] ?? true),
                      }))
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Risks */}
        {activeTab === "risks" && (
          <section className="space-y-4">
            {riskWarnings.length > 0 && (
              <div className="no-print flex flex-wrap gap-2">
                {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      severityFilter === sev
                        ? "bg-[#183A32] text-[#E9E5D9] border-[#183A32]"
                        : "bg-white text-[#343C38] border-[#183A32]/20 hover:border-[#C6A66B]"
                    }`}
                  >
                    {sev === "ALL" ? `All Severities (${riskWarnings.length})` : sev}
                  </button>
                ))}
              </div>
            )}

            {filteredRisks.length === 0 ? (
              <EmptyState
                icon={<Shield className="w-7 h-7 text-[#183A32]" />}
                text={
                  riskWarnings.length === 0
                    ? "No risk warnings identified."
                    : "No risks match the selected severity."
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredRisks.map((w, i) => (
                  <RiskCard key={i} risk={w} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Interactive Document Checklist */}
        {activeTab === "checklist" && (
          <section className="bw-card bg-white/85 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#183A32]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#183A32]">
                  Submission Readiness Checklist ({checkedCount} / {documentChecklist.length}{" "}
                  completed)
                </p>
                <div className="w-56 h-1.5 rounded-full bg-[#E9E5D9] mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#183A32] transition-all"
                    style={{
                      width: `${
                        documentChecklist.length > 0
                          ? Math.round((checkedCount * 100) / documentChecklist.length)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="no-print flex flex-wrap gap-1.5">
                {(["ALL", "MANDATORY", "REMAINING"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setChecklistFilter(f)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                      checklistFilter === f
                        ? "bg-[#183A32] text-[#E9E5D9] border-[#183A32]"
                        : "bg-white text-[#343C38] border-[#183A32]/20"
                    }`}
                  >
                    {f === "ALL" ? "All" : f === "MANDATORY" ? "Required Only" : "Remaining"}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#183A32]/10">
              {filteredChecklist.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#56615C]">
                  {documentChecklist.length === 0
                    ? "No document checklist items extracted."
                    : "No checklist items match this filter."}
                </div>
              ) : (
                filteredChecklist.map(({ doc, idx }) => (
                  <ChecklistRow
                    key={idx}
                    item={doc}
                    checked={Boolean(checkedDocs[idx])}
                    onToggle={() => toggleDocCheck(idx)}
                  />
                ))
              )}
            </div>
          </section>
        )}

        {/* Tab 4: Deadlines */}
        {activeTab === "deadlines" && (
          <section className="space-y-3">
            {deadlines.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-7 h-7 text-[#56615C]" />}
                text="No submission deadlines extracted."
              />
            ) : (
              deadlines.map((d, i) => <DeadlineCard key={i} deadline={d} />)
            )}
          </section>
        )}

        {/* Advisory Disclaimer */}
        <section className="p-4 rounded-xl bg-[#F5F2EA] border border-[#183A32]/15 flex items-start space-x-3">
          <Info className="w-4 h-4 text-[#A6864C] flex-shrink-0 mt-0.5" />
          <p className="text-xs text-[#56615C] leading-relaxed">{r.disclaimer}</p>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function ScoreCircle({ score, recommendation }: { score: number; recommendation: string }) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score ?? 0)));
  const ringColor =
    recommendation === "BID"
      ? "#A8B9A0"
      : recommendation === "REVIEW"
        ? "#C6A66B"
        : "#D47D7D";
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <svg width="144" height="144" viewBox="0 0 100 100" aria-label={`Bid score ${safeScore} out of 100`}>
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="rgba(233,229,217,0.18)"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={ringColor}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
        <text
          x="50"
          y="47"
          textAnchor="middle"
          fill="#E9E5D9"
          fontSize="22"
          fontWeight="bold"
        >
          {safeScore}
        </text>
        <text
          x="50"
          y="63"
          textAnchor="middle"
          fill="#C6A66B"
          fontSize="9.5"
          fontWeight="600"
        >
          OUT OF 100
        </text>
      </svg>
      <p className="text-xs uppercase tracking-[0.16em] text-[#C6A66B] font-semibold mt-2">
        Bid Suitability Score
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: number;
  tone: "met" | "not_met" | "verify";
  onClick: () => void;
}) {
  const cls =
    tone === "met"
      ? "bg-[#A8B9A0]/25 border-[#183A32]/20 text-[#183A32]"
      : tone === "not_met"
        ? "bg-[#8B3A3A]/10 border-[#8B3A3A]/30 text-[#7A2E2E]"
        : "bg-[#C6A66B]/20 border-[#C6A66B]/55 text-[#6F5320]";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg p-3 border text-center hover:opacity-85 transition-opacity cursor-pointer ${cls}`}
    >
      <div className="text-xl sm:text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] font-semibold tracking-wider mt-0.5">{label}</div>
    </button>
  );
}

function FindingCard({
  finding: f,
  expanded,
  onToggle,
}: {
  finding: Finding;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="bw-card bg-white/90 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-3 hover:bg-[#F5F2EA]/70 transition-colors cursor-pointer"
        aria-expanded={expanded}
      >
        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-sm sm:text-base font-semibold text-[#183A32] leading-snug">
            {f.requirement}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E9E5D9] text-[#343C38]">
              {f.category}
            </span>
            {f.is_critical && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#8B3A3A]/12 text-[#7A2E2E]">
                CRITICAL
              </span>
            )}
            {f.page_references?.length > 0 && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#A8B9A0]/25 text-[#183A32]">
                Page{f.page_references.length > 1 ? "s" : ""}: {f.page_references.join(", ")}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-shrink-0">
          <FindingStatusBadge status={f.status} />
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#56615C]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#56615C]" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-4 sm:px-5 pb-5 pt-1 space-y-3 border-t border-[#183A32]/10 bg-[#F5F2EA]/50">
          {f.evidence_from_tender && (
            <div className="p-3.5 rounded-lg bg-white border-l-4 border-[#C6A66B]">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#A6864C] mb-1">
                Evidence from Tender
              </p>
              <p className="text-sm text-[#343C38] italic leading-relaxed">
                {f.evidence_from_tender}
              </p>
              <p className="text-xs text-[#56615C] mt-1.5">
                {f.page_references?.length > 0
                  ? `Source Page${f.page_references.length > 1 ? "s" : ""}: ${f.page_references.join(", ")}`
                  : "Page reference not available"}
              </p>
            </div>
          )}

          {f.company_position && (
            <div className="p-3.5 rounded-lg bg-white border border-[#183A32]/12">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#183A32] mb-1">
                Company Position
              </p>
              <p className="text-sm text-[#343C38] leading-relaxed">{f.company_position}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RiskCard({ risk: w }: { risk: RiskWarning }) {
  return (
    <div className="bw-card bg-white/90 p-4 sm:p-5 flex items-start justify-between gap-3">
      <div className="flex items-start space-x-3 min-w-0">
        <AlertTriangle className="w-5 h-5 text-[#8C6828] flex-shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="text-sm text-[#183A32] font-medium leading-relaxed">{w.warning}</p>
          <p className="text-xs text-[#56615C] mt-1">
            {w.page_references?.length > 0
              ? `Pages: ${w.page_references.join(", ")}`
              : "Page reference not available"}
          </p>
        </div>
      </div>
      <SeverityBadge severity={w.severity} />
    </div>
  );
}

function ChecklistRow({
  item: doc,
  checked,
  onToggle,
}: {
  item: DocumentChecklistItem;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full text-left p-4 sm:px-5 flex items-center space-x-4 hover:bg-[#F5F2EA]/70 transition-colors cursor-pointer"
    >
      <span
        className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
          checked
            ? "bg-[#183A32] border-[#183A32] text-[#E9E5D9]"
            : "border-[#183A32]/35 bg-white"
        }`}
      >
        {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
      </span>
      <div className="flex-1 min-w-0">
        <p
          className={`text-sm font-medium ${
            checked ? "line-through text-[#56615C]" : "text-[#183A32]"
          }`}
        >
          {doc.document}
        </p>
        <p className="text-xs text-[#56615C] mt-0.5">
          {typeof doc.page_reference === "number" && doc.page_reference > 0
            ? `Page ${doc.page_reference}`
            : "Page reference not available"}
        </p>
      </div>
      {doc.mandatory && (
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#8B3A3A]/12 text-[#7A2E2E] border border-[#8B3A3A]/30 flex-shrink-0">
          Required
        </span>
      )}
    </button>
  );
}

function DeadlineCard({ deadline: d }: { deadline: Deadline }) {
  return (
    <div className="bw-card bg-white/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center space-x-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#A8B9A0]/30 border border-[#183A32]/15 flex items-center justify-center flex-shrink-0">
          <Calendar className="w-5 h-5 text-[#183A32]" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#183A32]">{d.event}</p>
          <p className="text-xs text-[#56615C] mt-0.5">
            {typeof d.page_reference === "number" && d.page_reference > 0
              ? `Page ${d.page_reference}`
              : "Page reference not available"}
          </p>
        </div>
      </div>
      <div className="text-sm font-bold text-[#183A32] bg-[#E9E5D9] px-3 py-1.5 rounded-md border border-[#C6A66B]/50 self-start sm:self-auto">
        {d.date}
      </div>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="bw-card bg-white/75 p-10 text-center space-y-2.5">
      <div className="flex justify-center">{icon}</div>
      <p className="text-sm text-[#56615C]">{text}</p>
    </div>
  );
}
