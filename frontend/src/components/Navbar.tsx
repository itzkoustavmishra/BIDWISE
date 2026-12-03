import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Target, Menu, X, Plus, LayoutDashboard, FileSearch, Building2 } from "lucide-react";

interface NavbarProps {
  variant?: "app" | "landing";
}

export default function Navbar({ variant = "app" }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/analyse", label: "Analyse Tender", icon: FileSearch },
    { to: "/profile", label: "Company Profile", icon: Building2 },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="no-print sticky top-0 z-30 bg-[#183A32] text-[#E9E5D9] border-b border-[#C6A66B]/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center space-x-3 group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-lg bg-[#C6A66B] text-[#183A32] flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
              <Target className="w-5 h-5" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-xl font-editorial font-bold tracking-wide text-[#E9E5D9]">
                BIDWISE
              </span>
              <span className="hidden sm:inline text-[11px] uppercase tracking-[0.18em] text-[#C6A66B] font-medium">
                Tender Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1" aria-label="Main navigation">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#224D43] text-[#E9E5D9] border border-[#C6A66B]/50"
                      : "text-[#E9E5D9]/80 hover:text-[#E9E5D9] hover:bg-[#224D43]/60"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#C6A66B]" : "text-[#A8B9A0]"}`} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right CTA */}
          <div className="hidden md:flex items-center space-x-3">
            {variant === "landing" ? (
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="px-4 py-2 rounded-md bg-[#C6A66B] hover:bg-[#B59457] text-[#183A32] text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Platform
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/analyse")}
                className="px-4 py-2 rounded-md bg-[#C6A66B] hover:bg-[#B59457] text-[#183A32] text-sm font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Analysis</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-[#E9E5D9] hover:bg-[#224D43] focus:outline-none focus:ring-2 focus:ring-[#C6A66B]"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-[#112923] border-t border-[#C6A66B]/25 px-4 py-3 space-y-1.5">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center space-x-3 px-3.5 py-3 rounded-md text-base font-medium transition-colors ${
                  active
                    ? "bg-[#183A32] text-[#E9E5D9] border border-[#C6A66B]/50"
                    : "text-[#E9E5D9]/85 hover:bg-[#183A32]/70"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "text-[#C6A66B]" : "text-[#A8B9A0]"}`} />
                <span>{label}</span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[#C6A66B]/20">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate("/analyse");
              }}
              className="w-full py-3 px-4 rounded-md bg-[#C6A66B] hover:bg-[#B59457] text-[#183A32] font-semibold text-sm flex items-center justify-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Start New Tender Analysis</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
