"use client";
import React, { useState, useMemo } from "react";
import {
  UserTier,
  HubTab,
  Position,
  OrderRecord,
  WalletTx,
  ExecuteOrderPayload,
  IPOItem,
  C,
  FONT_DISPLAY,
  FONT_BODY,
  FONT_MONO,
  defaultWatchlist,
  IPO_PIPELINE_DATA,
  MUTUAL_FUNDS_DATA,
  useLivePrices,
  useLiveNews,
  PortfolioBriefcaseIcon,
  Tag,
  MiniSparkline,
  GlobalSearch,
  InteractiveStockChart,
} from "./terminalData";
import { ProTerminalPage } from "./ProWorkspaces";
import { NormalFOTradingPage } from "./NormalFOPage";
import Nav from "./Nav";

// ─── TOP GLOBAL PRICE TICKER ──────────────────────────────────────────────────
function LiveMarketBar({ prices }: { prices: any[] }) {
  if (!prices || prices.length === 0) return null;
  return (
    <div style={{ background: "#090B10", borderBottom: `1px solid ${C.border}`, padding: "7px 0", overflow: "hidden", whiteSpace: "nowrap", display: "flex", alignItems: "center" }}>
      <div className="global-price-ticker" style={{ display: "inline-flex", gap: "32px", paddingLeft: "20px" }}>
        {prices.concat(prices).map((p, idx) => (
          <div key={`${p.sym}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontFamily: FONT_MONO, fontSize: "11.5px", fontVariantNumeric: "tabular-nums" }}>
            <span style={{ fontWeight: 600, color: C.textSub }}>{p.sym}</span>
            <span style={{ fontWeight: 600, color: C.white }}>{Number(p.price || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
            <span style={{ color: (p.pct || 0) >= 0 ? C.green : C.red, fontWeight: 500, fontSize: "11px" }}>
              {(p.change || 0) >= 0 ? "+" : ""}{Number(p.change || 0).toFixed(2)} ({(p.pct || 0) >= 0 ? "+" : "-"}{Math.abs(Number(p.pct || 0)).toFixed(2)}%)
            </span>
          </div>
        ))}
      </div>
      <style>{`
        .global-price-ticker { animation: tickerScroll 40s linear infinite; }
        @keyframes tickerScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      `}</style>
    </div>
  );
}

// ─── PORTFOLIO HEADER BAR + SECONDARY NAVIGATION ──────────────────────────────
function CompactPortfolioAndSecondaryNav({
  activeTab,
  setActiveTab,
  positions,
  prices,
  cashBalance,
  ordersCount,
  userTier,
  onSelectSymbol,
}: {
  activeTab: HubTab;
  setActiveTab: (t: HubTab) => void;
  positions: Position[];
  prices: any[];
  cashBalance: number;
  ordersCount: number;
  userTier: UserTier;
  onSelectSymbol: (sym: string, name: string, cat: string) => void;
}) {
  const isPro = userTier === "premium";
  const stockOnlyPositions = positions.filter((p) => (p.assetType || "STOCK") === "STOCK");

  const invested = positions.reduce((sum, p) => sum + p.avg * p.qty, 0);
  const currentVal = positions.reduce((sum, p) => {
    const live = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
    return sum + live * p.qty;
  }, 0);
  const totalPnl = currentVal - invested;
  const totalPnlPct = invested > 0 ? (totalPnl / invested) * 100 : 0;

  const todayPnl = positions.reduce((sum, p) => {
    const liveObj = prices.find((x) => x.sym === p.sym);
    const chg = liveObj?.change ?? 8.5;
    return sum + chg * p.qty;
  }, 0);
  const todayPnlPct = currentVal > 0 ? (todayPnl / currentVal) * 100 : 0;

  const tabs: { id: HubTab; label: string; badge?: string }[] = [
    { id: "Explore", label: "Explore" },
    { id: "Terminal", label: isPro ? "Pro Terminal" : "Terminal", badge: isPro ? "F1-F6 SUITE" : undefined },
    { id: "My Stocks", label: `My Stocks (${stockOnlyPositions.length})` },
    { id: "Orders", label: `Orders (${ordersCount})` },
    { id: "Watchlist", label: "Watchlist" },
    { id: "Screeners", label: "Screeners", badge: "QUANT" },
    { id: "Wallet", label: "Wallet" },
    { id: "P&L Calendar", label: "P&L Calendar" },
    { id: "F&O", label: "F&O", badge: "DERIVATIVES" },
    { id: "IPOs", label: "IPOs", badge: "4 OPEN" },
  ];

  return (
    <div style={{ background: "#090D16", borderBottom: `1px solid ${C.border}` }}>
      <div
        style={{
          padding: "14px 3%",
          background: "linear-gradient(90deg, rgba(12,16,28,0.98) 0%, rgba(15,23,42,0.92) 55%, rgba(12,16,28,0.98) 100%)",
          borderBottom: `1px solid ${C.borderGlow}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 18,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap" }}>
          <div
            onClick={() => setActiveTab("PortfolioDetail")}
            title="Click to open Full Portfolio & Grandline AI Analysis"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              cursor: "pointer",
              background: activeTab === "PortfolioDetail" ? "rgba(109,40,217,0.22)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${activeTab === "PortfolioDetail" ? C.accentLight : C.borderGlow}`,
              padding: "8px 14px",
              borderRadius: 10,
              transition: "all 0.15s",
            }}
          >
            <div style={{ width: 36, height: 36, borderRadius: 8, background: isPro ? C.proBlue : C.accent, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 14px rgba(109,40,217,0.35)" }}>
              <PortfolioBriefcaseIcon size={19} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: 10, fontFamily: FONT_MONO, color: C.textSub, fontWeight: 700, letterSpacing: "0.06em" }}>
                {isPro ? "PRO INSTITUTIONAL" : "TOTAL PORTFOLIO"}
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: C.white, fontFamily: FONT_MONO, marginTop: 1 }}>
                INR {currentVal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>

          <div style={{ height: 34, width: 1, background: C.border }} />

          <div>
            <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_MONO, fontWeight: 600 }}>TODAY&apos;S P&amp;L</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: todayPnl >= 0 ? C.green : C.red, fontFamily: FONT_MONO, marginTop: 2 }}>
              {todayPnl >= 0 ? "+" : ""}INR {todayPnl.toLocaleString("en-IN", { maximumFractionDigits: 1 })}{" "}
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                ({todayPnl >= 0 ? "+" : "-"}{Math.abs(todayPnlPct).toFixed(2)}%)
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_MONO, fontWeight: 600 }}>OVERALL P&amp;L</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: totalPnl >= 0 ? C.green : C.red, fontFamily: FONT_MONO, marginTop: 2 }}>
              {totalPnl >= 0 ? "+" : ""}INR {totalPnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}{" "}
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                ({totalPnl >= 0 ? "+" : ""}{totalPnlPct.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_MONO, fontWeight: 600 }}>INVESTED VALUE</div>
            <div style={{ fontSize: 15.5, fontWeight: 700, color: C.text, fontFamily: FONT_MONO, marginTop: 2 }}>
              INR {invested.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            onClick={() => setActiveTab("Wallet")}
            style={{
              background: "rgba(255,255,255,0.03)",
              border: `1px solid ${C.borderGlow}`,
              padding: "8px 14px",
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            <div style={{ fontSize: 9.5, color: C.textMuted }}>AVAILABLE WALLET MARGIN</div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: isPro ? C.proBlueLight : C.accentLight, marginTop: 2 }}>
              INR {cashBalance.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
          </div>

          <button
            onClick={() => setActiveTab("PortfolioDetail")}
            style={{
              background:
                activeTab === "PortfolioDetail"
                  ? `linear-gradient(135deg, ${C.accent}, ${C.proBlueMid})`
                  : "linear-gradient(135deg, rgba(109,40,217,0.32), rgba(37,99,235,0.32))",
              border: `1px solid ${isPro ? C.proBlueLight : C.accentLight}`,
              color: C.white,
              padding: "10px 16px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 6px 20px rgba(109, 40, 217, 0.28)",
            }}
          >
            <PortfolioBriefcaseIcon size={16} color="#FFFFFF" />
            <span>Full Portfolio &amp; Grandline AI</span>
          </button>
        </div>
      </div>

      <div style={{ padding: "0 3%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 48, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, overflowX: "auto" }}>
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? `2.5px solid ${isPro ? C.proBlueLight : C.green}` : "2.5px solid transparent",
                  color: active ? C.white : C.textSub,
                  fontWeight: active ? 700 : 500,
                  fontSize: 13,
                  padding: "13px 13px 11px",
                  cursor: "pointer",
                  fontFamily: FONT_BODY,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  whiteSpace: "nowrap",
                  transition: "all 0.15s",
                }}
              >
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    style={{
                      background:
                        t.id === "IPOs"
                          ? "rgba(16,185,129,0.18)"
                          : t.id === "F&O"
                          ? "rgba(96,165,250,0.18)"
                          : C.proBlue,
                      color:
                        t.id === "IPOs"
                          ? C.green
                          : t.id === "F&O"
                          ? C.proBlueLight
                          : C.white,
                      border:
                        t.id === "IPOs"
                          ? `1px solid ${C.green}`
                          : t.id === "F&O"
                          ? `1px solid ${C.proBlueLight}`
                          : "none",
                      fontSize: 9,
                      fontWeight: 700,
                      padding: "1px 5px",
                      borderRadius: 3,
                      fontFamily: FONT_MONO,
                    }}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div style={{ width: 270, padding: "5px 0" }}>
          <GlobalSearch
            onSelect={(sym, name, cat) => {
              onSelectSymbol(sym, name, cat);
              setActiveTab("Terminal");
            }}
            isPro={isPro}
          />
        </div>
      </div>
    </div>
  );
}

