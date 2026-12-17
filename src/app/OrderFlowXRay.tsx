"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  C,
  FONT_BODY,
  FONT_MONO,
  ExecuteOrderPayload,
  ExecuteOrderResult,
  DataFeedStatus,
  SharedQuoteEntry,
  MarketSessionInfo,
  BrokerFeedHealthClient,
  formatSourceStatusLabel,
} from "./terminalData";

// ─────────────────────────────────────────────────────────────────────────────
// INSTITUTIONAL DESIGN TOKENS (F3 ORDER-FLOW TERMINAL)
// ─────────────────────────────────────────────────────────────────────────────
const F3 = {
  bg: "#05080D",
  surface: "#0A1018",
  surfaceAlt: "#070C12",
  border: "#17232D",
  borderActive: "#253848",
  bull: "#00D99A",
  bullMuted: "rgba(0, 217, 154, 0.14)",
  bullBorder: "rgba(0, 217, 154, 0.42)",
  bear: "#FF4268",
  bearMuted: "rgba(255, 66, 104, 0.14)",
  bearBorder: "rgba(255, 66, 104, 0.42)",
  amber: "#F59E0B",
  amberMuted: "rgba(245, 158, 11, 0.12)",
  textPrimary: "#E5EDF4",
  textNeutral: "#A7B5C2",
  textDim: "#64748B",
} as const;

type F3Timeframe = "5M" | "15M" | "1H" | "1D";

const F3_UNIVERSE_SYMBOLS = [
  "RELIANCE", "TCS", "HDFCBANK", "ICICIBANK", "INFY", "SBIN",
  "BHARTIARTL", "ITC", "LT", "AXISBANK", "KOTAKBANK", "BAJFINANCE",
  "MARUTI", "SUNPHARMA", "TATASTEEL", "NTPC", "ONGC", "ADANIENT",
  "WIPRO", "HCLTECH", "M&M", "JSWSTEEL", "HAL", "BEL",
];

// Client-side session cache across workspace unmounts/remounts (F1 -> F3 -> F1)
const f3ClientCache = new Map<F3Timeframe, { state: OrderBlockApiResponse; fetchedAt: number }>();
const f3InflightMap = new Map<string, Promise<OrderBlockApiResponse>>();
let f3SavedTimeframe: F3Timeframe = "15M";

async function fetchOrderBlockBatch(
  timeframe: F3Timeframe,
  symbols?: string[],
  signal?: AbortSignal
): Promise<OrderBlockApiResponse> {
  const symParam = symbols && symbols.length > 0 ? `&symbols=${encodeURIComponent(symbols.join(","))}` : "";
  const key = `${timeframe}::${symParam}`;
  const existing = f3InflightMap.get(key);
  if (existing && !signal) {
    return existing;
  }

  const run = async (attempt = 0): Promise<OrderBlockApiResponse> => {
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), 6500);
    const onParentAbort = () => timeoutController.abort();
    if (signal) {
      if (signal.aborted) timeoutController.abort();
      else signal.addEventListener("abort", onParentAbort, { once: true });
    }
    try {
      const res = await fetch(`/api/orderblock?timeframe=${timeframe}${symParam}`, {
        cache: "no-store",
        signal: timeoutController.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as OrderBlockApiResponse;
    } catch (err) {
      if (attempt < 1 && !signal?.aborted) {
        return run(attempt + 1);
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onParentAbort);
    }
  };

  if (signal) {
    return run();
  }
  const promise = run().finally(() => {
    f3InflightMap.delete(key);
  });
  f3InflightMap.set(key, promise);
  return promise;
}

export type OrderFlowRegime =
  | "LONG BUILD-UP"
  | "SHORT BUILD-UP"
  | "SHORT COVERING"
  | "LONG UNWINDING"
  | "BULLISH FLOW"
  | "BEARISH FLOW"
  | "NEUTRAL";

export interface OrderBlockCandle {
  open: number;
  high: number;
  low: number;
  close: number;
  time: number;
}

export interface OrderBlockItem {
  sym: string;
  ltp: number;
  previousClose?: number | null;
  dayPct: number;
  pricePct: number;
  oiPct: number | null;
  oi: number | null;
  vol?: number | null;
  oiAvailable?: boolean;
  classificationVerified?: boolean;
  type: OrderFlowRegime;
  bias: "BULL" | "BEAR" | "FLAT";
  strength: number;
  strengthMethod?: string;
  S1: number;
  S2: number;
  R1: number;
  R2: number;
  zLow: number;
  zHigh: number;
  risk: number;
  rrRatio: number;
  marketTimeMs?: number | null;
  dataStatus?: DataFeedStatus;
  source?: string;
  candles?: OrderBlockCandle[];
}

export interface OrderBlockSector {
  name: string;
  bias: "BULL" | "BEAR";
  dayPct: number;
  strength: number;
}

export interface OrderBlockApiResponse {
  t: number;
  mode: string;
  status: string;
  activeBroker: string;
  timeframe?: "5M" | "15M" | "1H" | "1D";
  window?: number;
  oiAvailable?: boolean;
  marketSession?: MarketSessionInfo;
  feedHealth?: BrokerFeedHealthClient & { activeBroker?: string; angelOne?: { reason?: string }; upstox?: { reason?: string } };
  items: OrderBlockItem[];
  sectors?: OrderBlockSector[];
}

export type FeedIntegrityState = DataFeedStatus;

export interface LivePriceEntry {
  sym: string;
  price?: number | null;
  previousClose?: number | null;
  change?: number | null;
  pct?: number | null;
  cat?: string;
  marketTimeMs?: number | null;
  dataStatus?: DataFeedStatus;
  provider?: string;
}

export interface OrderFlowXRayProps {
  selectedSym?: string;
  setSelectedSym?: (sym: string) => void;
  prices?: (LivePriceEntry | SharedQuoteEntry)[];
  marketSessions?: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  feedHealth?: BrokerFeedHealthClient;
  activeHoverSym: string | null;
  setActiveHoverSym: (s: string | null) => void;
  pinnedSym: string | null;
  setPinnedSym: (s: string | null) => void;
  onExecuteOrder: (payload: ExecuteOrderPayload) => ExecuteOrderResult | void;
}

function formatOpenInterest(oi: number | null | undefined): string {
  if (typeof oi !== "number" || !Number.isFinite(oi) || oi <= 0) return "N/A";
  if (oi >= 1_000_000) return `${(oi / 1_000_000).toFixed(2)}M`;
  if (oi >= 1_000) return `${(oi / 1_000).toFixed(1)}K`;
  return oi.toLocaleString("en-IN");
}

function formatVolume(vol: number | null | undefined): string {
  if (typeof vol !== "number" || !Number.isFinite(vol) || vol <= 0) return "N/A";
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toLocaleString("en-IN");
}

function normalizeSymbol(sym: string): string {
  return sym.replace(/\.NS$|\.BO$/i, "").toUpperCase();
}

