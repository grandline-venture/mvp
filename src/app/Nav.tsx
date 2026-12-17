"use client";
import React, { useState, useEffect, useRef } from "react";

export type UserTier = "standard" | "premium";
export type HubTab =
  | "Terminal"
  | "Explore"
  | "F&O"
  | "PortfolioDetail"
  | "My Stocks"
  | "Orders"
  | "Watchlist"
  | "Screeners"
  | "Wallet"
  | "P&L Calendar"
  | "IPOs";

export type ProWorkspaceTarget =
  | "L2_DESK"
  | "MONEY_FLOW"
  | "FO_XRAY"
  | "OI_OPTIONS"
  | "FO_RADAR"
  | "PRO_JOURNAL"
  | "MAESTRO_GRID";

const C = {
  bg: "#05080D",
  surface: "#0A1018",
  surfaceAlt: "#070C12",
  border: "#17232D",
  borderActive: "#253848",
  proBlue: "#1D4ED8",
  proBlueMid: "#2563EB",
  proBlueLight: "#60A5FA",
  proBlueGlow: "rgba(37, 99, 235, 0.14)",
  bull: "#00D99A",
  amber: "#F59E0B",
  white: "#E5EDF4",
  text: "#CBD5E1",
  textSub: "#94A3B8",
  textDim: "#64748B",
};

const FONT_DISPLAY = "var(--font-inter), 'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_BODY = "var(--font-inter), 'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO = "var(--font-jetbrains-mono), 'JetBrains Mono', 'Consolas', monospace";

function LogoIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="4" fill="#0A1018" stroke="#1E3044" strokeWidth="1.5" />
      <rect x="6" y="19" width="3.2" height="7" fill="#3B82F6" />
      <rect x="11.5" y="13.5" width="3.2" height="12.5" fill="#60A5FA" />
      <rect x="17" y="9" width="3.2" height="17" fill="#00D99A" />
      <path d="M5.5 22 L13 15 L18.5 16.5 L26 7" stroke="#E5EDF4" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="26" cy="7" r="1.8" fill="#00D99A" />
    </svg>
  );
}

