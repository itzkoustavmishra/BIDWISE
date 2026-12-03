import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Shield,
  Scale,
  ArrowRight,
  CheckCircle2,
  Building2,
  BookOpen,
  AlertTriangle,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload Tender PDF",
    summary: "Page-level text extraction preserves exact [Page N] anchors.",
    detail:
      "Drop any multi-page tender notice or RFP PDF. BIDWISE extracts clean text page-by-page without discarding page boundaries, ensuring every extracted requirement traces back to its source page.",
    route: "/analyse",
    cta: "Upload a Tender",
  },
  {
    step: "02",
    title: "Attach Company Profile",
    summary: "Match tender criteria against your turnover, experience, and certifications.",
    detail:
      "Select a saved company profile or enter your years of experience, annual turnover (INR lakhs), certifications, and relevant project history so requirements are evaluated against real company facts.",
    route: "/profile",
    cta: "Manage Profiles",
  },
  {
    step: "03",
    title: "Evidence & Risk Review",
    summary: "Gemini AI compares every clause and flags missing proof or disqualifiers.",
    detail:
      "Each eligibility, financial, technical, and documentation rule is categorized as MET, NOT MET, or NEEDS VERIFICATION alongside verbatim tender evidence and risk severity.",
    route: "/analyse",
    cta: "Run Analysis",
  },
  {
    step: "04",
    title: "Bid Decision Report",
    summary: "Receive a 0–100 Bid Score, BID / REVIEW / NO BID verdict, and checklist.",
    detail:
      "Review transparent score reasoning, interactive compliance checklists, and submission deadlines—all saved in your Dashboard history for team review.",
    route: "/dashboard",
    cta: "View Dashboard",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const currentStep = WORKFLOW_STEPS[activeStep];

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E5D9] text-[#343C38]">
      <Navbar variant="landing" />

      {/* Hero Section */}
      <section className="bg-[#183A32] text-[#E9E5D9] border-b border-[#C6A66B]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full border border-[#C6A66B]/50 bg-[#224D43] text-[#C6A66B] text-xs font-semibold uppercase tracking-[0.15em]">
                <span>Tender Intelligence &amp; Bid Governance</span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-5xl lg:text-[3.25rem] font-bold leading-tight text-[#E9E5D9]">
                Don&apos;t just find tenders.{" "}
                <span className="text-[#C6A66B]">Know whether you should bid.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#E9E5D9]/85 leading-relaxed max-w-2xl">
                BIDWISE evaluates complex tender PDFs against your company profile—surfacing
                eligibility gaps, mandatory documents, deadlines, and disqualification risks with
                verifiable page citations.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate("/analyse")}
                  className="px-6 py-3.5 rounded-lg bg-[#C6A66B] hover:bg-[#B59457] text-[#183A32] font-semibold text-base transition-colors inline-flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <span>Start Tender Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="px-6 py-3.5 rounded-lg border border-[#E9E5D9]/35 hover:border-[#C6A66B] text-[#E9E5D9] hover:bg-[#224D43] font-medium text-base transition-colors inline-flex items-center justify-center cursor-pointer"
                >
                  Open Dashboard
                </button>
              </div>
            </div>

            {/* Executive Summary Card */}
            <div className="lg:col-span-5">
              <div className="bg-[#112923] border border-[#C6A66B]/35 rounded-xl p-6 space-y-5 shadow-lg">
                <div className="flex items-center justify-between border-b border-[#E9E5D9]/15 pb-3">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#C6A66B] font-semibold">
                    Decision Framework
                  </span>
                  <span className="text-xs text-[#A8B9A0]">Page-Grounded</span>
                </div>

                <div className="space-y-3.5">
                  <FrameworkRow
                    icon={<FileText className="w-4 h-4 text-[#C6A66B]" />}
                    title="Verbatim Evidence"
                    desc="Every finding pairs the tender requirement with direct text evidence and source page numbers."
                  />
                  <FrameworkRow
                    icon={<Scale className="w-4 h-4 text-[#C6A66B]" />}
                    title="Transparent Scoring"
                    desc="Clear deductions for critical unmet criteria, missing documents, and items needing verification."
                  />
                  <FrameworkRow
                    icon={<Shield className="w-4 h-4 text-[#C6A66B]" />}
                    title="Disqualification Radar"
                    desc="Highlights high-severity compliance clauses and submission deadlines before effort is spent."
                  />
                </div>

                <div className="pt-3 border-t border-[#E9E5D9]/15 flex items-center justify-between text-xs text-[#E9E5D9]/75">
                  <span>Verdicts: BID · REVIEW · NO BID</span>
                  <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    className="text-[#C6A66B] hover:underline font-medium inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Set Company Profile</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Core Capabilities */}
        <section>
          <div className="max-w-2xl mb-8">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-2">
              Core Capabilities
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#183A32]">
              Built for disciplined bid/no-bid decisions
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <CapabilityCard
              icon={<BookOpen className="w-5 h-5 text-[#183A32]" />}
              title="Structured Requirement Extraction"
              description="Extracts eligibility thresholds, financial turnover rules, mandatory forms, and key dates directly from uploaded PDFs."
            />
            <CapabilityCard
              icon={<Building2 className="w-5 h-5 text-[#183A32]" />}
              title="Reusable Company Profiles"
              description="Maintain your organization's turnover, experience, and certifications once and reuse them across multiple tender evaluations."
            />
            <CapabilityCard
              icon={<CheckCircle2 className="w-5 h-5 text-[#183A32]" />}
              title="Actionable Bid Checklists"
              description="Track mandatory documents, inspect risk warnings by severity, and distinguish Live AI findings from Simulated Demo Mode."
            />
          </div>
        </section>

        {/* Interactive Workflow Explorer */}
        <section className="bw-card p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#183A32]/15">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-1">
                Interactive Workflow
              </p>
              <h2 className="font-editorial text-2xl font-bold text-[#183A32]">
                How BIDWISE evaluates a tender
              </h2>
            </div>
            <span className="text-xs text-[#56615C]">Select a stage below to inspect</span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {WORKFLOW_STEPS.map((item, idx) => {
                const selected = idx === activeStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`text-left p-4 rounded-lg border transition-all cursor-pointer ${
                      selected
                        ? "bg-[#183A32] text-[#E9E5D9] border-[#183A32] shadow-sm"
                        : "bg-white/80 hover:bg-white text-[#343C38] border-[#183A32]/15"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-bold tracking-widest ${
                          selected ? "text-[#C6A66B]" : "text-[#A6864C]"
                        }`}
                      >
                        STEP {item.step}
                      </span>
                    </div>
                    <p className="font-semibold text-sm">{item.title}</p>
                    <p
                      className={`text-xs mt-1 ${
                        selected ? "text-[#E9E5D9]/80" : "text-[#56615C]"
                      }`}
                    >
                      {item.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-[#183A32]/15 p-6 sm:p-8 flex flex-col justify-between min-h-[260px]">
              <div>
                <span className="inline-block px-2.5 py-1 rounded-md bg-[#A8B9A0]/30 text-[#183A32] text-xs font-semibold mb-4">
                  Stage {currentStep.step} of 04
                </span>
                <h3 className="font-editorial text-2xl font-bold text-[#183A32] mb-3">
                  {currentStep.title}
                </h3>
                <p className="text-[#343C38] leading-relaxed text-sm sm:text-base">
                  {currentStep.detail}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-[#183A32]/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#56615C]">
                  Connected to FastAPI + SQLite + Gemini AI
                </span>
                <button
                  type="button"
                  onClick={() => navigate(currentStep.route)}
                  className="px-4 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold inline-flex items-center space-x-2 transition-colors cursor-pointer"
                >
                  <span>{currentStep.cta}</span>
                  <ArrowRight className="w-4 h-4 text-[#C6A66B]" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Advisory Notice */}
        <section className="rounded-xl bg-[#F5F2EA] border border-[#C6A66B]/60 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-[#8C6828] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#183A32]">
                Advisory Decision-Support Only
              </p>
              <p className="text-xs sm:text-sm text-[#56615C]">
                BIDWISE supports bid qualification review. Final eligibility and compliance
                determination always remain with the tendering authority.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/analyse")}
            className="px-5 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            Run an Evaluation
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function FrameworkRow({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start space-x-3">
      <div className="w-8 h-8 rounded-md bg-[#183A32] border border-[#C6A66B]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-[#E9E5D9]">{title}</p>
        <p className="text-xs text-[#E9E5D9]/75 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function CapabilityCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bw-card p-6 hover:border-[#C6A66B] transition-colors">
      <div className="w-10 h-10 rounded-lg bg-[#A8B9A0]/35 border border-[#183A32]/15 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-editorial text-lg font-bold text-[#183A32] mb-2">{title}</h3>
      <p className="text-sm text-[#56615C] leading-relaxed">{description}</p>
    </div>
  );
}
