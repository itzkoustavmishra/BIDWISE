import { CheckCircle2, XCircle, HelpCircle } from "lucide-react";

export function RecommendationBadge({ rec }: { rec: string }) {
  const normalized = rec?.toUpperCase().replace(" ", "_") || "REVIEW";
  const cfg: Record<string, { label: string; cls: string }> = {
    BID: {
      label: "Recommend Bid",
      cls: "bg-[#183A32] text-[#E9E5D9] border-[#183A32]",
    },
    REVIEW: {
      label: "Review Carefully",
      cls: "bg-[#C6A66B]/25 text-[#6F5320] border-[#C6A66B]",
    },
    NO_BID: {
      label: "Do Not Bid",
      cls: "bg-[#8B3A3A]/15 text-[#7A2E2E] border-[#8B3A3A]/40",
    },
  };
  const { label, cls } = cfg[normalized] ?? cfg.REVIEW;
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function FindingStatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
    MET: {
      label: "MET",
      cls: "bg-[#A8B9A0]/35 text-[#183A32] border-[#183A32]/25",
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#183A32]" />,
    },
    NOT_MET: {
      label: "NOT MET",
      cls: "bg-[#8B3A3A]/12 text-[#7A2E2E] border-[#8B3A3A]/35",
      icon: <XCircle className="w-3.5 h-3.5 text-[#8B3A3A]" />,
    },
    NEEDS_VERIFICATION: {
      label: "VERIFY",
      cls: "bg-[#C6A66B]/25 text-[#6F5320] border-[#C6A66B]/60",
      icon: <HelpCircle className="w-3.5 h-3.5 text-[#8C6828]" />,
    },
  };
  const item = cfg[status] ?? cfg.NEEDS_VERIFICATION;
  return (
    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${item.cls}`}>
      {item.icon}
      <span>{item.label}</span>
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const cfg: Record<string, string> = {
    HIGH: "bg-[#8B3A3A]/15 text-[#7A2E2E] border-[#8B3A3A]/40",
    MEDIUM: "bg-[#C6A66B]/25 text-[#6F5320] border-[#C6A66B]/60",
    LOW: "bg-[#A8B9A0]/30 text-[#183A32] border-[#183A32]/20",
  };
  const cls = cfg[severity?.toUpperCase()] ?? cfg.LOW;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {severity}
    </span>
  );
}

export function AnalysisModeBadge({
  isDemo,
  analysisMode,
}: {
  isDemo?: boolean;
  analysisMode?: string;
}) {
  if (isDemo || analysisMode === "demo") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#C6A66B]/30 text-[#6F5320] border border-[#C6A66B]">
        DEMO · Simulated
      </span>
    );
  }
  if (analysisMode === "live_ai") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#A8B9A0]/35 text-[#183A32] border border-[#183A32]/25">
        Live AI
      </span>
    );
  }
  return null;
}