function getStrengthWidth(strength: number): number {
  return Math.max(1.1, Math.min(3.5, 1.0 + strength * 2.5));
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPACT TECHNICAL PRICE & ORDER-BLOCK CHART FOR SIGNAL CARDS
// ─────────────────────────────────────────────────────────────────────────────
const CompactSignalChart = React.memo(function CompactSignalChart({
  item,
  timeframe,
  animateDraw,
}: {
  item: OrderBlockItem;
  timeframe: string;
  animateDraw: boolean;
}) {
  const isBull = item.bias === "BULL";
  const accent = isBull ? F3.bull : F3.bear;
  const zoneFill = isBull ? "rgba(0, 217, 154, 0.14)" : "rgba(255, 66, 104, 0.14)";
  const zoneStroke = isBull ? "rgba(0, 217, 154, 0.45)" : "rgba(255, 66, 104, 0.45)";

  const w = 240;
  const h = 62;
  const candles = Array.isArray(item.candles) ? item.candles.filter((c) => typeof c.close === "number" && Number.isFinite(c.close)) : [];
  const points = candles.map((c) => c.close);

  if (points.length < 2) {
    return (
      <div
        style={{
          position: "relative",
          height: h,
          width: "100%",
          background: F3.bg,
          border: `1px solid ${F3.border}`,
          borderRadius: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 8px",
          fontFamily: FONT_MONO,
          fontSize: 8.5,
          color: F3.textDim,
        }}
      >
        <span>{timeframe} OHLCV BARS UNAVAILABLE</span>
        <span style={{ color: F3.amber }}>OB {item.zLow.toFixed(0)}–{item.zHigh.toFixed(0)}</span>
      </div>
    );
  }

  const minPrice = Math.min(item.S2, item.S1, item.zLow, item.ltp, ...points) * 0.9985;
  const maxPrice = Math.max(item.R2, item.R1, item.zHigh, item.ltp, ...points) * 1.0015;
  const span = Math.max(0.5, maxPrice - minPrice);
  const toY = (p: number) => h - 6 - ((p - minPrice) / span) * (h - 12);

  const pathD = points
    .map((p, idx) => {
      const x = 6 + (idx / (points.length - 1)) * (w - 14);
      const y = toY(p);
      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  const areaD = `${pathD} L ${w - 8} ${h - 4} L 6 ${h - 4} Z`;
  const zTop = Math.min(toY(item.zHigh), toY(item.zLow));
  const zHeight = Math.max(6, Math.abs(toY(item.zLow) - toY(item.zHigh)));
  const r1Y = toY(item.R1);
  const s1Y = toY(item.S1);
  const lastY = toY(points[points.length - 1]);

  return (
    <div
      style={{
        position: "relative",
        height: h,
        width: "100%",
        background: F3.bg,
        border: `1px solid ${F3.border}`,
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        {/* Subtle horizontal reference grid */}
        <line x1="0" y1={r1Y} x2={w} y2={r1Y} stroke={F3.amber} strokeWidth="0.7" strokeDasharray="2 3" opacity="0.55" />
        <line x1="0" y1={s1Y} x2={w} y2={s1Y} stroke={F3.bear} strokeWidth="0.7" strokeDasharray="2 3" opacity="0.45" />

        {/* Shaded Order-Block Zone */}
        <rect
          x="0"
          y={zTop}
          width={w}
          height={zHeight}
          fill={zoneFill}
          stroke={zoneStroke}
          strokeWidth="0.6"
          strokeDasharray="2 2"
        />

        {/* Price Fill & Animated Line */}
        <path d={areaD} fill={zoneFill} opacity="0.35" />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animateDraw ? "f3-chart-draw" : undefined}
        />
        <circle cx={w - 8} cy={lastY} r="2.6" fill={accent} />
      </svg>

      <span
        style={{
          position: "absolute",
          top: 2,
          left: 5,
          fontSize: 8,
          fontFamily: FONT_MONO,
          color: accent,
          fontWeight: 700,
          letterSpacing: "0.04em",
        }}
      >
        OB {item.zLow.toFixed(1)}–{item.zHigh.toFixed(1)}
      </span>
      <span
        style={{
          position: "absolute",
          top: 2,
          right: 5,
          fontSize: 8,
          fontFamily: FONT_MONO,
          color: F3.amber,
        }}
      >
        R1 {item.R1.toFixed(0)}
      </span>
      <span
        style={{
          position: "absolute",
          bottom: 2,
          right: 5,
          fontSize: 8,
          fontFamily: FONT_MONO,
          color: F3.textDim,
        }}
      >
        S1 {item.S1.toFixed(0)}
      </span>
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// DENSE INTERMEDIATE INSTRUMENT ANALYSIS NODE
// ─────────────────────────────────────────────────────────────────────────────
const IntermediateInstrumentNode = React.memo(function IntermediateInstrumentNode({
  item,
  isSelected,
  isDimmed,
  onHover,
  onLeave,
  onSelect,
}: {
  item: OrderBlockItem;
  isSelected: boolean;
  isDimmed: boolean;
  onHover: (item: OrderBlockItem, el: HTMLElement) => void;
  onLeave: () => void;
  onSelect: (item: OrderBlockItem) => void;
}) {
  const isBull = item.bias === "BULL";
  const accent = isBull ? F3.bull : F3.bear;
  const strengthPct = Math.round(item.strength * 100);
  const shortType =
    item.type === "LONG BUILD-UP"
      ? "LONG BUILD-UP"
      : item.type === "SHORT BUILD-UP"
      ? "SHORT BUILD-UP"
      : item.type === "SHORT COVERING"
      ? "SHORT COVERING"
      : item.type === "LONG UNWINDING"
      ? "LONG UNWINDING"
      : item.type === "BULLISH FLOW"
      ? "BULLISH FLOW (PX)"
      : item.type === "BEARISH FLOW"
      ? "BEARISH FLOW (PX)"
      : "NEUTRAL";

  return (
    <button
      type="button"
      onMouseEnter={(e) => onHover(item, e.currentTarget)}
      onMouseLeave={onLeave}
      onFocus={(e) => onHover(item, e.currentTarget)}
      onBlur={onLeave}
      onClick={() => onSelect(item)}
      aria-pressed={isSelected}
      style={{
        width: "100%",
        textAlign: "left",
        background: isSelected ? (isBull ? "rgba(0, 217, 154, 0.11)" : "rgba(255, 66, 104, 0.11)") : F3.surface,
        border: `1px solid ${isSelected ? accent : F3.border}`,
        boxShadow: isSelected ? `0 0 14px ${isBull ? "rgba(0,217,154,0.22)" : "rgba(255,66,104,0.22)"}` : "none",
        borderRadius: 4,
        padding: "7px 8px",
        cursor: "pointer",
        opacity: isDimmed ? 0.25 : 1,
        transition: "opacity 160ms ease, border-color 160ms ease, background 160ms ease",
        fontFamily: FONT_MONO,
        position: "relative",
        zIndex: 4,
      }}
    >
      {/* Row 1: Symbol + Price Change */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: F3.textPrimary, letterSpacing: "0.02em" }}>
          {item.sym}
        </span>
        <span style={{ fontSize: 10, fontWeight: 700, color: accent }}>
          {item.dayPct >= 0 ? "+" : ""}
          {item.dayPct.toFixed(2)}%
        </span>
      </div>

      {/* Row 2: Regime Classification */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 3 }}>
        <span
          style={{
            fontSize: 8.5,
            fontWeight: 700,
            color: accent,
            letterSpacing: "0.04em",
          }}
        >
          {shortType}
        </span>
        <span style={{ fontSize: 9, color: F3.textNeutral }}>₹{item.ltp.toFixed(1)}</span>
      </div>

      {/* Row 3: OI & Strength */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4, fontSize: 8.5, color: F3.textNeutral }}>
        <span>
          {item.oiAvailable && typeof item.oi === "number" && typeof item.oiPct === "number"
            ? `OI ${formatOpenInterest(item.oi)} (${item.oiPct >= 0 ? "+" : ""}${item.oiPct.toFixed(1)}%)`
            : `VOL ${formatVolume(item.vol)} · OI N/A`}
        </span>
        <span style={{ color: F3.textPrimary, fontWeight: 700 }}>STR {strengthPct}%</span>
      </div>

      {/* Row 4: Compact Technical Strength Indicator */}
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
        <div style={{ flex: 1, height: 3, background: "#0F1924", borderRadius: 2, overflow: "hidden" }}>
          <div
            style={{
              width: `${Math.min(100, Math.max(10, strengthPct))}%`,
              height: "100%",
              background: accent,
              transition: "width 240ms ease",
            }}
          />
        </div>
        <span style={{ fontSize: 8, color: F3.amber }}>R:{item.rrRatio.toFixed(1)}</span>
      </div>
    </button>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// RIGHT-SIDE INTELLIGENCE SIGNAL CARD
// ─────────────────────────────────────────────────────────────────────────────
function IntelligenceSignalCard({
  item,
  timeframe,
  isSelected,
  isDimmed,
  onHover,
  onLeave,
  onSelect,
  onSimulateOrder,
  orderFeedback,
}: {
  item: OrderBlockItem;
  timeframe: string;
  isSelected: boolean;
  isDimmed: boolean;
  onHover: (item: OrderBlockItem) => void;
  onLeave: () => void;
  onSelect: (item: OrderBlockItem) => void;
  onSimulateOrder: (item: OrderBlockItem) => void;
  orderFeedback: ExecuteOrderResult | null;
}) {
  const isBull = item.bias === "BULL";
  const accent = isBull ? F3.bull : F3.bear;
  const borderCol = isSelected ? accent : isBull ? F3.bullBorder : F3.bearBorder;
  const strengthPct = Math.round(item.strength * 100);

  return (
    <div
      onMouseEnter={() => onHover(item)}
      onMouseLeave={onLeave}
      onClick={() => onSelect(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      style={{
        background: isSelected ? (isBull ? "rgba(0, 217, 154, 0.08)" : "rgba(255, 66, 104, 0.08)") : F3.surface,
        borderTop: `1px solid ${borderCol}`,
        borderRight: `1px solid ${borderCol}`,
        borderBottom: `1px solid ${borderCol}`,
        borderLeft: `3px solid ${accent}`,
        borderRadius: 4,
        padding: "9px 10px",
        cursor: "pointer",
        opacity: isDimmed ? 0.32 : 1,
        transition: "opacity 160ms ease, border-color 160ms ease, transform 160ms ease",
        fontFamily: FONT_MONO,
        display: "flex",
        flexDirection: "column",
        gap: 7,
      }}
      className="f3-card-enter"
    >
      {/* TOP SECTION: BULL/BEAR + Symbol + Calculated Strength + Direction */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
          <span
            style={{
              background: isBull ? F3.bullMuted : F3.bearMuted,
              color: accent,
              border: `1px solid ${isBull ? F3.bullBorder : F3.bearBorder}`,
              borderRadius: 2,
              padding: "1px 5px",
              fontSize: 8.5,
              fontWeight: 800,
              letterSpacing: "0.06em",
              flexShrink: 0,
            }}
          >
            {isBull ? "BULL" : "BEAR"}
          </span>
          <strong style={{ fontSize: 12.5, color: F3.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {item.sym}
          </strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <span style={{ fontSize: 10, color: F3.textNeutral }}>
            STR <strong style={{ color: accent }}>{strengthPct}%</strong>
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, color: accent }}>
            {isBull ? "▲" : "▼"} {item.dayPct >= 0 ? "+" : ""}
            {item.dayPct.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* MIDDLE SECTION: Compact Chart + Classification + OB Zone + Key Levels */}
      <CompactSignalChart item={item} timeframe={timeframe} animateDraw={isSelected} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 9.5 }}>
        <span style={{ color: accent, fontWeight: 700 }}>{item.type}</span>
        <span style={{ color: F3.textNeutral }}>
          LTP <strong style={{ color: F3.textPrimary }}>₹{item.ltp.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
        </span>
      </div>

      {/* BOTTOM SECTION: S1/S2, R1/R2, Risk Indicator, OI & Volume */}
      <div
        className="f3-card-metrics"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 5,
          background: F3.bg,
          border: `1px solid ${F3.border}`,
          borderRadius: 3,
          padding: "5px 6px",
          fontSize: 8.5,
        }}
      >
        <div>
          <div style={{ color: F3.textDim }}>S1 / S2</div>
          <div style={{ color: F3.textPrimary, fontWeight: 600 }}>
            {item.S1.toFixed(0)} / {item.S2.toFixed(0)}
          </div>
        </div>
        <div>
          <div style={{ color: F3.textDim }}>R1 / R2</div>
          <div style={{ color: F3.textPrimary, fontWeight: 600 }}>
            {item.R1.toFixed(0)} / {item.R2.toFixed(0)}
          </div>
        </div>
        <div>
          <div style={{ color: F3.textDim }}>RISK / R:R</div>
          <div style={{ color: F3.amber, fontWeight: 700 }}>
            {item.risk.toFixed(2)}% · {item.rrRatio.toFixed(1)}R
          </div>
        </div>
        <div>
          <div style={{ color: F3.textDim }}>OPEN INT</div>
          <div style={{ color: item.oiAvailable ? F3.textPrimary : F3.textDim, fontWeight: 600 }}>
            {item.oiAvailable && typeof item.oi === "number" && typeof item.oiPct === "number"
              ? `${formatOpenInterest(item.oi)} (${item.oiPct >= 0 ? "+" : ""}${item.oiPct.toFixed(1)}%)`
              : "N/A (No F&O)"}
          </div>
        </div>
        <div>
          <div style={{ color: F3.textDim }}>OB ZONE</div>
          <div style={{ color: accent, fontWeight: 600 }}>
            {item.zLow.toFixed(0)}–{item.zHigh.toFixed(0)}
          </div>
        </div>
        <div>
          <div style={{ color: F3.textDim }}>VOLUME</div>
          <div style={{ color: item.vol ? F3.textPrimary : F3.textNeutral, fontWeight: 600 }}>
            {formatVolume(item.vol)}
          </div>
        </div>
      </div>

      {/* Expanded Detail & Paper Simulation Action when Selected */}
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            borderTop: `1px solid ${F3.border}`,
            paddingTop: 7,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: F3.textNeutral }}>
            <span>{timeframe} BAR DELTA: {item.pricePct >= 0 ? "+" : ""}{item.pricePct.toFixed(2)}%</span>
            <span>STOP: {isBull ? item.S1.toFixed(2) : item.R1.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8.5, color: F3.textDim }}>
            <span>EXCHANGE: NSE · INR · {item.sym}.NS</span>
            <span>MODEL: {item.strengthMethod === "ESTIMATED_VOLUME_PRICE_ATR" ? "VOL+PX+ATR EST" : item.strengthMethod || "CALC"}</span>
          </div>
          <button
            type="button"
            onClick={() => onSimulateOrder(item)}
            style={{
              width: "100%",
              background: accent,
              color: "#05080D",
              border: "none",
              borderRadius: 3,
              padding: "6px 8px",
              fontSize: 9.5,
              fontWeight: 800,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            SIMULATE PAPER {isBull ? "BUY" : "SELL"} (10) @ OB ₹{((item.zLow + item.zHigh) / 2).toFixed(2)}
          </button>
          {orderFeedback && (
            <div
              role="status"
              style={{
                padding: "5px 7px",
                borderRadius: 3,
                fontSize: 9,
                lineHeight: 1.4,
                background: orderFeedback.ok ? F3.bullMuted : F3.bearMuted,
                border: `1px solid ${orderFeedback.ok ? F3.bullBorder : F3.bearBorder}`,
                color: orderFeedback.ok ? F3.bull : F3.bear,
              }}
            >
              {orderFeedback.message}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SignalCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      style={{
        background: F3.surface,
        border: `1px solid ${F3.border}`,
        borderRadius: 4,
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ width: 96, height: 12, background: "#111C28", borderRadius: 2 }} />
        <div style={{ width: 64, height: 12, background: "#111C28", borderRadius: 2 }} />
      </div>
      <div style={{ height: 58, width: "100%", background: "#060B11", border: `1px solid ${F3.border}`, borderRadius: 3 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
        <div style={{ height: 22, background: "#0A111A", borderRadius: 2 }} />
        <div style={{ height: 22, background: "#0A111A", borderRadius: 2 }} />
        <div style={{ height: 22, background: "#0A111A", borderRadius: 2 }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN F3 ORDER-FLOW X-RAY COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export function OrderFlowXRayWorkspace({
  selectedSym,
  setSelectedSym,
  prices = [],
  marketSessions,
  feedHealth: sharedFeedHealth,
  activeHoverSym,
  setActiveHoverSym,
  pinnedSym,
  setPinnedSym,
  onExecuteOrder,
}: OrderFlowXRayProps) {
  const [timeframe, setTimeframeState] = useState<F3Timeframe>(() => f3SavedTimeframe);
  const initialCached = f3ClientCache.get(f3SavedTimeframe);
  const [apiState, setApiState] = useState<OrderBlockApiResponse | null>(() => initialCached?.state ?? null);
  const [feedStatus, setFeedStatus] = useState<FeedIntegrityState>(() => {
    if (!initialCached) return "DELAYED";
    const inOpen = Boolean(marketSessions?.IN?.isTradingOpen ?? initialCached.state.marketSession?.isTradingOpen);
    return !inOpen ? "LAST_TRADED" : initialCached.state.items[0]?.dataStatus || "DELAYED";
  });
  const [loading, setLoading] = useState<boolean>(() => !initialCached);
  const [progressiveLoading, setProgressiveLoading] = useState<boolean>(false);
  const [biasFilter, setBiasFilter] = useState<"ALL" | "BULL" | "BEAR">("ALL");
  const [query, setQuery] = useState<string>("");
  const [hoverInfo, setHoverInfo] = useState<{ item: OrderBlockItem; x: number; y: number } | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<{ sym: string; result: ExecuteOrderResult } | null>(null);
  const [isCompact, setIsCompact] = useState<boolean>(false);

  const networkRef = useRef<HTMLDivElement | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);
  const isInMarketOpen = marketSessions?.IN?.isTradingOpen ?? apiState?.marketSession?.isTradingOpen ?? false;

  const setTimeframe = useCallback(
    (nextTf: F3Timeframe) => {
      f3SavedTimeframe = nextTf;
      setTimeframeState(nextTf);
      const cached = f3ClientCache.get(nextTf);
      if (cached) {
        setApiState(cached.state);
        setFeedStatus(
          !marketSessions?.IN?.isTradingOpen && !cached.state.marketSession?.isTradingOpen
            ? "LAST_TRADED"
            : cached.state.items[0]?.dataStatus || "DELAYED"
        );
        setLoading(false);
      } else {
        setLoading(true);
      }
    },
    [marketSessions?.IN?.isTradingOpen]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 1120px)");
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const deriveFeedStatus = useCallback((json: OrderBlockApiResponse): FeedIntegrityState => {
    const isAuthenticatedBroker =
      Boolean(json.feedHealth?.authenticated) &&
      (json.activeBroker === "angel_one" || json.activeBroker === "upstox");
    const inOpen = Boolean(json.marketSession?.isTradingOpen);
    const itemStatus = json.items[0]?.dataStatus;
    if (!inOpen) return "LAST_TRADED";
    if (isAuthenticatedBroker && json.status === "ok") return "LIVE";
    if (itemStatus === "DELAYED" || itemStatus === "LAST_TRADED" || itemStatus === "STALE") {
      return itemStatus;
    }
    return "DELAYED";
  }, []);

  const fetchOrderBlock = useCallback(
    async (forceRefresh = false) => {
      await Promise.resolve();
      const cached = f3ClientCache.get(timeframe);
      const ttlMs = isInMarketOpen ? 15_000 : 90_000;
      if (!forceRefresh && cached && Date.now() - cached.fetchedAt < ttlMs && cached.state.items.length >= 18) {
        setApiState(cached.state);
        setFeedStatus(deriveFeedStatus(cached.state));
        setLoading(false);
        return;
      }

      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
      const controller = new AbortController();
      activeAbortRef.current = controller;

      if (cached) {
        setApiState(cached.state);
        setFeedStatus(isInMarketOpen && Date.now() - cached.fetchedAt > 60_000 ? "STALE" : deriveFeedStatus(cached.state));
        setLoading(false);
      } else {
        setLoading(true);
      }
      setProgressiveLoading(true);

      try {
        const focusNorm = normalizeSymbol(selectedSym || "");
        const prioritySeeds = Array.from(
          new Set(
            [
              F3_UNIVERSE_SYMBOLS.includes(focusNorm) ? focusNorm : "RELIANCE",
              "RELIANCE",
              "HDFCBANK",
              "TCS",
              "INFY",
              "SBIN",
            ].filter((s) => F3_UNIVERSE_SYMBOLS.includes(s))
          )
        );
        const remaining = F3_UNIVERSE_SYMBOLS.filter((s) => !prioritySeeds.includes(s));
        const wave1 = remaining.slice(0, 9);
        const wave2 = remaining.slice(9);

        // Phase 1: Load focused / priority batch first (~250ms-1s)
        const priorityRes = await fetchOrderBlockBatch(timeframe, prioritySeeds, controller.signal);
        if (controller.signal.aborted) return;

        if (Array.isArray(priorityRes.items) && priorityRes.items.length > 0) {
          setApiState((prev) => {
            const existingMap = new Map((prev?.items || []).map((it) => [it.sym, it]));
            for (const it of priorityRes.items) existingMap.set(it.sym, it);
            const merged = { ...priorityRes, items: Array.from(existingMap.values()) };
            f3ClientCache.set(timeframe, { state: merged, fetchedAt: Date.now() });
            return merged;
          });
          setFeedStatus(deriveFeedStatus(priorityRes));
          setLoading(false);
        }

        // Phase 2: Load remaining universe progressively using Promise.allSettled
        const wavePromises = [wave1, wave2]
          .filter((w) => w.length > 0)
          .map((w) => fetchOrderBlockBatch(timeframe, w, controller.signal));

        const settled = await Promise.allSettled(wavePromises);
        if (controller.signal.aborted) return;

        const mergedExtra: OrderBlockItem[] = [];
        let lastMeta = priorityRes;
        for (const r of settled) {
          if (r.status === "fulfilled" && Array.isArray(r.value.items) && r.value.items.length > 0) {
            mergedExtra.push(...r.value.items);
            lastMeta = r.value;
          }
        }

        if (mergedExtra.length > 0) {
          setApiState((prev) => {
            const map = new Map((prev?.items || []).map((it) => [it.sym, it]));
            for (const it of mergedExtra) map.set(it.sym, it);
            const nextState: OrderBlockApiResponse = {
              ...lastMeta,
              items: Array.from(map.values()),
            };
            f3ClientCache.set(timeframe, { state: nextState, fetchedAt: Date.now() });
            return nextState;
          });
          setFeedStatus(deriveFeedStatus(lastMeta));
        } else if (!priorityRes.items || priorityRes.items.length === 0) {
          setFeedStatus(cached ? "STALE" : "UNAVAILABLE");
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setFeedStatus(f3ClientCache.has(timeframe) ? "STALE" : "UNAVAILABLE");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setProgressiveLoading(false);
        }
      }
    },
    [timeframe, selectedSym, isInMarketOpen, deriveFeedStatus]
  );

  useEffect(() => {
    const startId = setTimeout(() => {
      void fetchOrderBlock(false);
    }, 0);
    let intervalId: ReturnType<typeof setInterval> | null = null;
    if (isInMarketOpen) {
      intervalId = setInterval(() => {
        void fetchOrderBlock(true);
      }, 15_000);
    }
    return () => {
      clearTimeout(startId);
      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
      if (intervalId) clearInterval(intervalId);
    };
  }, [fetchOrderBlock, isInMarketOpen]);

  // Merge shared terminal equity LTP/dayPct so F1, F2, F3 and Watchlist display identical market prices
  const items = useMemo<OrderBlockItem[]>(() => {
    const raw = apiState?.items || [];
    const priceMap = new Map<string, LivePriceEntry | SharedQuoteEntry>();
    for (const p of prices) {
      priceMap.set(normalizeSymbol(p.sym), p);
    }

    return raw
      .filter((it) => {
        if (biasFilter === "BULL" && it.bias !== "BULL") return false;
        if (biasFilter === "BEAR" && it.bias !== "BEAR") return false;
        if (query.trim()) {
          return it.sym.toLowerCase().includes(query.trim().toLowerCase());
        }
        return true;
      })
      .map((it) => {
        const live = priceMap.get(normalizeSymbol(it.sym));
        if (live && typeof live.price === "number" && live.price > 0) {
          return {
            ...it,
            ltp: live.price,
            dayPct: typeof live.pct === "number" && Number.isFinite(live.pct) ? live.pct : it.dayPct,
            dataStatus: live.dataStatus ?? it.dataStatus,
            marketTimeMs: live.marketTimeMs ?? it.marketTimeMs,
          };
        }
        return it;
      });
  }, [apiState?.items, prices, biasFilter, query]);

  // Partition into Bullish & Bearish ordered by calculated signal strength
  const bullItems = useMemo(
    () => items.filter((i) => i.bias === "BULL").sort((a, b) => b.strength - a.strength),
    [items]
  );
  const bearItems = useMemo(
    () => items.filter((i) => i.bias === "BEAR").sort((a, b) => b.strength - a.strength),
    [items]
  );

  // 3 Dense Intermediate Columns (3 Bull + 3 Bear per column = up to 18 instruments in the branching network)
  const col1Bull = bullItems.slice(0, 3);
  const col2Bull = bullItems.slice(3, 6);
  const col3Bull = bullItems.slice(6, 9);

  const col1Bear = bearItems.slice(0, 3);
  const col2Bear = bearItems.slice(3, 6);
  const col3Bear = bearItems.slice(6, 9);

  // Right-side Intelligence Cards: top 3 Bull + top 3 Bear + pinned/selected instrument if not already present
  const rightCards = useMemo(() => {
    const top = [...bullItems.slice(0, 3), ...bearItems.slice(0, 3)];
    const targetNorm = normalizeSymbol(pinnedSym || selectedSym || "");
    if (targetNorm) {
      const match = items.find((i) => normalizeSymbol(i.sym) === targetNorm);
      if (match && !top.some((t) => t.sym === match.sym)) {
        return [match, ...top.slice(0, 5)];
      }
    }
    return top;
  }, [bullItems, bearItems, items, pinnedSym, selectedSym]);

  const activeSym = activeHoverSym || pinnedSym || (selectedSym ? normalizeSymbol(selectedSym) : null);

  const totalOi = useMemo(() => items.reduce((s, i) => s + (i.oi || 0), 0), [items]);
  const totalCount = bullItems.length + bearItems.length || 1;
  const bullSharePct = Math.round((bullItems.length / totalCount) * 100);
  const bearSharePct = 100 - bullSharePct;

  const handleSelectInstrument = useCallback(
    (item: OrderBlockItem) => {
      const nextPinned = pinnedSym === item.sym ? null : item.sym;
      setPinnedSym(nextPinned);
      if (setSelectedSym) {
        const matchedWatchlist = prices.find((p) => normalizeSymbol(p.sym) === normalizeSymbol(item.sym));
        setSelectedSym(matchedWatchlist ? matchedWatchlist.sym : `${item.sym}.NS`);
      }
    },
    [pinnedSym, setPinnedSym, setSelectedSym, prices]
  );

  const handleNodeHover = useCallback(
    (item: OrderBlockItem, el: HTMLElement) => {
      setActiveHoverSym(item.sym);
      if (!networkRef.current) return;
      const containerRect = networkRef.current.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const relX = Math.min(Math.max(12, elRect.left - containerRect.left + elRect.width / 2 - 110), Math.max(12, containerRect.width - 245));
      const relY = Math.max(8, elRect.top - containerRect.top - 78);
      setHoverInfo({ item, x: relX, y: relY });
    },
    [setActiveHoverSym]
  );

  const handleNodeLeave = useCallback(() => {
    setActiveHoverSym(null);
    setHoverInfo(null);
  }, [setActiveHoverSym]);

  const handleSimulateCardOrder = useCallback(
    (item: OrderBlockItem) => {
      const entryPrice = +((item.zLow + item.zHigh) / 2).toFixed(2);
      const matchedWatchlist = prices.find((p) => normalizeSymbol(p.sym) === normalizeSymbol(item.sym));
      const targetSym = matchedWatchlist ? matchedWatchlist.sym : `${item.sym}.NS`;
      const res = onExecuteOrder({
        sym: targetSym,
        side: item.bias === "BULL" ? "BUY" : "SELL",
        qty: 10,
        price: entryPrice,
        type: "OB_LIMIT_PAPER",
        assetType: "STOCK",
      });
      setOrderFeedback({
        sym: item.sym,
        result: res || {
          ok: true,
          message: `PAPER SIMULATED: ${item.bias === "BULL" ? "BUY" : "SELL"} 10 ${targetSym} @ ₹${entryPrice}`,
        },
      });
    },
    [onExecuteOrder, prices]
  );

  // SVG coordinates aligned to 3 intermediate columns on desktop (1000px) or 2 on tablet/mobile (760px)
  const svgWidth = isCompact ? 760 : 1000;
  const originX = isCompact ? 105 : 122;
  const junctionX = isCompact ? 172 : 205;
  const col1StartX = isCompact ? 215 : 260;
  const col1EndX = isCompact ? 430 : 465;
  const col2StartX = isCompact ? 475 : 515;
  const col1BullYs = [62, 142, 222];
  const col1BearYs = [318, 398, 478];
  const col2BullYs = [62, 142, 222];
  const col2BearYs = [318, 398, 478];
  const col3BullYs = [62, 142, 222];
  const col3BearYs = [318, 398, 478];

  const feedBadgeColor =
    feedStatus === "LIVE"
      ? F3.bull
      : feedStatus === "DELAYED" || feedStatus === "LAST_TRADED" || feedStatus === "SIMULATED"
      ? F3.amber
      : F3.bear;

  const latestTradeMs = useMemo(() => {
    const times = items.map((i) => i.marketTimeMs).filter((t): t is number => typeof t === "number" && t > 0);
    return times.length > 0 ? Math.max(...times) : null;
  }, [items]);

  const activeSourceLabel = useMemo(() => {
    const fh = apiState?.feedHealth;
    const broker = fh?.activeBroker || fh?.provider || sharedFeedHealth?.provider;
    const auth = fh?.authenticated ?? sharedFeedHealth?.authenticated;
    if (auth && broker && broker !== "none") {
      return broker === "angel_one" ? "Angel One" : "Upstox";
    }
    return "NSE Cash OHLCV";
  }, [apiState?.feedHealth, sharedFeedHealth]);

  return (
    <section
      aria-label="F3 Institutional Order-Flow X-Ray Workspace"
      style={{
        background: F3.bg,
        border: `1px solid ${F3.border}`,
        borderRadius: 6,
        padding: 12,
        color: F3.textPrimary,
        fontFamily: FONT_BODY,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {/* ─── TOP TERMINAL CONTROL BAR ─── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          paddingBottom: 10,
          marginBottom: 10,
          borderBottom: `1px solid ${F3.border}`,
          fontFamily: FONT_MONO,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: F3.textPrimary, letterSpacing: "0.05em" }}>
            F3 · ORDER-FLOW X-RAY
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "2px 7px",
              borderRadius: 3,
              fontSize: 9,
              fontWeight: 700,
              background: feedStatus === "LIVE" ? F3.bullMuted : feedStatus === "UNAVAILABLE" || feedStatus === "STALE" ? F3.bearMuted : F3.amberMuted,
              border: `1px solid ${feedBadgeColor}`,
              color: feedBadgeColor,
            }}
          >
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: feedBadgeColor }} />
            {formatSourceStatusLabel(feedStatus, activeSourceLabel)}
          </span>
          <span style={{ fontSize: 9, color: F3.textPrimary, border: `1px solid ${F3.border}`, padding: "2px 6px", borderRadius: 3 }}>
            {timeframe}
          </span>
          <span style={{ fontSize: 9, color: F3.textNeutral }}>
            {activeSourceLabel}
            {latestTradeMs
              ? ` · ${new Date(latestTradeMs).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })} IST`
              : progressiveLoading
              ? " · Loading nodes..."
              : ""}
          </span>
          {selectedSym && (
            <span
              style={{
                fontSize: 9.5,
                color: C.proBlueLight,
                background: "rgba(96, 165, 250, 0.1)",
                border: "1px solid rgba(96, 165, 250, 0.3)",
                padding: "2px 6px",
                borderRadius: 3,
              }}
            >
              {selectedSym}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => fetchOrderBlock(true)}
            disabled={progressiveLoading}
            style={{
              background: F3.surface,
              border: `1px solid ${F3.border}`,
              color: F3.textNeutral,
              borderRadius: 3,
              padding: "3px 7px",
              fontSize: 9,
              fontWeight: 700,
              cursor: progressiveLoading ? "wait" : "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            {progressiveLoading ? "SYNC..." : "REFRESH"}
          </button>
          {/* Timeframe Selector */}
          <div style={{ display: "flex", background: F3.surface, border: `1px solid ${F3.border}`, borderRadius: 3, padding: 2 }}>
            {(["5M", "15M", "1H", "1D"] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                style={{
                  background: timeframe === tf ? "#17232D" : "transparent",
                  color: timeframe === tf ? F3.textPrimary : F3.textDim,
                  border: "none",
                  borderRadius: 2,
                  padding: "3px 7px",
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Bias Filter */}
          <div style={{ display: "flex", background: F3.surface, border: `1px solid ${F3.border}`, borderRadius: 3, padding: 2 }}>
            {(["ALL", "BULL", "BEAR"] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBiasFilter(b)}
                style={{
                  background:
                    biasFilter === b
                      ? b === "BULL"
                        ? F3.bullMuted
                        : b === "BEAR"
                        ? F3.bearMuted
                        : "#17232D"
                      : "transparent",
                  color:
                    biasFilter === b
                      ? b === "BULL"
                        ? F3.bull
                        : b === "BEAR"
                        ? F3.bear
                        : F3.textPrimary
                      : F3.textDim,
                  border: "none",
                  borderRadius: 2,
                  padding: "3px 7px",
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {b}
              </button>
            ))}
          </div>

          {/* Symbol Search */}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter F&O order flow symbols"
            placeholder="Filter F&O symbol..."
            style={{
              width: 145,
              background: F3.surface,
              border: `1px solid ${F3.border}`,
              borderRadius: 3,
              padding: "4px 8px",
              fontSize: 10.5,
              color: F3.textPrimary,
              fontFamily: FONT_MONO,
              outline: "none",
            }}
          />

          {pinnedSym && (
            <button
              type="button"
              onClick={() => setPinnedSym(null)}
              style={{
                background: F3.surface,
                border: `1px solid ${F3.borderActive}`,
                color: F3.textNeutral,
                borderRadius: 3,
                padding: "4px 8px",
                fontSize: 9.5,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              CLEAR LOCK ({pinnedSym})
            </button>
          )}
        </div>
      </div>

      {/* ─── CONCISE F3 DATA DISCLOSURE STRIP ─── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          padding: "6px 10px",
          marginBottom: 10,
          borderRadius: 4,
          background: "#070C13",
          border: `1px solid ${F3.border}`,
          fontFamily: FONT_MONO,
          fontSize: 9,
          color: F3.textNeutral,
        }}
      >
        <span>
          <strong style={{ color: F3.bull }}>REAL:</strong> NSE LTP &amp; {timeframe} OHLCV
          {" · "}
          <strong style={{ color: F3.amber }}>MODEL:</strong> OB &amp; S/R Levels
          {" · "}
          <strong style={{ color: apiState?.oiAvailable ? F3.bull : F3.bear }}>F&amp;O OI:</strong> {apiState?.oiAvailable ? "Broker Feed" : "Unavailable (N/A)"}
        </span>
        <span style={{ color: F3.textDim }}>
          Unavailable: Broker L2 &amp; F&amp;O Chain · Animated particles are visual only
        </span>
      </div>

      {/* ─── UNAVAILABLE STATE ─── */}
      {feedStatus === "UNAVAILABLE" && items.length === 0 && !loading && (
        <div
          style={{
            background: F3.surface,
            border: `1px solid ${F3.bearBorder}`,
            borderRadius: 4,
            padding: 20,
            textAlign: "center",
            fontFamily: FONT_MONO,
            marginBottom: 12,
          }}
        >
          <div style={{ color: F3.bear, fontWeight: 700, fontSize: 12, marginBottom: 6 }}>
            ORDER-FLOW DATA UNAVAILABLE
          </div>
          <div style={{ color: F3.textNeutral, fontSize: 11, marginBottom: 12 }}>
            Unable to retrieve market OHLCV data for F3. No synthetic values are substituted.
          </div>
          <button
            type="button"
            onClick={() => fetchOrderBlock(true)}
            style={{
              background: "#17232D",
              border: `1px solid ${F3.borderActive}`,
              color: F3.textPrimary,
              borderRadius: 3,
              padding: "6px 12px",
              fontSize: 10.5,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            RETRY CONNECTION
          </button>
        </div>
      )}

      {/* ─── MAIN INSTITUTIONAL LAYOUT: 68% BRANCHING NETWORK + 32% SIGNAL CARDS ─── */}
      <div className="f3-network-layout">
        {/* LEFT/CENTER (68%): BRANCHING ORDER-FLOW NETWORK + 3 DENSE INTERMEDIATE COLUMNS */}
        <div
          ref={networkRef}
          style={{
            background: F3.surfaceAlt,
            border: `1px solid ${F3.border}`,
            borderRadius: 4,
            padding: 12,
            position: "relative",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, fontFamily: FONT_MONO, flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: F3.textNeutral, letterSpacing: "0.05em" }}>
              MARKET ORIGIN → BULL/BEAR JUNCTION → INSTRUMENT FLOW NODES
            </span>
            <span style={{ fontSize: 9.5, color: F3.textDim }}>
              {loading ? "LOADING /API/ORDERBLOCK..." : `${items.length} INSTRUMENTS · ${apiState?.oiAvailable ? `TOTAL OI ${formatOpenInterest(totalOi)}` : "OI UNAVAILABLE (PRICE-FLOW ONLY)"}`}
            </span>
          </div>

          <div className="f3-network-scroll">
            <div className="f3-network-canvas" style={{ position: "relative", minHeight: 540 }}>
              {/* SVG Branching Bezier Layer */}
              <svg
                viewBox={`0 0 ${svgWidth} 540`}
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                  zIndex: 1,
                }}
              >
                <defs>
                  <linearGradient id="f3BullTrunk" x1="0%" y1="50%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={F3.bull} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={F3.bull} stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient id="f3BearTrunk" x1="0%" y1="50%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={F3.bear} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={F3.bear} stopOpacity="0.9" />
                  </linearGradient>
                </defs>

                {/* Subtle Technical Grid */}
                {[135, 270, 405].map((gy) => (
                  <line key={gy} x1="0" y1={gy} x2={svgWidth} y2={gy} stroke="#0F1822" strokeWidth="1" strokeDasharray="3 5" />
                ))}
                {(isCompact ? [205, 495] : [205, 495, 745]).map((gx) => (
                  <line key={gx} x1={gx} y1="12" x2={gx} y2="528" stroke="#0F1822" strokeWidth="1" strokeDasharray="3 5" />
                ))}

                {/* Main Trunk: Origin -> Bull Junction & Bear Junction */}
                <path
                  id="f3-trunk-bull"
                  d={`M ${originX} 270 C ${(originX + junctionX) / 2} 270, ${(originX + junctionX) / 2} 142, ${junctionX} 142`}
                  fill="none"
                  stroke="url(#f3BullTrunk)"
                  strokeWidth="3"
                  opacity={biasFilter === "BEAR" ? 0.12 : 0.9}
                />
                <path
                  id="f3-trunk-bear"
                  d={`M ${originX} 270 C ${(originX + junctionX) / 2} 270, ${(originX + junctionX) / 2} 398, ${junctionX} 398`}
                  fill="none"
                  stroke="url(#f3BearTrunk)"
                  strokeWidth="3"
                  opacity={biasFilter === "BULL" ? 0.12 : 0.9}
                />

                {/* Animated Directional Flow Particles on Main Trunks */}
                {biasFilter !== "BEAR" && (
                  <circle r="3" fill={F3.bull} className="f3-flow-particle">
                    <animateMotion dur="2.8s" repeatCount="indefinite" path={`M ${originX} 270 C ${(originX + junctionX) / 2} 270, ${(originX + junctionX) / 2} 142, ${junctionX} 142`} />
                  </circle>
                )}
                {biasFilter !== "BULL" && (
                  <circle r="3" fill={F3.bear} className="f3-flow-particle">
                    <animateMotion dur="2.8s" repeatCount="indefinite" path={`M ${originX} 270 C ${(originX + junctionX) / 2} 270, ${(originX + junctionX) / 2} 398, ${junctionX} 398`} />
                  </circle>
                )}

                {/* Central Junction Focal Nodes */}
                <circle cx={junctionX} cy="142" r="5" fill={F3.surface} stroke={F3.bull} strokeWidth="2" />
                <circle cx={junctionX} cy="398" r="5" fill={F3.surface} stroke={F3.bear} strokeWidth="2" />

                {/* Junction -> Col 1 Bullish & Bearish Branches */}
                {col1Bull.map((item, idx) => {
                  const y2 = col1BullYs[idx];
                  const pathD = `M ${junctionX} 142 C ${junctionX + 20} 142, ${col1StartX - 20} ${y2}, ${col1StartX} ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <g key={`j-c1-b-${item.sym}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={F3.bull}
                        strokeWidth={isActive ? getStrengthWidth(item.strength) + 1.2 : getStrengthWidth(item.strength)}
                        opacity={dimmed ? 0.14 : isActive ? 1 : 0.65}
                        className="f3-stream-line"
                      />
                      {isActive && (
                        <circle r="2.8" fill={F3.bull} className="f3-flow-particle">
                          <animateMotion dur="1.8s" repeatCount="indefinite" path={pathD} />
                        </circle>
                      )}
                    </g>
                  );
                })}
                {col1Bear.map((item, idx) => {
                  const y2 = col1BearYs[idx];
                  const pathD = `M ${junctionX} 398 C ${junctionX + 20} 398, ${col1StartX - 20} ${y2}, ${col1StartX} ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <g key={`j-c1-r-${item.sym}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={F3.bear}
                        strokeWidth={isActive ? getStrengthWidth(item.strength) + 1.2 : getStrengthWidth(item.strength)}
                        opacity={dimmed ? 0.14 : isActive ? 1 : 0.65}
                        className="f3-stream-line"
                      />
                      {isActive && (
                        <circle r="2.8" fill={F3.bear} className="f3-flow-particle">
                          <animateMotion dur="1.8s" repeatCount="indefinite" path={pathD} />
                        </circle>
                      )}
                    </g>
                  );
                })}

                {/* Col 1 -> Col 2 Connections */}
                {col2Bull.map((item, idx) => {
                  const y1 = col1BullYs[Math.min(idx, Math.max(0, col1Bull.length - 1))];
                  const y2 = col2BullYs[idx];
                  const pathD = `M ${col1EndX} ${y1} C ${(col1EndX + col2StartX) / 2} ${y1}, ${(col1EndX + col2StartX) / 2} ${y2}, ${col2StartX} ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <path
                      key={`c1-c2-b-${item.sym}`}
                      d={pathD}
                      fill="none"
                      stroke={F3.bull}
                      strokeWidth={isActive ? getStrengthWidth(item.strength) + 1 : getStrengthWidth(item.strength)}
                      opacity={dimmed ? 0.14 : isActive ? 1 : 0.55}
                      className="f3-stream-line"
                    />
                  );
                })}
                {col2Bear.map((item, idx) => {
                  const y1 = col1BearYs[Math.min(idx, Math.max(0, col1Bear.length - 1))];
                  const y2 = col2BearYs[idx];
                  const pathD = `M ${col1EndX} ${y1} C ${(col1EndX + col2StartX) / 2} ${y1}, ${(col1EndX + col2StartX) / 2} ${y2}, ${col2StartX} ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <path
                      key={`c1-c2-r-${item.sym}`}
                      d={pathD}
                      fill="none"
                      stroke={F3.bear}
                      strokeWidth={isActive ? getStrengthWidth(item.strength) + 1 : getStrengthWidth(item.strength)}
                      opacity={dimmed ? 0.14 : isActive ? 1 : 0.55}
                      className="f3-stream-line"
                    />
                  );
                })}

                {/* Col 2 -> Col 3 Connections (Desktop) + Exit Streams Toward Right Cards */}
                {!isCompact && col3Bull.map((item, idx) => {
                  const y1 = col2BullYs[Math.min(idx, Math.max(0, col2Bull.length - 1))];
                  const y2 = col3BullYs[idx];
                  const pathD = `M 720 ${y1} C 742 ${y1}, 745 ${y2}, 765 ${y2}`;
                  const exitD = `M 968 ${y2} L 1000 ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <g key={`c2-c3-b-${item.sym}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={F3.bull}
                        strokeWidth={isActive ? getStrengthWidth(item.strength) + 1 : getStrengthWidth(item.strength)}
                        opacity={dimmed ? 0.14 : isActive ? 1 : 0.52}
                        className="f3-stream-line"
                      />
                      <path
                        d={exitD}
                        fill="none"
                        stroke={F3.bull}
                        strokeWidth={isActive ? 2.4 : 1.2}
                        strokeDasharray="3 3"
                        opacity={dimmed ? 0.12 : 0.65}
                      />
                    </g>
                  );
                })}
                {!isCompact && col3Bear.map((item, idx) => {
                  const y1 = col2BearYs[Math.min(idx, Math.max(0, col2Bear.length - 1))];
                  const y2 = col3BearYs[idx];
                  const pathD = `M 720 ${y1} C 742 ${y1}, 745 ${y2}, 765 ${y2}`;
                  const exitD = `M 968 ${y2} L 1000 ${y2}`;
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <g key={`c2-c3-r-${item.sym}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={F3.bear}
                        strokeWidth={isActive ? getStrengthWidth(item.strength) + 1 : getStrengthWidth(item.strength)}
                        opacity={dimmed ? 0.14 : isActive ? 1 : 0.52}
                        className="f3-stream-line"
                      />
                      <path
                        d={exitD}
                        fill="none"
                        stroke={F3.bear}
                        strokeWidth={isActive ? 2.4 : 1.2}
                        strokeDasharray="3 3"
                        opacity={dimmed ? 0.12 : 0.65}
                      />
                    </g>
                  );
                })}
                {isCompact && col2Bull.map((item, idx) => {
                  const y2 = col2BullYs[idx];
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <path
                      key={`c2-exit-b-${item.sym}`}
                      d={`M 720 ${y2} L 760 ${y2}`}
                      fill="none"
                      stroke={F3.bull}
                      strokeWidth={isActive ? 2.4 : 1.2}
                      strokeDasharray="3 3"
                      opacity={dimmed ? 0.12 : 0.65}
                    />
                  );
                })}
                {isCompact && col2Bear.map((item, idx) => {
                  const y2 = col2BearYs[idx];
                  const isActive = activeSym === item.sym;
                  const dimmed = Boolean(activeSym && !isActive);
                  return (
                    <path
                      key={`c2-exit-r-${item.sym}`}
                      d={`M 720 ${y2} L 760 ${y2}`}
                      fill="none"
                      stroke={F3.bear}
                      strokeWidth={isActive ? 2.4 : 1.2}
                      strokeDasharray="3 3"
                      opacity={dimmed ? 0.12 : 0.65}
                    />
                  );
                })}
              </svg>

              {/* Positioned HTML Network Columns Aligned to SVG Nodes */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isCompact ? "125px 68px 1fr 1fr" : "130px 72px 1fr 1fr 1fr",
                  gap: 16,
                  alignItems: "stretch",
                  minHeight: 540,
                  position: "relative",
                  zIndex: 3,
                }}
                className="f3-intermediate-grid"
              >
                {/* TRACK 0: MARKET-FLOW ORIGIN NODE */}
                <div style={{ display: "flex", alignItems: "center" }}>
                  <div
                    style={{
                      width: "100%",
                      background: F3.surface,
                      border: `1px solid ${F3.borderActive}`,
                      borderRadius: 4,
                      padding: "10px 9px",
                      fontFamily: FONT_MONO,
                    }}
                  >
                    <div style={{ fontSize: 8.5, color: F3.textDim, fontWeight: 700, letterSpacing: "0.06em" }}>
                      FLOW ORIGIN
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: F3.textPrimary, marginTop: 3 }}>
                      {apiState?.oiAvailable ? "NSE F&O TAPE" : "NSE CASH FLOW"}
                    </div>
                    <div style={{ height: 4, display: "flex", borderRadius: 2, overflow: "hidden", marginTop: 8, background: F3.bg }}>
                      <div style={{ width: `${bullSharePct}%`, background: F3.bull }} />
                      <div style={{ width: `${bearSharePct}%`, background: F3.bear }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8.5, marginTop: 5 }}>
                      <span style={{ color: F3.bull, fontWeight: 700 }}>{bullSharePct}% BULL</span>
                      <span style={{ color: F3.bear, fontWeight: 700 }}>{bearSharePct}% BEAR</span>
                    </div>
                    <div style={{ borderTop: `1px solid ${F3.border}`, marginTop: 7, paddingTop: 6, fontSize: 8.5, color: F3.textNeutral }}>
                      <div>TRACKED: {items.length}</div>
                      <div>OI: {apiState?.oiAvailable ? formatOpenInterest(totalOi) : "N/A"}</div>
                    </div>
                  </div>
                </div>

                {/* TRACK 1: CENTRAL BRANCHING JUNCTION LABELS */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-around", padding: "50px 0", fontFamily: FONT_MONO }}>
                  <div style={{ background: F3.bg, border: `1px solid ${F3.bullBorder}`, borderRadius: 3, padding: "4px 5px", textAlign: "center" }}>
                    <div style={{ fontSize: 8, fontWeight: 800, color: F3.bull }}>BULL FLOW</div>
                    <div style={{ fontSize: 9, color: F3.textPrimary, fontWeight: 700 }}>{bullItems.length}</div>
                  </div>
                  <div style={{ background: F3.bg, border: `1px solid ${F3.bearBorder}`, borderRadius: 3, padding: "4px 5px", textAlign: "center" }}>
                    <div style={{ fontSize: 8, fontWeight: 800, color: F3.bear }}>BEAR FLOW</div>
                    <div style={{ fontSize: 9, color: F3.textPrimary, fontWeight: 700 }}>{bearItems.length}</div>
                  </div>
                </div>

                {/* INTERMEDIATE COLUMN 1: PRIMARY ORDER-FLOW LEADERS */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "12px 0" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bull, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 1 · BULLISH FLOW
                    </div>
                    {col1Bull.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bear, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 1 · BEARISH FLOW
                    </div>
                    {col1Bear.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                </div>

                {/* INTERMEDIATE COLUMN 2: SECONDARY BUILD-UP / MOMENTUM */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "12px 0" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bull, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 2 · BUILD-UP
                    </div>
                    {col2Bull.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bear, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 2 · PRESSURE
                    </div>
                    {col2Bear.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                </div>

                {/* INTERMEDIATE COLUMN 3: COVERING / UNWINDING / TERMINAL FEED (Desktop) */}
                {!isCompact && (
                <div className="f3-col-3" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "12px 0" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bull, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 3 · EXPANSION
                    </div>
                    {col3Bull.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 8.5, fontFamily: FONT_MONO, color: F3.bear, fontWeight: 700, letterSpacing: "0.06em" }}>
                      TIER 3 · DISTRIBUTION
                    </div>
                    {col3Bear.map((item) => (
                      <IntermediateInstrumentNode
                        key={item.sym}
                        item={item}
                        isSelected={activeSym === item.sym}
                        isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                        onHover={handleNodeHover}
                        onLeave={handleNodeLeave}
                        onSelect={handleSelectInstrument}
                      />
                    ))}
                  </div>
                </div>
                )}
              </div>
            </div>
          </div>

          {/* Viewport-clamped Hover Tooltip */}
          {hoverInfo && (
            <div
              role="tooltip"
              style={{
                position: "absolute",
                left: hoverInfo.x,
                top: hoverInfo.y,
                width: 232,
                background: "rgba(5, 8, 13, 0.96)",
                border: `1px solid ${hoverInfo.item.bias === "BULL" ? F3.bullBorder : F3.bearBorder}`,
                borderRadius: 4,
                padding: "7px 9px",
                pointerEvents: "none",
                zIndex: 30,
                fontFamily: FONT_MONO,
                boxShadow: "0 10px 28px rgba(0,0,0,0.65)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 800 }}>
                <span style={{ color: F3.textPrimary }}>{hoverInfo.item.sym}</span>
                <span style={{ color: hoverInfo.item.bias === "BULL" ? F3.bull : F3.bear }}>
                  ₹{hoverInfo.item.ltp.toFixed(2)} ({hoverInfo.item.dayPct >= 0 ? "+" : ""}
                  {hoverInfo.item.dayPct.toFixed(2)}%)
                </span>
              </div>
              <div style={{ fontSize: 8.5, color: F3.textNeutral, marginTop: 3 }}>
                {hoverInfo.item.type} · STR {Math.round(hoverInfo.item.strength * 100)}% · OI {hoverInfo.item.oiAvailable ? formatOpenInterest(hoverInfo.item.oi) : "N/A"}
              </div>
              <div style={{ fontSize: 8.5, color: F3.amber, marginTop: 2 }}>
                OB {hoverInfo.item.zLow.toFixed(1)}–{hoverInfo.item.zHigh.toFixed(1)} · S1 {hoverInfo.item.S1.toFixed(1)} · R1 {hoverInfo.item.R1.toFixed(1)}
              </div>
              <div style={{ fontSize: 7.8, color: F3.textDim, marginTop: 3, borderTop: `1px solid ${F3.border}`, paddingTop: 2 }}>
                NSE · {hoverInfo.item.sym}.NS · INR · {formatSourceStatusLabel(hoverInfo.item.dataStatus || feedStatus, hoverInfo.item.source || activeSourceLabel)}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (32%): STACKED INTELLIGENCE SIGNAL CARDS */}
        <div
          style={{
            background: F3.surfaceAlt,
            border: `1px solid ${F3.border}`,
            borderRadius: 4,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: 6,
              borderBottom: `1px solid ${F3.border}`,
              fontFamily: FONT_MONO,
            }}
          >
            <span style={{ fontSize: 10.5, fontWeight: 800, color: F3.textPrimary, letterSpacing: "0.05em" }}>
              INTELLIGENCE SIGNAL CARDS
            </span>
            <span style={{ fontSize: 9, color: F3.textDim }}>CLICK TO INSPECT</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 590, overflowY: "auto", paddingRight: 2 }}>
            {rightCards.map((item) => (
              <IntelligenceSignalCard
                key={`card-${item.sym}`}
                item={item}
                timeframe={timeframe}
                isSelected={activeSym === item.sym}
                isDimmed={Boolean(activeSym && activeSym !== item.sym)}
                onHover={(it) => setActiveHoverSym(it.sym)}
                onLeave={() => setActiveHoverSym(null)}
                onSelect={handleSelectInstrument}
                onSimulateOrder={handleSimulateCardOrder}
                orderFeedback={orderFeedback && orderFeedback.sym === item.sym ? orderFeedback.result : null}
              />
            ))}
            {(loading || progressiveLoading) &&
              rightCards.length < 4 &&
              Array.from({ length: Math.max(1, 4 - rightCards.length) }).map((_, idx) => (
                <SignalCardSkeleton key={`skel-${idx}`} />
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