// ─── 1. FULL PORTFOLIO ANALYTICS & GRANDLINE AI DOCTOR ───────────────────────
function FullPortfolioAndAIView({
  positions,
  prices,
  cashBalance,
  userTier,
  stocksOnly = false,
  onOpenStockInTerminal,
  onExecuteOrder,
}: {
  positions: Position[];
  prices: any[];
  cashBalance: number;
  userTier: UserTier;
  stocksOnly?: boolean;
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
}) {
  const isPro = userTier === "premium";
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("Analyze my portfolio concentration, beta risk, profit-booking levels, and suggest 2 hedging or rebalancing moves.");

  const targetPositions = useMemo(() => {
    if (!stocksOnly) return positions;
    return positions.filter((p) => (p.assetType || "STOCK") === "STOCK");
  }, [positions, stocksOnly]);

  const enrichedPositions = useMemo(() => {
    const totalVal =
      targetPositions.reduce((sum, p) => {
        const ltp = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
        return sum + ltp * p.qty;
      }, 0) || 1;

    return targetPositions.map((pos) => {
      const liveObj = prices.find((x) => x.sym === pos.sym);
      const ltp = liveObj?.price ?? pos.ltp;
      const dayChange = liveObj?.change ?? 8.4;
      const dayPct = liveObj?.pct ?? 0.65;
      const invested = pos.avg * pos.qty;
      const current = ltp * pos.qty;
      const netPnl = current - invested;
      const netPnlPct = invested > 0 ? (netPnl / invested) * 100 : 0;
      const todayPnl = dayChange * pos.qty;
      const weightPct = (current / totalVal) * 100;
      const isUS = !pos.sym.includes(".NS") && !pos.sym.includes(".BO") && pos.sym.length <= 5;
      return {
        ...pos,
        name: liveObj?.name || pos.sym,
        ltp,
        dayChange,
        dayPct,
        invested,
        current,
        netPnl,
        netPnlPct,
        todayPnl,
        weightPct,
        market: pos.assetType === "MF" ? "Direct Mutual Fund" : pos.assetType === "IPO" ? "Primary IPO" : isUS ? "US Equity (NASDAQ/NYSE)" : "India Equity (NSE/BSE)",
      };
    });
  }, [targetPositions, prices]);

  const totalInvested = enrichedPositions.reduce((s, p) => s + p.invested, 0);
  const totalCurrent = enrichedPositions.reduce((s, p) => s + p.current, 0);
  const totalPnl = totalCurrent - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const totalTodayPnl = enrichedPositions.reduce((s, p) => s + p.todayPnl, 0);
  const netWorth = totalCurrent + cashBalance;

  async function runAIPortfolioAnalysis() {
    if (aiLoading) return;
    setAiLoading(true);
    const holdingsSummary = enrichedPositions
      .map((p) => `${p.sym}: Qty ${p.qty}, Avg ${p.avg.toFixed(2)}, LTP ${p.ltp.toFixed(2)}, Weight ${p.weightPct.toFixed(1)}%, P&L ${p.netPnl >= 0 ? "+" : ""}${p.netPnl.toFixed(0)} (${p.netPnlPct.toFixed(1)}%)`)
      .join(" | ");

    const promptText = `Portfolio Holdings: [${holdingsSummary}]. Total Invested: ${totalInvested.toFixed(0)}, Current Value: ${totalCurrent.toFixed(0)}, Net P&L: ${totalPnl.toFixed(0)} (${totalPnlPct.toFixed(2)}%), Cash Margin: ${cashBalance.toFixed(0)}. User Request: ${customPrompt}`;

    try {
      const res = await fetch("/api/market", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: promptText }],
          prices,
          tier: userTier,
        }),
      });
      const data = await res.json();
      setAiAnalysis(data?.reply || "Grandline AI portfolio audit completed.");
    } catch {
      setAiAnalysis("Unable to reach Grandline AI Engine. Verify your network or API configuration.");
    }
    setAiLoading(false);
  }

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={isPro ? C.proBlueLight : C.green}>
            {stocksOnly ? "MY EQUITY STOCKS & POSITIONS" : "COMPLETE PORTFOLIO TELEMETRY & GRANDLINE AI"}
          </Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            {stocksOnly ? `Active Equity Stock Positions (${enrichedPositions.length})` : "Full Portfolio Valuation, Risk Metrics & Grandline AI Doctor"}
          </h1>
          <p style={{ color: C.textSub, fontSize: 13, margin: 0 }}>
            {stocksOnly
              ? "Showing strictly your direct Indian (NSE/BSE) and US (NYSE/NASDAQ) stock positions."
              : "Comprehensive mark-to-market breakdown across all holdings with automated Grandline AI portfolio diagnostics."}
          </p>
        </div>

        <button
          onClick={runAIPortfolioAnalysis}
          disabled={aiLoading}
          style={{
            background: `linear-gradient(135deg, ${C.accent}, ${C.proBlueMid})`,
            color: C.white,
            border: "none",
            padding: "11px 20px",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: FONT_MONO,
            boxShadow: "0 8px 25px rgba(109, 40, 217, 0.35)",
          }}
        >
          {aiLoading ? "ANALYZING WITH GRANDLINE AI..." : "ANALYZE WITH GRANDLINE AI"}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 20, fontFamily: FONT_MONO }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px" }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>ACCOUNT NET WORTH</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.white, marginTop: 6 }}>INR {netWorth.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div style={{ fontSize: 10.5, color: C.textMuted, marginTop: 4 }}>Holdings + Wallet Cash</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px" }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>HOLDINGS MARKET VALUE</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.white, marginTop: 6 }}>INR {totalCurrent.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div style={{ fontSize: 10.5, color: C.textMuted, marginTop: 4 }}>{enrichedPositions.length} Active Positions</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px" }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>INVESTED PRINCIPAL</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text, marginTop: 6 }}>INR {totalInvested.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div style={{ fontSize: 10.5, color: C.textMuted, marginTop: 4 }}>Cost Basis</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px" }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>OVERALL UNREALIZED P&amp;L</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: totalPnl >= 0 ? C.green : C.red, marginTop: 6 }}>
            {totalPnl >= 0 ? "+" : ""}INR {totalPnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: 10.5, color: totalPnl >= 0 ? C.green : C.red, marginTop: 4 }}>
            {totalPnl >= 0 ? "+" : ""}{totalPnlPct.toFixed(2)}% Net Return
          </div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px" }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>TODAY&apos;S P&amp;L</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: totalTodayPnl >= 0 ? C.green : C.red, marginTop: 6 }}>
            {totalTodayPnl >= 0 ? "+" : ""}INR {totalTodayPnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: 10.5, color: C.proBlueLight, marginTop: 4 }}>Beta: 0.94 · Sharpe: 1.88</div>
        </div>
      </div>

      <div style={{ background: "linear-gradient(135deg, rgba(12,14,20,0.95), rgba(15,23,42,0.9))", border: `1px solid ${isPro ? C.proBlue : C.accent}`, borderRadius: 10, padding: 20, marginBottom: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.green }} />
            <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: C.white }}>
              GRANDLINE AI PORTFOLIO RISK &amp; ALLOCATION ENGINE
            </span>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["Check concentration & beta risk", "Suggest stop-loss & profit targets", "How to deploy my remaining cash?"].map((preset) => (
              <button
                key={preset}
                onClick={() => setCustomPrompt(preset)}
                style={{ background: "#07080C", border: `1px solid ${C.border}`, color: C.textSub, padding: "4px 10px", borderRadius: 4, fontSize: 11, cursor: "pointer", fontFamily: FONT_MONO }}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: aiAnalysis ? 14 : 0 }}>
          <input
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runAIPortfolioAnalysis()}
            placeholder="Ask Grandline AI to stress-test your portfolio, evaluate P&L, or suggest hedges..."
            style={{ flex: 1, background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px 14px", color: C.white, fontSize: 13, outline: "none" }}
          />
          <button
            onClick={runAIPortfolioAnalysis}
            disabled={aiLoading}
            style={{ background: isPro ? C.proBlueMid : C.accent, color: C.white, border: "none", borderRadius: 6, padding: "10px 20px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
          >
            {aiLoading ? "SCANNING..." : "RUN GRANDLINE AI"}
          </button>
        </div>

        {aiAnalysis && (
          <div style={{ background: "#06080E", border: `1px solid ${C.borderGlow}`, borderRadius: 8, padding: 16, fontSize: 13.5, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
            {aiAnalysis}
          </div>
        )}
      </div>

      <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.8fr 0.7fr 0.9fr 0.9fr 1fr 1fr 0.8fr 1.1fr 1.1fr", padding: "12px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
          <span>STOCK / EXCHANGE</span>
          <span>QTY</span>
          <span>AVG COST</span>
          <span>LIVE LTP</span>
          <span>INVESTED</span>
          <span>CURRENT VAL</span>
          <span>WEIGHT</span>
          <span>NET P&amp;L</span>
          <span style={{ textAlign: "right" }}>QUICK EXECUTE</span>
        </div>

        {enrichedPositions.map((p) => (
          <div
            key={p.sym}
            style={{
              display: "grid",
              gridTemplateColumns: "1.8fr 0.7fr 0.9fr 0.9fr 1fr 1fr 0.8fr 1.1fr 1.1fr",
              padding: "14px 18px",
              borderBottom: `1px solid ${C.border}`,
              alignItems: "center",
              fontSize: 12,
            }}
          >
            <div onClick={() => onOpenStockInTerminal(p.sym, p.name, "EQUITY")} style={{ cursor: "pointer" }}>
              <div style={{ fontWeight: 700, color: C.white, fontSize: 13 }}>{p.sym}</div>
              <div style={{ fontSize: 10, color: C.textMuted }}>{p.market}</div>
            </div>
            <div style={{ color: C.white, fontWeight: 600 }}>{p.qty}</div>
            <div style={{ color: C.textSub }}>{p.avg.toFixed(2)}</div>
            <div>
              <div style={{ color: C.white, fontWeight: 600 }}>{p.ltp.toFixed(2)}</div>
              <div style={{ fontSize: 10, color: p.dayPct >= 0 ? C.green : C.red }}>{p.dayPct >= 0 ? "+" : ""}{p.dayPct}%</div>
            </div>
            <div style={{ color: C.text }}>{p.invested.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
            <div style={{ color: C.white, fontWeight: 700 }}>{p.current.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
            <div style={{ color: C.proBlueLight }}>{p.weightPct.toFixed(1)}%</div>
            <div>
              <div style={{ color: p.netPnl >= 0 ? C.green : C.red, fontWeight: 700 }}>
                {p.netPnl >= 0 ? "+" : ""}{p.netPnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </div>
              <div style={{ fontSize: 10, color: p.netPnlPct >= 0 ? C.green : C.red }}>
                ({p.netPnlPct >= 0 ? "+" : ""}{p.netPnlPct.toFixed(2)}%)
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <button
                onClick={() => onExecuteOrder({ sym: p.sym, side: "BUY", qty: 5, price: p.ltp, type: "CNC_ADD", assetType: p.assetType || "STOCK" })}
                style={{ background: "rgba(16,185,129,0.16)", border: `1px solid ${C.green}`, color: C.green, borderRadius: 4, padding: "4px 8px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
              >
                +BUY 5
              </button>
              <button
                onClick={() => onExecuteOrder({ sym: p.sym, side: "SELL", qty: 5, price: p.ltp, type: "CNC_TRIM", assetType: p.assetType || "STOCK" })}
                style={{ background: "rgba(239,68,68,0.16)", border: `1px solid ${C.red}`, color: C.red, borderRadius: 4, padding: "4px 8px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
              >
                -SELL 5
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 2. INTERACTIVE P&L CALENDAR HEATMAP TAB ──────────────────────────────────
function PnLCalendarView({ orders }: { orders: OrderRecord[] }) {
  const [selectedMonth, setSelectedMonth] = useState<"OCTOBER 2026" | "SEPTEMBER 2026">("OCTOBER 2026");
  const [selectedDay, setSelectedDay] = useState<number>(28);

  const daysData = useMemo(() => {
    const arr = [];
    for (let d = 1; d <= 31; d++) {
      const dayOfWeek = (d + 3) % 7;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      if (isWeekend || d > 28) {
        arr.push({ day: d, pnl: 0, trades: 0, status: "FLAT", topSym: "-" });
      } else {
        const raw = Math.sin(d * 1.7 + (selectedMonth === "OCTOBER 2026" ? 1 : 2)) * 18500 + (d % 4 === 0 ? -6200 : 4800);
        const pnl = Math.round(raw / 50) * 50;
        const trades = (d % 5) + 2;
        const syms = ["RELIANCE.NS", "HAL.NS", "TCS.NS", "NVDA", "HDFCBANK.NS", "NIFTY 50"];
        arr.push({
          day: d,
          pnl,
          trades,
          status: pnl > 0 ? "PROFIT" : "LOSS",
          topSym: syms[d % syms.length],
        });
      }
    }
    return arr;
  }, [selectedMonth]);

  const activeDays = daysData.filter((d) => d.status !== "FLAT");
  const winDays = activeDays.filter((d) => d.pnl > 0);
  const lossDays = activeDays.filter((d) => d.pnl < 0);
  const netRealized = activeDays.reduce((s, d) => s + d.pnl, 0);
  const winRate = activeDays.length > 0 ? +((winDays.length / activeDays.length) * 100).toFixed(1) : 0;
  const bestDay = activeDays.reduce((best, d) => (d.pnl > best.pnl ? d : best), activeDays[0] || { day: 1, pnl: 0 });
  const worstDay = activeDays.reduce((worst, d) => (d.pnl < worst.pnl ? d : worst), activeDays[0] || { day: 1, pnl: 0 });
  const inspected = daysData.find((d) => d.day === selectedDay) || daysData[27];

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.green}>VERIFIED REALIZED P&amp;L LEDGER</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Interactive P&amp;L Calendar &amp; Daily Trade Journal
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["OCTOBER 2026", "SEPTEMBER 2026"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setSelectedMonth(m)}
              style={{
                background: selectedMonth === m ? C.accent : C.bgCard,
                color: C.white,
                border: `1px solid ${selectedMonth === m ? C.accentLight : C.border}`,
                borderRadius: 6,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20, fontFamily: FONT_MONO }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>NET REALIZED P&amp;L ({selectedMonth})</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: netRealized >= 0 ? C.green : C.red, marginTop: 6 }}>
            {netRealized >= 0 ? "+" : ""}INR {netRealized.toLocaleString("en-IN")}
          </div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>SESSION WIN RATE ({winDays.length}W / {lossDays.length}L)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.proBlueLight, marginTop: 6 }}>{winRate}%</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>BEST TRADING SESSION</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.green, marginTop: 6 }}>+INR {bestDay.pnl.toLocaleString("en-IN")}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>MAX DAILY DRAWDOWN</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.red, marginTop: 6 }}>INR {worstDay.pnl.toLocaleString("en-IN")}</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 350px", gap: 18, alignItems: "start" }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, padding: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 10, fontFamily: FONT_MONO, fontSize: 11, color: C.textSub, textAlign: "center", fontWeight: 700 }}>
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
            {daysData.map((d) => {
              const isSelected = d.day === selectedDay;
              const bg = d.status === "PROFIT" ? "rgba(16, 185, 129, 0.14)" : d.status === "LOSS" ? "rgba(239, 68, 68, 0.14)" : "#07080C";
              const borderCol = isSelected ? C.white : d.status === "PROFIT" ? "rgba(16, 185, 129, 0.4)" : d.status === "LOSS" ? "rgba(239, 68, 68, 0.4)" : C.border;
              return (
                <div
                  key={d.day}
                  onClick={() => setSelectedDay(d.day)}
                  style={{
                    background: bg,
                    border: `1.5px solid ${borderCol}`,
                    borderRadius: 8,
                    padding: "10px",
                    minHeight: 74,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    fontFamily: FONT_MONO,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.textSub }}>
                    <span>{String(d.day).padStart(2, "0")}</span>
                    {d.trades > 0 && <span style={{ fontSize: 9.5, color: C.textMuted }}>{d.trades}T</span>}
                  </div>
                  {d.status !== "FLAT" ? (
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: d.pnl >= 0 ? C.green : C.red }}>
                        {d.pnl >= 0 ? "+" : ""}{d.pnl.toLocaleString("en-IN")}
                      </div>
                      <div style={{ fontSize: 9.5, color: C.textMuted, marginTop: 2 }}>{d.topSym}</div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 10, color: C.textMuted }}>HOLIDAY / FLAT</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 10, padding: 20, fontFamily: FONT_MONO }}>
          <Tag color={inspected.pnl >= 0 ? C.green : C.red}>SESSION AUDIT · OCT {inspected.day}, 2026</Tag>
          <div style={{ fontSize: 26, fontWeight: 800, color: inspected.pnl >= 0 ? C.green : C.red, margin: "12px 0 4px" }}>
            {inspected.pnl >= 0 ? "+" : ""}INR {inspected.pnl.toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 11.5, color: C.textSub, marginBottom: 16 }}>
            {inspected.trades} Executed Trades · Primary Driver: {inspected.topSym}
          </div>
          <div style={{ fontSize: 11, color: C.textSub, fontWeight: 700, marginBottom: 8 }}>RECENT ACCOUNT FILLS ({orders.length})</div>
          {orders.slice(0, 4).map((o) => (
            <div key={o.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 11.5 }}>
              <span>
                <strong style={{ color: C.white }}>{o.sym}</strong> ({o.side})
              </span>
              <span style={{ color: C.textSub }}>
                {o.qty} @ {o.price}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 3. QUANTITATIVE & FUNDAMENTAL STOCK SCREENER TAB ────────────────────────
function StockScreenersView({
  prices,
  onOpenStockInTerminal,
}: {
  prices: any[];
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
}) {
  const [activeScan, setActiveScan] = useState<string>("ALL");
  const [marketFilter, setMarketFilter] = useState<"ALL" | "INDIA" | "US">("ALL");

  const scans = [
    { id: "ALL", label: "All Institutional Universe", desc: "Complete tracked India & US equities" },
    { id: "MOMENTUM", label: "52W High Momentum Breakouts", desc: "RSI above 58 & positive price velocity" },
    { id: "VALUE", label: "Undervalued Low P/E (under 26x)", desc: "High margin of safety & institutional accumulation" },
    { id: "COMPOUNDER", label: "High ROE Compounders (above 25%)", desc: "Superior capital efficiency & cash flow" },
    { id: "DELIVERY", label: "High Institutional Delivery (above 65%)", desc: "Heavy cash-market DII/FII absorption" },
  ];

  const screenedList = useMemo(() => {
    return prices.filter((p) => {
      if (marketFilter === "INDIA" && p.cat === "US_EQUITY") return false;
      if (marketFilter === "US" && p.cat !== "US_EQUITY") return false;
      const pe = p.pe ?? 24.5;
      const roe = p.roe ?? 22.0;
      const rsi = p.rsi ?? 56.0;
      const deliv = p.delivery ?? 64;
      if (activeScan === "MOMENTUM") return rsi >= 58;
      if (activeScan === "VALUE") return pe <= 26;
      if (activeScan === "COMPOUNDER") return roe >= 25;
      if (activeScan === "DELIVERY") return deliv >= 65;
      return true;
    });
  }, [prices, activeScan, marketFilter]);

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.proBlueLight}>GRANDLINE QUANT SCREENER ENGINE</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Multi-Factor Technical &amp; Fundamental Stock Screener
          </h1>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {(["ALL", "INDIA", "US"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMarketFilter(m)}
              style={{
                background: marketFilter === m ? C.proBlue : C.bgCard,
                color: C.white,
                border: `1px solid ${marketFilter === m ? C.proBlueLight : C.border}`,
                borderRadius: 6,
                padding: "7px 14px",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {m === "ALL" ? "ALL MARKETS" : m === "INDIA" ? "INDIA (NSE/BSE)" : "US (NYSE/NASDAQ)"}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 20 }}>
        {scans.map((sc) => {
          const active = activeScan === sc.id;
          return (
            <div
              key={sc.id}
              onClick={() => setActiveScan(sc.id)}
              style={{
                background: active ? "rgba(37, 99, 235, 0.16)" : C.bgCard,
                border: `1px solid ${active ? C.proBlueLight : C.border}`,
                borderRadius: 8,
                padding: "14px",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: C.white, marginBottom: 4 }}>{sc.label}</div>
              <div style={{ fontSize: 11, color: C.textSub, lineHeight: 1.4 }}>{sc.desc}</div>
            </div>
          );
        })}
      </div>

      <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 0.9fr 0.8fr 0.8fr 0.9fr 1fr 1.1fr", padding: "12px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
          <span>SYMBOL &amp; NAME</span>
          <span>LIVE PRICE</span>
          <span>1D CHANGE</span>
          <span>P/E RATIO</span>
          <span>ROE %</span>
          <span>RSI (14)</span>
          <span>DELIVERY %</span>
          <span style={{ textAlign: "right" }}>QUANT SIGNAL</span>
        </div>

        {screenedList.map((s) => {
          const rsi = s.rsi ?? 56.4;
          const signal = rsi > 62 ? "STRONG BREAKOUT" : rsi < 46 ? "OVERSOLD VALUE" : "ACCUMULATE";
          return (
            <div
              key={s.sym}
              onClick={() => onOpenStockInTerminal(s.sym, s.name || s.sym, s.cat || "EQUITY")}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr 0.9fr 0.8fr 0.8fr 0.9fr 1fr 1.1fr",
                padding: "14px 18px",
                borderBottom: `1px solid ${C.border}`,
                alignItems: "center",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: C.white, fontSize: 13 }}>{s.sym}</div>
                <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_BODY }}>{s.name}</div>
              </div>
              <div style={{ fontWeight: 700, color: C.white }}>{Number(s.price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
              <div style={{ color: (s.pct ?? 0) >= 0 ? C.green : C.red, fontWeight: 600 }}>
                {(s.pct ?? 0) >= 0 ? "+" : ""}{s.pct ?? 0}%
              </div>
              <div style={{ color: C.text }}>{(s.pe ?? 24.2).toFixed(1)}x</div>
              <div style={{ color: C.green, fontWeight: 600 }}>{(s.roe ?? 21.4).toFixed(1)}%</div>
              <div style={{ color: rsi > 65 ? C.amber : C.proBlueLight }}>{rsi.toFixed(1)}</div>
              <div style={{ color: C.textSub }}>{s.delivery ?? 64}%</div>
              <div style={{ textAlign: "right" }}>
                <span style={{ background: "rgba(16,185,129,0.14)", border: `1px solid ${C.green}`, color: C.green, padding: "3px 8px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                  {signal}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── 4. MULTI-GROUP WATCHLIST TAB ────────────────────────────────────────────
function WatchlistManagerView({
  prices,
  watchlist,
  setWatchlist,
  onOpenStockInTerminal,
  onExecuteOrder,
}: {
  prices: any[];
  watchlist: any[];
  setWatchlist: (fn: any) => void;
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
}) {
  const [activeGroup, setActiveGroup] = useState<string>("All Watchlists");
  const groups = ["All Watchlists", "Core India", "US Tech & AI", "Defence & PSU"];

  const filtered = useMemo(() => {
    if (activeGroup === "All Watchlists") return prices;
    return prices.filter((p) => (p.group || "Core India") === activeGroup);
  }, [prices, activeGroup]);

  function handleAddToWatchlist(sym: string, name: string, cat: string) {
    if (!watchlist.find((w: any) => w.sym === sym)) {
      setWatchlist((prev: any) => [
        { sym, name, cat, base: 1000, low52: 820, high52: 1280, vol: "45,10,000", group: activeGroup === "All Watchlists" ? "Core India" : activeGroup },
        ...prev,
      ]);
    }
  }

  function handleRemoveFromWatchlist(sym: string) {
    setWatchlist((prev: any) => prev.filter((w: any) => w.sym !== sym));
  }

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.accentLight}>CUSTOM MULTI-ASSET WATCHLISTS</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Curated Watchlist Groups &amp; 52-Week Range Tracker
          </h1>
        </div>
        <div style={{ width: 320 }}>
          <GlobalSearch onSelect={handleAddToWatchlist} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {groups.map((g) => (
          <button
            key={g}
            onClick={() => setActiveGroup(g)}
            style={{
              background: activeGroup === g ? C.accent : C.bgCard,
              color: C.white,
              border: `1px solid ${activeGroup === g ? C.accentLight : C.border}`,
              borderRadius: 6,
              padding: "8px 16px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {g}
          </button>
        ))}
      </div>

      <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 0.9fr 1fr 1.1fr 1.6fr 1.3fr", padding: "12px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
          <span>INSTRUMENT &amp; GROUP</span>
          <span>TREND</span>
          <span>LTP</span>
          <span>1D CHANGE</span>
          <span>52W LOW / HIGH RANGE</span>
          <span style={{ textAlign: "right" }}>QUICK ACTIONS</span>
        </div>

        {filtered.map((item) => {
          const isUp = (item.pct ?? 0) >= 0;
          const low52 = item.low52 || +(item.price * 0.78).toFixed(1);
          const high52 = item.high52 || +(item.price * 1.18).toFixed(1);
          const rangePct = Math.min(100, Math.max(5, ((item.price - low52) / Math.max(1, high52 - low52)) * 100));

          return (
            <div
              key={item.sym}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 0.9fr 1fr 1.1fr 1.6fr 1.3fr",
                padding: "14px 18px",
                borderBottom: `1px solid ${C.border}`,
                alignItems: "center",
                fontSize: 12,
              }}
            >
              <div onClick={() => onOpenStockInTerminal(item.sym, item.name || item.sym, item.cat || "EQUITY")} style={{ cursor: "pointer" }}>
                <div style={{ fontWeight: 700, color: C.white, fontSize: 13.5 }}>{item.sym}</div>
                <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_BODY }}>
                  {item.name} · {item.group || "Core India"}
                </div>
              </div>
              <div>
                <MiniSparkline up={isUp} />
              </div>
              <div style={{ fontWeight: 700, color: C.white, fontSize: 13 }}>
                {Number(item.price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </div>
              <div style={{ color: isUp ? C.green : C.red, fontWeight: 600 }}>
                {isUp ? "+" : ""}{Number(item.change || 0).toFixed(2)} ({isUp ? "+" : ""}{item.pct || 0}%)
              </div>
              <div style={{ paddingRight: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: C.textMuted, marginBottom: 4 }}>
                  <span>L: {low52}</span>
                  <span>H: {high52}</span>
                </div>
                <div style={{ height: 5, background: "#07080C", borderRadius: 3, overflow: "hidden", border: `1px solid ${C.border}` }}>
                  <div style={{ width: `${rangePct}%`, height: "100%", background: isUp ? C.green : C.proBlueLight }} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <button
                  onClick={() => onExecuteOrder({ sym: item.sym, side: "BUY", qty: 10, price: item.price, type: "WATCHLIST_BUY", assetType: "STOCK" })}
                  style={{ background: C.green, color: "#05070B", border: "none", borderRadius: 4, padding: "5px 10px", fontSize: 10.5, fontWeight: 800, cursor: "pointer", fontFamily: FONT_MONO }}
                >
                  BUY
                </button>
                <button
                  onClick={() => onOpenStockInTerminal(item.sym, item.name || item.sym, item.cat || "EQUITY")}
                  style={{ background: C.proBlueMid, color: C.white, border: "none", borderRadius: 4, padding: "5px 10px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
                >
                  CHART
                </button>
                <button
                  onClick={() => handleRemoveFromWatchlist(item.sym)}
                  style={{ background: "transparent", border: `1px solid ${C.border}`, color: C.textMuted, borderRadius: 4, padding: "5px 8px", fontSize: 10.5, cursor: "pointer", fontFamily: FONT_MONO }}
                >
                  DEL
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── 5. DETAILED WALLET, MARGIN BREAKDOWN & LEDGER TAB ───────────────────────
function DetailedWalletView({
  cashBalance,
  positions,
  prices,
  onAddCash,
  onWithdrawCash,
}: {
  cashBalance: number;
  positions: Position[];
  prices: any[];
  onAddCash: (amt: number, method: string) => void;
  onWithdrawCash: (amt: number) => void;
}) {
  const [amountInput, setAmountInput] = useState("50000");
  const [paymentMethod, setPaymentMethod] = useState<"UPI INSTANT" | "NEFT / RTGS" | "IMPS">("UPI INSTANT");
  const [txHistory, setTxHistory] = useState<WalletTx[]>([
    { id: "TXN-88412", date: "28 Oct 2026, 09:12", method: "UPI INSTANT (HDFC Bank)", type: "DEPOSIT", amount: 100000, status: "SETTLED" },
    { id: "TXN-88390", date: "25 Oct 2026, 14:40", method: "ASBA IPO Mandate Block", type: "MARGIN_BLOCK", amount: 14800, status: "ACTIVE BLOCK" },
    { id: "TXN-88219", date: "18 Oct 2026, 11:05", method: "NEFT / RTGS (Federal Bank)", type: "DEPOSIT", amount: 150000, status: "SETTLED" },
    { id: "TXN-88104", date: "10 Oct 2026, 16:30", method: "Payout to Primary Bank", type: "WITHDRAWAL", amount: 25000, status: "PROCESSED" },
  ]);

  const usedMargin = useMemo(() => positions.reduce((s, p) => s + p.avg * p.qty, 0), [positions]);
  const currentHoldingsVal = useMemo(() => {
    return positions.reduce((s, p) => {
      const ltp = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
      return s + ltp * p.qty;
    }, 0);
  }, [positions, prices]);

  const collateralMargin = Math.round(currentHoldingsVal * 0.8);
  const totalTradingPower = cashBalance + collateralMargin;
  const withdrawableCash = Math.max(0, cashBalance - 5000);

  function handleDeposit(amt: number) {
    onAddCash(amt, paymentMethod);
    setTxHistory((prev) => [
      { id: `TXN-${Math.floor(Math.random() * 90000 + 10000)}`, date: "Just now", method: paymentMethod, type: "DEPOSIT", amount: amt, status: "SETTLED" },
      ...prev,
    ]);
  }

  function handleWithdraw() {
    const amt = Math.min(withdrawableCash, Math.max(1000, Number(amountInput) || 10000));
    if (amt <= 0) return;
    onWithdrawCash(amt);
    setTxHistory((prev) => [
      { id: `TXN-${Math.floor(Math.random() * 90000 + 10000)}`, date: "Just now", method: "IMPS Instant Payout", type: "WITHDRAWAL", amount: amt, status: "PROCESSED" },
      ...prev,
    ]);
  }

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ marginBottom: 20 }}>
        <Tag color={C.proBlueLight}>INSTITUTIONAL TREASURY &amp; MARGIN LEDGER</Tag>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
          Trading Wallet, Collateral Margin &amp; Instant Transfers
        </h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 22, fontFamily: FONT_MONO }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>AVAILABLE CASH MARGIN</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: C.green, marginTop: 6 }}>INR {cashBalance.toLocaleString("en-IN")}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>USED DELIVERY MARGIN</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: C.white, marginTop: 6 }}>INR {usedMargin.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>PLEDGED COLLATERAL (80%)</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: C.proBlueLight, marginTop: 6 }}>INR {collateralMargin.toLocaleString("en-IN")}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>TOTAL BUYING POWER</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: C.accentLight, marginTop: 6 }}>INR {totalTradingPower.toLocaleString("en-IN")}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>WITHDRAWABLE BALANCE</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: C.white, marginTop: 6 }}>INR {withdrawableCash.toLocaleString("en-IN")}</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", gap: 18, alignItems: "start" }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 10, padding: 20 }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 12 }}>
            INSTANT CAPITAL TRANSFER DESK
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 12 }}>
            {(["UPI INSTANT", "NEFT / RTGS", "IMPS"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setPaymentMethod(m)}
                style={{
                  background: paymentMethod === m ? C.accent : "#07080C",
                  color: C.white,
                  border: `1px solid ${paymentMethod === m ? C.accentLight : C.border}`,
                  borderRadius: 5,
                  padding: "7px 4px",
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <input
            type="number"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            style={{ width: "100%", background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px 12px", color: C.white, fontSize: 15, fontWeight: 700, fontFamily: FONT_MONO, boxSizing: "border-box", marginBottom: 12 }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button
              onClick={() => handleDeposit(Math.max(1000, Number(amountInput) || 50000))}
              style={{ background: C.green, color: "#05070B", border: "none", padding: "12px", borderRadius: 6, fontWeight: 800, fontSize: 12, fontFamily: FONT_MONO, cursor: "pointer" }}
            >
              + ADD FUNDS
            </button>
            <button
              onClick={handleWithdraw}
              style={{ background: "transparent", color: C.text, border: `1px solid ${C.borderGlow}`, padding: "12px", borderRadius: 6, fontWeight: 700, fontSize: 12, fontFamily: FONT_MONO, cursor: "pointer" }}
            >
              WITHDRAW
            </button>
          </div>
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: C.textSub }}>
            <span>RECENT WALLET &amp; SETTLEMENT LEDGER</span>
            <span>T+1 CLEARING VERIFIED</span>
          </div>
          {txHistory.map((tx) => (
            <div key={tx.id} style={{ display: "grid", gridTemplateColumns: "1.1fr 1.3fr 1.6fr 1fr 0.9fr", padding: "13px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 12, alignItems: "center" }}>
              <span style={{ color: C.proBlueLight, fontWeight: 600 }}>{tx.id}</span>
              <span style={{ color: C.textSub, fontSize: 11 }}>{tx.date}</span>
              <span style={{ color: C.white }}>{tx.method}</span>
              <strong style={{ color: tx.type === "DEPOSIT" ? C.green : tx.type === "WITHDRAWAL" ? C.red : C.amber }}>
                {tx.type === "DEPOSIT" ? "+" : "-"}INR {tx.amount.toLocaleString("en-IN")}
              </strong>
              <span style={{ textAlign: "right", color: C.green, fontSize: 11 }}>{tx.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── PRIMARY MARKET IPO DESK ──────────────────────────────────────────────────
function IPODeskView({ onExecuteOrder }: { cashBalance: number; onExecuteOrder: (order: ExecuteOrderPayload) => void }) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "UPCOMING" | "LISTED">("ALL");
  const [selectedIPO, setSelectedIPO] = useState<IPOItem>(IPO_PIPELINE_DATA[0]);
  const [lots, setLots] = useState<number>(1);
  const [investorCategory, setInvestorCategory] = useState<"RETAIL" | "sHNI" | "bHNI">("RETAIL");
  const [upiId, setUpiId] = useState("client@okaxis");
  const [bidToast, setBidToast] = useState<string | null>(null);

  const filteredIPOs = useMemo(() => IPO_PIPELINE_DATA.filter((item) => statusFilter === "ALL" || item.status === statusFilter), [statusFilter]);
  const totalShares = lots * selectedIPO.lotSize;
  const totalBidAmount = totalShares * selectedIPO.cutoffPrice;

  function submitIPOBid() {
    onExecuteOrder({
      sym: `${selectedIPO.symbol}-IPO`,
      side: "BUY",
      qty: totalShares,
      price: selectedIPO.cutoffPrice,
      type: `ASBA_${investorCategory}`,
      assetType: "IPO",
    });
    setBidToast(`ASBA BID SUBMITTED: ${lots} Lot (${totalShares} shares) of ${selectedIPO.company} @ ${selectedIPO.cutoffPrice} (INR ${totalBidAmount.toLocaleString("en-IN")} blocked via ${upiId})`);
    setTimeout(() => setBidToast(null), 4500);
  }

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.green}>PRIMARY MARKETS · NSE &amp; BSE ASBA DESK</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Initial Public Offerings (Mainboard &amp; SME) &amp; Live GMP Tracker
          </h1>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {(["ALL", "OPEN", "UPCOMING", "LISTED"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                background: statusFilter === st ? C.accent : C.bgCard,
                color: statusFilter === st ? C.white : C.textSub,
                border: `1px solid ${statusFilter === st ? C.accentLight : C.border}`,
                borderRadius: 6,
                padding: "7px 14px",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 365px", gap: 18, alignItems: "start" }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
          {filteredIPOs.map((ipo) => (
            <div
              key={ipo.id}
              onClick={() => {
                setSelectedIPO(ipo);
                setLots(1);
              }}
              style={{
                display: "grid",
                gridTemplateColumns: "2.1fr 1fr 0.8fr 1fr 1fr 0.8fr",
                padding: "14px 18px",
                borderBottom: `1px solid ${C.border}`,
                background: selectedIPO.id === ipo.id ? "rgba(109,40,217,0.14)" : "transparent",
                cursor: "pointer",
                alignItems: "center",
                fontSize: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: C.white }}>{ipo.company}</div>
                <div style={{ fontSize: 10.5, color: C.textSub }}>{ipo.board} · {ipo.sector}</div>
              </div>
              <span>{ipo.priceBand}</span>
              <span>{ipo.lotSize} Sh</span>
              <span>{ipo.subTotal}x Sub</span>
              <span style={{ color: C.green, fontWeight: 700 }}>+{ipo.gmp} GMP</span>
              <span style={{ textAlign: "right", color: C.proBlueLight }}>{ipo.status}</span>
            </div>
          ))}
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 10, padding: 20, fontFamily: FONT_MONO }}>
          <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: 17, fontWeight: 700, color: C.white, margin: "0 0 10px" }}>{selectedIPO.company}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 12 }}>
            {(["RETAIL", "sHNI", "bHNI"] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setInvestorCategory(cat)}
                style={{
                  background: investorCategory === cat ? C.accent : "#07080C",
                  color: C.white,
                  border: `1px solid ${C.border}`,
                  borderRadius: 5,
                  padding: "7px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            style={{ width: "100%", background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 12px", color: C.white, fontSize: 12.5, fontFamily: FONT_MONO, boxSizing: "border-box", marginBottom: 12 }}
          />
          <button
            onClick={submitIPOBid}
            disabled={selectedIPO.status === "LISTED"}
            style={{
              width: "100%",
              background: selectedIPO.status === "LISTED" ? C.border : C.green,
              color: "#05070B",
              border: "none",
              borderRadius: 6,
              padding: "12px",
              fontWeight: 800,
              fontSize: 12.5,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            APPLY ASBA BID · INR {totalBidAmount.toLocaleString("en-IN")}
          </button>
          {bidToast && <div style={{ marginTop: 10, padding: 9, background: "rgba(16,185,129,0.14)", border: `1px solid ${C.green}`, borderRadius: 6, color: C.green, fontSize: 11 }}>{bidToast}</div>}
        </div>
      </div>
    </div>
  );
}

// ─── EXPLORE STOCKS HUB ROUTER ────────────────────────────────────────────────
function ExploreStocksHub({
  prices,
  positions,
  orders,
  watchlist,
  setWatchlist,
  cashBalance,
  userTier,
  activeHubTab,
  setActiveHubTab,
  onOpenStockInTerminal,
  onExecuteOrder,
  onAddCash,
  onWithdrawCash,
}: {
  prices: any[];
  positions: Position[];
  orders: OrderRecord[];
  watchlist: any[];
  setWatchlist: (fn: any) => void;
  cashBalance: number;
  userTier: UserTier;
  activeHubTab: HubTab;
  setActiveHubTab: (t: HubTab) => void;
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
  onAddCash: (amt: number, method: string) => void;
  onWithdrawCash: (amt: number) => void;
}) {
  const gainers = useMemo(() => prices.filter((p) => (p.pct ?? 0) >= 0).slice(0, 6), [prices]);
  const losers = useMemo(() => prices.filter((p) => (p.pct ?? 0) < 0).slice(0, 5), [prices]);

  if (activeHubTab === "PortfolioDetail") {
    return <FullPortfolioAndAIView positions={positions} prices={prices} cashBalance={cashBalance} userTier={userTier} stocksOnly={false} onOpenStockInTerminal={onOpenStockInTerminal} onExecuteOrder={onExecuteOrder} />;
  }
  if (activeHubTab === "My Stocks") {
    return <FullPortfolioAndAIView positions={positions} prices={prices} cashBalance={cashBalance} userTier={userTier} stocksOnly={true} onOpenStockInTerminal={onOpenStockInTerminal} onExecuteOrder={onExecuteOrder} />;
  }
  if (activeHubTab === "Watchlist") {
    return <WatchlistManagerView prices={prices} watchlist={watchlist} setWatchlist={setWatchlist} onOpenStockInTerminal={onOpenStockInTerminal} onExecuteOrder={onExecuteOrder} />;
  }
  if (activeHubTab === "Screeners") {
    return <StockScreenersView prices={prices} onOpenStockInTerminal={onOpenStockInTerminal} />;
  }
  if (activeHubTab === "P&L Calendar") {
    return <PnLCalendarView orders={orders} />;
  }
  if (activeHubTab === "Wallet") {
    return <DetailedWalletView cashBalance={cashBalance} positions={positions} prices={prices} onAddCash={onAddCash} onWithdrawCash={onWithdrawCash} />;
  }
  if (activeHubTab === "F&O") {
    return (
      <NormalFOTradingPage
        prices={prices}
        onOpenStockInTerminal={onOpenStockInTerminal}
        onExecuteOrder={onExecuteOrder}
      />
    );
  }
  if (activeHubTab === "IPOs") {
    return <IPODeskView cashBalance={cashBalance} onExecuteOrder={onExecuteOrder} />;
  }
  if (activeHubTab === "Orders") {
    return (
      <div style={{ padding: "28px 4%", background: C.bg, minHeight: "82vh", color: C.text }}>
        <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 700, color: C.white, marginBottom: 16 }}>Executed Order &amp; ASBA Book ({orders.length})</h2>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
          {orders.map((o) => (
            <div key={o.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr 1fr 1.2fr 1fr", padding: "12px 20px", borderBottom: `1px solid ${C.border}`, fontSize: 12 }}>
              <span style={{ color: C.proBlueLight }}>{o.id}</span>
              <span>{o.time}</span>
              <strong style={{ color: C.white }}>{o.sym}</strong>
              <span style={{ color: o.side === "BUY" ? C.green : C.red, fontWeight: 700 }}>{o.side} ({o.type})</span>
              <span>{o.qty} @ {o.price}</span>
              <span style={{ color: C.green, textAlign: "right" }}>{o.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px 4% 48px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 700, color: C.white, margin: 0 }}>Top Gainers Today</h2>
          <span onClick={() => setActiveHubTab("Terminal")} style={{ fontSize: 12.5, color: C.proBlueLight, cursor: "pointer", fontWeight: 600 }}>Open Full Terminal</span>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
          {gainers.map((stock, i) => (
            <div
              key={stock.sym}
              onClick={() => onOpenStockInTerminal(stock.sym, stock.name || stock.sym, stock.cat || "EQUITY")}
              style={{
                display: "grid",
                gridTemplateColumns: "2.2fr 1fr 1.3fr 1.2fr 1.2fr",
                padding: "14px 20px",
                borderBottom: i < gainers.length - 1 ? `1px solid ${C.border}` : "none",
                alignItems: "center",
                cursor: "pointer",
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: C.white }}>{stock.name || stock.sym}</div>
                <div style={{ fontSize: 11.5, color: C.textMuted, fontFamily: FONT_MONO }}>{stock.sym}</div>
              </div>
              <MiniSparkline up={true} />
              <div style={{ fontFamily: FONT_MONO }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: C.white }}>INR {Number(stock.price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
                <div style={{ fontSize: 11.5, color: C.green }}>+{Number(stock.change || 12.4).toFixed(2)} (+{Math.abs(Number(stock.pct || 2.1)).toFixed(2)}%)</div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text }}>52W H: {stock.high52 || (stock.price * 1.14).toFixed(0)}</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text, textAlign: "right" }}>{stock.vol || "2,12,29,985"}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 700, color: C.white, margin: "0 0 12px" }}>Top Losers Today</h2>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
          {losers.map((stock, i) => (
            <div
              key={`${stock.sym}-loser`}
              onClick={() => onOpenStockInTerminal(stock.sym, stock.name || stock.sym, stock.cat || "EQUITY")}
              style={{
                display: "grid",
                gridTemplateColumns: "2.2fr 1fr 1.3fr 1.2fr 1.2fr",
                padding: "14px 20px",
                borderBottom: i < losers.length - 1 ? `1px solid ${C.border}` : "none",
                alignItems: "center",
                cursor: "pointer",
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: C.white }}>{stock.name || stock.sym}</div>
                <div style={{ fontSize: 11.5, color: C.textMuted, fontFamily: FONT_MONO }}>{stock.sym}</div>
              </div>
              <MiniSparkline up={false} />
              <div style={{ fontFamily: FONT_MONO }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: C.white }}>INR {Number(stock.price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
                <div style={{ fontSize: 11.5, color: C.red }}>-{Math.abs(Number(stock.change || 9.4)).toFixed(2)} (-{Math.abs(Number(stock.pct || 0.84)).toFixed(2)}%)</div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text }}>52W L: {stock.low52 || (stock.price * 0.82).toFixed(0)}</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text, textAlign: "right" }}>{stock.vol || "54,74,207"}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── STANDARD TERMINAL, MUTUAL FUNDS, AI ADVISOR & NAVIGATION ────────────────
function StandardTerminalPage({ prices, watchlist, setWatchlist, selectedSym, setSelectedSym, onExecuteOrder, onUpgrade }: any) {
  const [chartRange, setChartRange] = useState("1d");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [qty, setQty] = useState("10");
  const activeAsset = prices.find((p: any) => p.sym === selectedSym) || prices[0] || { sym: selectedSym, price: 1390.7, change: 0, pct: 0, cat: "EQUITY" };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, padding: "14px 2%", fontFamily: FONT_BODY }}>
      <div style={{ display: "grid", gridTemplateColumns: "270px 1fr 320px", gap: 14 }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8 }}>
          <div style={{ padding: 12, borderBottom: `1px solid ${C.border}` }}>
            <GlobalSearch
              onSelect={(sym, name, cat) => {
                if (!watchlist.find((w: any) => w.sym === sym)) setWatchlist((prev: any) => [{ sym, name, cat, base: 1000 }, ...prev]);
                setSelectedSym(sym);
              }}
            />
          </div>
          <div style={{ overflowY: "auto", maxHeight: 560 }}>
            {watchlist.map((w: any) => {
              const live = prices.find((p: any) => p.sym === w.sym);
              return (
                <div key={w.sym} onClick={() => setSelectedSym(w.sym)} style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", background: selectedSym === w.sym ? "rgba(109, 40, 217, 0.14)" : "transparent", display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 12 }}>
                  <strong style={{ color: C.white }}>{w.sym}</strong>
                  <span>{Number(live?.price || w.base || 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.white }}>{activeAsset.sym}</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.white, fontFamily: FONT_MONO }}>INR {Number(activeAsset.price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {["1d", "5d", "1mo", "6mo", "1y"].map((r) => (
              <button key={r} onClick={() => setChartRange(r)} style={{ background: chartRange === r ? C.accent : "transparent", color: C.white, border: `1px solid ${C.border}`, borderRadius: 4, padding: "4px 10px", fontSize: 11, cursor: "pointer", fontFamily: FONT_MONO }}>
                {r.toUpperCase()}
              </button>
            ))}
          </div>
          <InteractiveStockChart symbol={activeAsset.sym} currentPrice={activeAsset.price} range={chartRange} isPro={false} height={280} onExecuteOrder={onExecuteOrder} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 18 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.textSub, marginBottom: 12 }}>ORDER TICKET | {activeAsset.sym}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 12 }}>
              {(["BUY", "SELL"] as const).map((s) => (
                <button key={s} onClick={() => setSide(s)} style={{ background: side === s ? (s === "BUY" ? C.green : C.red) : "#07080C", color: side === s ? "#07080C" : C.textSub, border: `1px solid ${C.border}`, padding: "9px", borderRadius: 6, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: FONT_MONO }}>
                  {s}
                </button>
              ))}
            </div>
            <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} style={{ width: "100%", background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 10px", color: C.white, fontFamily: FONT_MONO, fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            <button
              onClick={() => onExecuteOrder({ sym: activeAsset.sym, side, qty: Math.max(1, Number(qty) || 1), price: activeAsset.price, type: "CNC_MARKET", assetType: "STOCK" })}
              style={{ width: "100%", background: side === "BUY" ? C.green : C.red, color: "#07080C", border: "none", padding: "11px", borderRadius: 6, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: FONT_MONO }}
            >
              SUBMIT {side} ORDER
            </button>
          </div>
          <button onClick={onUpgrade} style={{ background: C.proBlueMid, color: C.white, border: "none", padding: "12px", borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}>
            SWITCH TO PRO L2 + ORDER BLOCK DESK
          </button>
        </div>
      </div>
    </div>
  );
}

function MutualFundPage({ cashBalance, onExecuteOrder }: { cashBalance: number; onExecuteOrder: (order: ExecuteOrderPayload) => void }) {
  const [selectedFund, setSelectedFund] = useState(MUTUAL_FUNDS_DATA[0]);
  const [investAmount, setInvestAmount] = useState("5000");

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, padding: "28px 4%", fontFamily: FONT_BODY }}>
      <Tag color={C.green}>0% COMMISSION DIRECT MUTUAL FUNDS</Tag>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 18px" }}>Direct Mutual Funds &amp; Systematic SIP Desk (Cash: INR {cashBalance.toLocaleString("en-IN")})</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 350px", gap: 18 }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
          {MUTUAL_FUNDS_DATA.map((f) => (
            <div key={f.id} onClick={() => setSelectedFund(f)} style={{ display: "grid", gridTemplateColumns: "2.2fr 1fr 1fr 1fr", padding: "14px 18px", borderBottom: `1px solid ${C.border}`, background: selectedFund.id === f.id ? "rgba(109,40,217,0.14)" : "transparent", cursor: "pointer", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, color: C.white, fontSize: 13.5 }}>{f.name}</div>
                <div style={{ fontSize: 11, color: C.textSub }}>{f.amc} · {f.category}</div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 12 }}>NAV: {f.nav}</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: C.green }}>Exp: {f.expenseDirect}%</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: C.green, textAlign: "right" }}>+{f.cagr3Y}% (3Y)</div>
            </div>
          ))}
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 8, padding: 20 }}>
          <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: 16, color: C.white, margin: "0 0 12px" }}>{selectedFund.name}</h3>
          <input type="number" value={investAmount} onChange={(e) => setInvestAmount(e.target.value)} style={{ width: "100%", background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px", color: C.white, fontFamily: FONT_MONO, fontSize: 14, boxSizing: "border-box", marginBottom: 12 }} />
          <button
            onClick={() => {
              const amt = Number(investAmount) || 5000;
              const units = +(amt / selectedFund.nav).toFixed(3);
              onExecuteOrder({ sym: selectedFund.name.split(" Direct")[0].toUpperCase(), side: "BUY", qty: units, price: selectedFund.nav, type: "DIRECT_SIP", assetType: "MF" });
            }}
            style={{ width: "100%", background: C.green, color: "#05070B", border: "none", padding: "12px", borderRadius: 6, fontWeight: 800, fontFamily: FONT_MONO, cursor: "pointer" }}
          >
            CONFIRM DIRECT SIP ORDER
          </button>
        </div>
      </div>
    </div>
  );
}

function AIAdvisorPage({ prices, userTier }: { prices: any[]; userTier: UserTier }) {
  const isPro = userTier === "premium";
  const [messages, setMessages] = useState([
    { role: "ai", text: isPro ? "Grandline AI Pro initialized. Ask about Order Block zones, Market Depth imbalance, Options Greeks, or portfolio hedging." : "Grandline AI initialized. Ask about any Indian or US stock, IPO GMP, market trend, or SIP strategy." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/market", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(1), prices, tier: userTier }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "ai", text: data?.reply || "Unable to retrieve response." }]);
    } catch {
      setMessages((m) => [...m, { role: "ai", text: "Network error connecting to Grandline AI endpoint." }]);
    }
    setLoading(false);
  }

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, padding: "28px 6%" }}>
      <Tag color={isPro ? C.proBlueLight : C.green}>{isPro ? "GRANDLINE AI PRO" : "GRANDLINE AI ADVISORY"}</Tag>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 700, color: C.white, margin: "8px 0 18px" }}>
        {isPro ? "Grandline AI Pro Quantitative Desk" : "Grandline AI Investment Advisor"}
      </h1>
      <div style={{ background: C.bgCard, border: `1px solid ${isPro ? C.proBlue : C.border}`, borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: 20, maxHeight: "52vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? C.borderGlow : "#07080C", border: `1px solid ${C.border}`, padding: "10px 14px", borderRadius: 6, maxWidth: "75%", fontSize: 13.5, lineHeight: 1.6 }}>
              {m.text}
            </div>
          ))}
          {loading && <div style={{ fontSize: 12, color: C.textSub, fontFamily: FONT_MONO }}>GRANDLINE AI PROCESSING MARKET TELEMETRY...</div>}
        </div>
        <div style={{ padding: 14, borderTop: `1px solid ${C.border}`, display: "flex", gap: 10 }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(input)} placeholder="Ask Grandline AI about NIFTY 50, RELIANCE.NS, AAPL, or portfolio strategy..." style={{ flex: 1, background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px 14px", color: C.text, fontSize: 13.5, outline: "none" }} />
          <button onClick={() => send(input)} style={{ background: isPro ? C.proBlueMid : C.accent, color: C.white, border: "none", borderRadius: 6, padding: "10px 20px", fontWeight: 600, cursor: "pointer" }}>Transmit</button>
        </div>
      </div>
    </div>
  );
}

function ArrowRightIcon({ size = 15, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function ShieldCheckIcon({ size = 16, color = "#2ee59d" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}

function ZapIcon({ size = 16, color = "#60A5FA" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function LayersIcon({ size = 16, color = "#A78BFA" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function ServerIcon({ size = 16, color = "#38bdf8" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
      <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
      <line x1="6" y1="6" x2="6.01" y2="6" />
      <line x1="6" y1="18" x2="6.01" y2="18" />
    </svg>
  );
}

function CheckmarkIcon({ size = 13, color = "#2ee59d" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function CrossIcon({ size = 13, color = "#ef4444" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function HomePage({
  isLoggedIn,
  onOpenExplore,
  onOpenTerminal,
}: {
  isLoggedIn: boolean;
  onOpenExplore: () => void;
  onOpenTerminal: () => void;
}) {
  const benchmarkIndices = [
    { sym: "NIFTY 50", val: "24,852.15", change: "+168.40", pct: "+0.68%", up: true, high: "24,890", low: "24,710" },
    { sym: "SENSEX", val: "81,455.40", change: "+502.10", pct: "+0.62%", up: true, high: "81,620", low: "81,040" },
    { sym: "BANK NIFTY", val: "51,980.20", change: "+432.80", pct: "+0.84%", up: true, high: "52,140", low: "51,620" },
    { sym: "NASDAQ 100", val: "20,410.80", change: "+229.40", pct: "+1.14%", up: true, high: "20,480", low: "20,210" },
    { sym: "S&P 500", val: "5,864.20", change: "+30.25", pct: "+0.52%", up: true, high: "5,880", low: "5,840" },
    { sym: "INDIA 10Y G-SEC", val: "6.78%", change: "-0.02%", pct: "-0.29%", up: false, high: "6.81%", low: "6.77%" },
  ];

  const techPillars = [
    {
      title: "20-Level DMA Depth & Algorithmic Router",
      tag: "LEVEL-2 MICROSTRUCTURE",
      color: C.proBlueLight,
      desc: "Direct exchange market depth providing tick-by-tick visibility into orderbook queues, iceberg absorptions, and Smart Order Routing (SOR) across NSE/BSE and US exchanges.",
      bullets: [
        "Full 20-level bid/ask depth with queue priority",
        "Algorithmic execution: VWAP, TWAP, Iceberg & SOR",
        "Sub-millisecond execution pipeline with DMA gateway",
      ],
    },
    {
      title: "OrderBlock Engine & Liquidity X-Ray",
      tag: "LIQUIDITY PROFILING",
      color: "#2ee59d",
      desc: "Institutional order block detection identifying high-volume institutional accumulation zones, Fair Value Gaps (FVG), and liquidity stop-run pools before retail breakout traps.",
      bullets: [
        "Unmitigated demand/supply zone heatmaps",
        "Equal highs & lows buy/sell-stop pool discovery",
        "Real-time institutional volume absorption detection",
      ],
    },
    {
      title: "Maestro 6-Agent Parallel Quant Grid",
      tag: "MULTI-AGENT REASONING",
      color: C.accentLight,
      desc: "Six dedicated quant reasoning agents executing concurrent evaluations of fundamental DCF intrinsic value, 25-delta volatility skew surfaces, macro correlation, and 5Y factor backtests.",
      bullets: [
        "6 parallel specialized quantitative research agents",
        "Options Greeks matrix with live volatility surfaces",
        "VectorBT walk-forward factor backtesting models",
      ],
    },
    {
      title: "Primary Market IPOs & Wealth Management",
      tag: "CAPITAL DISTRIBUTION",
      color: "#fbbf24",
      desc: "Comprehensive primary markets desk featuring real-time Mainboard and SME IPO subscription meters, Grey Market Premium (GMP) radar, direct mutual funds, and automated SIP ladders.",
      bullets: [
        "Mainboard & SME IPO desk with live GMP analytics",
        "Direct zero-commission mutual funds & SIPs",
        "Portfolio health diagnostics & tax-loss harvesting",
      ],
    },
  ];

  const comparisonRows = [
    { metric: "Execution Latency", retail: "250 - 500 ms (Retail queue)", grandline: "< 1.2 ms (Direct Market Access DMA)" },
    { metric: "Market Depth Visibility", retail: "5 Levels (Retail limited)", grandline: "Full 20 Levels Live DMA Depth" },
    { metric: "Liquidity Analysis", retail: "Standard candlesticks & lag indicators", grandline: "OrderBlock zones & Equal-Highs Liquidity Pools" },
    { metric: "Algorithmic Order Types", retail: "Basic Limit / Market orders only", grandline: "VWAP, TWAP, Iceberg, SOR & Grid execution" },
    { metric: "Quantitative Intelligence", retail: "None / Generic stock screeners", grandline: "Maestro 6-Agent Parallel Reasoning Desk" },
    { metric: "Pre-Trade Risk Engine", retail: "Post-execution margin call check", grandline: "Real-time Value-at-Risk (VaR) Sentinel & Circuit breakers" },
  ];

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: FONT_BODY }}>
      {/* ─── 1. HERO SECTION ─── */}
      <section style={{ padding: "84px 6% 72px", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            top: "-120px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "800px",
            height: "450px",
            background: "radial-gradient(circle, rgba(37,99,235,0.18) 0%, rgba(109,40,217,0.12) 40%, transparent 70%)",
            filter: "blur(60px)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />

        <div style={{ position: "relative", zIndex: 1, maxWidth: 960, margin: "0 auto" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: 20, padding: "5px 16px", marginBottom: 26 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, animation: "liveDotBreathing 1.8s infinite" }} />
            <span style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.green, letterSpacing: "0.08em" }}>
              SEBI REGISTRATION IN PROCESS · DIRECT MARKET ACCESS PIPELINE {isLoggedIn ? "· AUTHENTICATED" : ""}
            </span>
          </div>

          <h1
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: "clamp(38px, 5.2vw, 68px)",
              fontWeight: 800,
              lineHeight: 1.08,
              margin: "0 auto 22px",
              color: C.white,
              letterSpacing: "-0.03em",
            }}
          >
            Institutional Market Infrastructure for Modern Capital
          </h1>

          <p
            style={{
              fontSize: "clamp(15px, 1.8vw, 17px)",
              color: C.textSub,
              maxWidth: 720,
              margin: "0 auto 36px",
              lineHeight: 1.7,
            }}
          >
            Unified multi-asset algorithmic execution across Indian equities (NSE/BSE), US equities (NYSE/NASDAQ), real-time 20-level market depth, algorithmic OrderBlock &amp; liquidity discovery, and multi-agent quant intelligence.
          </p>

          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", alignItems: "center" }}>
            <button
              onClick={onOpenExplore}
              style={{
                background: `linear-gradient(135deg, ${C.proBlueMid}, #1D4ED8)`,
                color: C.white,
                border: "none",
                padding: "14px 34px",
                borderRadius: 8,
                fontSize: 14.5,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontFamily: FONT_MONO,
                letterSpacing: "0.02em",
                boxShadow: "0 8px 30px rgba(37, 99, 235, 0.4), inset 0 1px 0 rgba(255,255,255,0.25)",
                transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <span>Let&apos;s Get Started</span>
              <ArrowRightIcon size={16} color="#FFFFFF" />
            </button>

            <button
              onClick={onOpenTerminal}
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                backdropFilter: "blur(14px)",
                color: C.white,
                border: `1px solid ${C.borderGlow}`,
                padding: "14px 28px",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: FONT_BODY,
                transition: "all 0.2s ease",
              }}
            >
              Launch Terminal (L2 &amp; Depth)
            </button>
          </div>

          {/* Metric Stats Ribbon */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 16,
              marginTop: 64,
              padding: "24px 20px",
              background: "rgba(12, 16, 26, 0.72)",
              backdropFilter: "blur(20px)",
              border: `1px solid ${C.borderGlow}`,
              borderRadius: 12,
              boxShadow: "0 20px 48px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.white, fontFamily: FONT_MONO }}>INR 18,400+ Cr</div>
              <div style={{ fontSize: 11, color: C.textSub, marginTop: 4, fontFamily: FONT_BODY }}>Quarterly Volume Processed</div>
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.proBlueLight, fontFamily: FONT_MONO }}>&lt; 1.2 ms</div>
              <div style={{ fontSize: 11, color: C.textSub, marginTop: 4, fontFamily: FONT_BODY }}>Direct Exchange DMA Latency</div>
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.green, fontFamily: FONT_MONO }}>20 Levels</div>
              <div style={{ fontSize: 11, color: C.textSub, marginTop: 4, fontFamily: FONT_BODY }}>Real-Time L2 Depth &amp; Liquidity</div>
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.accentLight, fontFamily: FONT_MONO }}>99.99%</div>
              <div style={{ fontSize: 11, color: C.textSub, marginTop: 4, fontFamily: FONT_BODY }}>Platform Uptime &amp; Broker SLA</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. LIVE MARKET PULSE & BENCHMARK INDICES ─── */}
      <section style={{ padding: "40px 6% 60px", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, background: "#05070B" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.proBlueLight, letterSpacing: "0.08em", marginBottom: 6 }}>
                GLOBAL &amp; DOMESTIC MARKET PULSE
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: 0 }}>
                Real-Time Benchmark Indices &amp; Yields
              </h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontFamily: FONT_MONO, color: C.textMuted }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green }} />
              STREAMING DIRECT FEED (NSE · BSE · NASDAQ · CME)
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
            {benchmarkIndices.map((b) => (
              <div
                key={b.sym}
                onClick={onOpenExplore}
                style={{
                  background: "rgba(12, 14, 22, 0.82)",
                  border: `1px solid ${C.border}`,
                  borderRadius: 10,
                  padding: "16px",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = C.proBlueLight;
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = C.border;
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <div style={{ fontSize: 11, color: C.textSub, fontFamily: FONT_MONO, fontWeight: 700, marginBottom: 8 }}>
                  {b.sym}
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: C.white, fontFamily: FONT_MONO }}>
                  {b.val}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, fontSize: 12, fontWeight: 700, fontFamily: FONT_MONO, color: b.up ? C.green : C.red }}>
                  <span>{b.change}</span>
                  <span>({b.pct})</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, paddingTop: 8, borderTop: `1px solid rgba(255,255,255,0.06)`, fontSize: 10, color: C.textMuted, fontFamily: FONT_MONO }}>
                  <span>H: {b.high}</span>
                  <span>L: {b.low}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 3. CORE INSTITUTIONAL CAPABILITIES ─── */}
      <section style={{ padding: "80px 6%", background: C.bg }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 54 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.accentLight, letterSpacing: "0.08em", marginBottom: 8 }}>
              ENGINEERED FOR SYSTEMATIC EDGE
            </div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(28px, 3.6vw, 42px)", fontWeight: 800, color: C.white, margin: "0 auto 14px", maxWidth: 780 }}>
              Advanced Microstructure Tools for Prop Desks &amp; Quantitative Traders
            </h2>
            <p style={{ fontSize: 15, color: C.textSub, maxWidth: 620, margin: "0 auto", lineHeight: 1.6 }}>
              A single institutional suite delivering sub-millisecond execution, liquidity footprint detection, and parallel artificial intelligence models.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {techPillars.map((p) => (
              <div
                key={p.title}
                style={{
                  background: "rgba(12, 14, 22, 0.8)",
                  border: `1px solid ${C.border}`,
                  borderRadius: 12,
                  padding: "26px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "all 0.2s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = p.color;
                  e.currentTarget.style.boxShadow = `0 12px 32px ${p.color}22`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = C.border;
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div>
                  <div style={{ display: "inline-block", background: `${p.color}18`, color: p.color, border: `1px solid ${p.color}44`, fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 4, fontFamily: FONT_MONO, letterSpacing: "0.05em", marginBottom: 16 }}>
                    {p.tag}
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: C.white, margin: "0 0 12px", lineHeight: 1.3 }}>
                    {p.title}
                  </h3>
                  <p style={{ fontSize: 13, color: C.textSub, lineHeight: 1.6, marginBottom: 20 }}>
                    {p.desc}
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                    {p.bullets.map((b, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12, color: C.text, fontFamily: FONT_BODY }}>
                        <span style={{ color: p.color, marginTop: 1 }}>•</span>
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${C.borderGlow}` }}>
                  <button
                    onClick={onOpenTerminal}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: p.color,
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span>Launch in Terminal</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 4. THE ARCHITECTURAL DIFFERENCE: COMPARISON TABLE ─── */}
      <section style={{ padding: "72px 6%", background: "#05070B", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 46 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.proBlueLight, letterSpacing: "0.08em", marginBottom: 8 }}>
              MICROSTRUCTURE PERFORMANCE
            </div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 32, fontWeight: 800, color: C.white, margin: 0 }}>
              The Architectural Difference
            </h2>
            <p style={{ fontSize: 14, color: C.textSub, marginTop: 10 }}>
              Comparing Grandline Institutional Infrastructure vs. Conventional Retail Discount Brokers.
            </p>
          </div>

          <div
            style={{
              background: "rgba(10, 13, 20, 0.9)",
              border: `1px solid ${C.borderGlow}`,
              borderRadius: 12,
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.4)",
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1.3fr", padding: "14px 20px", background: "rgba(255,255,255,0.03)", borderBottom: `1px solid ${C.borderGlow}`, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700 }}>
              <span style={{ color: C.textSub }}>CAPABILITY / METRIC</span>
              <span style={{ color: C.textMuted }}>RETAIL DISCOUNT BROKERS</span>
              <span style={{ color: C.proBlueLight }}>GRANDLINE CAPITAL (DMA)</span>
            </div>

            {comparisonRows.map((r, i) => (
              <div
                key={i}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.2fr 1fr 1.3fr",
                  padding: "16px 20px",
                  borderBottom: i < comparisonRows.length - 1 ? `1px solid rgba(255,255,255,0.05)` : "none",
                  fontSize: 12.5,
                  alignItems: "center",
                }}
              >
                <div style={{ fontWeight: 600, color: C.white, fontFamily: FONT_BODY }}>
                  {r.metric}
                </div>
                <div style={{ color: C.textMuted, display: "flex", alignItems: "center", gap: 6 }}>
                  <CrossIcon size={12} color="#ef4444" />
                  <span>{r.retail}</span>
                </div>
                <div style={{ color: C.proBlueLight, fontWeight: 700, fontFamily: FONT_MONO, display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckmarkIcon size={13} color="#2ee59d" />
                  <span>{r.grandline}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 5. SECURITY, ENTERPRISE ARCHITECTURE & COMPLIANCE ─── */}
      <section style={{ padding: "76px 6%", background: C.bg }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 46 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.green, letterSpacing: "0.08em", marginBottom: 8 }}>
              COMPLIANCE &amp; ARCHITECTURE
            </div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 32, fontWeight: 800, color: C.white, margin: 0 }}>
              Enterprise Security &amp; Regulatory Discipline
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18 }}>
            <div style={{ background: "rgba(12, 14, 22, 0.7)", border: `1px solid ${C.border}`, borderRadius: 10, padding: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <ShieldCheckIcon size={20} color={C.green} />
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.white }}>256-Bit Cryptographic Security</h4>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: C.textSub, lineHeight: 1.6 }}>
                All order payload routing, API authorization tokens, and WebSocket feeds are encrypted with AES-256 TLS 1.3 cryptographic protocols.
              </p>
            </div>

            <div style={{ background: "rgba(12, 14, 22, 0.7)", border: `1px solid ${C.border}`, borderRadius: 10, padding: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <ServerIcon size={20} color={C.proBlueLight} />
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.white }}>Exchange Co-Location</h4>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: C.textSub, lineHeight: 1.6 }}>
                Tier-IV ultra-low jitter servers situated in direct optical fiber proximity to NSE and BSE matching engines for sub-millisecond fills.
              </p>
            </div>

            <div style={{ background: "rgba(12, 14, 22, 0.7)", border: `1px solid ${C.border}`, borderRadius: 10, padding: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <ZapIcon size={20} color="#fbbf24" />
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.white }}>Pre-Trade Risk Sentinel</h4>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: C.textSub, lineHeight: 1.6 }}>
                Microsecond pre-trade margin calculations, fat-finger size limits, and algorithmic kill-switch circuit breakers protect client capital.
              </p>
            </div>

            <div style={{ background: "rgba(12, 14, 22, 0.7)", border: `1px solid ${C.border}`, borderRadius: 10, padding: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <LayersIcon size={20} color={C.accentLight} />
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.white }}>SEBI Compliance Framework</h4>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: C.textSub, lineHeight: 1.6 }}>
                Full depository segregation, CDSL custody integration, and formal SEBI regulatory registration in process for zero commingling of funds.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. CALL TO ACTION BANNER ─── */}
      <section style={{ padding: "80px 6%", background: "linear-gradient(180deg, #05070B 0%, #0B1020 100%)", textAlign: "center", borderTop: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(30px, 4vw, 46px)", fontWeight: 800, color: C.white, margin: "0 auto 16px" }}>
            Ready to Trade with Institutional Precision?
          </h2>
          <p style={{ fontSize: 15.5, color: C.textSub, maxWidth: 580, margin: "0 auto 34px", lineHeight: 1.65 }}>
            Join systematic traders, family offices, and active quantitative investors executing on Grandline Capital infrastructure.
          </p>
          <button
            onClick={onOpenExplore}
            style={{
              background: `linear-gradient(135deg, ${C.proBlueMid}, #1D4ED8)`,
              color: C.white,
              border: "none",
              padding: "15px 38px",
              borderRadius: 8,
              fontSize: 15,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              fontFamily: FONT_MONO,
              boxShadow: "0 10px 36px rgba(37, 99, 235, 0.45)",
            }}
          >
            <span>Let&apos;s Get Started</span>
            <ArrowRightIcon size={16} color="#FFFFFF" />
          </button>
        </div>
      </section>

      {/* ─── 7. COMPREHENSIVE FINANCIAL FOOTER ─── */}
      <footer style={{ background: "#040508", borderTop: `1px solid ${C.border}`, padding: "64px 6% 40px", fontSize: 12, color: C.textMuted }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 36, marginBottom: 48 }}>
            <div>
              <div style={{ color: C.white, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 16, letterSpacing: "0.04em", marginBottom: 12 }}>
                GRANDLINE<span style={{ color: C.proBlueLight, marginLeft: 4 }}>CAPITAL</span>
              </div>
              <p style={{ fontSize: 12, color: C.textSub, lineHeight: 1.6, margin: "0 0 16px" }}>
                Institutional brokerage, algorithmic routing, and quantitative market depth infrastructure.
              </p>
              <div style={{ fontSize: 10.5, fontFamily: FONT_MONO, color: C.green }}>
                SEBI REGISTRATION IN PROCESS
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 11, color: C.white, marginBottom: 14 }}>
                PLATFORM &amp; SUITE
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: C.textSub }}>
                <span onClick={onOpenExplore} style={{ cursor: "pointer" }}>Stocks &amp; Explore Hub</span>
                <span onClick={onOpenTerminal} style={{ cursor: "pointer" }}>Market Depth &amp; L2 DMA Terminal</span>
                <span onClick={onOpenTerminal} style={{ cursor: "pointer" }}>OrderBlock &amp; Liquidity X-Ray</span>
                <span onClick={onOpenTerminal} style={{ cursor: "pointer" }}>Maestro 6-Agent Grid</span>
                <span onClick={onOpenExplore} style={{ cursor: "pointer" }}>Primary Market IPO Desk</span>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 11, color: C.white, marginBottom: 14 }}>
                PRODUCTS
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: C.textSub }}>
                <span>Indian Equities (NSE · BSE)</span>
                <span>US Equities (NYSE · NASDAQ)</span>
                <span>Direct Mutual Funds &amp; SIPs</span>
                <span>Sovereign Gold Bonds &amp; G-Secs</span>
                <span>Equity &amp; Index Derivatives</span>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 11, color: C.white, marginBottom: 14 }}>
                LEGAL &amp; COMPLIANCE
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: C.textSub }}>
                <span>Terms of Brokerage &amp; Execution</span>
                <span>Client Privacy &amp; Data Security</span>
                <span>Risk Management Policy (RMS)</span>
                <span>Depository &amp; CDSL Guidelines</span>
                <span>Investor Grievance Redressal</span>
              </div>
            </div>
          </div>

          {/* Mandatory Regulatory Risk Warning */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${C.borderGlow}`, borderRadius: 8, padding: "16px 20px", marginBottom: 28, lineHeight: 1.6, fontSize: 11 }}>
            <strong style={{ color: C.amber, display: "block", marginBottom: 4 }}>
              REGULATORY RISK DISCLOSURE ON DERIVATIVES TRADING (SEBI / REGULATION):
            </strong>
            <span>
              9 out of 10 individual traders in equity Futures and Options Segment incurred net losses according to a SEBI study. On average, loss-makers registered net trading losses close to ₹50,000. Over and above net trading losses incurred, loss-makers expended an additional 28% of net trading losses as transaction costs. Those making net trading profits incurred between 15% to 50% of such profits as transaction costs. Securities market investments are subject to market risk. Please read all related offer documents carefully before investing.
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, paddingTop: 18, borderTop: `1px solid rgba(255,255,255,0.06)`, fontSize: 11 }}>
            <div>
              © 2026 Grandline Capital Inc. All rights reserved. SEBI Registration in Process.
            </div>
            <div style={{ fontFamily: FONT_MONO }}>
              SYSTEM STATUS: <span style={{ color: C.green }}>OPERATIONAL (99.99%)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function LoginPage({
  onLogin,
  onCancel,
}: {
  onLogin: (tier: UserTier, targetTab?: HubTab) => void;
  onCancel: () => void;
}) {
  const [clientId, setClientId] = useState("GC-904218");
  const [mpin, setMpin] = useState("••••••");
  const [totp, setTotp] = useState("");
  const [authMode, setAuthMode] = useState<"standard" | "premium">("premium");
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLogin(authMode, authMode === "premium" ? "Terminal" : "Explore");
    }, 350);
  }

  return (
    <div style={{ background: C.bg, minHeight: "calc(100vh - 60px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
      <div
        style={{
          width: "100%",
          maxWidth: 440,
          background: "rgba(12, 14, 22, 0.92)",
          backdropFilter: "blur(24px)",
          border: `1px solid ${C.borderGlow}`,
          borderRadius: 14,
          padding: "32px 28px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ color: C.white, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 18, letterSpacing: "0.04em" }}>
              GRANDLINE<span style={{ color: C.proBlueLight, marginLeft: 4 }}>CAPITAL</span>
            </span>
          </div>
          <div style={{ fontSize: 13, color: C.textSub, fontFamily: FONT_BODY }}>
            Institutional Trading Gateway &amp; Client Access
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(37,99,235,0.12)", border: `1px solid ${C.proBlue}`, borderRadius: 12, padding: "3px 10px", marginTop: 10, fontSize: 10, fontFamily: FONT_MONO, color: C.proBlueLight }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green }} />
            256-BIT CRYPTOGRAPHIC ENCRYPTION ACTIVE
          </div>
        </div>

        {/* Mode Selector */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: "rgba(255,255,255,0.04)", padding: 3, borderRadius: 8, marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setAuthMode("premium")}
            style={{
              background: authMode === "premium" ? C.proBlueMid : "transparent",
              color: authMode === "premium" ? C.white : C.textSub,
              border: "none",
              borderRadius: 6,
              padding: "8px",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            PRO DESK (DMA)
          </button>
          <button
            type="button"
            onClick={() => setAuthMode("standard")}
            style={{
              background: authMode === "standard" ? C.accent : "transparent",
              color: authMode === "standard" ? C.white : C.textSub,
              border: "none",
              borderRadius: 6,
              padding: "8px",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            STANDARD CLIENT
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ display: "block", fontSize: 10.5, fontFamily: FONT_MONO, color: C.textSub, marginBottom: 6, fontWeight: 700 }}>
              CLIENT ID / PAN
            </label>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="e.g. GC-904218 or ABCDE1234F"
              required
              style={{
                width: "100%",
                background: "#07090F",
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "10px 12px",
                color: C.white,
                fontFamily: FONT_MONO,
                fontSize: 12.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 10.5, fontFamily: FONT_MONO, color: C.textSub, marginBottom: 6, fontWeight: 700 }}>
              6-DIGIT MPIN / PASSWORD
            </label>
            <input
              type="password"
              value={mpin}
              onChange={(e) => setMpin(e.target.value)}
              required
              style={{
                width: "100%",
                background: "#07090F",
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "10px 12px",
                color: C.white,
                fontFamily: FONT_MONO,
                fontSize: 12.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <label style={{ fontSize: 10.5, fontFamily: FONT_MONO, color: C.textSub, fontWeight: 700 }}>
                TOTP / 2FA AUTHENTICATOR (OPTIONAL)
              </label>
              <span style={{ fontSize: 9.5, color: C.textMuted, fontFamily: FONT_MONO }}>GOOGLE / ANGEL ONE TOTP</span>
            </div>
            <input
              value={totp}
              onChange={(e) => setTotp(e.target.value)}
              placeholder="e.g. 582 914"
              maxLength={6}
              style={{
                width: "100%",
                background: "#07090F",
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                padding: "10px 12px",
                color: C.white,
                fontFamily: FONT_MONO,
                fontSize: 12.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 6,
              background: authMode === "premium" ? `linear-gradient(135deg, ${C.proBlueMid}, ${C.proBlueDark})` : `linear-gradient(135deg, ${C.accent}, ${C.accentMid})`,
              color: C.white,
              border: "none",
              borderRadius: 6,
              padding: "12px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              boxShadow: authMode === "premium" ? "0 6px 20px rgba(37,99,235,0.35)" : "0 6px 20px rgba(109,40,217,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {loading ? "AUTHENTICATING PIPELINE..." : `AUTHENTICATE & ENTER ${authMode === "premium" ? "PRO DESK" : "PORTAL"}`}
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <button
              type="button"
              onClick={onCancel}
              style={{ background: "transparent", border: "none", color: C.textMuted, fontSize: 11, cursor: "pointer", textDecoration: "underline", fontFamily: FONT_BODY }}
            >
              Back to Home
            </button>
            <span style={{ fontSize: 10, color: C.textMuted, fontFamily: FONT_MONO }}>
              SEBI IN-PROCESS · 2FA REQUIRED
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("Home");
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [userTier, setUserTier] = useState<UserTier>("premium");
  const [hubTab, setHubTab] = useState<HubTab>("Explore");
  const [watchlist, setWatchlist] = useState(defaultWatchlist);
  const [selectedSym, setSelectedSym] = useState("RELIANCE.NS");

  const prices = useLivePrices(watchlist);
  const news = useLiveNews();

  const [positions, setPositions] = useState<Position[]>([
    { sym: "RELIANCE.NS", qty: 25, avg: 1310.0, ltp: 1390.7, assetType: "STOCK" },
    { sym: "HAL.NS", qty: 15, avg: 4100.0, ltp: 4300.0, assetType: "STOCK" },
    { sym: "TCS.NS", qty: 10, avg: 3690.0, ltp: 3816.2, assetType: "STOCK" },
    { sym: "HDFCBANK.NS", qty: 20, avg: 1580.0, ltp: 1646.25, assetType: "STOCK" },
    { sym: "NVDA", qty: 12, avg: 124.5, ltp: 138.84, assetType: "STOCK" },
  ]);
  const [cashBalance, setCashBalance] = useState(245000);
  const [orders, setOrders] = useState<OrderRecord[]>([
    { id: "ORD-9021", sym: "HAL.NS", side: "BUY", qty: 15, price: 4100, type: "CNC", time: "10:14:22", status: "FILLED" },
    { id: "ORD-9018", sym: "RELIANCE.NS", side: "BUY", qty: 25, price: 1310, type: "CNC", time: "09:42:01", status: "FILLED" },
  ]);

  function handleExecuteOrder(order: ExecuteOrderPayload) {
    const total = order.qty * order.price;
    if (order.side === "BUY") {
      setCashBalance((prev) => prev - total);
      setPositions((prev) => {
        const ex = prev.find((p) => p.sym === order.sym);
        if (ex) {
          const nQty = ex.qty + order.qty;
          const nAvg = (ex.qty * ex.avg + total) / nQty;
          return prev.map((p) => (p.sym === order.sym ? { ...p, qty: nQty, avg: +nAvg.toFixed(2) } : p));
        }
        return [...prev, { sym: order.sym, qty: order.qty, avg: order.price, ltp: order.price, assetType: order.assetType || "STOCK" }];
      });
    } else {
      setCashBalance((prev) => prev + total);
      setPositions((prev) => prev.map((p) => (p.sym === order.sym ? { ...p, qty: Math.max(0, p.qty - order.qty) } : p)).filter((p) => p.qty > 0));
    }
    setOrders((prev) => [
      { id: `ORD-${Math.floor(Math.random() * 9000 + 1000)}`, sym: order.sym, side: order.side, qty: order.qty, price: order.price, type: order.type, time: new Date().toLocaleTimeString("en-IN", { hour12: false }), status: "FILLED" },
      ...prev,
    ]);
  }

  function handleOpenStockInTerminal(sym: string, name: string, cat: string) {
    if (!watchlist.find((w) => w.sym === sym)) {
      setWatchlist((prev) => [{ sym, name, cat, base: 1000, cap: "Large Cap", low52: 850, high52: 1500, vol: "1,24,00,000", pe: 24.5, roe: 21.0, rsi: 56.0, delivery: 64, group: "Core India" }, ...prev]);
    }
    setSelectedSym(sym);
    setPage("Hub");
    setHubTab("Terminal");
  }

  return (
    <div style={{ background: C.bg, minHeight: "100vh" }}>
      <Nav
        page={page}
        isLoggedIn={isLoggedIn}
        userTier={userTier}
        onToggleTier={(t: UserTier) => {
          setUserTier(t);
          setIsLoggedIn(true);
          setPage("Hub");
        }}
        onNavigate={setPage}
        onOpenHubTab={(tab: HubTab) => {
          setIsLoggedIn(true);
          setPage("Hub");
          setHubTab(tab);
          if (tab === "Terminal") {
            setUserTier("premium");
          }
        }}
        onLogout={() => {
          setIsLoggedIn(false);
          setPage("Home");
        }}
      />
      <div style={{ paddingTop: 60 }}>
        <LiveMarketBar prices={prices} />
        {page === "Home" && (
          <HomePage
            isLoggedIn={isLoggedIn}
            onOpenExplore={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setPage("Hub");
                setHubTab("Explore");
              }
            }}
            onOpenTerminal={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setUserTier("premium");
                setPage("Hub");
                setHubTab("Terminal");
              }
            }}
          />
        )}
        {page === "Login" && (
          <LoginPage
            onLogin={(tier, targetTab) => {
              setUserTier(tier);
              setIsLoggedIn(true);
              setPage("Hub");
              setHubTab(targetTab || (tier === "premium" ? "Terminal" : "Explore"));
            }}
            onCancel={() => setPage("Home")}
          />
        )}
        {page === "Hub" && (
          <div>
            <CompactPortfolioAndSecondaryNav
              activeTab={hubTab}
              setActiveTab={setHubTab}
              positions={positions}
              prices={prices}
              cashBalance={cashBalance}
              ordersCount={orders.length}
              userTier={userTier}
              onSelectSymbol={handleOpenStockInTerminal}
            />
            {hubTab === "Terminal" ? (
              userTier === "premium" ? (
                <ProTerminalPage
                  prices={prices}
                  watchlist={watchlist}
                  setWatchlist={setWatchlist}
                  orders={orders}
                  news={news}
                  selectedSym={selectedSym}
                  setSelectedSym={setSelectedSym}
                  onExecuteOrder={handleExecuteOrder}
                  onDowngrade={() => setUserTier("standard")}
                />
              ) : (
                <StandardTerminalPage
                  prices={prices}
                  watchlist={watchlist}
                  setWatchlist={setWatchlist}
                  positions={positions}
                  selectedSym={selectedSym}
                  setSelectedSym={setSelectedSym}
                  onExecuteOrder={handleExecuteOrder}
                  onUpgrade={() => setUserTier("premium")}
                />
              )
            ) : (
              <ExploreStocksHub
                prices={prices}
                positions={positions}
                orders={orders}
                watchlist={watchlist}
                setWatchlist={setWatchlist}
                cashBalance={cashBalance}
                userTier={userTier}
                activeHubTab={hubTab}
                setActiveHubTab={setHubTab}
                onOpenStockInTerminal={handleOpenStockInTerminal}
                onExecuteOrder={handleExecuteOrder}
                onAddCash={(amt) => setCashBalance((c) => c + amt)}
                onWithdrawCash={(amt) => setCashBalance((c) => Math.max(0, c - amt))}
              />
            )}
          </div>
        )}
        {page === "MutualFund" && <MutualFundPage cashBalance={cashBalance} onExecuteOrder={handleExecuteOrder} />}
        {page === "AI Advisor" && <AIAdvisorPage prices={prices} userTier={userTier} />}
      </div>
    </div>
  );
}