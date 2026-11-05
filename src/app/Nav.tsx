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

const C = {
  accent: "#6D28D9",
  accentMid: "#7C3AED",
  accentLight: "#A78BFA",
  proBlue: "#1D4ED8",
  proBlueMid: "#2563EB",
  proBlueLight: "#60A5FA",
  proBlueGlow: "rgba(37, 99, 235, 0.14)",
  white: "#F8FAFC",
  text: "#E2E8F0",
  textSub: "#94A3B8",
  textMuted: "#475569",
};

const FONT_DISPLAY = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_BODY = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Fira Code', 'Consolas', monospace";

function LogoIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect x="0" y="0" width="32" height="32" rx="6" fill={C.accent} opacity="0.2" />
      <rect x="6" y="19" width="3.5" height="8" rx="1" fill={C.accent} />
      <rect x="12" y="14" width="3.5" height="13" rx="1" fill={C.accentMid} />
      <rect x="18" y="9" width="3.5" height="18" rx="1" fill={C.accentLight} />
      <path d="M5 21 L26 6" stroke={C.white} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PortfolioBriefcaseIcon({ size = 18, color = "#F8FAFC" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      <path d="M6 12h4m4 0h4" />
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
  onLogout: () => void;
}

export default function Nav({
  page,
  isLoggedIn,
  userTier,
  onToggleTier,
  onNavigate,
  onOpenHubTab,
  onLogout,
}: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState(0);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (navRef.current && e.target instanceof Node && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
        setOpenSub(0);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const dropdowns: Record<string, { label: string; target: string; hubTab?: HubTab }[]> = {
    Markets: [
      { label: "Pro Terminal", target: "Hub", hubTab: "Terminal" },
      { label: "Futures & Options", target: "Hub", hubTab: "F&O" },
      { label: "Indian stocks", target: "Hub", hubTab: "Explore" },
      { label: "US stocks", target: "Hub", hubTab: "Explore" },
      { label: "Mutual Fund", target: "MutualFund" },
      { label: "IPO", target: "Hub", hubTab: "IPOs" },
      { label: "Commodity", target: "Hub", hubTab: "Terminal" },
    ],
    Resources: [
      { label: "Full Portfolio & Grandline AI", target: "Hub", hubTab: "PortfolioDetail" },
      { label: "P&L Calendar & Journal", target: "Hub", hubTab: "P&L Calendar" },
      { label: "Grandline AI Advisor", target: "AI Advisor" },
    ],
  };

  const productsMenu = [
    {
      label: "Broking & Distribution",
      columns: [
        {
          title: "Invest",
          items: [
            { label: "Pro Terminal", target: "Hub", hubTab: "Terminal" as HubTab },
            { label: "Futures & Options (F&O)", target: "Hub", hubTab: "F&O" as HubTab },
            { label: "US/Indian stocks", target: "Hub", hubTab: "Explore" as HubTab },
            { label: "Mutual Fund", target: "MutualFund" },
            { label: "IPO", target: "Hub", hubTab: "IPOs" as HubTab },
            { label: "SIP", target: "MutualFund" },
          ],
        },
      ],
    },
    {
      label: "Institutional Pro Suite",
      columns: [
        {
          title: "Institutional Suite",
          items: [
            { label: "Pro Terminal Suite (F1-F6)", target: "Hub", hubTab: "Terminal" as HubTab },
            { label: "Futures & Options Desk", target: "Hub", hubTab: "F&O" as HubTab },
            { label: "Grandline AI", target: "AI Advisor" },
            { label: "Portfolio management", target: "Hub", hubTab: "PortfolioDetail" as HubTab },
            { label: "Market Depth & L2 Terminal", target: "Hub", hubTab: "Terminal" as HubTab },
            { label: "OrderBlock & Liquidity X-Ray", target: "Hub", hubTab: "Terminal" as HubTab },
            { label: "Maestro 6-Agent Parallel Grid", target: "Hub", hubTab: "Terminal" as HubTab },
          ],
        },
      ],
    },
  ];

  function go(target: string, hubTab?: HubTab) {
    setOpenMenu(null);
    setOpenSub(0);
    if (hubTab && onOpenHubTab) {
      onOpenHubTab(hubTab);
    } else {
      onNavigate(target);
    }
  }

  const isPro = userTier === "premium";

  const glassSurface = {
    background: "rgba(12, 14, 22, 0.84)",
    backdropFilter: "blur(24px) saturate(160%)",
    WebkitBackdropFilter: "blur(24px) saturate(160%)",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    borderTop: "1px solid rgba(255, 255, 255, 0.22)",
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
  };

  const dropdownStyle = {
    position: "absolute" as const,
    top: "calc(100% + 12px)",
    left: 0,
    ...glassSurface,
    borderRadius: 14,
    padding: "6px",
    minWidth: 220,
    zIndex: 200,
    animation: "navDropdownFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
    transformOrigin: "top left" as const,
  };

  const navBtnStyle = (active: boolean) => ({
    background: active ? "rgba(124, 58, 237, 0.18)" : "transparent",
    border: active ? "1px solid rgba(167, 139, 250, 0.28)" : "1px solid transparent",
    cursor: "pointer",
    color: active ? C.white : C.textSub,
    fontFamily: FONT_BODY,
    fontSize: 13,
    padding: "6px 12px",
    borderRadius: 8,
    fontWeight: active ? 600 : 400,
    transition: "all 0.15s",
    display: "flex",
    alignItems: "center",
    gap: 5,
  });

  return (
    <nav
      ref={navRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: scrolled ? "rgba(7, 8, 12, 0.78)" : "rgba(7, 8, 12, 0.48)",
        backdropFilter: "blur(24px) saturate(150%)",
        WebkitBackdropFilter: "blur(24px) saturate(150%)",
        borderBottom: scrolled
          ? "1px solid rgba(255, 255, 255, 0.12)"
          : "1px solid rgba(255, 255, 255, 0.06)",
        boxShadow: scrolled ? "0 8px 32px rgba(0, 0, 0, 0.45)" : "none",
        transition: "all 0.3s ease",
        padding: "0 3.5%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 60,
      }}
    >
      {/* Left: Brand Logo & Tier Badge (wired to Home) */}
      <div onClick={() => go("Home")} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} title="Go to Grandline Home">
        <LogoIcon size={28} />
        <span style={{ color: C.white, fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15, letterSpacing: "0.04em" }}>
          GRANDLINE<span style={{ color: isPro ? C.proBlueLight : C.accentLight, marginLeft: 4 }}>CAPITAL</span>
        </span>
        {isLoggedIn && (
          <span
            style={{
              background: isPro ? C.proBlueGlow : "rgba(109, 40, 217, 0.18)",
              color: isPro ? C.proBlueLight : C.accentLight,
              border: `1px solid ${isPro ? C.proBlue : C.accent}`,
              fontSize: 10,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 12,
              letterSpacing: "0.06em",
              fontFamily: FONT_MONO,
            }}
          >
            {isPro ? "PRO DESK" : "STANDARD"}
          </span>
        )}
        {page === "Home" && (
          <span
            style={{
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              color: "#10B981",
              fontSize: 10,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 12,
              letterSpacing: "0.04em",
              fontFamily: FONT_MONO,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10B981" }} />
            SEBI Registration in Process
          </span>
        )}
      </div>

      {/* Center: Navigation Links & Mega-Menu Dropdowns */}
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <button onClick={() => go("Hub", "Explore")} style={navBtnStyle(page === "Hub")}>Stocks</button>

        {/* Products Mega-Menu */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => {
              setOpenMenu(openMenu === "Products" ? null : "Products");
              setOpenSub(0);
            }}
            style={navBtnStyle(openMenu === "Products")}
          >
            Products
            <svg width="8" height="8" viewBox="0 0 8 8" style={{ transform: openMenu === "Products" ? "rotate(180deg)" : "none", transition: "transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)" }}>
              <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            </svg>
          </button>

          {openMenu === "Products" && (
            <div className="nav-dropdown-animated" style={{ ...dropdownStyle, display: "flex", padding: 0, minWidth: 0 }}>
              <div style={{ width: 220, padding: 6, borderRight: "1px solid rgba(255, 255, 255, 0.08)", flexShrink: 0 }}>
                {productsMenu.map((cat, i) => (
                  <div
                    key={cat.label}
                    onMouseEnter={() => setOpenSub(i)}
                    onClick={() => setOpenSub(i)}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 9,
                      cursor: "pointer",
                      fontFamily: FONT_BODY,
                      fontSize: 13,
                      fontWeight: 600,
                      color: openSub === i ? C.white : C.textSub,
                      background: openSub === i ? "rgba(124, 58, 237, 0.2)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      transition: "all 0.16s ease",
                    }}
                  >
                    <span>{cat.label}</span>
                    <span style={{ fontSize: 13, color: openSub === i ? C.accentLight : C.textMuted, transform: openSub === i ? "translateX(2px)" : "none", transition: "transform 0.18s ease" }}>›</span>
                  </div>
                ))}
              </div>
              {productsMenu[openSub] && (
                <div key={openSub} className="nav-submenu-animated" style={{ display: "flex", gap: 28, padding: "16px 22px" }}>
                  {productsMenu[openSub].columns.map((col, ci) => (
                    <div key={ci} style={{ minWidth: 210 }}>
                      <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 11, color: C.accentLight, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        {col.title}
                      </div>
                      {col.items.map((item) => (
                        <div
                          key={item.label}
                          onClick={() => go(item.target, item.hubTab)}
                          className="nav-item-animated"
                          style={{
                            padding: "8px 12px",
                            borderRadius: 8,
                            cursor: "pointer",
                            fontFamily: FONT_BODY,
                            fontSize: 13,
                            color: C.textSub,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 2,
                          }}
                        >
                          <span style={{ width: 4, height: 4, borderRadius: "50%", background: C.accentLight, opacity: 0.6 }} />
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Markets & Resources Dropdowns */}
        {(Object.keys(dropdowns) as Array<keyof typeof dropdowns>).map((key) => (
          <div key={key} style={{ position: "relative" }}>
            <button onClick={() => setOpenMenu(openMenu === key ? null : key)} style={navBtnStyle(openMenu === key)}>
              {key}
              <svg width="8" height="8" viewBox="0 0 8 8" style={{ transform: openMenu === key ? "rotate(180deg)" : "none", transition: "transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)" }}>
                <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
              </svg>
            </button>
            {openMenu === key && (
              <div className="nav-dropdown-animated" style={dropdownStyle}>
                {dropdowns[key].map((item) => (
                  <div
                    key={item.label}
                    onClick={() => go(item.target, item.hubTab)}
                    className="nav-item-animated"
                    style={{
                      padding: "9px 14px",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontFamily: FONT_BODY,
                      fontSize: 13,
                      color: C.text,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 2,
                    }}
                  >
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: C.accentLight, opacity: 0.6 }} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Right: Tier Switcher, Portfolio Button & Auth Controls */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {isLoggedIn ? (
          <>
            <div style={{ display: "flex", background: "rgba(255, 255, 255, 0.04)", backdropFilter: "blur(12px)", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: 8, padding: 2 }}>
              <button
                onClick={() => onToggleTier("standard")}
                style={{
                  background: !isPro ? C.accent : "transparent",
                  color: !isPro ? C.white : C.textSub,
                  border: "none",
                  borderRadius: 6,
                  padding: "4px 10px",
                  fontSize: 10.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                STANDARD
              </button>
              <button
                onClick={() => onToggleTier("premium")}
                style={{
                  background: isPro ? C.proBlueMid : "transparent",
                  color: isPro ? C.white : C.proBlueLight,
                  border: "none",
                  borderRadius: 6,
                  padding: "4px 10px",
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                PRO
              </button>
            </div>
            <button
              onClick={() => go("Hub", "PortfolioDetail")}
              title="Open Full Portfolio & Grandline AI Analysis"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                backdropFilter: "blur(12px)",
                border: `1px solid ${isPro ? C.proBlue : "rgba(255, 255, 255, 0.16)"}`,
                color: C.white,
                padding: "6px 13px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <PortfolioBriefcaseIcon size={15} color="#A78BFA" />
              <span>Portfolio</span>
            </button>
            <button
              onClick={onLogout}
              style={{
                background: "transparent",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                color: C.textSub,
                padding: "6px 13px",
                borderRadius: 8,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => go("Login")}
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                color: C.text,
                padding: "6px 15px",
                borderRadius: 8,
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              Sign In
            </button>
            <button
              onClick={() => go("Login")}
              style={{
                background: `linear-gradient(135deg, ${C.accent}, ${C.accentMid})`,
                border: "none",
                color: C.white,
                padding: "6px 16px",
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 0 20px rgba(109, 40, 217, 0.25)",
              }}
            >
              Client Access
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
export { Nav };