function PortfolioBriefcaseIcon({ size = 14, color = "#60A5FA" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

export interface NavProps {
  page: string;
  isLoggedIn: boolean;
  userTier: UserTier;
  onToggleTier: (tier: UserTier) => void;
  onNavigate: (page: string) => void;
  onOpenHubTab?: (tab: HubTab) => void;
  onOpenProWorkspace?: (workspace: ProWorkspaceTarget) => void;
  onLogout: () => void;
}

export default function Nav({
  page,
  isLoggedIn,
  userTier,
  onToggleTier,
  onNavigate,
  onOpenHubTab,
  onOpenProWorkspace,
  onLogout,
}: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (navRef.current && e.target instanceof Node && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
        setOpenSub(0);
        setMobileOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setOpenSub(0);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const productsMenu = [
    {
      label: "Trading & Terminal Suite",
      columns: [
        {
          title: "Execution & Depth",
          items: [
            { label: "Standard Multi-Asset Terminal", target: "Hub", hubTab: "Terminal" as HubTab, tier: "standard" as UserTier },
            { label: "F1 · Pro L2 Market Depth Desk", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "L2_DESK" as ProWorkspaceTarget },
            { label: "F2 · Money Flow Sankey", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "MONEY_FLOW" as ProWorkspaceTarget },
            { label: "F3 · F&O Order-Flow X-Ray", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "FO_XRAY" as ProWorkspaceTarget },
            { label: "F4 · Options & OI Walls", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "OI_OPTIONS" as ProWorkspaceTarget },
            { label: "F5 · IV, Basis & Regime Radar", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "FO_RADAR" as ProWorkspaceTarget },
          ],
        },
      ],
    },
    {
      label: "Research, Wealth & Ledgers",
      columns: [
        {
          title: "Portfolio & Analytics",
          items: [
            { label: "Full Portfolio & AI Doctor", target: "Hub", hubTab: "PortfolioDetail" as HubTab },
            { label: "F6 · Local Trade Journal", target: "Hub", hubTab: "Terminal" as HubTab, proWs: "PRO_JOURNAL" as ProWorkspaceTarget },
            { label: "P&L Calendar & Risk Analytics", target: "Hub", hubTab: "P&L Calendar" as HubTab },
            { label: "Grandline AI Advisor", target: "AI Advisor" },
            { label: "Direct Mutual Funds & SIP", target: "MutualFund" },
            { label: "Mainboard & SME IPO Desk", target: "Hub", hubTab: "IPOs" as HubTab },
          ],
        },
      ],
    },
  ];

  const marketsMenu: { label: string; meta: string; target: string; hubTab?: HubTab; proWs?: ProWorkspaceTarget }[] = [
    { label: "Indian Equities", meta: "NSE / BSE", target: "Hub", hubTab: "Explore" },
    { label: "US Equities", meta: "NASDAQ / NYSE", target: "Hub", hubTab: "Explore" },
    { label: "Derivatives & Option Chain", meta: "F&O SIM", target: "Hub", hubTab: "F&O" },
    { label: "F3 Institutional Flow Network", meta: "OHLCV", target: "Hub", hubTab: "Terminal", proWs: "FO_XRAY" },
    { label: "Mutual Funds & Bonds", meta: "INR", target: "MutualFund" },
  ];

  const architectureLinks: { label: string; anchor: string; meta: string }[] = [
    { label: "Market Pulse", anchor: "market-pulse", meta: "QUOTES" },
    { label: "Institutional Capabilities", anchor: "capabilities", meta: "SYSTEMS" },
    { label: "Workspace Showcase", anchor: "workspaces", meta: "F1–F6" },
    { label: "Decision Pipeline", anchor: "pipeline", meta: "FLOW" },
    { label: "Trust & Disclosures", anchor: "compliance", meta: "POLICY" },
  ];

  function go(target: string, hubTab?: HubTab, proWs?: ProWorkspaceTarget, forceTier?: UserTier) {
    setOpenMenu(null);
    setOpenSub(0);
    setMobileOpen(false);
    if (proWs && onOpenProWorkspace) {
      onOpenProWorkspace(proWs);
      return;
    }
    if (forceTier) {
      onToggleTier(forceTier);
    }
    if (hubTab && onOpenHubTab) {
      onOpenHubTab(hubTab);
    } else {
      onNavigate(target);
    }
  }

  function goAnchor(anchor: string) {
    setOpenMenu(null);
    setOpenSub(0);
    setMobileOpen(false);
    if (page !== "Home") {
      onNavigate("Home");
      setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } else {
      document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const isPro = userTier === "premium";

  const panelSurface = {
    background: C.surface,
    border: `1px solid ${C.borderActive}`,
    boxShadow: "0 18px 40px rgba(0, 0, 0, 0.72)",
  };

  const dropdownStyle = {
    position: "absolute" as const,
    top: "calc(100% + 10px)",
    left: 0,
    ...panelSurface,
    borderRadius: 6,
    padding: "6px",
    minWidth: 250,
    zIndex: 200,
    animation: "navDropdownFadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) forwards",
    transformOrigin: "top left" as const,
  };

  const navBtnStyle = (active: boolean) => ({
    background: active ? "rgba(37, 99, 235, 0.14)" : "transparent",
    border: active ? `1px solid rgba(96, 165, 250, 0.3)` : "1px solid transparent",
    cursor: "pointer",
    color: active ? C.white : C.textSub,
    fontFamily: FONT_BODY,
    fontSize: 13,
    padding: "6px 11px",
    borderRadius: 4,
    fontWeight: active ? 600 : 500,
    transition: "all 0.14s ease",
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    whiteSpace: "nowrap" as const,
  });

  return (
    <nav
      ref={navRef}
      className="site-nav"
      aria-label="Primary Institutional Navigation"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: scrolled ? "rgba(5, 8, 13, 0.94)" : "rgba(5, 8, 13, 0.88)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${scrolled ? C.borderActive : C.border}`,
        transition: "background 0.2s ease, border-color 0.2s ease",
        padding: "0 3%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 60,
      }}
    >
      {/* Left: Brand Identity */}
      <div
        className="site-nav-brand"
        onClick={() => go("Home")}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go("Home");
          }
        }}
        style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", minWidth: 0, flexShrink: 0 }}
        title="Grandline Capital Home"
      >
        <LogoIcon size={26} />
        <span style={{ color: C.white, fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 14.5, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>
          GRANDLINE<span style={{ color: C.proBlueLight, marginLeft: 5, fontWeight: 600 }}>CAPITAL</span>
        </span>
        {isLoggedIn && (
          <span
            style={{
              background: isPro ? C.proBlueGlow : "rgba(148, 163, 184, 0.08)",
              color: isPro ? C.proBlueLight : C.textSub,
              border: `1px solid ${isPro ? "rgba(96, 165, 250, 0.35)" : C.border}`,
              fontSize: 9.5,
              fontWeight: 700,
              padding: "2px 7px",
              borderRadius: 3,
              letterSpacing: "0.06em",
              fontFamily: FONT_MONO,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {isPro ? "PRO DESK" : "STANDARD"}
          </span>
        )}
      </div>

      {/* Center: Navigation Links & Dropdowns */}
      <div className="site-nav-links" style={{ display: "flex", gap: 3, alignItems: "center" }}>
        {/* Platform Mega-Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            aria-expanded={openMenu === "Platform"}
            onClick={() => {
              setOpenMenu(openMenu === "Platform" ? null : "Platform");
              setOpenSub(0);
            }}
            style={navBtnStyle(openMenu === "Platform")}
          >
            <span>Platform</span>
            <svg width="8" height="8" viewBox="0 0 8 8" style={{ transform: openMenu === "Platform" ? "rotate(180deg)" : "none", transition: "transform 0.18s ease" }}>
              <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            </svg>
          </button>

          {openMenu === "Platform" && (
            <div className="nav-dropdown-animated" style={{ ...dropdownStyle, display: "flex", padding: 0, minWidth: 0 }}>
              <div style={{ width: 215, padding: 6, borderRight: `1px solid ${C.border}`, flexShrink: 0, background: C.surfaceAlt }}>
                {productsMenu.map((cat, i) => (
                  <button
                    key={cat.label}
                    type="button"
                    onMouseEnter={() => setOpenSub(i)}
                    onClick={() => setOpenSub(i)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 4,
                      cursor: "pointer",
                      fontFamily: FONT_BODY,
                      fontSize: 12.5,
                      fontWeight: 600,
                      border: "none",
                      color: openSub === i ? C.white : C.textSub,
                      background: openSub === i ? "rgba(37, 99, 235, 0.16)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      textAlign: "left",
                    }}
                  >
                    <span>{cat.label}</span>
                    <span style={{ fontSize: 12, color: openSub === i ? C.proBlueLight : C.textDim }}>›</span>
                  </button>
                ))}
              </div>
              {productsMenu[openSub] && (
                <div key={openSub} className="nav-submenu-animated" style={{ display: "flex", padding: "12px 14px", minWidth: 255 }}>
                  {productsMenu[openSub].columns.map((col, ci) => (
                    <div key={ci} style={{ width: "100%" }}>
                      <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 10, color: C.proBlueLight, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                        {col.title}
                      </div>
                      {col.items.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => go(item.target, item.hubTab, "proWs" in item ? item.proWs : undefined, "tier" in item ? item.tier : undefined)}
                          className="nav-item-animated"
                          style={{
                            width: "100%",
                            padding: "7px 10px",
                            borderRadius: 4,
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            fontFamily: FONT_BODY,
                            fontSize: 12.5,
                            color: C.text,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 2,
                            textAlign: "left",
                          }}
                        >
                          <span style={{ width: 4, height: 4, borderRadius: "50%", background: C.proBlueLight, flexShrink: 0 }} />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Markets Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            aria-expanded={openMenu === "Markets"}
            onClick={() => setOpenMenu(openMenu === "Markets" ? null : "Markets")}
            style={navBtnStyle(openMenu === "Markets")}
          >
            <span>Markets</span>
            <svg width="8" height="8" viewBox="0 0 8 8" style={{ transform: openMenu === "Markets" ? "rotate(180deg)" : "none", transition: "transform 0.18s ease" }}>
              <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            </svg>
          </button>
          {openMenu === "Markets" && (
            <div className="nav-dropdown-animated" style={dropdownStyle}>
              {marketsMenu.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => go(item.target, item.hubTab, item.proWs)}
                  className="nav-item-animated"
                  style={{
                    width: "100%",
                    padding: "8px 11px",
                    borderRadius: 4,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontFamily: FONT_BODY,
                    fontSize: 12.5,
                    color: C.text,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 2,
                    textAlign: "left",
                  }}
                >
                  <span>{item.label}</span>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 9.5, color: C.proBlueLight }}>{item.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Architecture Sections Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            aria-expanded={openMenu === "Architecture"}
            onClick={() => setOpenMenu(openMenu === "Architecture" ? null : "Architecture")}
            style={navBtnStyle(openMenu === "Architecture")}
          >
            <span>Architecture</span>
            <svg width="8" height="8" viewBox="0 0 8 8" style={{ transform: openMenu === "Architecture" ? "rotate(180deg)" : "none", transition: "transform 0.18s ease" }}>
              <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            </svg>
          </button>
          {openMenu === "Architecture" && (
            <div className="nav-dropdown-animated" style={dropdownStyle}>
              {architectureLinks.map((item) => (
                <button
                  key={item.anchor}
                  type="button"
                  onClick={() => goAnchor(item.anchor)}
                  className="nav-item-animated"
                  style={{
                    width: "100%",
                    padding: "8px 11px",
                    borderRadius: 4,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontFamily: FONT_BODY,
                    fontSize: 12.5,
                    color: C.text,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 2,
                    textAlign: "left",
                  }}
                >
                  <span>{item.label}</span>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 9.5, color: C.textDim }}>{item.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button type="button" onClick={() => go("Hub", "Explore")} style={navBtnStyle(page === "Hub")}>
          Stocks
        </button>
        <button type="button" onClick={() => go("Hub", "Terminal", "FO_XRAY")} style={navBtnStyle(false)}>
          F&amp;O X-Ray
        </button>
      </div>

      {/* Right: Desk Mode Switcher, Portfolio & Auth Controls */}
      <div className="site-nav-actions" style={{ display: "flex", gap: 7, alignItems: "center", flexShrink: 0 }}>
        {isLoggedIn ? (
          <>
            <div style={{ display: "flex", background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: 4, padding: 2 }}>
              <button
                type="button"
                onClick={() => onToggleTier("standard")}
                style={{
                  background: !isPro ? "#1E293B" : "transparent",
                  color: !isPro ? C.white : C.textDim,
                  border: "none",
                  borderRadius: 3,
                  padding: "4px 9px",
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                STD
              </button>
              <button
                type="button"
                onClick={() => onToggleTier("premium")}
                style={{
                  background: isPro ? C.proBlue : "transparent",
                  color: isPro ? C.white : C.proBlueLight,
                  border: "none",
                  borderRadius: 3,
                  padding: "4px 9px",
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                PRO
              </button>
            </div>
            <button
              type="button"
              onClick={() => go("Hub", "PortfolioDetail")}
              title="Open Portfolio Valuation & AI Diagnostics"
              style={{
                background: C.surface,
                border: `1px solid ${C.borderActive}`,
                color: C.white,
                padding: "6px 11px",
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <PortfolioBriefcaseIcon size={14} color={C.proBlueLight} />
              <span>Portfolio</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              style={{
                background: "transparent",
                border: `1px solid ${C.border}`,
                color: C.textSub,
                padding: "6px 11px",
                borderRadius: 4,
                fontSize: 12,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => go("Login")}
              style={{
                background: C.surface,
                border: `1px solid ${C.borderActive}`,
                color: C.text,
                padding: "6px 13px",
                borderRadius: 4,
                fontSize: 12.5,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Demo Sign In
            </button>
            <button
              type="button"
              onClick={() => go("Login")}
              style={{
                background: C.proBlueMid,
                border: `1px solid ${C.proBlueLight}`,
                color: C.white,
                padding: "6px 14px",
                borderRadius: 4,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Explore Platform
            </button>
          </>
        )}
      </div>

      {/* Mobile / Tablet Hamburger Toggle (< 1024px) */}
      <button
        type="button"
        className="site-nav-toggle"
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((prev) => !prev)}
      >
        <span style={{ transform: mobileOpen ? "translateY(6.5px) rotate(45deg)" : "none", transition: "transform 0.2s ease" }} />
        <span style={{ opacity: mobileOpen ? 0 : 1, transition: "opacity 0.15s ease" }} />
        <span style={{ transform: mobileOpen ? "translateY(-6.5px) rotate(-45deg)" : "none", transition: "transform 0.2s ease" }} />
      </button>

      {/* Mobile / Tablet Slide-Down Drawer */}
      {mobileOpen && (
        <div className="site-mobile-menu" role="menu">
          <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: C.textDim, padding: "4px 10px 6px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Platform Workspaces
          </div>
          <button type="button" onClick={() => go("Home")}>Home Overview</button>
          <button type="button" onClick={() => go("Hub", "Explore")}>Stocks &amp; Explore Hub</button>
          <button type="button" onClick={() => go("Hub", "Terminal", "L2_DESK")}>F1 · L2 Market Depth Desk</button>
          <button type="button" onClick={() => go("Hub", "Terminal", "MONEY_FLOW")}>F2 · Money Flow Sankey</button>
          <button type="button" onClick={() => go("Hub", "Terminal", "FO_XRAY")}>F3 · F&amp;O Order-Flow X-Ray</button>
          <button type="button" onClick={() => go("Hub", "Terminal", "OI_OPTIONS")}>F4 · Options &amp; OI Walls</button>
          <button type="button" onClick={() => go("Hub", "Terminal", "FO_RADAR")}>F5 · IV, Basis &amp; Radar</button>
          <button type="button" onClick={() => go("Hub", "F&O")}>Futures &amp; Options Chain</button>
          <button type="button" onClick={() => go("MutualFund")}>Mutual Funds &amp; SIP</button>
          <button type="button" onClick={() => go("AI Advisor")}>Grandline AI Advisor</button>

          {isLoggedIn ? (
            <>
              <div style={{ height: 1, background: C.border, margin: "8px 0" }} />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 10px", gap: 8 }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: C.textSub }}>DESK MODE</span>
                <div style={{ display: "flex", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 4, padding: 2 }}>
                  <button
                    type="button"
                    onClick={() => onToggleTier("standard")}
                    style={{
                      background: !isPro ? "#1E293B" : "transparent",
                      color: !isPro ? C.white : C.textSub,
                      border: "none",
                      borderRadius: 3,
                      padding: "4px 10px",
                      fontSize: 10.5,
                      fontWeight: 700,
                      fontFamily: FONT_MONO,
                    }}
                  >
                    STANDARD
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTier("premium")}
                    style={{
                      background: isPro ? C.proBlue : "transparent",
                      color: isPro ? C.white : C.proBlueLight,
                      border: "none",
                      borderRadius: 3,
                      padding: "4px 10px",
                      fontSize: 10.5,
                      fontWeight: 700,
                      fontFamily: FONT_MONO,
                    }}
                  >
                    PRO
                  </button>
                </div>
              </div>
              <button type="button" className="site-mobile-menu-primary" onClick={() => go("Hub", "PortfolioDetail")}>
                Open Portfolio &amp; AI Diagnostics
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                style={{ color: C.textSub, textAlign: "center", marginTop: 4 }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div style={{ height: 1, background: C.border, margin: "8px 0" }} />
              <button type="button" onClick={() => go("Login")}>Demo Sign In</button>
              <button type="button" className="site-mobile-menu-primary" onClick={() => go("Login")}>
                Explore Platform
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
export { Nav };
