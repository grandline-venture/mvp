"use client";
import React, { useState, useMemo } from "react";
import {
  C,
  FONT_BODY,
  FONT_MONO,
  Tag,
  ExecuteOrderPayload,
} from "./terminalData";

// ─────────────────────────────────────────────────────────────────────────────
// DERIVATIVES MAJOR INDICES DATA
// ─────────────────────────────────────────────────────────────────────────────
interface FOIndexTelemetry {
  sym: string;
  name: string;
  spot: number;
  change: number;
  pct: number;
  lotSize: number;
  atmStrike: number;
  pcr: number;
  maxPain: number;
  totalOI: string;
}

const MAJOR_FO_INDICES: FOIndexTelemetry[] = [
  {
    sym: "NIFTY",
    name: "NIFTY 50",
    spot: 24148.20,
    change: 148.20,
    pct: 0.66,
    lotSize: 25,
    atmStrike: 24150,
    pcr: 1.18,
    maxPain: 24100,
    totalOI: "1.42 Cr",
  },
  {
    sym: "BANKNIFTY",
    name: "NIFTY BANK",
    spot: 51280.40,
    change: 214.30,
    pct: 0.42,
    lotSize: 15,
    atmStrike: 51300,
    pcr: 0.94,
    maxPain: 51200,
    totalOI: "88.5 L",
  },
  {
    sym: "FINNIFTY",
    name: "NIFTY FINANCIAL",
    spot: 23890.15,
    change: 130.40,
    pct: 0.55,
    lotSize: 25,
    atmStrike: 23900,
    pcr: 1.05,
    maxPain: 23850,
    totalOI: "45.2 L",
  },
  {
    sym: "MIDCPNIFTY",
    name: "NIFTY MIDCAP SELECT",
    spot: 12410.60,
    change: 101.10,
    pct: 0.82,
    lotSize: 50,
    atmStrike: 12400,
    pcr: 1.22,
    maxPain: 12350,
    totalOI: "38.9 L",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// MOST ACTIVE OPTIONS CONTRACTS (CALLS & PUTS)
// ─────────────────────────────────────────────────────────────────────────────
interface ActiveOptionContract {
  contract: string;
  underlying: string;
  type: "CE" | "PE";
  strike: number;
  expiry: string;
  ltp: number;
  change: number;
  pct: number;
  volume: string;
  oiLots: string;
  lotSize: number;
  iv: number;
}

const ACTIVE_OPTIONS_CONTRACTS: ActiveOptionContract[] = [
  { contract: "NIFTY 24150 CE", underlying: "NIFTY", type: "CE", strike: 24150, expiry: "28-NOV-2026", ltp: 142.50, change: 36.40, pct: 34.2, volume: "4,820,000", oiLots: "112,400", lotSize: 25, iv: 13.8 },
  { contract: "NIFTY 24100 PE", underlying: "NIFTY", type: "PE", strike: 24100, expiry: "28-NOV-2026", ltp: 98.20, change: -38.80, pct: -28.4, volume: "4,110,000", oiLots: "98,500", lotSize: 25, iv: 14.2 },
  { contract: "NIFTY 24200 CE", underlying: "NIFTY", type: "CE", strike: 24200, expiry: "28-NOV-2026", ltp: 112.00, change: 25.50, pct: 29.5, volume: "3,950,000", oiLots: "124,000", lotSize: 25, iv: 13.5 },
  { contract: "NIFTY 24000 PE", underlying: "NIFTY", type: "PE", strike: 24000, expiry: "28-NOV-2026", ltp: 62.40, change: -35.20, pct: -36.1, volume: "3,680,000", oiLots: "135,200", lotSize: 25, iv: 15.0 },
  { contract: "BANKNIFTY 51300 CE", underlying: "BANKNIFTY", type: "CE", strike: 51300, expiry: "28-NOV-2026", ltp: 310.00, change: 48.20, pct: 18.4, volume: "2,420,000", oiLots: "64,200", lotSize: 15, iv: 16.2 },
  { contract: "BANKNIFTY 51000 PE", underlying: "BANKNIFTY", type: "PE", strike: 51000, expiry: "28-NOV-2026", ltp: 195.50, change: -57.50, pct: -22.8, volume: "2,150,000", oiLots: "72,800", lotSize: 15, iv: 16.8 },
  { contract: "RELIANCE 3000 CE", underlying: "RELIANCE", type: "CE", strike: 3000, expiry: "28-NOV-2026", ltp: 38.20, change: 11.90, pct: 45.2, volume: "840,000", oiLots: "24,500", lotSize: 250, iv: 21.4 },
  { contract: "HDFCBANK 1760 CE", underlying: "HDFCBANK", type: "CE", strike: 1760, expiry: "28-NOV-2026", ltp: 22.80, change: 5.40, pct: 31.0, volume: "780,000", oiLots: "31,200", lotSize: 550, iv: 18.6 },
  { contract: "ICICIBANK 1300 CE", underlying: "ICICIBANK", type: "CE", strike: 1300, expiry: "28-NOV-2026", ltp: 18.50, change: 3.85, pct: 26.4, volume: "620,000", oiLots: "19,400", lotSize: 700, iv: 19.2 },
  { contract: "TCS 4200 PE", underlying: "TCS", type: "PE", strike: 4200, expiry: "28-NOV-2026", ltp: 44.00, change: -8.50, pct: -16.2, volume: "480,000", oiLots: "14,800", lotSize: 175, iv: 17.5 },
];

// ─────────────────────────────────────────────────────────────────────────────
// STOCK & INDEX FUTURES DATA (BASIS, SPREAD, ROLLOVER)
// ─────────────────────────────────────────────────────────────────────────────
interface FuturesContract {
  sym: string;
  name: string;
  spot: number;
  futPrice: number;
  basisPts: number;
  basisPct: number;
  rolloverPct: number;
  cumOI: string;
  lotSize: number;
}

const FUTURES_CONTRACTS_DATA: FuturesContract[] = [
  { sym: "NIFTY-FUT", name: "NIFTY 50 NOV FUT", spot: 24148.20, futPrice: 24212.50, basisPts: 64.30, basisPct: 0.27, rolloverPct: 68.4, cumOI: "1.82 Cr", lotSize: 25 },
  { sym: "BANKNIFTY-FUT", name: "BANKNIFTY NOV FUT", spot: 51280.40, futPrice: 51440.00, basisPts: 159.60, basisPct: 0.31, rolloverPct: 62.1, cumOI: "94.2 L", lotSize: 15 },
  { sym: "FINNIFTY-FUT", name: "FINNIFTY NOV FUT", spot: 23890.15, futPrice: 23945.00, basisPts: 54.85, basisPct: 0.23, rolloverPct: 59.8, cumOI: "48.0 L", lotSize: 25 },
  { sym: "RELIANCE-FUT", name: "RELIANCE NOV FUT", spot: 2985.40, futPrice: 3002.10, basisPts: 16.70, basisPct: 0.56, rolloverPct: 74.2, cumOI: "32.4 L", lotSize: 250 },
  { sym: "HDFCBANK-FUT", name: "HDFCBANK NOV FUT", spot: 1742.80, futPrice: 1751.20, basisPts: 8.40, basisPct: 0.48, rolloverPct: 71.5, cumOI: "44.8 L", lotSize: 550 },
  { sym: "ICICIBANK-FUT", name: "ICICIBANK NOV FUT", spot: 1288.50, futPrice: 1294.00, basisPts: 5.50, basisPct: 0.43, rolloverPct: 66.2, cumOI: "28.1 L", lotSize: 700 },
  { sym: "SBIN-FUT", name: "SBIN NOV FUT", spot: 842.35, futPrice: 846.80, basisPts: 4.45, basisPct: 0.53, rolloverPct: 70.8, cumOI: "58.2 L", lotSize: 1500 },
  { sym: "TCS-FUT", name: "TCS NOV FUT", spot: 4185.00, futPrice: 4178.50, basisPts: -6.50, basisPct: -0.16, rolloverPct: 54.1, cumOI: "19.5 L", lotSize: 175 },
  { sym: "INFY-FUT", name: "INFY NOV FUT", spot: 1875.20, futPrice: 1882.00, basisPts: 6.80, basisPct: 0.36, rolloverPct: 63.4, cumOI: "36.7 L", lotSize: 400 },
  { sym: "TATAMOTORS-FUT", name: "TATAMOTORS NOV FUT", spot: 1024.60, futPrice: 1029.80, basisPts: 5.20, basisPct: 0.51, rolloverPct: 69.0, cumOI: "41.3 L", lotSize: 1425 },
];

// ─────────────────────────────────────────────────────────────────────────────
// OI BUILD-UP REGIME MATRIX
// ─────────────────────────────────────────────────────────────────────────────
interface OIBuildUpItem {
  sym: string;
  name: string;
  price: number;
  pct: number;
  oiPct: number;
  regime: "LONG_BUILDUP" | "SHORT_BUILDUP" | "SHORT_COVERING" | "LONG_UNWINDING";
  lotSize: number;
}

const OI_BUILDUP_ITEMS: OIBuildUpItem[] = [
  // Long Build-Up (Price UP + OI UP)
  { sym: "HAL", name: "Hindustan Aeronautics", price: 4620.50, pct: 3.42, oiPct: 14.8, regime: "LONG_BUILDUP", lotSize: 300 },
  { sym: "BEL", name: "Bharat Electronics", price: 312.40, pct: 2.85, oiPct: 12.2, regime: "LONG_BUILDUP", lotSize: 1500 },
  { sym: "HDFCBANK", name: "HDFC Bank", price: 1742.80, pct: 1.45, oiPct: 9.8, regime: "LONG_BUILDUP", lotSize: 550 },
  { sym: "BAJFINANCE", name: "Bajaj Finance", price: 7120.00, pct: 2.10, oiPct: 11.4, regime: "LONG_BUILDUP", lotSize: 125 },
  { sym: "DIXON", name: "Dixon Technologies", price: 12450.00, pct: 3.90, oiPct: 16.5, regime: "LONG_BUILDUP", lotSize: 100 },

  // Short Build-Up (Price DOWN + OI UP)
  { sym: "CUMMINSIND", name: "Cummins India", price: 3620.00, pct: -2.85, oiPct: 15.2, regime: "SHORT_BUILDUP", lotSize: 200 },
  { sym: "PIIND", name: "PI Industries", price: 4180.00, pct: -3.10, oiPct: 12.8, regime: "SHORT_BUILDUP", lotSize: 250 },
  { sym: "APOLLOHOSP", name: "Apollo Hospitals", price: 6840.00, pct: -1.95, oiPct: 8.6, regime: "SHORT_BUILDUP", lotSize: 125 },
  { sym: "NYKAA", name: "FSN E-Commerce", price: 174.20, pct: -2.40, oiPct: 10.4, regime: "SHORT_BUILDUP", lotSize: 2500 },

  // Short Covering (Price UP + OI DOWN)
  { sym: "SBIN", name: "State Bank of India", price: 842.35, pct: 1.82, oiPct: -6.4, regime: "SHORT_COVERING", lotSize: 1500 },
  { sym: "MARUTI", name: "Maruti Suzuki", price: 12150.00, pct: 1.65, oiPct: -5.8, regime: "SHORT_COVERING", lotSize: 50 },
  { sym: "TITAN", name: "Titan Company", price: 3480.00, pct: 1.20, oiPct: -4.2, regime: "SHORT_COVERING", lotSize: 175 },

  // Long Unwinding (Price DOWN + OI DOWN)
  { sym: "BHARTIARTL", name: "Bharti Airtel", price: 1540.00, pct: -1.15, oiPct: -7.2, regime: "LONG_UNWINDING", lotSize: 475 },
  { sym: "BHARATFORG", name: "Bharat Forge", price: 1420.00, pct: -1.80, oiPct: -8.5, regime: "LONG_UNWINDING", lotSize: 500 },
];

// ─────────────────────────────────────────────────────────────────────────────
// MAIN NORMAL F&O TRADING DESK COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export function NormalFOTradingPage({
  prices,
  onOpenStockInTerminal,
  onExecuteOrder,
}: {
  prices: any[];
  onOpenStockInTerminal?: (sym: string, name: string, cat: string) => void;
  onExecuteOrder?: (order: ExecuteOrderPayload) => void;
}) {
  const [activeTab, setActiveTab] = useState<"OPTION_CHAIN" | "MOST_ACTIVE" | "FUTURES_BASIS" | "OI_BUILDUP">("OPTION_CHAIN");
  const [selectedUnderlying, setSelectedUnderlying] = useState("NIFTY");
  const [activeExpiry, setActiveExpiry] = useState("28-NOV-2026");
  const [contractTypeFilter, setContractTypeFilter] = useState<"ALL" | "CE" | "PE">("ALL");
  const [toast, setToast] = useState<string | null>(null);

  // Active Index Stats for Option Chain
  const activeIndex = useMemo(() => {
    return MAJOR_FO_INDICES.find((idx) => idx.sym === selectedUnderlying) || MAJOR_FO_INDICES[0];
  }, [selectedUnderlying]);

  // Generate Strike Ladder around active index ATM
  const strikeLadder = useMemo(() => {
    const atm = activeIndex.atmStrike;
    const step = activeIndex.sym === "BANKNIFTY" ? 100 : activeIndex.sym === "MIDCPNIFTY" ? 25 : 50;
    const offsets = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

    return offsets.map((off) => {
      const strike = atm + off * step;
      const isAtm = off === 0;
      const isITMCall = strike < activeIndex.spot;
      const isITMPut = strike > activeIndex.spot;

      // Realistic Call calculations
      const intrinsicCall = Math.max(0, activeIndex.spot - strike);
      const timeValCall = Math.max(12, 120 - Math.abs(off) * 18);
      const callLtp = +(intrinsicCall + timeValCall).toFixed(2);
      const callIv = +(13.5 + Math.abs(off) * 0.4).toFixed(1);
      const callDelta = +(0.50 - off * 0.08).toFixed(2);
      const callOiLots = Math.max(1200, Math.floor(84000 - Math.abs(off) * 6200));
      const callOiChg = +(24.5 - off * 5.2).toFixed(1);
      const callVolume = Math.floor(callOiLots * 3.4);

      // Realistic Put calculations
      const intrinsicPut = Math.max(0, strike - activeIndex.spot);
      const timeValPut = Math.max(12, 115 - Math.abs(off) * 17);
      const putLtp = +(intrinsicPut + timeValPut).toFixed(2);
      const putIv = +(14.2 + Math.abs(off) * 0.45).toFixed(1);
      const putDelta = +(-0.50 - off * 0.08).toFixed(2);
      const putOiLots = Math.max(1400, Math.floor(92000 - Math.abs(off) * 6800));
      const putOiChg = +(-18.2 + off * 4.6).toFixed(1);
      const putVolume = Math.floor(putOiLots * 3.2);

      return {
        strike,
        isAtm,
        isITMCall,
        isITMPut,
        callLtp,
        callIv,
        callDelta,
        callOiLots,
        callOiChg,
        callVolume,
        putLtp,
        putIv,
        putDelta,
        putOiLots,
        putOiChg,
        putVolume,
      };
    });
  }, [activeIndex]);

  function handleQuickBuyOption(contract: string, strike: number, type: "CE" | "PE", ltp: number) {
    if (onExecuteOrder) {
      onExecuteOrder({
        sym: contract,
        side: "BUY",
        qty: activeIndex.lotSize,
        price: ltp,
        type: `OPTION_${type}_BUY`,
        assetType: "STOCK",
      });
    }
    setToast(`ORDER TRANSMITTED: BUY 1 Lot (${activeIndex.lotSize} Qty) of ${contract} @ ₹${ltp.toFixed(2)}`);
    setTimeout(() => setToast(null), 3500);
  }

  function handleQuickFuturesTrade(fut: FuturesContract, side: "BUY" | "SELL") {
    if (onExecuteOrder) {
      onExecuteOrder({
        sym: fut.sym,
        side,
        qty: fut.lotSize,
        price: fut.futPrice,
        type: `FUTURES_${side}`,
        assetType: "STOCK",
      });
    }
    setToast(`FUTURES ORDER TRANSMITTED: ${side} 1 Lot (${fut.lotSize} Qty) of ${fut.name} @ ₹${fut.futPrice.toFixed(2)}`);
    setTimeout(() => setToast(null), 3500);
  }

  const filteredActiveContracts = useMemo(() => {
    if (contractTypeFilter === "ALL") return ACTIVE_OPTIONS_CONTRACTS;
    return ACTIVE_OPTIONS_CONTRACTS.filter((c) => c.type === contractTypeFilter);
  }, [contractTypeFilter]);

  return (
    <div style={{ padding: "20px 3% 50px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      {/* ─── TOAST NOTIFICATION ─── */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: "rgba(16, 185, 129, 0.95)",
            color: "#05070B",
            padding: "12px 18px",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 800,
            fontFamily: FONT_MONO,
            boxShadow: "0 8px 24px rgba(16, 185, 129, 0.4)",
            zIndex: 9999,
          }}
        >
          {toast}
        </div>
      )}

      {/* ─── TOP HEADER & BREADCRUMB ─── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 22, fontWeight: 800, color: C.white, letterSpacing: "-0.02em" }}>
              FUTURES &amp; OPTIONS DESK
            </span>
            <Tag color={C.proBlueLight}>NSE DERIVATIVES SEGMENT</Tag>
            <span style={{ fontSize: 10, background: "rgba(16,185,129,0.15)", border: `1px solid ${C.green}`, color: C.green, padding: "2px 6px", borderRadius: 3, fontWeight: 700, fontFamily: FONT_MONO }}>
              LIVE MARKET
            </span>
          </div>
          <div style={{ fontSize: 12, color: C.textSub }}>
            Real-time Option Chain, PCR, Greeks, Max Pain, Futures Basis, and Open Interest Analysis.
          </div>
        </div>

        {onOpenStockInTerminal && (
          <button
            onClick={() => onOpenStockInTerminal("NIFTY 50", "NIFTY 50 Index", "INDEX")}
            style={{
              background: C.proBlue,
              border: `1px solid ${C.proBlueLight}`,
              color: C.white,
              padding: "7px 14px",
              borderRadius: 5,
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span>OPEN IN PRO TERMINAL (F1)</span>
          </button>
        )}
      </div>

      {/* ─── MAJOR INDICES TELEMETRY CARDS ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10, marginBottom: 18 }}>
        {MAJOR_FO_INDICES.map((idx) => {
          const isSelected = selectedUnderlying === idx.sym;
          return (
            <div
              key={idx.sym}
              onClick={() => setSelectedUnderlying(idx.sym)}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}
              style={{
                background: isSelected ? C.proBlueGlow : C.bgCard,
                border: `1px solid ${isSelected ? C.proBlueLight : C.border}`,
                borderRadius: 6,
                padding: "12px 14px",
                cursor: "pointer",
                transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: C.white }}>{idx.name}</span>
                <span style={{ fontSize: 10, color: C.textMuted, fontFamily: FONT_MONO }}>LOT: {idx.lotSize}</span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <span style={{ fontSize: 17, fontWeight: 800, color: C.white, fontFamily: FONT_MONO }}>
                  {idx.spot.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: idx.pct >= 0 ? C.green : C.red, fontFamily: FONT_MONO }}>
                  {idx.pct >= 0 ? "+" : ""}{idx.change.toFixed(2)} ({idx.pct >= 0 ? "+" : ""}{idx.pct}%)
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, background: "#05070B", padding: "6px 8px", borderRadius: 4, fontSize: 9.5, fontFamily: FONT_MONO }}>
                <div>
                  <div style={{ color: C.textMuted }}>ATM</div>
                  <div style={{ color: C.white, fontWeight: 700 }}>{idx.atmStrike}</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ color: C.textMuted }}>PCR</div>
                  <div style={{ color: idx.pcr >= 1 ? C.green : C.red, fontWeight: 700 }}>{idx.pcr}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.textMuted }}>MAX PAIN</div>
                  <div style={{ color: C.proBlueLight, fontWeight: 700 }}>{idx.maxPain}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── SECONDARY VIEW SWITCHER ─── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 10px", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {[
            { id: "OPTION_CHAIN", label: "OPTION CHAIN & GREEKS" },
            { id: "MOST_ACTIVE", label: "MOST ACTIVE CONTRACTS" },
            { id: "FUTURES_BASIS", label: "FUTURES BASIS & ROLLOVER" },
            { id: "OI_BUILDUP", label: "OI BUILD-UP HEATMAP" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              style={{
                background: activeTab === t.id ? C.proBlue : "transparent",
                border: `1px solid ${activeTab === t.id ? C.proBlueLight : "transparent"}`,
                color: activeTab === t.id ? C.white : C.textSub,
                padding: "6px 12px",
                borderRadius: 4,
                fontSize: 10.5,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "OPTION_CHAIN" && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 10.5, fontFamily: FONT_MONO }}>
            <span style={{ color: C.textMuted }}>EXPIRY:</span>
            {["28-NOV-2026", "05-DEC-2026", "26-DEC-2026"].map((exp) => (
              <span
                key={exp}
                onClick={() => setActiveExpiry(exp)}
                style={{
                  padding: "3px 8px",
                  borderRadius: 3,
                  cursor: "pointer",
                  background: activeExpiry === exp ? "rgba(96,165,250,0.18)" : "transparent",
                  color: activeExpiry === exp ? C.proBlueLight : C.textSub,
                  border: `1px solid ${activeExpiry === exp ? C.proBlueLight : C.border}`,
                  fontWeight: 700,
                }}
              >
                {exp}
              </span>
            ))}
          </div>
        )}

        {activeTab === "MOST_ACTIVE" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, fontFamily: FONT_MONO }}>
            {(["ALL", "CE", "PE"] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setContractTypeFilter(filter)}
                style={{
                  background: contractTypeFilter === filter ? C.proBlue : "transparent",
                  border: `1px solid ${contractTypeFilter === filter ? C.proBlueLight : C.border}`,
                  color: contractTypeFilter === filter ? C.white : C.textSub,
                  padding: "3px 8px",
                  borderRadius: 3,
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {filter === "ALL" ? "ALL OPTIONS" : filter === "CE" ? "CALLS (CE)" : "PUTS (PE)"}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ─── TAB 1: OPTION CHAIN TABLE ─── */}
      {activeTab === "OPTION_CHAIN" && (
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
          {/* Header Banner */}
          <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: "#05070B" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: C.white, fontFamily: FONT_MONO }}>
                {activeIndex.name} OPTION CHAIN ({activeExpiry})
              </span>
              <span style={{ fontSize: 10, color: C.textMuted, fontFamily: FONT_MONO }}>
                SPOT: <strong style={{ color: C.white }}>{activeIndex.spot.toFixed(2)}</strong> | LOT: {activeIndex.lotSize}
              </span>
            </div>
            <div style={{ fontSize: 10, color: C.textSub, fontFamily: FONT_MONO }}>
              CLICK &#34;BUY CE&#34; OR &#34;BUY PE&#34; FOR DIRECT EXECUTION
            </div>
          </div>

          {/* Table Header */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 0.8fr 0.9fr 0.6fr 0.6fr 0.9fr 0.8fr 1.2fr 0.8fr 0.9fr 0.6fr 0.6fr 0.9fr 0.8fr 1fr",
              padding: "8px 10px",
              background: "#080B12",
              borderBottom: `1px solid ${C.border}`,
              fontSize: 9.5,
              fontWeight: 800,
              fontFamily: FONT_MONO,
              color: C.textSub,
              textAlign: "right",
            }}
          >
            <span style={{ textAlign: "left", color: C.green }}>CALL OI</span>
            <span style={{ color: C.green }}>OI CHG%</span>
            <span>VOL</span>
            <span>IV%</span>
            <span>DELTA</span>
            <span style={{ color: C.white, fontWeight: 800 }}>CALL LTP</span>
            <span style={{ textAlign: "center" }}>BUY CE</span>
            <span style={{ textAlign: "center", color: C.proBlueLight, fontSize: 10.5 }}>STRIKE</span>
            <span style={{ textAlign: "center" }}>BUY PE</span>
            <span style={{ color: C.white, fontWeight: 800 }}>PUT LTP</span>
            <span>DELTA</span>
            <span>IV%</span>
            <span>VOL</span>
            <span style={{ color: C.red }}>OI CHG%</span>
            <span style={{ color: C.red }}>PUT OI</span>
          </div>

          {/* Table Rows */}
          <div style={{ maxHeight: 560, overflowY: "auto" }}>
            {strikeLadder.map((row) => {
              const callContract = `${activeIndex.sym} ${row.strike} CE`;
              const putContract = `${activeIndex.sym} ${row.strike} PE`;

              return (
                <div
                  key={row.strike}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 0.8fr 0.9fr 0.6fr 0.6fr 0.9fr 0.8fr 1.2fr 0.8fr 0.9fr 0.6fr 0.6fr 0.9fr 0.8fr 1fr",
                    padding: "7px 10px",
                    borderBottom: `1px solid rgba(21, 31, 48, 0.45)`,
                    fontSize: 10.5,
                    fontFamily: FONT_MONO,
                    textAlign: "right",
                    background: row.isAtm
                      ? "rgba(37, 99, 235, 0.14)"
                      : row.isITMCall
                      ? "rgba(16, 185, 129, 0.03)"
                      : "transparent",
                    alignItems: "center",
                  }}
                >
                  <span style={{ textAlign: "left", color: C.textSub }}>{row.callOiLots.toLocaleString("en-IN")}</span>
                  <span style={{ color: row.callOiChg >= 0 ? C.green : C.red }}>
                    {row.callOiChg >= 0 ? "+" : ""}{row.callOiChg}%
                  </span>
                  <span style={{ color: C.textMuted }}>{row.callVolume.toLocaleString("en-IN")}</span>
                  <span style={{ color: C.textSub }}>{row.callIv}%</span>
                  <span style={{ color: C.textSub }}>{row.callDelta}</span>
                  <span style={{ color: C.green, fontWeight: 700 }}>₹{row.callLtp.toFixed(2)}</span>

                  {/* BUY CE BUTTON */}
                  <div style={{ textAlign: "center" }}>
                    <button
                      onClick={() => handleQuickBuyOption(callContract, row.strike, "CE", row.callLtp)}
                      style={{
                        background: "rgba(16, 185, 129, 0.18)",
                        border: `1px solid ${C.green}`,
                        color: C.green,
                        borderRadius: 3,
                        padding: "3px 6px",
                        fontSize: 9.5,
                        fontWeight: 800,
                        cursor: "pointer",
                        fontFamily: FONT_MONO,
                      }}
                    >
                      BUY
                    </button>
                  </div>

                  {/* STRIKE CENTER COLUMN */}
                  <div
                    style={{
                      textAlign: "center",
                      fontWeight: 800,
                      color: row.isAtm ? C.proBlueLight : C.white,
                      fontSize: 11,
                      background: row.isAtm ? "rgba(96,165,250,0.22)" : "rgba(255,255,255,0.03)",
                      padding: "2px 0",
                      borderRadius: 3,
                    }}
                  >
                    {row.strike} {row.isAtm ? "· ATM" : ""}
                  </div>

                  {/* BUY PE BUTTON */}
                  <div style={{ textAlign: "center" }}>
                    <button
                      onClick={() => handleQuickBuyOption(putContract, row.strike, "PE", row.putLtp)}
                      style={{
                        background: "rgba(239, 68, 68, 0.18)",
                        border: `1px solid ${C.red}`,
                        color: C.red,
                        borderRadius: 3,
                        padding: "3px 6px",
                        fontSize: 9.5,
                        fontWeight: 800,
                        cursor: "pointer",
                        fontFamily: FONT_MONO,
                      }}
                    >
                      BUY
                    </button>
                  </div>

                  <span style={{ color: C.red, fontWeight: 700 }}>₹{row.putLtp.toFixed(2)}</span>
                  <span style={{ color: C.textSub }}>{row.putDelta}</span>
                  <span style={{ color: C.textSub }}>{row.putIv}%</span>
                  <span style={{ color: C.textMuted }}>{row.putVolume.toLocaleString("en-IN")}</span>
                  <span style={{ color: row.putOiChg >= 0 ? C.green : C.red }}>
                    {row.putOiChg >= 0 ? "+" : ""}{row.putOiChg}%
                  </span>
                  <span style={{ color: C.textSub }}>{row.putOiLots.toLocaleString("en-IN")}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── TAB 2: MOST ACTIVE CONTRACTS ─── */}
      {activeTab === "MOST_ACTIVE" && (
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.8fr 0.8fr 1fr 1fr 1fr 1fr 1fr 1.4fr",
              padding: "10px 14px",
              background: "#080B12",
              borderBottom: `1px solid ${C.border}`,
              fontSize: 10,
              fontWeight: 800,
              fontFamily: FONT_MONO,
              color: C.textSub,
            }}
          >
            <span>CONTRACT</span>
            <span>TYPE</span>
            <span style={{ textAlign: "right" }}>LTP (₹)</span>
            <span style={{ textAlign: "right" }}>1D CHG%</span>
            <span style={{ textAlign: "right" }}>VOLUME</span>
            <span style={{ textAlign: "right" }}>OPEN INTEREST</span>
            <span style={{ textAlign: "right" }}>IV%</span>
            <span style={{ textAlign: "center" }}>QUICK ACTIONS</span>
          </div>

          <div style={{ maxHeight: 560, overflowY: "auto" }}>
            {filteredActiveContracts.map((c) => (
              <div
                key={c.contract}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.8fr 0.8fr 1fr 1fr 1fr 1fr 1fr 1.4fr",
                  padding: "10px 14px",
                  borderBottom: `1px solid rgba(21, 31, 48, 0.45)`,
                  fontSize: 11,
                  fontFamily: FONT_MONO,
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ color: C.white, fontWeight: 700 }}>{c.contract}</div>
                  <div style={{ fontSize: 9.5, color: C.textMuted }}>{c.expiry} · LOT: {c.lotSize}</div>
                </div>

                <div>
                  <span
                    style={{
                      background: c.type === "CE" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                      color: c.type === "CE" ? C.green : C.red,
                      border: `1px solid ${c.type === "CE" ? C.green : C.red}`,
                      padding: "2px 6px",
                      borderRadius: 3,
                      fontSize: 9.5,
                      fontWeight: 800,
                    }}
                  >
                    {c.type === "CE" ? "CALL OPTION" : "PUT OPTION"}
                  </span>
                </div>

                <div style={{ textAlign: "right", color: C.white, fontWeight: 700 }}>
                  ₹{c.ltp.toFixed(2)}
                </div>

                <div style={{ textAlign: "right", color: c.pct >= 0 ? C.green : C.red, fontWeight: 700 }}>
                  {c.pct >= 0 ? "+" : ""}{c.pct}%
                </div>

                <div style={{ textAlign: "right", color: C.textSub }}>{c.volume}</div>
                <div style={{ textAlign: "right", color: C.textSub }}>{c.oiLots} lots</div>
                <div style={{ textAlign: "right", color: C.proBlueLight }}>{c.iv}%</div>

                <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                  <button
                    onClick={() => handleQuickBuyOption(c.contract, c.strike, c.type, c.ltp)}
                    style={{
                      background: C.green,
                      color: "#05070B",
                      border: "none",
                      borderRadius: 3,
                      padding: "4px 8px",
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: "pointer",
                      fontFamily: FONT_MONO,
                    }}
                  >
                    BUY
                  </button>
                  {onOpenStockInTerminal && (
                    <button
                      onClick={() => onOpenStockInTerminal(c.underlying, c.underlying, "EQUITY")}
                      style={{
                        background: "transparent",
                        border: `1px solid ${C.border}`,
                        color: C.textSub,
                        borderRadius: 3,
                        padding: "4px 8px",
                        fontSize: 9.5,
                        cursor: "pointer",
                        fontFamily: FONT_MONO,
                      }}
                    >
                      INSPECT
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 3: FUTURES BASIS & SPREADS ─── */}
      {activeTab === "FUTURES_BASIS" && (
        <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.8fr 1fr 1fr 1.2fr 1fr 1fr 1.4fr",
              padding: "10px 14px",
              background: "#080B12",
              borderBottom: `1px solid ${C.border}`,
              fontSize: 10,
              fontWeight: 800,
              fontFamily: FONT_MONO,
              color: C.textSub,
            }}
          >
            <span>FUTURES CONTRACT</span>
            <span style={{ textAlign: "right" }}>SPOT PRICE</span>
            <span style={{ textAlign: "right" }}>FUTURES PRICE</span>
            <span style={{ textAlign: "right" }}>BASIS / SPREAD</span>
            <span style={{ textAlign: "right" }}>ROLLOVER %</span>
            <span style={{ textAlign: "right" }}>CUMULATIVE OI</span>
            <span style={{ textAlign: "center" }}>EXECUTION</span>
          </div>

          <div style={{ maxHeight: 560, overflowY: "auto" }}>
            {FUTURES_CONTRACTS_DATA.map((fut) => {
              const isPremium = fut.basisPts >= 0;
              return (
                <div
                  key={fut.sym}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.8fr 1fr 1fr 1.2fr 1fr 1fr 1.4fr",
                    padding: "10px 14px",
                    borderBottom: `1px solid rgba(21, 31, 48, 0.45)`,
                    fontSize: 11,
                    fontFamily: FONT_MONO,
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div style={{ color: C.white, fontWeight: 700 }}>{fut.name}</div>
                    <div style={{ fontSize: 9.5, color: C.textMuted }}>LOT SIZE: {fut.lotSize}</div>
                  </div>

                  <div style={{ textAlign: "right", color: C.textSub }}>
                    ₹{fut.spot.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>

                  <div style={{ textAlign: "right", color: C.white, fontWeight: 700 }}>
                    ₹{fut.futPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <span style={{ color: isPremium ? C.green : C.red, fontWeight: 700 }}>
                      {isPremium ? "+" : ""}{fut.basisPts.toFixed(2)} ({isPremium ? "+" : ""}{fut.basisPct.toFixed(2)}%)
                    </span>
                    <div style={{ fontSize: 9, color: isPremium ? C.green : C.red }}>
                      {isPremium ? "PREMIUM" : "DISCOUNT"}
                    </div>
                  </div>

                  <div style={{ textAlign: "right", color: C.white }}>{fut.rolloverPct}%</div>
                  <div style={{ textAlign: "right", color: C.proBlueLight }}>{fut.cumOI}</div>

                  <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                    <button
                      onClick={() => handleQuickFuturesTrade(fut, "BUY")}
                      style={{
                        background: C.green,
                        color: "#05070B",
                        border: "none",
                        borderRadius: 3,
                        padding: "4px 8px",
                        fontSize: 10,
                        fontWeight: 800,
                        cursor: "pointer",
                        fontFamily: FONT_MONO,
                      }}
                    >
                      BUY FUT
                    </button>
                    <button
                      onClick={() => handleQuickFuturesTrade(fut, "SELL")}
                      style={{
                        background: C.red,
                        color: "#05070B",
                        border: "none",
                        borderRadius: 3,
                        padding: "4px 8px",
                        fontSize: 10,
                        fontWeight: 800,
                        cursor: "pointer",
                        fontFamily: FONT_MONO,
                      }}
                    >
                      SELL FUT
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── TAB 4: OI BUILD-UP HEATMAP ─── */}
      {activeTab === "OI_BUILDUP" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {/* LONG BUILD-UP */}
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.green, fontFamily: FONT_MONO }}>LONG BUILD-UP</span>
                <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 8 }}>PRICE UP + OI UP</span>
              </div>
              <Tag color={C.green}>BULLISH INFLOW</Tag>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {OI_BUILDUP_ITEMS.filter((i) => i.regime === "LONG_BUILDUP").map((item) => (
                <div
                  key={item.sym}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#05070B",
                    border: `1px solid ${C.border}`,
                    borderRadius: 4,
                    padding: "8px 10px",
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                  }}
                >
                  <div>
                    <div style={{ color: C.white, fontWeight: 700 }}>{item.sym}</div>
                    <div style={{ fontSize: 9.5, color: C.textMuted }}>{item.name}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: C.white, fontWeight: 700 }}>₹{item.price.toFixed(2)}</div>
                    <div style={{ fontSize: 10, color: C.green }}>
                      +{item.pct}% · OI +{item.oiPct}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SHORT BUILD-UP */}
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.red, fontFamily: FONT_MONO }}>SHORT BUILD-UP</span>
                <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 8 }}>PRICE DOWN + OI UP</span>
              </div>
              <Tag color={C.red}>BEARISH OUTFLOW</Tag>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {OI_BUILDUP_ITEMS.filter((i) => i.regime === "SHORT_BUILDUP").map((item) => (
                <div
                  key={item.sym}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#05070B",
                    border: `1px solid ${C.border}`,
                    borderRadius: 4,
                    padding: "8px 10px",
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                  }}
                >
                  <div>
                    <div style={{ color: C.white, fontWeight: 700 }}>{item.sym}</div>
                    <div style={{ fontSize: 9.5, color: C.textMuted }}>{item.name}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: C.white, fontWeight: 700 }}>₹{item.price.toFixed(2)}</div>
                    <div style={{ fontSize: 10, color: C.red }}>
                      {item.pct}% · OI +{item.oiPct}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SHORT COVERING */}
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.proBlueLight, fontFamily: FONT_MONO }}>SHORT COVERING</span>
                <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 8 }}>PRICE UP + OI DOWN</span>
              </div>
              <Tag color={C.proBlueLight}>SHORT SQUEEZE</Tag>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {OI_BUILDUP_ITEMS.filter((i) => i.regime === "SHORT_COVERING").map((item) => (
                <div
                  key={item.sym}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#05070B",
                    border: `1px solid ${C.border}`,
                    borderRadius: 4,
                    padding: "8px 10px",
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                  }}
                >
                  <div>
                    <div style={{ color: C.white, fontWeight: 700 }}>{item.sym}</div>
                    <div style={{ fontSize: 9.5, color: C.textMuted }}>{item.name}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: C.white, fontWeight: 700 }}>₹{item.price.toFixed(2)}</div>
                    <div style={{ fontSize: 10, color: C.green }}>
                      +{item.pct}% · OI {item.oiPct}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* LONG UNWINDING */}
          <div style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.amber, fontFamily: FONT_MONO }}>LONG UNWINDING</span>
                <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 8 }}>PRICE DOWN + OI DOWN</span>
              </div>
              <Tag color={C.amber}>PROFIT TAKING</Tag>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {OI_BUILDUP_ITEMS.filter((i) => i.regime === "LONG_UNWINDING").map((item) => (
                <div
                  key={item.sym}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#05070B",
                    border: `1px solid ${C.border}`,
                    borderRadius: 4,
                    padding: "8px 10px",
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                  }}
                >
                  <div>
                    <div style={{ color: C.white, fontWeight: 700 }}>{item.sym}</div>
                    <div style={{ fontSize: 9.5, color: C.textMuted }}>{item.name}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: C.white, fontWeight: 700 }}>₹{item.price.toFixed(2)}</div>
                    <div style={{ fontSize: 10, color: C.red }}>
                      {item.pct}% · OI {item.oiPct}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── SEBI STATUTORY DERIVATIVES RISK DISCLOSURE ─── */}
      <div style={{ marginTop: 24, padding: "12px 16px", background: "rgba(21, 31, 48, 0.45)", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 10, color: C.textMuted, lineHeight: 1.5, fontFamily: FONT_MONO }}>
        <div style={{ fontWeight: 800, color: C.textSub, marginBottom: 4 }}>
          REGULATORY RISK DISCLOSURE ON DERIVATIVES (SEBI MANDATE)
        </div>
        <div>
          9 out of 10 individual traders in equity Futures and Options Segment incurred net losses. On average, loss makers registered net trading loss close to ₹50,000. Over and above the net trading losses incurred, active traders spent an additional 28% of net trading losses as transaction costs. Those making net trading profits also incurred between 15% to 50% of such profits as transaction cost.
        </div>
      </div>
    </div>
  );
}
