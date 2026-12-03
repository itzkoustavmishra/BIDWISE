/**
 * API service layer.
 * All backend calls go through here. API keys live on the backend only.
 */
import axios from "axios";
import type {
  CompanyProfile,
  SavedCompanyProfile,
  AnalysisResult,
  SavedAnalysis,
  UploadResult,
} from "../types";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
});

// --- Health ---
export async function healthCheck(): Promise<{ status: string; message: string }> {
  const r = await api.get("/health");
  return r.data;
}

// --- Upload PDF ---
export async function uploadPdf(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  const r = await api.post("/api/upload-pdf", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (onProgress && evt.total) {
        onProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
      }
    },
  });
  return r.data;
}

// --- Company Profile ---
export async function saveProfile(
  profile: CompanyProfile,
): Promise<{ id: number; company_name: string; message: string }> {
  const r = await api.post("/api/company-profile", profile);
  return r.data;
}

export async function getProfiles(): Promise<{
  count: number;
  profiles: SavedCompanyProfile[];
}> {
  const r = await api.get("/api/company-profiles");
  return r.data;
}

export async function getProfile(companyName: string): Promise<SavedCompanyProfile> {
  const r = await api.get(`/api/company-profile/${encodeURIComponent(companyName)}`);
  return r.data;
}

// --- Analyse Tender ---
export interface AnalyseRequest {
  tender_filename: string;
  tender_pages: Array<{ page_number: number; text: string }>;
  full_text: string;
  company: CompanyProfile;
}

export interface AnalyseResponse {
  analysis_id: number;
  tender_filename: string;
  company_name: string;
  bid_score: number;
  recommendation: string;
  result: AnalysisResult;
  message: string;
}

export async function analyseTender(req: AnalyseRequest): Promise<AnalyseResponse> {
  const r = await api.post("/api/analyse-tender", req);
  return r.data;
}

// --- History ---
export async function getAnalyses(): Promise<{ count: number; analyses: SavedAnalysis[] }> {
  const r = await api.get("/api/analyses");
  return r.data;
}

export async function getAnalysisById(id: number): Promise<{ id: number; company_name: string; tender_filename: string; bid_score: number; recommendation: string; result: AnalysisResult; created_at: string }> {
  const r = await api.get(`/api/analysis/${id}`);
  return r.data;
}

export default api;