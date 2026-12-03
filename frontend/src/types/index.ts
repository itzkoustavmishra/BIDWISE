// TypeScript types shared across the frontend.

export interface Finding {
  category: string;
  requirement: string;
  status: "MET" | "NOT_MET" | "NEEDS_VERIFICATION";
  evidence_from_tender: string;
  page_references: number[];
  company_position: string;
  is_critical: boolean;
}

export interface RiskWarning {
  warning: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  page_references: number[];
}

export interface DocumentChecklistItem {
  document: string;
  mandatory: boolean;
  page_reference?: number | null;
}

export interface Deadline {
  event: string;
  date: string;
  page_reference?: number | null;
}

export interface AnalysisResult {
  tender_summary: string;
  findings: Finding[];
  risk_warnings: RiskWarning[];
  document_checklist: DocumentChecklistItem[];
  deadlines: Deadline[];
  bid_score: number;
  recommendation: "BID" | "REVIEW" | "NO_BID";
  recommendation_reasons: string[];
  disclaimer: string;
  analysis_mode?: "live_ai" | "demo";
  is_demo?: boolean;
  model_used?: string | null;
  demo_reason?: string | null;
}

export interface SavedAnalysis {
  id: number;
  company_name: string;
  tender_filename: string;
  bid_score: number;
  recommendation: string;
  is_demo?: boolean;
  analysis_mode?: string;
  model_used?: string | null;
  created_at: string;
}

export interface CompanyProfile {
  company_name: string;
  business_type: string;
  years_experience: number;
  annual_turnover: number;
  certifications: string;
  relevant_experience: string;
}

export interface SavedCompanyProfile extends CompanyProfile {
  id: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface UploadResult {
  success: boolean;
  filename: string;
  total_pages: number;
  full_text: string;
  pages: Array<{ page_number: number; text: string }>;
  message: string;
}
