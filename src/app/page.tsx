"use client";
import React, { useState, useMemo } from "react";
import {
  UserTier,
  HubTab,
  Position,
  OrderRecord,
  WalletTx,
  ExecuteOrderPayload,
  ExecuteOrderResult,
  IPOItem,
  C,
  FONT_DISPLAY,
  FONT_BODY,
  FONT_MONO,
  defaultWatchlist,
  IPO_PIPELINE_DATA,
  MUTUAL_FUNDS_DATA,
  useSharedMarketFeed,
  useLiveNews,
  formatSourceStatusLabel,
  FxRateInfo,
  SharedQuoteEntry,
  MarketSessionInfo,
  BrokerFeedHealthClient,
  isUsEquitySymbol,
  isFxUsable,
  PortfolioBriefcaseIcon,
  Tag,
  MiniSparkline,
  GlobalSearch,
  InteractiveStockChart,
  DataProvenanceStrip,
  BrokerDiagnosticsPanel,
} from "./terminalData";
import { ProTerminalPage } from "./ProWorkspaces";
import { NormalFOTradingPage } from "./NormalFOPage";
import Nav, { type ProWorkspaceTarget } from "./Nav";
import { InstitutionalHome } from "./InstitutionalHome";

// ─── TOP GLOBAL PRICE TICKER ──────────────────────────────────────────────────
function LiveMarketBar({
  prices,
  feedHealth,
  marketSessions,
  connectionState,
  lastSyncAtMs,
  lastHeartbeatAtMs,
  reconnectAttempts,
  lastError,
  provider,
}: {
  prices: SharedQuoteEntry[];
  feedHealth?: BrokerFeedHealthClient;
  marketSessions?: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  connectionState?: string;
  lastSyncAtMs?: number | null;
  lastHeartbeatAtMs?: number | null;
  reconnectAttempts?: number;
  lastError?: string | null;
  provider?: string;
}) {
  const [diagOpen, setDiagOpen] = useState(false);
  if (!prices || prices.length === 0) return null;
  const inSession = marketSessions?.IN;
  const usSession = marketSessions?.US;
  const inOpen = inSession?.isTradingOpen ?? false;
  const usOpen = usSession?.isTradingOpen ?? false;
  const feedStatus = feedHealth?.authenticated && feedHealth?.wsConnected && (inOpen || usOpen)
    ? "LIVE"
    : connectionState === "DISCONNECTED"
    ? "STALE"
    : inOpen || usOpen
    ? "DELAYED"
    : "LAST_TRADED";
  const statusLabel = formatSourceStatusLabel(feedStatus, provider);

  const fmtSession = (label: string, info?: MarketSessionInfo) => {
    if (!info) return `${label}: CLOSED`;
    if (info.session === "HOLIDAY") return `${label}: HOLIDAY`;
    if (info.session === "PRE-MARKET") return `${label}: PRE-MARKET`;
    if (info.session === "OPEN") return `${label}: OPEN`;
    return `${label}: CLOSED`;
  };

  return (
    <div>
      <div style={{ background: "#090B10", borderBottom: `1px solid ${C.border}`, padding: "6px 0", display: "flex", alignItems: "center", flexWrap: "wrap", rowGap: 6 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "4px 10px",
            padding: "0 14px",
            borderRight: `1px solid ${C.border}`,
            fontFamily: FONT_MONO,
            fontSize: 10,
            maxWidth: "100%",
            boxSizing: "border-box",
            background: "#090B10",
            zIndex: 2,
          }}
        >
          <span style={{ color: inOpen ? C.green : inSession?.session === "HOLIDAY" ? C.red : C.textSub, fontWeight: 700 }}>
            {fmtSession("NSE/BSE", inSession)}
          </span>
          <span style={{ color: C.border }}>|</span>
          <span style={{ color: usOpen ? C.green : usSession?.session === "PRE-MARKET" ? C.proBlueLight : usSession?.session === "HOLIDAY" ? C.red : C.textSub, fontWeight: 700 }}>
            {fmtSession("US", usSession)}
          </span>
          <span style={{ color: C.border }}>|</span>
          <span style={{ color: feedStatus === "LIVE" ? C.green : C.amber, fontWeight: 700 }}>
            {statusLabel}
          </span>
          <button
            type="button"
            onClick={() => setDiagOpen((o) => !o)}
            aria-label="Inspect technical connection details"
            style={{
              background: "transparent",
              border: `1px solid ${C.border}`,
              color: C.textMuted,
              borderRadius: 3,
              padding: "1px 6px",
              fontSize: 9,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            {diagOpen ? "Hide" : "Feed"}
          </button>
        </div>
        <div style={{ overflow: "hidden", flex: 1, minWidth: 200, whiteSpace: "nowrap" }}>
          <div className="global-price-ticker" style={{ display: "inline-flex", gap: "32px", paddingLeft: "20px" }}>
            {prices.concat(prices).map((p, idx) => {
              const hasP = typeof p.price === "number" && Number.isFinite(p.price);
              const hasChg = typeof p.change === "number" && Number.isFinite(p.change) && typeof p.pct === "number" && Number.isFinite(p.pct);
              const isUp = (p.pct ?? 0) >= 0;
              return (
                <div key={`${p.sym}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontFamily: FONT_MONO, fontSize: "11.5px", fontVariantNumeric: "tabular-nums" }}>
                  <span style={{ fontWeight: 600, color: C.textSub }}>{p.sym}</span>
                  <span style={{ fontWeight: 600, color: C.white }}>
                    {hasP ? Number(p.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "N/A"}
                  </span>
                  <span style={{ color: !hasChg ? C.textMuted : isUp ? C.green : C.red, fontWeight: 500, fontSize: "11px" }}>
                    {hasChg
                      ? `${p.change! >= 0 ? "+" : ""}${p.change!.toFixed(2)} (${p.pct! >= 0 ? "+" : "-"}${Math.abs(p.pct!).toFixed(2)}%)`
                      : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <style>{`
          .global-price-ticker { animation: tickerScroll 40s linear infinite; }
          @keyframes tickerScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        `}</style>
      </div>
      {diagOpen && feedHealth && marketSessions && (
        <div style={{ padding: "0 2%" }}>
          <BrokerDiagnosticsPanel
            feedHealth={feedHealth}
            marketSessions={marketSessions}
            connectionState={connectionState || "SSE_SNAPSHOT"}
            lastSyncAtMs={lastSyncAtMs ?? null}
            lastHeartbeatAtMs={lastHeartbeatAtMs ?? null}
            reconnectAttempts={reconnectAttempts ?? 0}
            lastError={lastError ?? null}
            subscribedCount={prices.length}
            onClose={() => setDiagOpen(false)}
          />
        </div>
      )}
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
  fxInfo,
  onSelectSymbol,
}: {
  activeTab: HubTab;
  setActiveTab: (t: HubTab) => void;
  positions: Position[];
  prices: any[];
  cashBalance: number;
  ordersCount: number;
  userTier: UserTier;
  fxInfo: FxRateInfo;
  onSelectSymbol: (sym: string, name: string, cat: string) => void;
}) {
  const isPro = userTier === "premium";
  const stockOnlyPositions = positions.filter((p) => (p.assetType || "STOCK") === "STOCK");

  const USD_TO_INR = fxInfo.rate;
  const hasFxRate = USD_TO_INR !== null && USD_TO_INR > 0;
  const isUsPos = (p: Position) => isUsEquitySymbol(p.sym, p.assetType);

  const inrInvested = positions.reduce((sum, p) => sum + (isUsPos(p) ? 0 : p.avg * p.qty), 0);
  const usdInvested = positions.reduce((sum, p) => sum + (isUsPos(p) ? p.avg * p.qty : 0), 0);
  const inrCurrent = positions.reduce((sum, p) => {
    if (isUsPos(p)) return sum;
    const live = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
    return sum + live * p.qty;
  }, 0);
  const usdCurrent = positions.reduce((sum, p) => {
    if (!isUsPos(p)) return sum;
    const live = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
    return sum + live * p.qty;
  }, 0);

  const invested = inrInvested + (hasFxRate ? usdInvested * USD_TO_INR! : 0);
  const currentVal = inrCurrent + (hasFxRate ? usdCurrent * USD_TO_INR! : 0);
  const totalPnl = currentVal - invested;
  const totalPnlPct = invested > 0 ? (totalPnl / invested) * 100 : 0;

  const todayPnl = positions.reduce((sum, p) => {
    const liveObj = prices.find((x) => x.sym === p.sym);
    const chg = typeof liveObj?.change === "number" && Number.isFinite(liveObj.change) ? liveObj.change : 0;
    const isUs = isUsPos(p);
    if (isUs && !hasFxRate) return sum;
    return sum + chg * p.qty * (isUs ? USD_TO_INR! : 1);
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
                {!hasFxRate && usdCurrent > 0 && (
                  <span style={{ fontSize: 11.5, color: C.amber, marginLeft: 6 }}>
                    + ${usdCurrent.toLocaleString("en-US", { maximumFractionDigits: 0 })} USD
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ height: 34, width: 1, background: C.border }} />

          <div>
            <div style={{ fontSize: 10.5, color: C.textSub, fontFamily: FONT_MONO, fontWeight: 600 }}>TODAY&apos;S P&amp;L</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: todayPnl >= 0 ? C.green : C.red, fontFamily: FONT_MONO, marginTop: 2 }}>
              {todayPnl >= 0 ? "+" : ""}INR {todayPnl.toLocaleString("en-IN", { maximumFractionDigits: 1 })}{" "}
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                ({todayPnl >= 0 ? "+" : "-"}{Math.abs(todayPnlPct).toFixed(2)}%)
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 10.5, color: C.textSub, fontFamily: FONT_MONO, fontWeight: 600 }}>OVERALL P&amp;L</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: totalPnl >= 0 ? C.green : C.red, fontFamily: FONT_MONO, marginTop: 2 }}>
              {totalPnl >= 0 ? "+" : ""}INR {totalPnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}{" "}
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                ({totalPnl >= 0 ? "+" : ""}{totalPnlPct.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 10.5, color: C.textSub, fontFamily: FONT_MONO, fontWeight: 600 }}>INVESTED VALUE</div>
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
            <div style={{ fontSize: 9.5, color: C.textSub }}>AVAILABLE WALLET MARGIN (INR)</div>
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
  fxInfo,
  stocksOnly = false,
  onOpenStockInTerminal,
  onExecuteOrder,
}: {
  positions: Position[];
  prices: any[];
  cashBalance: number;
  userTier: UserTier;
  fxInfo: FxRateInfo;
  stocksOnly?: boolean;
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => ExecuteOrderResult | void;
}) {
  const isPro = userTier === "premium";
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState<ExecuteOrderResult | null>(null);
  const [customPrompt, setCustomPrompt] = useState("Analyze my portfolio concentration, beta risk, profit-booking levels, and suggest 2 hedging or rebalancing moves.");

  const targetPositions = useMemo(() => {
    if (!stocksOnly) return positions;
    return positions.filter((p) => (p.assetType || "STOCK") === "STOCK");
  }, [positions, stocksOnly]);

  const USD_TO_INR = fxInfo.rate;
  const hasFxRate = USD_TO_INR !== null && USD_TO_INR > 0;

  const enrichedPositions = useMemo(() => {
    const totalVal =
      targetPositions.reduce((sum, p) => {
        const ltp = prices.find((x) => x.sym === p.sym)?.price ?? p.ltp;
        const isUs = isUsEquitySymbol(p.sym, p.assetType);
        if (isUs && !hasFxRate) return sum;
        const fx = isUs ? USD_TO_INR! : 1;
        return sum + ltp * p.qty * fx;
      }, 0) || 1;

    return targetPositions.map((pos) => {
      const liveObj = prices.find((x) => x.sym === pos.sym);
      const ltp = typeof liveObj?.price === "number" && liveObj.price > 0 ? liveObj.price : pos.ltp;
      const dayChange = typeof liveObj?.change === "number" && Number.isFinite(liveObj.change) ? liveObj.change : 0;
      const dayPct = typeof liveObj?.pct === "number" && Number.isFinite(liveObj.pct) ? liveObj.pct : 0;
      const isUS = isUsEquitySymbol(pos.sym, pos.assetType);
      const fxRate = isUS ? (hasFxRate ? USD_TO_INR! : 0) : 1;
      const investedNative = pos.avg * pos.qty;
      const currentNative = ltp * pos.qty;
      const invested = isUS && !hasFxRate ? null : investedNative * fxRate;
      const current = isUS && !hasFxRate ? null : currentNative * fxRate;
      const netPnl = invested !== null && current !== null ? current - invested : (currentNative - investedNative) * (isUS ? 0 : 1);
      const netPnlPct = investedNative > 0 ? ((currentNative - investedNative) / investedNative) * 100 : 0;
      const todayPnl = isUS && !hasFxRate ? 0 : dayChange * pos.qty * fxRate;
      const weightPct = current !== null ? (current / totalVal) * 100 : 0;
      return {
        ...pos,
        name: liveObj?.name || pos.sym,
        ltp,
        dayChange,
        dayPct,
        isUS,
        currencyPrefix: isUS ? "$" : "₹",
        investedNative,
        currentNative,
        invested,
        current,
        netPnl,
        netPnlPct,
        todayPnl,
        weightPct,
        market: pos.assetType === "MF" ? "Direct Mutual Fund" : pos.assetType === "IPO" ? "Primary IPO" : isUS ? "US Equity (NASDAQ/NYSE)" : "India Equity (NSE/BSE)",
      };
    });
  }, [targetPositions, prices, USD_TO_INR, hasFxRate]);

  const totalInvested = enrichedPositions.reduce((s, p) => s + (p.invested ?? 0), 0);
  const totalCurrent = enrichedPositions.reduce((s, p) => s + (p.current ?? 0), 0);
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
            {(() => {
              const fxText =
                hasFxRate && fxInfo.isLive && !fxInfo.isStale
                  ? `Live FX: ₹${USD_TO_INR!.toFixed(2)}/USD (${fxInfo.source} · ${fxInfo.updatedAt})`
                  : hasFxRate
                  ? `Stale FX: ₹${USD_TO_INR!.toFixed(2)}/USD (${fxInfo.source} · US paper orders paused)`
                  : `Live FX unavailable (${fxInfo.source}) — USD holdings shown in USD`;
              return stocksOnly
                ? `Showing strictly your direct Indian (NSE/BSE) and US (NYSE/NASDAQ) stock positions. ${fxText}.`
                : `Comprehensive mark-to-market breakdown across all holdings (${fxText}) with automated Grandline AI diagnostics.`;
            })()}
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

      <div className="responsive-data-table" style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.8fr 0.7fr 0.9fr 0.9fr 1fr 1fr 0.8fr 1.1fr 1.1fr", padding: "12px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
          <span>STOCK / EXCHANGE</span>
          <span>QTY</span>
          <span>AVG COST</span>
          <span>LIVE LTP</span>
          <span>INVESTED (INR)</span>
          <span>CURRENT VAL (INR)</span>
          <span>WEIGHT</span>
          <span>NET P&amp;L (INR)</span>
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
              <div style={{ fontSize: 10, color: C.textSub }}>{p.market}</div>
            </div>
            <div style={{ color: C.white, fontWeight: 600 }}>{p.qty}</div>
            <div style={{ color: C.textSub }}>{p.currencyPrefix}{p.avg.toFixed(2)}</div>
            <div>
              <div style={{ color: C.white, fontWeight: 600 }}>{p.currencyPrefix}{p.ltp.toFixed(2)}</div>
              <div style={{ fontSize: 10, color: p.dayPct >= 0 ? C.green : C.red }}>{p.dayPct >= 0 ? "+" : ""}{p.dayPct}%</div>
            </div>
            <div>
              <div style={{ color: C.text }}>
                {p.invested !== null ? `₹${p.invested.toLocaleString("en-IN", { maximumFractionDigits: 0 })}` : `$${p.investedNative.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
              </div>
              {p.isUS && p.invested !== null && <div style={{ fontSize: 10, color: C.textSub }}>${p.investedNative.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>}
            </div>
            <div>
              <div style={{ color: C.white, fontWeight: 700 }}>
                {p.current !== null ? `₹${p.current.toLocaleString("en-IN", { maximumFractionDigits: 0 })}` : `$${p.currentNative.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
              </div>
              {p.isUS && p.current !== null && <div style={{ fontSize: 10, color: C.textSub }}>${p.currentNative.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>}
            </div>
            <div style={{ color: C.proBlueLight }}>{p.current !== null ? `${p.weightPct.toFixed(1)}%` : "FX N/A"}</div>
            <div>
              <div style={{ color: p.netPnl >= 0 ? C.green : C.red, fontWeight: 700 }}>
                {p.current !== null
                  ? `${p.netPnl >= 0 ? "+" : "-"}₹${Math.abs(p.netPnl).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
                  : `${p.currentNative - p.investedNative >= 0 ? "+" : "-"}$${Math.abs(p.currentNative - p.investedNative).toLocaleString("en-US", { maximumFractionDigits: 2 })}`}
              </div>
              <div style={{ fontSize: 10, color: p.netPnlPct >= 0 ? C.green : C.red }}>
                ({p.netPnlPct >= 0 ? "+" : ""}{p.netPnlPct.toFixed(2)}%)
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <button
                onClick={() => {
                  const res = onExecuteOrder({ sym: p.sym, side: "BUY", qty: 5, price: p.ltp, type: "CNC_ADD", assetType: p.assetType || "STOCK" });
                  if (res) {
                    setOrderFeedback(res);
                    setTimeout(() => setOrderFeedback(null), 4500);
                  }
                }}
                style={{ background: "rgba(16,185,129,0.16)", border: `1px solid ${C.green}`, color: C.green, borderRadius: 4, padding: "4px 8px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
              >
                +BUY 5
              </button>
              <button
                onClick={() => {
                  const res = onExecuteOrder({ sym: p.sym, side: "SELL", qty: 5, price: p.ltp, type: "CNC_TRIM", assetType: p.assetType || "STOCK" });
                  if (res) {
                    setOrderFeedback(res);
                    setTimeout(() => setOrderFeedback(null), 4500);
                  }
                }}
                style={{ background: "rgba(239,68,68,0.16)", border: `1px solid ${C.red}`, color: C.red, borderRadius: 4, padding: "4px 8px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", fontFamily: FONT_MONO }}
              >
                -SELL 5
              </button>
            </div>
          </div>
        ))}
      </div>
      {orderFeedback && (
        <div
          style={{
            marginTop: 14,
            padding: "10px 14px",
            borderRadius: 8,
            fontFamily: FONT_MONO,
            fontSize: 12,
            background: orderFeedback.ok ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)",
            border: `1px solid ${orderFeedback.ok ? C.green : C.red}`,
            color: orderFeedback.ok ? C.green : C.red,
          }}
        >
          {orderFeedback.message}
        </div>
      )}
    </div>
  );
}

// ─── 2. INTERACTIVE P&L CALENDAR HEATMAP TAB ──────────────────────────────────
function PnLCalendarView({ orders }: { orders: OrderRecord[] }) {
  const [selectedMonth, setSelectedMonth] = useState<"DECEMBER 2026" | "NOVEMBER 2026">("DECEMBER 2026");
  const [selectedDay, setSelectedDay] = useState<number>(17);

  const monthIndex = selectedMonth === "DECEMBER 2026" ? 11 : 10;
  const monthShort = selectedMonth === "DECEMBER 2026" ? "DEC" : "NOV";
  const daysInMonth = new Date(2026, monthIndex + 1, 0).getDate();
  const leadingEmptyCount = (new Date(2026, monthIndex, 1).getDay() + 6) % 7;

  const daysData = useMemo(() => {
    const arr = [];
    const todayDate = new Date().getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dayOfWeek = new Date(2026, monthIndex, d).getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday = monthIndex === 11 && d === todayDate;
      const dayOrders = isToday ? orders : [];
      arr.push({
        day: d,
        pnl: 0,
        trades: dayOrders.length,
        status: isWeekend ? "WEEKEND" : dayOrders.length > 0 ? "ACTIVE" : "NO_DATA",
        topSym: dayOrders[0]?.sym || "—",
      });
    }
    return arr;
  }, [daysInMonth, monthIndex, orders]);

  const inspected = daysData.find((d) => d.day === selectedDay) || daysData[0];

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.amber}>LOCAL PAPER ORDER LEDGER · BROKER TRADEBOOK DISCONNECTED</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            P&amp;L Calendar &amp; Paper Execution Log
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["DECEMBER 2026", "NOVEMBER 2026"] as const).map((m) => (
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

      <div className="pnl-kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20, fontFamily: FONT_MONO }}>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>HISTORICAL BROKER P&amp;L</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: C.amber, marginTop: 6 }}>UNAVAILABLE</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>SESSION PAPER FILLS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.proBlueLight, marginTop: 6 }}>{orders.length}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>ACTIVE MONTH</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.white, marginTop: 6 }}>{selectedMonth}</div>
        </div>
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 10.5, color: C.textSub }}>CONTRACT NOTES</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: C.textSub, marginTop: 8 }}>AUTH REQUIRED</div>
        </div>
      </div>

      <div className="pnl-calendar-layout" style={{ display: "grid", gridTemplateColumns: "1fr 350px", gap: 18, alignItems: "start" }}>
        <div className="pnl-calendar-scroll" style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, padding: 20 }}>
          <div className="pnl-calendar-grid-inner">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 10, fontFamily: FONT_MONO, fontSize: 11, color: C.textSub, textAlign: "center", fontWeight: 700 }}>
              {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
              {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
                <div key={`empty-${idx}`} style={{ minHeight: 74, borderRadius: 8, background: "rgba(255, 255, 255, 0.015)", border: `1px dashed rgba(255, 255, 255, 0.04)` }} />
              ))}
              {daysData.map((d) => {
                const isSelected = d.day === selectedDay;
                const borderCol = isSelected ? C.white : d.status === "ACTIVE" ? C.proBlueLight : C.border;
                return (
                  <div
                    key={d.day}
                    onClick={() => setSelectedDay(d.day)}
                    style={{
                      background: d.status === "ACTIVE" ? "rgba(37, 99, 235, 0.14)" : "#07080C",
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
                      {d.trades > 0 && <span style={{ fontSize: 9.5, color: C.proBlueLight }}>{d.trades}F</span>}
                    </div>
                    <div style={{ fontSize: 9.5, color: d.status === "ACTIVE" ? C.white : C.textMuted }}>
                      {d.status === "WEEKEND" ? "WEEKEND" : d.status === "ACTIVE" ? `${d.trades} PAPER` : "NO LEDGER"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.borderGlow}`, borderRadius: 10, padding: 20, fontFamily: FONT_MONO }}>
          <Tag color={C.proBlueLight}>SESSION AUDIT · {monthShort} {inspected.day}, 2026</Tag>
          <div style={{ fontSize: 18, fontWeight: 800, color: C.white, margin: "12px 0 4px" }}>
            {inspected.trades} Session Paper Fills
          </div>
          <div style={{ fontSize: 11.5, color: C.textSub, marginBottom: 16 }}>
            Historical broker realized P&amp;L requires authenticated tradebook import.
          </div>
          <div style={{ fontSize: 11, color: C.textSub, fontWeight: 700, marginBottom: 8 }}>RECENT ACCOUNT FILLS ({orders.length})</div>
          {orders.slice(0, 5).map((o) => (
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

// ─── 3. QUANTITATIVE & LIVE MARKET STOCK SCREENER TAB ────────────────────────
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
    { id: "ALL", label: "All Tracked Universe", desc: "Complete tracked India & US equities from shared feed" },
    { id: "GAINERS", label: "Positive Session Movers", desc: "Instruments trading above previous close (pct > 0)" },
    { id: "LOSERS", label: "Negative Session Movers", desc: "Instruments trading below previous close (pct < 0)" },
    { id: "NEAR_HIGH", label: "Near 52-Week High", desc: "Last price within top 15% of reported 52W range" },
    { id: "NEAR_LOW", label: "Near 52-Week Low", desc: "Last price within bottom 25% of reported 52W range" },
  ];

  const screenedList = useMemo(() => {
    return prices.filter((p) => {
      if (marketFilter === "INDIA" && p.cat === "US_EQUITY") return false;
      if (marketFilter === "US" && p.cat !== "US_EQUITY") return false;
      const hasPrice = typeof p.price === "number" && Number.isFinite(p.price) && p.price > 0;
      const hasPct = typeof p.pct === "number" && Number.isFinite(p.pct);
      const hasRange = hasPrice && typeof p.low52 === "number" && typeof p.high52 === "number" && p.high52 > p.low52;
      const pos52 = hasRange ? (p.price - p.low52) / (p.high52 - p.low52) : null;
      if (activeScan === "GAINERS") return hasPct && p.pct > 0;
      if (activeScan === "LOSERS") return hasPct && p.pct < 0;
      if (activeScan === "NEAR_HIGH") return pos52 !== null && pos52 >= 0.85;
      if (activeScan === "NEAR_LOW") return pos52 !== null && pos52 <= 0.25;
      return true;
    });
  }, [prices, activeScan, marketFilter]);

  return (
    <div style={{ padding: "24px 4% 56px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
        <div>
          <Tag color={C.proBlueLight}>SHARED MARKET SCREENER</Tag>
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Live Exchange Quote &amp; 52-Week Range Screener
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
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 0.9fr 0.9fr 0.9fr 1fr 1fr", padding: "12px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
          <span>SYMBOL &amp; NAME</span>
          <span>LTP</span>
          <span>1D CHANGE</span>
          <span>52W HIGH</span>
          <span>52W LOW</span>
          <span>VOLUME</span>
          <span style={{ textAlign: "right" }}>STATUS</span>
        </div>

        {screenedList.map((s) => {
          const hasP = typeof s.price === "number" && Number.isFinite(s.price) && s.price > 0;
          const hasPct = typeof s.pct === "number" && Number.isFinite(s.pct);
          const isUs = s.cat === "US_EQUITY";
          const cur = isUs ? "$" : "₹";
          return (
            <div
              key={s.sym}
              onClick={() => onOpenStockInTerminal(s.sym, s.name || s.sym, s.cat || "EQUITY")}
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr 0.9fr 0.9fr 0.9fr 1fr 1fr",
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
              <div style={{ fontWeight: 700, color: C.white }}>
                {hasP ? `${cur}${Number(s.price).toLocaleString(isUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}` : "N/A"}
              </div>
              <div style={{ color: !hasPct ? C.textMuted : s.pct >= 0 ? C.green : C.red, fontWeight: 600 }}>
                {hasPct ? `${s.pct >= 0 ? "+" : ""}${s.pct.toFixed(2)}%` : "N/A"}
              </div>
              <div style={{ color: C.text }}>{typeof s.high52 === "number" ? `${cur}${s.high52.toFixed(2)}` : "N/A"}</div>
              <div style={{ color: C.text }}>{typeof s.low52 === "number" ? `${cur}${s.low52.toFixed(2)}` : "N/A"}</div>
              <div style={{ color: C.textSub }}>{s.volume || "N/A"}</div>
              <div style={{ textAlign: "right" }}>
                <span style={{ background: "rgba(96,165,250,0.12)", border: `1px solid ${C.proBlueLight}`, color: C.proBlueLight, padding: "3px 8px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                  {s.dataStatus || "UNAVAILABLE"}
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
          const hasPrice = typeof item.price === "number" && Number.isFinite(item.price) && item.price > 0;
          const isUp = (item.pct ?? 0) >= 0;
          const hasRange = hasPrice && typeof item.low52 === "number" && typeof item.high52 === "number";
          const low52 = hasRange ? item.low52 : null;
          const high52 = hasRange ? item.high52 : null;
          const rangePct = hasRange ? Math.min(100, Math.max(5, ((item.price - low52) / Math.max(1, high52 - low52)) * 100)) : 50;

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
                {hasPrice ? Number(item.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "N/A"}
              </div>
              <div style={{ color: typeof item.pct !== "number" ? C.textMuted : isUp ? C.green : C.red, fontWeight: 600 }}>
                {typeof item.change === "number" && typeof item.pct === "number"
                  ? `${isUp ? "+" : ""}${item.change.toFixed(2)} (${isUp ? "+" : ""}${item.pct.toFixed(2)}%)`
                  : "—"}
              </div>
              <div style={{ paddingRight: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: C.textMuted, marginBottom: 4 }}>
                  <span>L: {low52 ?? "N/A"}</span>
                  <span>H: {high52 ?? "N/A"}</span>
                </div>
                <div style={{ height: 5, background: "#07080C", borderRadius: 3, overflow: "hidden", border: `1px solid ${C.border}` }}>
                  <div style={{ width: `${rangePct}%`, height: "100%", background: hasRange ? (isUp ? C.green : C.proBlueLight) : C.border }} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <button
                  disabled={!hasPrice}
                  onClick={() => hasPrice && onExecuteOrder({ sym: item.sym, side: "BUY", qty: 10, price: item.price, type: "WATCHLIST_BUY", assetType: "STOCK" })}
                  style={{ background: hasPrice ? C.green : C.border, color: "#05070B", border: "none", borderRadius: 4, padding: "5px 10px", fontSize: 10.5, fontWeight: 800, cursor: hasPrice ? "pointer" : "not-allowed", fontFamily: FONT_MONO }}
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
      { id: `TXN-${Date.now().toString().slice(-5)}`, date: "Just now", method: paymentMethod, type: "DEPOSIT", amount: amt, status: "SETTLED" },
      ...prev,
    ]);
  }

  function handleWithdraw() {
    const amt = Math.min(withdrawableCash, Math.max(1000, Number(amountInput) || 10000));
    if (amt <= 0) return;
    onWithdrawCash(amt);
    setTxHistory((prev) => [
      { id: `TXN-${Date.now().toString().slice(-5)}`, date: "Just now", method: "IMPS Instant Payout", type: "WITHDRAWAL", amount: amt, status: "PROCESSED" },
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
  fxInfo,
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
  fxInfo: FxRateInfo;
  activeHubTab: HubTab;
  setActiveHubTab: (t: HubTab) => void;
  onOpenStockInTerminal: (sym: string, name: string, cat: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
  onAddCash: (amt: number, method: string) => void;
  onWithdrawCash: (amt: number) => void;
}) {
  const gainers = useMemo(
    () => prices.filter((p) => typeof p.price === "number" && typeof p.pct === "number" && p.pct >= 0).slice(0, 6),
    [prices]
  );
  const losers = useMemo(
    () => prices.filter((p) => typeof p.price === "number" && typeof p.pct === "number" && p.pct < 0).slice(0, 5),
    [prices]
  );

  if (activeHubTab === "PortfolioDetail") {
    return <FullPortfolioAndAIView positions={positions} prices={prices} cashBalance={cashBalance} userTier={userTier} fxInfo={fxInfo} stocksOnly={false} onOpenStockInTerminal={onOpenStockInTerminal} onExecuteOrder={onExecuteOrder} />;
  }
  if (activeHubTab === "My Stocks") {
    return <FullPortfolioAndAIView positions={positions} prices={prices} cashBalance={cashBalance} userTier={userTier} fxInfo={fxInfo} stocksOnly={true} onOpenStockInTerminal={onOpenStockInTerminal} onExecuteOrder={onExecuteOrder} />;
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
        <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 700, color: C.white, marginBottom: 16 }}>
          Simulated Paper Order &amp; ASBA Book ({orders.length})
        </h2>
        <div className="responsive-data-table" style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", fontFamily: FONT_MONO }}>
          <div style={{ display: "grid", gridTemplateColumns: "0.9fr 0.8fr 1.1fr 1.2fr 1.2fr 1.4fr 1fr", padding: "10px 20px", borderBottom: `1px solid ${C.border}`, fontSize: 10.5, color: C.textSub, fontWeight: 700 }}>
            <span>ORDER ID</span>
            <span>TIME</span>
            <span>INSTRUMENT</span>
            <span>SIDE / TYPE</span>
            <span>NATIVE FILL</span>
            <span>INR MARGIN / FX</span>
            <span style={{ textAlign: "right" }}>STATUS</span>
          </div>
          {orders.map((o) => {
            const isUs = o.currency === "USD" || isUsEquitySymbol(o.sym);
            const cur = isUs ? "$" : "₹";
            const nativeTotal = o.qty * o.price;
            const inrEq = o.inrValue ?? (isUs ? undefined : nativeTotal);
            return (
              <div key={o.id} style={{ display: "grid", gridTemplateColumns: "0.9fr 0.8fr 1.1fr 1.2fr 1.2fr 1.4fr 1fr", padding: "12px 20px", borderBottom: `1px solid ${C.border}`, fontSize: 12, alignItems: "center" }}>
                <span style={{ color: C.proBlueLight }}>{o.id}</span>
                <span>{o.time}</span>
                <strong style={{ color: C.white }}>{o.sym}</strong>
                <span style={{ color: o.side === "BUY" ? C.green : C.red, fontWeight: 700 }}>{o.side} ({o.type})</span>
                <span>
                  {o.qty} @ {cur}{o.price.toLocaleString(isUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}
                </span>
                <span style={{ color: C.textSub, fontSize: 11 }}>
                  {inrEq !== undefined ? `₹${inrEq.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "—"}
                  {isUs && o.fxRateUsed ? ` (@ ₹${o.fxRateUsed.toFixed(2)}/USD)` : ""}
                </span>
                <span style={{ color: C.green, textAlign: "right", fontSize: 11 }}>{o.status}</span>
              </div>
            );
          })}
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
        <div className="responsive-data-table" style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
          {gainers.map((stock, i) => {
            const isUS = stock.cat === "US_EQUITY" || (!stock.sym.includes(".NS") && !stock.sym.includes(".BO") && !stock.sym.includes(" ") && stock.sym.length <= 5);
            const livePrice = Number(stock.price || 0);
            return (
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
                <div style={{ fontSize: 11.5, color: C.textSub, fontFamily: FONT_MONO }}>{stock.sym}</div>
              </div>
              <MiniSparkline up={true} />
              <div style={{ fontFamily: FONT_MONO }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: C.white }}>
                  {isUS ? `$${livePrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `INR ${livePrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
                </div>
                <div style={{ fontSize: 11.5, color: C.green }}>
                  +{Number(stock.change ?? 0).toFixed(2)} (+{Math.abs(Number(stock.pct ?? 0)).toFixed(2)}%)
                </div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text }}>
                52W H: {typeof stock.high52 === "number" ? (isUS ? `$${stock.high52.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : stock.high52.toLocaleString("en-IN", { maximumFractionDigits: 2 })) : "N/A"}
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text, textAlign: "right" }}>{stock.vol || "N/A"}</div>
            </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 700, color: C.white, margin: "0 0 12px" }}>Top Losers Today</h2>
        <div className="responsive-data-table" style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
          {losers.map((stock, i) => {
            const isUS = stock.cat === "US_EQUITY" || (!stock.sym.includes(".NS") && !stock.sym.includes(".BO") && !stock.sym.includes(" ") && stock.sym.length <= 5);
            const livePrice = Number(stock.price || 0);
            return (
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
                <div style={{ fontSize: 11.5, color: C.textSub, fontFamily: FONT_MONO }}>{stock.sym}</div>
              </div>
              <MiniSparkline up={false} />
              <div style={{ fontFamily: FONT_MONO }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: C.white }}>
                  {isUS ? `$${livePrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `INR ${livePrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
                </div>
                <div style={{ fontSize: 11.5, color: C.red }}>
                  -{Math.abs(Number(stock.change ?? 0)).toFixed(2)} (-{Math.abs(Number(stock.pct ?? 0)).toFixed(2)}%)
                </div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text }}>
                52W L: {typeof stock.low52 === "number" ? (isUS ? `$${stock.low52.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : stock.low52.toLocaleString("en-IN", { maximumFractionDigits: 2 })) : "N/A"}
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: C.text, textAlign: "right" }}>{stock.vol || "N/A"}</div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── STANDARD TERMINAL, MUTUAL FUNDS, AI ADVISOR & NAVIGATION ────────────────
function StandardTerminalPage({ prices, watchlist, setWatchlist, selectedSym, setSelectedSym, cashBalance = 0, fxInfo, onExecuteOrder, onUpgrade }: any) {
  const [chartRange, setChartRange] = useState("1d");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [qty, setQty] = useState("10");
  const [orderNotice, setOrderNotice] = useState<ExecuteOrderResult | null>(null);
  const activeAsset = prices.find((p: any) => p.sym === selectedSym) || prices[0] || { sym: selectedSym, price: null, change: null, pct: null, cat: "EQUITY", dataStatus: "UNAVAILABLE" };
  const isUs = isUsEquitySymbol(activeAsset.sym, "STOCK", activeAsset.cat);
  const curSym = isUs ? "$" : "₹";
  const hasPrice = typeof activeAsset.price === "number" && Number.isFinite(activeAsset.price) && activeAsset.price > 0;
  const parsedQty = Math.max(1, Number(qty) || 1);
  const nativeTotal = hasPrice ? +(parsedQty * Number(activeAsset.price)).toFixed(2) : 0;
  const fxUsable = fxInfo ? isFxUsable(fxInfo) : false;
  const inrEq = isUs ? (hasPrice && fxUsable && fxInfo.rate ? +(nativeTotal * fxInfo.rate).toFixed(2) : null) : nativeTotal;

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
              const wIsUs = isUsEquitySymbol(w.sym, "STOCK", w.cat);
              const wHasPrice = typeof live?.price === "number" && Number.isFinite(live.price) && live.price > 0;
              return (
                <div key={w.sym} onClick={() => setSelectedSym(w.sym)} style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", background: selectedSym === w.sym ? "rgba(109, 40, 217, 0.14)" : "transparent", display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 12 }}>
                  <strong style={{ color: C.white }}>{w.sym}</strong>
                  <span>{wHasPrice ? `${wIsUs ? "$" : "₹"}${Number(live.price).toLocaleString(wIsUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}` : "N/A"}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.white }}>{activeAsset.sym}</span>
              <span style={{ fontSize: 10, fontFamily: FONT_MONO, padding: "2px 6px", borderRadius: 4, background: "rgba(245,158,11,0.12)", color: C.amber, border: `1px solid ${C.border}` }}>
                {formatSourceStatusLabel(activeAsset.dataStatus || (hasPrice ? "DELAYED" : "UNAVAILABLE"), activeAsset.provider)}
              </span>
            </div>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.white, fontFamily: FONT_MONO }}>
              {hasPrice ? `${isUs ? "$" : "INR "}${Number(activeAsset.price).toLocaleString(isUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}` : "N/A"}
            </span>
          </div>
          <div style={{ marginBottom: 10 }}>
            <DataProvenanceStrip
              compact={true}
              provider={activeAsset.provider || "Market Feed"}
              exchange={activeAsset.exchange || (isUs ? "NASDAQ" : "NSE")}
              instrument={activeAsset.instrument || activeAsset.sym}
              currency={activeAsset.currency || (isUs ? "USD" : "INR")}
              marketTimeMs={activeAsset.marketTimeMs ?? null}
              fetchedAtMs={activeAsset.fetchedAtMs ?? null}
              dataStatus={activeAsset.dataStatus || (hasPrice ? "DELAYED" : "UNAVAILABLE")}
              calculationMethod={activeAsset.calculationMethod || "Direct Exchange Prev-Close Delta"}
            />
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {["1d", "5d", "1mo", "6mo", "1y"].map((r) => (
              <button key={r} onClick={() => setChartRange(r)} style={{ background: chartRange === r ? C.accent : "transparent", color: C.white, border: `1px solid ${C.border}`, borderRadius: 4, padding: "4px 10px", fontSize: 11, cursor: "pointer", fontFamily: FONT_MONO }}>
                {r.toUpperCase()}
              </button>
            ))}
          </div>
          <InteractiveStockChart symbol={activeAsset.sym} currentPrice={hasPrice ? Number(activeAsset.price) : null} range={chartRange} isPro={false} height={280} onExecuteOrder={onExecuteOrder} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 8, padding: 18 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700, color: C.textSub, marginBottom: 12 }}>SIMULATED PAPER TICKET | {activeAsset.sym}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 12 }}>
              {(["BUY", "SELL"] as const).map((s) => (
                <button key={s} onClick={() => setSide(s)} style={{ background: side === s ? (s === "BUY" ? C.green : C.red) : "#07080C", color: side === s ? "#07080C" : C.textSub, border: `1px solid ${C.border}`, padding: "9px", borderRadius: 6, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: FONT_MONO }}>
                  {s}
                </button>
              ))}
            </div>
            <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} style={{ width: "100%", background: "#07080C", border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 10px", color: C.white, fontFamily: FONT_MONO, fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
            <div style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.textSub, marginBottom: 10, display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>NATIVE VALUE:</span>
                <strong style={{ color: C.white }}>{hasPrice ? `${curSym}${nativeTotal.toLocaleString(isUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}` : "N/A"}</strong>
              </div>
              {isUs && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>INR MARGIN REQ:</span>
                  <strong style={{ color: inrEq !== null ? (side === "BUY" && inrEq > cashBalance ? C.red : C.white) : C.amber }}>
                    {inrEq !== null && fxInfo?.rate ? `₹${inrEq.toLocaleString("en-IN", { maximumFractionDigits: 2 })} (@ ₹${fxInfo.rate.toFixed(2)})` : "FX Unavailable"}
                  </strong>
                </div>
              )}
            </div>
            <button
              disabled={!hasPrice}
              onClick={() => {
                if (!hasPrice) return;
                const res = onExecuteOrder({ sym: activeAsset.sym, side, qty: parsedQty, price: activeAsset.price, type: "CNC_MARKET", assetType: "STOCK" });
                if (res) {
                  setOrderNotice(res);
                  setTimeout(() => setOrderNotice(null), 5000);
                }
              }}
              style={{ width: "100%", background: hasPrice ? (side === "BUY" ? C.green : C.red) : C.border, color: "#07080C", border: "none", padding: "11px", borderRadius: 6, fontWeight: 700, fontSize: 12.5, cursor: hasPrice ? "pointer" : "not-allowed", fontFamily: FONT_MONO }}
            >
              {hasPrice ? `SIMULATE ${side} ORDER (${curSym}${Number(activeAsset.price).toFixed(2)})` : "QUOTE UNAVAILABLE"}
            </button>
            {orderNotice && (
              <div style={{ marginTop: 10, padding: "8px 10px", borderRadius: 6, fontSize: 11, fontFamily: FONT_MONO, background: orderNotice.ok ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)", border: `1px solid ${orderNotice.ok ? C.green : C.red}`, color: orderNotice.ok ? C.green : C.red }}>
                {orderNotice.message}
              </div>
            )}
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
  const [proWorkspace, setProWorkspace] = useState<ProWorkspaceTarget>("L2_DESK");
  const [watchlist, setWatchlist] = useState(defaultWatchlist);
  const [selectedSym, setSelectedSym] = useState("RELIANCE.NS");

  const {
    prices,
    fxInfo,
    feedHealth,
    marketSessions,
    connectionState,
    lastSyncAtMs,
    lastHeartbeatAtMs,
    reconnectAttempts,
    lastError,
    provider: feedProvider,
  } = useSharedMarketFeed(watchlist);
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

  function handleExecuteOrder(order: ExecuteOrderPayload): ExecuteOrderResult {
    const qty = Number(order.qty);
    const price = Number(order.price);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      return { ok: false, message: "PAPER ORDER REJECTED: Quantity and execution price must be positive numbers." };
    }

    const assetMeta = watchlist.find((w) => w.sym === order.sym);
    const isUS = isUsEquitySymbol(order.sym, order.assetType, assetMeta?.cat);
    const nativeTotal = +(qty * price).toFixed(2);

    let fxRateUsed: number | undefined;
    let fxSource: string | undefined;
    let inrTotal = nativeTotal;

    if (isUS) {
      if (!isFxUsable(fxInfo) || fxInfo.rate === null) {
        return {
          ok: false,
          message: `PAPER ORDER REJECTED: Live USD/INR FX rate is unavailable or stale (${fxInfo.source}). Cannot execute simulated US order without a live FX rate.`,
        };
      }
      fxRateUsed = fxInfo.rate;
      fxSource = `${fxInfo.source} @ ${fxInfo.updatedAt}`;
      inrTotal = +(nativeTotal * fxRateUsed).toFixed(2);
    }

    if (order.side === "BUY") {
      if (inrTotal > cashBalance) {
        const reqLabel = isUS
          ? `₹${inrTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })} ($${nativeTotal.toLocaleString("en-US", { maximumFractionDigits: 2 })} @ ₹${fxRateUsed!.toFixed(2)}/USD)`
          : `₹${inrTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
        return {
          ok: false,
          message: `PAPER ORDER REJECTED: Insufficient INR wallet margin. Required ${reqLabel}, Available ₹${cashBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}.`,
        };
      }
      setCashBalance((prev) => +(prev - inrTotal).toFixed(2));
      setPositions((prev) => {
        const ex = prev.find((p) => p.sym === order.sym);
        if (ex) {
          const nQty = ex.qty + qty;
          // Store average cost in instrument native currency (USD for US equities, INR for Indian) to prevent double conversion
          const nAvg = (ex.qty * ex.avg + nativeTotal) / nQty;
          return prev.map((p) => (p.sym === order.sym ? { ...p, qty: nQty, avg: +nAvg.toFixed(2), ltp: price } : p));
        }
        return [...prev, { sym: order.sym, qty, avg: price, ltp: price, assetType: order.assetType || "STOCK" }];
      });
    } else {
      const isSpotStock = (order.assetType || "STOCK") === "STOCK" && !order.type.includes("FO") && !order.type.includes("OPT") && !order.type.includes("FUT") && !order.type.includes("NRML") && !order.type.includes("MIS");
      const existing = positions.find((p) => p.sym === order.sym);
      if (isSpotStock && (!existing || existing.qty < qty)) {
        return {
          ok: false,
          message: `PAPER ORDER REJECTED: Insufficient ${order.sym} holdings (${existing?.qty || 0} held) to simulate spot sell of ${qty}.`,
        };
      }
      setCashBalance((prev) => +(prev + inrTotal).toFixed(2));
      setPositions((prev) => prev.map((p) => (p.sym === order.sym ? { ...p, qty: Math.max(0, p.qty - qty) } : p)).filter((p) => p.qty > 0));
    }

    setOrders((prev) => [
      {
        id: `ORD-${Date.now().toString().slice(-4)}`,
        sym: order.sym,
        side: order.side,
        qty,
        price,
        type: order.type,
        time: new Date().toLocaleTimeString("en-IN", { hour12: false }),
        status: "FILLED (PAPER)",
        currency: isUS ? "USD" : "INR",
        inrValue: inrTotal,
        fxRateUsed,
        fxSource,
      },
      ...prev,
    ]);

    const curPrefix = isUS ? "$" : "₹";
    const summaryMsg = isUS
      ? `PAPER FILLED [${order.type}]: ${order.side} ${qty} ${order.sym} @ ${curPrefix}${price.toFixed(2)} = $${nativeTotal.toLocaleString("en-US", { maximumFractionDigits: 2 })} (₹${inrTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })} @ ₹${fxRateUsed!.toFixed(2)}/USD)`
      : `PAPER FILLED [${order.type}]: ${order.side} ${qty} ${order.sym} @ ₹${price.toFixed(2)} = ₹${inrTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

    return { ok: true, message: summaryMsg };
  }

  function handleOpenStockInTerminal(sym: string, name: string, cat: string) {
    if (!watchlist.find((w) => w.sym === sym)) {
      setWatchlist((prev) => [{ sym, name, cat, base: 1000, cap: "Large Cap", low52: 850, high52: 1500, vol: "1,24,00,000", pe: 24.5, roe: 21.0, rsi: 56.0, delivery: 64, group: "Core India" }, ...prev]);
    }
    setSelectedSym(sym);
    setPage("Hub");
    setHubTab("Terminal");
  }

  function handleOpenProWorkspace(ws: ProWorkspaceTarget) {
    if (!isLoggedIn) {
      setPage("Login");
      return;
    }
    setUserTier("premium");
    setProWorkspace(ws);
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
        onOpenProWorkspace={handleOpenProWorkspace}
        onLogout={() => {
          setIsLoggedIn(false);
          setPage("Home");
        }}
      />
      <div style={{ paddingTop: 60 }}>
        <LiveMarketBar
          prices={prices}
          feedHealth={feedHealth}
          marketSessions={marketSessions}
          connectionState={connectionState}
          lastSyncAtMs={lastSyncAtMs}
          lastHeartbeatAtMs={lastHeartbeatAtMs}
          reconnectAttempts={reconnectAttempts}
          lastError={lastError}
          provider={feedProvider}
        />
        {page === "Home" && (
          <InstitutionalHome
            isLoggedIn={isLoggedIn}
            prices={prices}
            news={news}
            fxInfo={fxInfo}
            feedHealth={feedHealth}
            marketSessions={marketSessions}
            onOpenExplore={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setPage("Hub");
                setHubTab("Explore");
              }
            }}
            onOpenTerminal={(sym?: string) => {
              if (sym) setSelectedSym(sym);
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setUserTier("premium");
                setProWorkspace("L2_DESK");
                setPage("Hub");
                setHubTab("Terminal");
              }
            }}
            onOpenStandardTerminal={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setUserTier("standard");
                setPage("Hub");
                setHubTab("Terminal");
              }
            }}
            onOpenProWorkspace={handleOpenProWorkspace}
            onOpenPortfolio={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setPage("Hub");
                setHubTab("PortfolioDetail");
              }
            }}
            onOpenMutualFunds={() => setPage("MutualFund")}
            onOpenFnO={() => {
              if (!isLoggedIn) {
                setPage("Login");
              } else {
                setPage("Hub");
                setHubTab("F&O");
              }
            }}
            onOpenAIAdvisor={() => setPage("AI Advisor")}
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
              fxInfo={fxInfo}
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
                  cashBalance={cashBalance}
                  fxInfo={fxInfo}
                  feedHealth={feedHealth}
                  marketSessions={marketSessions}
                  connectionState={connectionState}
                  lastSyncAtMs={lastSyncAtMs}
                  lastHeartbeatAtMs={lastHeartbeatAtMs}
                  reconnectAttempts={reconnectAttempts}
                  lastError={lastError}
                  selectedSym={selectedSym}
                  setSelectedSym={setSelectedSym}
                  activeWorkspace={proWorkspace}
                  onChangeWorkspace={setProWorkspace}
                  onExecuteOrder={handleExecuteOrder}
                  onDowngrade={() => setUserTier("standard")}
                />
              ) : (
                <StandardTerminalPage
                  prices={prices}
                  watchlist={watchlist}
                  setWatchlist={setWatchlist}
                  positions={positions}
                  cashBalance={cashBalance}
                  fxInfo={fxInfo}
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
                fxInfo={fxInfo}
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