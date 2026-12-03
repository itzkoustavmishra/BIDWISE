import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Upload,
  Building2,
  ChevronRight,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  FileText,
  X,
  Eye,
  CheckCircle2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { uploadPdf, saveProfile, getProfiles, analyseTender } from "../services/api";
import type { CompanyProfile, SavedCompanyProfile, UploadResult } from "../types";

type Step = "upload" | "profile" | "analysing";

export default function AnalysePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInput = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Extracted PDF text preview state
  const [showPreview, setShowPreview] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);

  // Saved profiles from backend
  const [savedProfiles, setSavedProfiles] = useState<SavedCompanyProfile[]>([]);
  const [selectedSavedName, setSelectedSavedName] = useState<string>("");

  const [profile, setProfile] = useState<CompanyProfile>({
    company_name: "",
    business_type: "",
    years_experience: 0,
    annual_turnover: 0,
    certifications: "",
    relevant_experience: "",
  });

  useEffect(() => {
    const preselected = (location.state as { preselectedCompanyName?: string } | null)
      ?.preselectedCompanyName;

    getProfiles()
      .then((res) => {
        setSavedProfiles(res.profiles);
        if (preselected) {
          const match = res.profiles.find((p) => p.company_name === preselected);
          if (match) {
            applySavedProfile(match);
          }
        }
      })
      .catch(() => {
        // Backend may not have profiles yet; user can still enter manually
      });
  }, [location.state]);

  function applySavedProfile(p: SavedCompanyProfile) {
    setSelectedSavedName(p.company_name);
    setProfile({
      company_name: p.company_name,
      business_type: p.business_type,
      years_experience: p.years_experience,
      annual_turnover: p.annual_turnover,
      certifications: p.certifications || "",
      relevant_experience: p.relevant_experience || "",
    });
  }

  function handleSelectSavedProfile(name: string) {
    setSelectedSavedName(name);
    if (!name) {
      setProfile({
        company_name: "",
        business_type: "",
        years_experience: 0,
        annual_turnover: 0,
        certifications: "",
        relevant_experience: "",
      });
      return;
    }
    const found = savedProfiles.find((p) => p.company_name === name);
    if (found) applySavedProfile(found);
  }

  // --- Upload handlers ---
  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Only PDF files are accepted. Please select a valid .pdf document.");
      return;
    }
    setUploadError("");
    setUploading(true);
    setUploadProgress(0);
    setSelectedFileName(file.name);

    try {
      const result = await uploadPdf(file, (pct) => setUploadProgress(pct));
      setUploadResult(result);
      setPreviewPage(1);
      setStep("profile");
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Upload failed. Verify the backend server is running on port 8000.";
      setUploadError(detail);
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  // --- Profile + Analysis ---
  async function handleAnalyse(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadResult) return;
    if (!profile.company_name.trim() || !profile.business_type.trim()) {
      setProfileError("Company Name and Business Type are required.");
      return;
    }
    setProfileError("");
    setStep("analysing");

    const cleanedProfile: CompanyProfile = {
      ...profile,
      company_name: profile.company_name.trim(),
      business_type: profile.business_type.trim(),
    };

    try {
      await saveProfile(cleanedProfile);
      const result = await analyseTender({
        tender_filename: uploadResult.filename,
        tender_pages: uploadResult.pages,
        full_text: uploadResult.pages
          .map((p) => `[Page ${p.page_number}]\n${p.text}`)
          .join("\n\n"),
        company: cleanedProfile,
      });
      navigate(`/results/${result.analysis_id}`);
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Tender analysis failed. Please verify the backend connection and try again.";
      setProfileError(detail);
      setStep("profile");
    }
  }

  const activePreviewText =
    uploadResult?.pages.find((p) => p.page_number === previewPage)?.text || "";

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E5D9] text-[#343C38]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Header & Stepper */}
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-1">
              New Evaluation
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#183A32]">
              Tender Eligibility &amp; Risk Analysis
            </h1>
          </div>

          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <StepDot
              n={1}
              label="Upload Tender"
              active={step === "upload"}
              done={step !== "upload"}
            />
            <div className="w-10 sm:w-16 h-px bg-[#183A32]/25" />
            <StepDot
              n={2}
              label="Company Profile"
              active={step === "profile"}
              done={step === "analysing"}
            />
            <div className="w-10 sm:w-16 h-px bg-[#183A32]/25" />
            <StepDot n={3} label="AI Analysis" active={step === "analysing"} done={false} />
          </div>
        </div>

        {/* Step 1: Upload */}
        {step === "upload" && (
          <section className="bw-card p-6 sm:p-10 bg-white/80">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInput.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !uploading) {
                  fileInput.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-xl p-8 sm:p-14 text-center transition-all ${
                uploading ? "cursor-wait opacity-90" : "cursor-pointer"
              } ${
                isDragging
                  ? "border-[#183A32] bg-[#A8B9A0]/20"
                  : "border-[#183A32]/25 hover:border-[#C6A66B] hover:bg-[#F5F2EA]"
              }`}
            >
              <input
                ref={fileInput}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = "";
                }}
              />

              <div className="w-16 h-16 rounded-full bg-[#A8B9A0]/30 border border-[#183A32]/15 flex items-center justify-center mx-auto mb-4">
                {uploading ? (
                  <Loader2 className="w-8 h-8 text-[#183A32] animate-spin" />
                ) : (
                  <Upload className="w-8 h-8 text-[#183A32]" />
                )}
              </div>

              {uploading ? (
                <div className="max-w-sm mx-auto space-y-3">
                  <h2 className="font-editorial text-xl font-bold text-[#183A32]">
                    Uploading &amp; Extracting Text...
                  </h2>
                  <p className="text-xs text-[#56615C] truncate">{selectedFileName}</p>
                  <div className="w-full h-2 rounded-full bg-[#E9E5D9] overflow-hidden border border-[#183A32]/15">
                    <div
                      className="h-full bg-[#183A32] transition-all duration-200"
                      style={{ width: `${Math.max(uploadProgress, 15)}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#56615C] tabular-nums">
                    {uploadProgress < 100
                      ? `Uploading (${uploadProgress}%)`
                      : "Extracting pages with pdfplumber..."}
                  </p>
                </div>
              ) : (
                <>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#183A32] mb-2">
                    Upload Tender PDF
                  </h2>
                  <p className="text-sm text-[#343C38] mb-1">
                    Drag and drop your tender document here, or{" "}
                    <span className="font-semibold text-[#183A32] underline">
                      click to browse
                    </span>
                  </p>
                  <p className="text-xs text-[#56615C]">
                    PDF documents only · Text is extracted page-by-page for citation accuracy
                  </p>
                </>
              )}
            </div>

            {uploadError && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-lg bg-[#8B3A3A]/12 border border-[#8B3A3A]/35 flex items-center space-x-2.5 text-sm text-[#7A2E2E]"
              >
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </section>
        )}

        {/* Step 2: Profile + Extracted Preview */}
        {step === "profile" && uploadResult && (
          <form onSubmit={handleAnalyse} className="space-y-6">
            {/* Uploaded file summary + toggle preview */}
            <div className="bw-card bg-white/85 overflow-hidden">
              <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#A8B9A0]/35 border border-[#183A32]/15 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-[#183A32]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#183A32] truncate">
                      {uploadResult.filename}
                    </p>
                    <p className="text-xs text-[#56615C]">
                      {uploadResult.total_pages} page{uploadResult.total_pages === 1 ? "" : "s"}{" "}
                      extracted successfully
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="px-3 py-1.5 rounded-md border border-[#183A32]/20 bg-[#F5F2EA] hover:bg-[#E9E5D9] text-xs font-semibold text-[#183A32] inline-flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showPreview ? "Hide Extracted Text" : "Preview Extracted Pages"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadResult(null);
                      setShowPreview(false);
                      setStep("upload");
                    }}
                    className="p-1.5 rounded-md text-[#56615C] hover:text-[#7A2E2E] hover:bg-[#8B3A3A]/10 cursor-pointer"
                    title="Replace uploaded PDF"
                    aria-label="Replace uploaded PDF"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showPreview && (
                <div className="border-t border-[#183A32]/12 bg-[#F5F2EA] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#183A32] inline-flex items-center space-x-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#A6864C]" />
                      <span>Extracted Page Text</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {uploadResult.pages.map((p) => (
                        <button
                          key={p.page_number}
                          type="button"
                          onClick={() => setPreviewPage(p.page_number)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                            previewPage === p.page_number
                              ? "bg-[#183A32] text-[#E9E5D9]"
                              : "bg-white text-[#343C38] border border-[#183A32]/15 hover:border-[#C6A66B]"
                          }`}
                        >
                          Page {p.page_number}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="p-3.5 rounded-lg bg-white border border-[#183A32]/15 text-xs text-[#343C38] whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed">
                    {activePreviewText || "No extractable text on this page."}
                  </pre>
                </div>
              )}
            </div>

            {/* Company Profile Card */}
            <div className="bw-card p-6 sm:p-8 bg-white/85 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#183A32]/12">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg bg-[#A8B9A0]/35 border border-[#183A32]/15 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-[#183A32]" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-xl font-bold text-[#183A32]">
                      Company Profile
                    </h2>
                    <p className="text-xs text-[#56615C]">
                      Enter details or choose a previously saved profile
                    </p>
                  </div>
                </div>

                {savedProfiles.length > 0 && (
                  <div className="sm:w-64">
                    <select
                      value={selectedSavedName}
                      onChange={(e) => handleSelectSavedProfile(e.target.value)}
                      aria-label="Load saved company profile"
                      className="bw-input text-xs"
                    >
                      <option value="">-- Enter new company profile --</option>
                      {savedProfiles.map((p) => (
                        <option key={p.id} value={p.company_name}>
                          {p.company_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <FormField label="Company Name" required>
                  <input
                    required
                    value={profile.company_name}
                    onChange={(e) => setProfile({ ...profile, company_name: e.target.value })}
                    placeholder="Acme Construction Ltd"
                    className="bw-input"
                  />
                </FormField>

                <FormField label="Business Type" required>
                  <input
                    required
                    value={profile.business_type}
                    onChange={(e) => setProfile({ ...profile, business_type: e.target.value })}
                    placeholder="IT Hardware / Civil Engineering / Consulting"
                    className="bw-input"
                  />
                </FormField>

                <FormField label="Years of Experience" required>
                  <input
                    required
                    type="number"
                    min={0}
                    max={200}
                    value={profile.years_experience}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        years_experience: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="bw-input tabular-nums"
                  />
                </FormField>

                <FormField label="Annual Turnover (INR Lakhs)" required>
                  <input
                    required
                    type="number"
                    min={0}
                    step={0.01}
                    value={profile.annual_turnover}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        annual_turnover: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="bw-input tabular-nums"
                  />
                </FormField>

                <FormField label="Certifications" className="sm:col-span-2">
                  <input
                    value={profile.certifications}
                    onChange={(e) => setProfile({ ...profile, certifications: e.target.value })}
                    placeholder="ISO 9001:2015, GST Registered, MSME Registration"
                    className="bw-input"
                  />
                </FormField>

                <FormField label="Relevant Past Experience" className="sm:col-span-2">
                  <textarea
                    rows={3}
                    value={profile.relevant_experience}
                    onChange={(e) =>
                      setProfile({ ...profile, relevant_experience: e.target.value })
                    }
                    placeholder="Summarize comparable contracts, delivery capacity, and domain experience."
                    className="bw-input resize-y"
                  />
                </FormField>
              </div>

              {profileError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#8B3A3A]/12 border border-[#8B3A3A]/35 flex items-center space-x-2 text-sm text-[#7A2E2E]"
                >
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep("upload")}
                  className="px-4 py-2.5 rounded-lg border border-[#183A32]/25 bg-white hover:bg-[#F5F2EA] text-[#183A32] text-sm font-medium inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Change PDF</span>
                </button>

                <button
                  type="submit"
                  className="px-7 py-3 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                >
                  <span>Analyse Tender</span>
                  <ChevronRight className="w-4 h-4 text-[#C6A66B]" />
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Step 3: Analysing */}
        {step === "analysing" && (
          <section className="bw-card p-10 sm:p-16 text-center bg-white/85 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#A8B9A0]/30 border border-[#183A32]/15 flex items-center justify-center mx-auto">
              <Loader2 className="w-8 h-8 text-[#183A32] animate-spin" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#183A32]">
              Analysing Tender Against Your Profile...
            </h2>
            <p className="text-sm text-[#343C38] max-w-md mx-auto leading-relaxed">
              BIDWISE is saving your profile, matching tender criteria against company capabilities,
              and verifying page citations. If live Gemini AI is unavailable, a clearly labelled
              Simulated Demo Mode report will be generated instead.
            </p>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

function StepDot({
  n,
  label,
  active,
  done,
}: {
  n: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className="flex flex-col items-center space-y-1.5">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors border ${
          done
            ? "bg-[#A8B9A0] border-[#183A32] text-[#183A32]"
            : active
              ? "bg-[#183A32] border-[#183A32] text-[#C6A66B]"
              : "bg-white border-[#183A32]/25 text-[#56615C]"
        }`}
      >
        {done ? "✓" : n}
      </div>
      <span
        className={`text-xs font-medium ${
          active || done ? "text-[#183A32]" : "text-[#56615C]"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function FormField({
  label,
  children,
  required,
  className,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
        {label}
        {required && <span className="text-[#A6864C] ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
