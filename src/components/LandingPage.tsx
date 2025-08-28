import React from "react";
import { LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";
import ComingSoonModal from "./ComingSoonModal";
import CreateBidModal from "./CreateBidModal";

// --- Tiny brand palette (from guide | tweak in one place) ---
const COLORS = {
  navy: "#0B1C3F",
  gold: "#B59A63",
  slate: "#334155",
  offWhite: "#F7F7F7",
};

// Optional: drop a PNG at public/brand/castle-primary.png
const LOGO_SRC = "/brand/castle-primary.png"; // falls back to text if missing

interface LandingPageProps {
  onLaunchFundingApp: () => void;
}

export default function LandingPage({ onLaunchFundingApp }: LandingPageProps) {
  const [showComingSoonModal, setShowComingSoonModal] = React.useState(false);
  const [showBidModal, setShowBidModal] = React.useState(false);

  const features = [
    { key: "initial", label: "Initial Interview", emoji: "🗣️" },
    { key: "fact", label: "Fact Find", emoji: "🧾" },
    { key: "assessment", label: "Assessment", emoji: "📊" },
    { key: "funding", label: "Funding Position", emoji: "🏦" },
    { key: "bid", label: "BID", emoji: "✅" },
  ];

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      console.log('User logged out successfully');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const onSelect = (key: string) => {
    if (key === "funding") {
      onLaunchFundingApp();
    } else if (key === "bid") {
      setShowBidModal(true);
    } else {
      // Show coming soon modal for other workflows
      setShowComingSoonModal(true);
    }
  };

  return (
    <div className="min-h-screen bg-white text-lg flex flex-col">
      {/* Brand Bar (outer = white) */}
      <header
        className="w-full border-b border-neutral-200/70 bg-white"
        style={{ color: COLORS.navy }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          {/* Logo (img if available, else text) */}
          <div className="flex items-center gap-3">
            <img
              src={LOGO_SRC}
              onError={(e) => {
                // Fallback to text if image isn't there
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
              alt="Castle Finance Solutions"
              className="h-8 w-auto"
            />
            <span className="hidden text-lg font-semibold sm:inline" style={{ color: COLORS.navy }}>
              Castle Finance Solutions
            </span>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-sm font-medium" style={{ color: COLORS.slate }}>
              Beta
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors hover:bg-gray-50"
              style={{ color: COLORS.slate }}
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Inner app window (reverse) */}
      <main className="mx-auto flex-1 flex items-center justify-center p-5 sm:p-8">
        <section
          className="rounded-2xl shadow-xl animate-in fade-in-0 zoom-in-50 duration-500"
          style={{ background: COLORS.navy }}
        >
          {/* Title row */}
          <div className="text-center px-8 py-6 sm:px-10">
            <h1 className="text-xl font-semibold text-white">Select A Workflow</h1>
          </div>

          {/* Tiles (flex so last row centers) */}
          <div className="flex flex-wrap justify-center gap-8 px-6 pb-10 pt-4 sm:gap-10 sm:px-8">
            {features.map((f) => (
              <button
                key={f.key}
                onClick={() => onSelect(f.key)}
                className="group w-[320px] cursor-pointer rounded-xl border bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-[1px] hover:shadow-md active:translate-y-0"
                style={{ borderColor: COLORS.offWhite }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-4xl" aria-hidden>
                    {f.emoji}
                  </span>
                  <div>
                    <div className="text-xl font-semibold" style={{ color: COLORS.navy }}>
                      {f.label}
                    </div>
                    <div className="text-sm" style={{ color: COLORS.slate }}>
                      Open {f.label}
                    </div>
                  </div>
                </div>
                <div className="mt-4 h-[3px] w-full rounded-full" style={{ background: COLORS.offWhite }}>
                  <div
                    className="h-[3px] rounded-full transition-all group-hover:w-4/5"
                    style={{ width: "45%", background: COLORS.gold }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Footer (outer = white) */}
      <footer className="mx-auto px-6 pb-8 pt-2 text-center text-xs" style={{ color: COLORS.slate }}>
        © 2025 Steel City AI
      </footer>

      {/* Coming Soon Modal */}
      <ComingSoonModal 
        isOpen={showComingSoonModal}
        onClose={() => setShowComingSoonModal(false)}
      />

      {/* BID Modal */}
      <CreateBidModal 
        isOpen={showBidModal}
        onClose={() => setShowBidModal(false)}
      />
    </div>
  );
}