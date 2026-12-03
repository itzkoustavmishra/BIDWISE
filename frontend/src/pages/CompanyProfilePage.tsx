import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  Search,
  Save,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { getProfiles, getProfile, saveProfile } from "../services/api";
import type { CompanyProfile, SavedCompanyProfile } from "../types";

const EMPTY_PROFILE: CompanyProfile = {
  company_name: "",
  business_type: "",
  years_experience: 0,
  annual_turnover: 0,
  certifications: "",
  relevant_experience: "",
};

export default function CompanyProfilePage() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<SavedCompanyProfile[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const [form, setForm] = useState<CompanyProfile>(EMPTY_PROFILE);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    getProfiles()
      .then((res) => {
        if (!active) return;
        setProfiles(res.profiles);
        if (res.profiles.length > 0) {
          applyProfileToForm(res.profiles[0]);
        }
      })
      .catch(() => {
        if (active) setErrorMessage("Could not load saved company profiles from backend.");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadProfiles(selectAfterLoad?: string) {
    setLoadingList(true);
    try {
      const res = await getProfiles();
      setProfiles(res.profiles);
      if (selectAfterLoad) {
        const match = res.profiles.find((p) => p.company_name === selectAfterLoad);
        if (match) applyProfileToForm(match);
      } else if (res.profiles.length > 0 && !selectedName) {
        applyProfileToForm(res.profiles[0]);
      }
    } catch {
      setErrorMessage("Could not load saved company profiles from backend.");
    } finally {
      setLoadingList(false);
    }
  }

  function applyProfileToForm(p: SavedCompanyProfile) {
    setSelectedName(p.company_name);
    setForm({
      company_name: p.company_name,
      business_type: p.business_type,
      years_experience: p.years_experience,
      annual_turnover: p.annual_turnover,
      certifications: p.certifications || "",
      relevant_experience: p.relevant_experience || "",
    });
    setSaveMessage("");
    setErrorMessage("");
  }

  async function handleSelectByName(name: string) {
    setSaveMessage("");
    setErrorMessage("");
    try {
      const fresh = await getProfile(name);
      applyProfileToForm(fresh);
    } catch {
      const local = profiles.find((p) => p.company_name === name);
      if (local) applyProfileToForm(local);
    }
  }

  function startNewProfile() {
    setSelectedName(null);
    setForm(EMPTY_PROFILE);
    setSaveMessage("");
    setErrorMessage("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.company_name.trim() || !form.business_type.trim()) {
      setErrorMessage("Company Name and Business Type are required.");
      return;
    }
    setSaving(true);
    setSaveMessage("");
    setErrorMessage("");
    try {
      const res = await saveProfile({
        ...form,
        company_name: form.company_name.trim(),
        business_type: form.business_type.trim(),
      });
      await loadProfiles(res.company_name);
      setSaveMessage(res.message);
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to save company profile.";
      setErrorMessage(detail);
    } finally {
      setSaving(false);
    }
  }

  const filteredProfiles = profiles.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      p.company_name.toLowerCase().includes(q) ||
      p.business_type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E5D9] text-[#343C38]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-1">
              Bidder Credentials
            </p>
            <h1 className="font-editorial text-3xl font-bold text-[#183A32]">
              Company Profiles
            </h1>
            <p className="text-sm text-[#56615C] mt-1">
              Create, update, and reuse company profiles across tender evaluations.
            </p>
          </div>
          <button
            type="button"
            onClick={startNewProfile}
            className="self-start sm:self-auto px-4 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] text-[#E9E5D9] text-sm font-semibold inline-flex items-center space-x-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C6A66B]" />
            <span>New Profile</span>
          </button>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Saved Profiles List */}
          <aside className="lg:col-span-4 bw-card overflow-hidden">
            <div className="p-4 border-b border-[#183A32]/12 bg-white/60 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-[#183A32]">
                  Saved Profiles ({profiles.length})
                </h2>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-[#56615C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter profiles..."
                  aria-label="Filter saved profiles"
                  className="bw-input !pl-9 text-sm"
                />
              </div>
            </div>

            {loadingList ? (
              <div className="p-8 text-center text-sm text-[#56615C]">Loading profiles...</div>
            ) : filteredProfiles.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#56615C]">
                {profiles.length === 0
                  ? "No saved profiles yet. Create your first profile using the form."
                  : "No profiles match your search."}
              </div>
            ) : (
              <div className="divide-y divide-[#183A32]/10 max-h-[420px] overflow-y-auto">
                {filteredProfiles.map((p) => {
                  const active = selectedName === p.company_name;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectByName(p.company_name)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? "bg-[#183A32] text-[#E9E5D9]" : "hover:bg-white/80"
                      }`}
                    >
                      <p className="font-semibold text-sm truncate">{p.company_name}</p>
                      <p
                        className={`text-xs mt-0.5 truncate ${
                          active ? "text-[#E9E5D9]/80" : "text-[#56615C]"
                        }`}
                      >
                        {p.business_type}
                      </p>
                      <div
                        className={`flex items-center gap-3 text-[11px] mt-2 tabular-nums ${
                          active ? "text-[#C6A66B]" : "text-[#183A32]"
                        }`}
                      >
                        <span>{p.years_experience} yrs exp</span>
                        <span>·</span>
                        <span>INR {p.annual_turnover}L turnover</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Editable Profile Form */}
          <section className="lg:col-span-8 bw-card p-6 sm:p-8 bg-white/80">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-[#183A32]/12">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-[#A8B9A0]/35 border border-[#183A32]/15 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-[#183A32]" />
                </div>
                <div>
                  <h2 className="font-editorial text-xl font-bold text-[#183A32]">
                    {selectedName ? `Edit: ${selectedName}` : "Create Company Profile"}
                  </h2>
                  <p className="text-xs text-[#56615C]">
                    Saving with an existing company name updates that record automatically.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Company Name *
                  </label>
                  <input
                    required
                    value={form.company_name}
                    onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    placeholder="Apex Network Systems Pvt Ltd"
                    className="bw-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Business Type *
                  </label>
                  <input
                    required
                    value={form.business_type}
                    onChange={(e) => setForm({ ...form, business_type: e.target.value })}
                    placeholder="IT Hardware & Networking Supplier"
                    className="bw-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Years of Experience *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={200}
                    value={form.years_experience}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        years_experience: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="bw-input tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Annual Turnover (INR Lakhs) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step={0.01}
                    value={form.annual_turnover}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        annual_turnover: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="bw-input tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Certifications &amp; Registrations
                  </label>
                  <input
                    value={form.certifications}
                    onChange={(e) => setForm({ ...form, certifications: e.target.value })}
                    placeholder="ISO 9001:2015, GST Registration, MSME Udyam"
                    className="bw-input"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#183A32] mb-1.5">
                    Relevant Past Experience
                  </label>
                  <textarea
                    rows={4}
                    value={form.relevant_experience}
                    onChange={(e) => setForm({ ...form, relevant_experience: e.target.value })}
                    placeholder="Describe comparable projects, contract values, and client sectors completed in the last 5 years."
                    className="bw-input resize-y"
                  />
                </div>
              </div>

              {saveMessage && (
                <div className="p-3 rounded-lg bg-[#A8B9A0]/30 border border-[#183A32]/25 text-sm text-[#183A32] flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{saveMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-lg bg-[#8B3A3A]/12 border border-[#8B3A3A]/35 text-sm text-[#7A2E2E] flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    navigate("/analyse", {
                      state: { preselectedCompanyName: form.company_name.trim() },
                    })
                  }
                  disabled={!form.company_name.trim()}
                  className="px-4 py-2.5 rounded-lg border border-[#183A32]/25 bg-white hover:bg-[#F5F2EA] disabled:opacity-50 text-[#183A32] text-sm font-medium inline-flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <span>Use in New Tender Analysis</span>
                  <ArrowRight className="w-4 h-4 text-[#A6864C]" />
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-lg bg-[#183A32] hover:bg-[#224D43] disabled:opacity-60 text-[#E9E5D9] text-sm font-semibold inline-flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 text-[#C6A66B]" />
                  )}
                  <span>{saving ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
