"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  FONT_DISPLAY,
  FONT_BODY,
  FONT_MONO,
  formatSourceStatusLabel,
  SharedQuoteEntry,
  FxRateInfo,
  MarketSessionInfo,
  BrokerFeedHealthClient,
  NewsItem,
  NewsCategory,
} from "./terminalData";
import type { ProWorkspaceTarget } from "./Nav";

export interface InstitutionalHomeProps {
  isLoggedIn: boolean;
  prices: SharedQuoteEntry[];
  news?: NewsItem[];
  fxInfo: FxRateInfo;
  feedHealth: BrokerFeedHealthClient;
  marketSessions: {
    IN: MarketSessionInfo;
    US: MarketSessionInfo;
    FX: MarketSessionInfo;
  };
  onOpenExplore: () => void;
  onOpenTerminal: (sym?: string) => void;
  onOpenStandardTerminal: () => void;
  onOpenProWorkspace: (workspace: ProWorkspaceTarget) => void;
  onOpenPortfolio: () => void;
  onOpenMutualFunds: () => void;
  onOpenFnO: () => void;
  onOpenAIAdvisor: () => void;
}

const HT = {
  bg: "#05080D",
  surface: "#0A1018",
  surfaceAlt: "#070C12",
  border: "#17232D",
  borderActive: "#253848",
  bull: "#00D99A",
  bullMuted: "rgba(0, 217, 154, 0.12)",
  bullBorder: "rgba(0, 217, 154, 0.36)",
  bear: "#FF4268",
  bearMuted: "rgba(255, 66, 104, 0.12)",
  bearBorder: "rgba(255, 66, 104, 0.36)",
  accent: "#2563EB",
  accentLight: "#60A5FA",
  accentMuted: "rgba(37, 99, 235, 0.14)",
  amber: "#F59E0B",
  amberMuted: "rgba(245, 158, 11, 0.12)",
  textPrimary: "#E5EDF4",
  textNeutral: "#A7B5C2",
  textDim: "#64748B",
} as const;

interface HeroChartPoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface HeroChartState {
  symbol: string;
  points: HeroChartPoint[];
  loading: boolean;
  dataStatus: string;
  exchange: string;
  currency: string;
  fetchedAtMs: number | null;
}

const HERO_SYMBOLS = ["NIFTY 50", "RELIANCE.NS", "HDFCBANK.NS", "NVDA"] as const;
const HERO_RANGES = [
  { label: "1D", range: "1d" },
  { label: "5D", range: "5d" },
  { label: "1M", range: "1mo" },
  { label: "3M", range: "3mo" },
  { label: "6M", range: "6mo" },
  { label: "1Y", range: "1y" },
  { label: "5Y", range: "5y" },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// 1. HERO INTERACTIVE LIVE MARKET VISUALIZATION (REAL SHARED + HISTORICAL DATA)
// ─────────────────────────────────────────────────────────────────────────────
function HeroInteractiveMarketCanvas({
  prices,
  marketSessions,
  onOpenTerminal,
}: {
  prices: SharedQuoteEntry[];
  marketSessions: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  onOpenTerminal: (sym?: string) => void;
}) {
  const [selectedSym, setSelectedSym] = useState<string>("RELIANCE.NS");
  const [chartRange, setChartRange] = useState<string>("1d");
  const [intradayInterval, setIntradayInterval] = useState<string>("5m");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tickFlash, setTickFlash] = useState<"UP" | "DOWN" | null>(null);
  const prevPriceRef = useRef<{ sym: string; price: number } | null>(null);
  const [chart, setChart] = useState<HeroChartState>({
    symbol: "RELIANCE.NS",
    points: [],
    loading: true,
    dataStatus: "DELAYED",
    exchange: "NSE",
    currency: "INR",
    fetchedAtMs: null,
  });

  useEffect(() => {
    let cancelled = false;
    async function load(isBackground = false) {
      if (!isBackground) {
        setChart((prev) => ({ ...prev, symbol: selectedSym, loading: true }));
      }
      try {
        const ivParam = chartRange === "1d" || chartRange === "5d" ? `&interval=${encodeURIComponent(intradayInterval)}` : "";
        const res = await fetch(`/api/market?symbol=${encodeURIComponent(selectedSym)}&range=${encodeURIComponent(chartRange)}${ivParam}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (cancelled) return;
        if (json?.success && Array.isArray(json.points) && json.points.length > 0) {
          setChart({
            symbol: selectedSym,
            points: json.points.slice(-64),
            loading: false,
            dataStatus: json.dataStatus || "DELAYED",
            exchange: json.exchange || "NSE",
            currency: json.currency || "INR",
            fetchedAtMs: typeof json.fetchedAtMs === "number" ? json.fetchedAtMs : Date.now(),
          });
        } else if (!isBackground) {
          setChart({
            symbol: selectedSym,
            points: [],
            loading: false,
            dataStatus: "UNAVAILABLE",
            exchange: selectedSym === "NVDA" ? "NASDAQ" : "NSE",
            currency: selectedSym === "NVDA" ? "USD" : "INR",
            fetchedAtMs: Date.now(),
          });
        }
      } catch {
        if (!cancelled && !isBackground) {
          setChart({
            symbol: selectedSym,
            points: [],
            loading: false,
            dataStatus: "UNAVAILABLE",
            exchange: selectedSym === "NVDA" ? "NASDAQ" : "NSE",
            currency: selectedSym === "NVDA" ? "USD" : "INR",
            fetchedAtMs: Date.now(),
          });
        }
      }
    }
    load(false);
    const isIntraday = chartRange === "1d" || chartRange === "5d";
    const id = isIntraday ? setInterval(() => load(true), 25_000) : null;
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [selectedSym, chartRange, intradayInterval]);

  const quote = useMemo(
    () => prices.find((p) => p.sym === selectedSym),
    [prices, selectedSym]
  );

  useEffect(() => {
    const curPrice = typeof quote?.price === "number" && Number.isFinite(quote.price) ? quote.price : null;
    if (curPrice === null) return;
    const prev = prevPriceRef.current;
    prevPriceRef.current = { sym: selectedSym, price: curPrice };
    if (prev && prev.sym === selectedSym && prev.price !== curPrice) {
      const dir = curPrice > prev.price ? "UP" : "DOWN";
      const t1 = setTimeout(() => setTickFlash(dir), 0);
      const t2 = setTimeout(() => setTickFlash(null), 900);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [selectedSym, quote?.price]);

  const breadth = useMemo(() => {
    const valid = prices.filter(
      (p) => typeof p.price === "number" && typeof p.pct === "number" && p.region !== "FX"
    );
    const bulls = valid.filter((p) => (p.pct ?? 0) >= 0).length;
    const bears = valid.filter((p) => (p.pct ?? 0) < 0).length;
    const total = valid.length || 1;
    return {
      total: valid.length,
      bulls,
      bears,
      bullPct: valid.length > 0 ? Math.round((bulls / total) * 100) : 50,
    };
  }, [prices]);

  const isUs = quote?.currency === "USD" || selectedSym === "NVDA";
  const curPrefix = isUs ? "$" : "₹";
  const hasPrice = typeof quote?.price === "number" && Number.isFinite(quote.price);
  const pct = typeof quote?.pct === "number" ? quote.pct : null;
  const chg = typeof quote?.change === "number" ? quote.change : null;
  const isUp = (pct ?? 0) >= 0;
  const accent = isUp ? HT.bull : HT.bear;
  const statusLabel = quote
    ? formatSourceStatusLabel(quote.dataStatus, quote.provider)
    : formatSourceStatusLabel((chart.dataStatus as SharedQuoteEntry["dataStatus"]) || "UNAVAILABLE");

  const svgW = 540;
  const svgH = 220;
  const padL = 14;
  const padR = 14;
  const padT = 18;
  const padB = 34;

  const quotePrevClose = quote?.previousClose;
  const liveQuotePrice = hasPrice ? Number(quote!.price) : null;

  const syncedPoints = useMemo(() => {
    const pts = chart.points;
    if (!pts.length || liveQuotePrice === null || (chartRange !== "1d" && chartRange !== "5d")) {
      return pts;
    }
    const last = pts[pts.length - 1];
    if (Math.abs(last.close - liveQuotePrice) < 0.001) return pts;
    const next = [...pts];
    next[next.length - 1] = {
      ...last,
      close: +liveQuotePrice.toFixed(2),
      high: +Math.max(last.high, liveQuotePrice).toFixed(2),
      low: +Math.min(last.low, liveQuotePrice).toFixed(2),
    };
    return next;
  }, [chart.points, liveQuotePrice, chartRange]);

  const geometry = useMemo(() => {
    const pts = syncedPoints;
    if (pts.length < 2) return null;
    const closes = pts.map((p) => p.close);
    const prevClose = chartRange === "1d" && typeof quotePrevClose === "number" ? quotePrevClose : closes[0];
    const minP = Math.min(...closes, prevClose);
    const maxP = Math.max(...closes, prevClose);
    const padSpan = Math.max(0.1, (maxP - minP) * 0.16);
    const lo = minP - padSpan;
    const hi = maxP + padSpan;
    const span = Math.max(0.2, hi - lo);
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const maxVol = Math.max(...pts.map((p) => p.volume || 0), 1);

    const coords = pts.map((p, idx) => {
      const x = padL + (idx / (pts.length - 1)) * plotW;
      const y = padT + ((hi - p.close) / span) * plotH;
      const volH = p.volume > 0 ? Math.max(2, (p.volume / maxVol) * 26) : 0;
      return { x, y, volH, point: p };
    });

    const lineD = coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    const baselineY = padT + ((hi - prevClose) / span) * plotH;
    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(svgH - padB).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(svgH - padB).toFixed(1)} Z`;

    return { coords, lineD, areaD, baselineY, lo, hi, prevClose };
  }, [syncedPoints, quotePrevClose, chartRange]);

  const activeCoord =
    geometry && hoverIdx !== null && geometry.coords[hoverIdx]
      ? geometry.coords[hoverIdx]
      : geometry
      ? geometry.coords[geometry.coords.length - 1]
      : null;

  const regionSession = isUs ? marketSessions.US : marketSessions.IN;

  return (
    <div
      style={{
        background: HT.surface,
        border: `1px solid ${HT.borderActive}`,
        borderRadius: 6,
        overflow: "hidden",
        fontFamily: FONT_MONO,
        boxShadow: "0 20px 44px rgba(0, 0, 0, 0.45)",
      }}
    >
      {/* Top Bar: Instrument Selector + Canonical Status */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          padding: "10px 14px",
          background: HT.surfaceAlt,
          borderBottom: `1px solid ${HT.border}`,
        }}
      >
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {HERO_SYMBOLS.map((sym) => {
            const active = selectedSym === sym;
            return (
              <button
                key={sym}
                type="button"
                onClick={() => {
                  setSelectedSym(sym);
                  setHoverIdx(null);
                }}
                style={{
                  background: active ? HT.accent : "transparent",
                  color: active ? HT.textPrimary : HT.textDim,
                  border: `1px solid ${active ? HT.accentLight : HT.border}`,
                  borderRadius: 3,
                  padding: "4px 8px",
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {sym.replace(".NS", "")}
              </button>
            );
          })}
        </div>
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 700,
            color: quote?.dataStatus === "LIVE" ? HT.bull : quote?.dataStatus === "UNAVAILABLE" ? HT.bear : HT.amber,
            background: quote?.dataStatus === "LIVE" ? HT.bullMuted : HT.amberMuted,
            border: `1px solid ${quote?.dataStatus === "LIVE" ? HT.bullBorder : "rgba(245, 158, 11, 0.35)"}`,
            padding: "2px 7px",
            borderRadius: 3,
          }}
        >
          {statusLabel}
        </span>
      </div>

      {/* Price & Exchange Metadata Header */}
      <div
        style={{
          padding: "12px 14px 8px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 10, color: HT.textDim, marginBottom: 3 }}>
            {quote?.exchange || chart.exchange} · {quote?.currency || chart.currency} · {regionSession.session}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: tickFlash === "UP" ? HT.bull : tickFlash === "DOWN" ? HT.bear : HT.textPrimary,
                transition: "color 280ms ease",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {hasPrice
                ? `${curPrefix}${Number(quote!.price).toLocaleString(isUs ? "en-US" : "en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : "N/A"}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: pct === null ? HT.textDim : accent }}>
              {chg !== null && pct !== null
                ? `${chg >= 0 ? "+" : ""}${chg.toFixed(2)} (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%)`
                : "Quote unavailable"}
            </span>
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 9.5, color: HT.textDim }}>
          <div>PREV CLOSE: {typeof quote?.previousClose === "number" ? `${curPrefix}${quote.previousClose.toFixed(2)}` : "N/A"}</div>
          <div>
            SRC TIME:{" "}
            {quote?.marketTimeMs
              ? new Date(quote.marketTimeMs).toLocaleTimeString("en-IN", { hour12: false, timeZone: "Asia/Kolkata" }) + " IST"
              : "N/A"}
          </div>
        </div>
      </div>

      {/* Timeframe & Intraday Interval Bar */}
      <div
        style={{
          margin: "0 14px 6px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {HERO_RANGES.map((r) => (
            <button
              key={r.range}
              type="button"
              onClick={() => {
                setChartRange(r.range);
                setHoverIdx(null);
              }}
              style={{
                background: chartRange === r.range ? HT.accent : HT.bg,
                color: chartRange === r.range ? HT.textPrimary : HT.textDim,
                border: `1px solid ${chartRange === r.range ? HT.accentLight : HT.border}`,
                borderRadius: 3,
                padding: "2px 6px",
                fontSize: 9,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
        {(chartRange === "1d" || chartRange === "5d") && (
          <div style={{ display: "flex", gap: 3 }}>
            {[
              { label: "1m", val: "1m" },
              { label: "5m", val: "5m" },
              { label: "15m", val: "15m" },
              { label: "1h", val: "60m" },
            ].map((iv) => (
              <button
                key={iv.val}
                type="button"
                onClick={() => {
                  setIntradayInterval(iv.val);
                  setHoverIdx(null);
                }}
                style={{
                  background: intradayInterval === iv.val ? "#1E3A8A" : HT.bg,
                  color: intradayInterval === iv.val ? HT.textPrimary : HT.textDim,
                  border: `1px solid ${intradayInterval === iv.val ? HT.accentLight : HT.border}`,
                  borderRadius: 3,
                  padding: "2px 6px",
                  fontSize: 9,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {iv.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive OHLCV Hover Inspection Strip */}
      <div
        style={{
          margin: "0 14px 6px",
          padding: "5px 8px",
          background: HT.bg,
          border: `1px solid ${HT.border}`,
          borderRadius: 3,
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          fontSize: 9.5,
          color: HT.textNeutral,
        }}
      >
        <span>
          {activeCoord
            ? `${activeCoord.point.time} · O ${activeCoord.point.open.toFixed(2)} · H ${activeCoord.point.high.toFixed(2)} · L ${activeCoord.point.low.toFixed(2)} · C ${activeCoord.point.close.toFixed(2)}`
            : chart.loading
            ? `Fetching ${selectedSym} ${chartRange.toUpperCase()} OHLCV...`
            : "Historical OHLCV bars unavailable"}
        </span>
        <span style={{ color: HT.textDim }}>
          {chartRange.toUpperCase()} ({(chartRange === "1d" || chartRange === "5d" ? (intradayInterval === "60m" ? "1H" : intradayInterval.toUpperCase()) : "DAILY/WK")} OHLCV)
        </span>
      </div>

      {/* Main Interactive SVG Chart Canvas */}
      <div style={{ padding: "0 14px" }}>
        {chart.loading && !geometry ? (
          <div style={{ height: svgH, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: HT.textDim, background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
            Loading real OHLCV bars for {selectedSym}...
          </div>
        ) : !geometry ? (
          <div style={{ height: svgH, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: HT.bear, background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
            Historical OHLCV data unavailable for {selectedSym}.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              background: HT.bg,
              border: `1px solid ${HT.border}`,
              borderRadius: 4,
              cursor: "crosshair",
            }}
            onMouseLeave={() => setHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = ((e.clientX - rect.left) / rect.width) * svgW;
              const ratio = (relX - padL) / (svgW - padL - padR);
              const idx = Math.max(
                0,
                Math.min(geometry.coords.length - 1, Math.round(ratio * (geometry.coords.length - 1)))
              );
              setHoverIdx(idx);
            }}
          >
            <defs>
              <linearGradient id="heroCurveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((f) => (
              <line
                key={f}
                x1={padL}
                y1={padT + f * (svgH - padT - padB)}
                x2={svgW - padR}
                y2={padT + f * (svgH - padT - padB)}
                stroke="#101924"
                strokeWidth="1"
              />
            ))}

            <line
              x1={padL}
              y1={geometry.baselineY}
              x2={svgW - padR}
              y2={geometry.baselineY}
              stroke="#334155"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text
              x={svgW - padR - 10}
              y={Math.min(svgH - padB - 8, Math.max(15, geometry.baselineY - 5))}
              fill="#94A3B8"
              fontSize="8.5"
              textAnchor="end"
              fontFamily={FONT_MONO}
            >
              PREV CLOSE {geometry.prevClose.toFixed(1)}
            </text>

            {geometry.coords.map((c, idx) =>
              c.volH > 0 ? (
                <rect
                  key={`vol-${idx}`}
                  x={c.x - 2}
                  y={svgH - padB - c.volH}
                  width="4"
                  height={c.volH}
                  fill={c.point.close >= c.point.open ? "rgba(0, 217, 154, 0.28)" : "rgba(255, 66, 104, 0.28)"}
                />
              ) : null
            )}

            <path d={geometry.areaD} fill="url(#heroCurveFill)" />
            <path
              key={selectedSym}
              d={geometry.lineD}
              fill="none"
              stroke={accent}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="gl-chart-stroke"
            />

            {activeCoord && (
              <>
                <line
                  x1={activeCoord.x}
                  y1={padT}
                  x2={activeCoord.x}
                  y2={svgH - padB}
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx={activeCoord.x} cy={activeCoord.y} r="4" fill={accent} stroke={HT.bg} strokeWidth="1.5" />
              </>
            )}

            <text x={padL + 2} y={svgH - 10} fill="#64748B" fontSize="8.5" fontFamily={FONT_MONO}>
              {geometry.coords[0].point.time}
            </text>
            <text x={svgW / 2} y={svgH - 10} fill="#64748B" fontSize="8.5" textAnchor="middle" fontFamily={FONT_MONO}>
              {geometry.coords[Math.floor(geometry.coords.length / 2)].point.time}
            </text>
            <text x={svgW - padR - 2} y={svgH - 10} fill="#64748B" fontSize="8.5" textAnchor="end" fontFamily={FONT_MONO}>
              {geometry.coords[geometry.coords.length - 1].point.time}
            </text>
          </svg>
        )}
      </div>

      {/* Bottom Footer: Real Shared Breadth Bar + Action Link */}
      <div style={{ padding: "10px 14px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: HT.textDim, marginBottom: 4 }}>
            <span>TRACKED WATCHLIST BREADTH ({breadth.total} INSTRUMENTS)</span>
            <span>
              <strong style={{ color: HT.bull }}>{breadth.bulls} ADV</strong> · <strong style={{ color: HT.bear }}>{breadth.bears} DEC</strong>
            </span>
          </div>
          <div style={{ height: 4, background: HT.bearMuted, borderRadius: 2, overflow: "hidden", display: "flex" }}>
            <div style={{ width: `${breadth.bullPct}%`, background: HT.bull, transition: "width 240ms ease" }} />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${HT.border}`, paddingTop: 8, fontSize: 10 }}>
          <span style={{ color: HT.textDim }}>SHARED MARKET FEED</span>
          <button
            type="button"
            onClick={() => onOpenTerminal(selectedSym)}
            style={{
              background: "transparent",
              border: "none",
              color: HT.accentLight,
              fontFamily: FONT_MONO,
              fontSize: 10,
              fontWeight: 700,
              cursor: "pointer",
              padding: 0,
            }}
          >
            OPEN {selectedSym} IN TERMINAL →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. CAPABILITIES CUSTOM SVG DIAGRAMS (ALTERNATING EDITORIAL ROWS)
// ─────────────────────────────────────────────────────────────────────────────
function CapabilityQuantSvg() {
  const [horizon, setHorizon] = useState<"5M" | "15M" | "1H" | "1D">("15M");
  const weights: Record<"5M" | "15M" | "1H" | "1D", { ema: string; vw: string; rsi: string; atr: string }> = {
    "5M": { ema: "EMA 20/50", vw: "Intraday", rsi: "14-Bar", atr: "Range OB" },
    "15M": { ema: "EMA 20/50", vw: "Session", rsi: "14-Bar", atr: "Zone S/R" },
    "1H": { ema: "EMA 50/200", vw: "Anchor", rsi: "14-Bar", atr: "Swing OB" },
    "1D": { ema: "EMA 200", vw: "Daily Vol", rsi: "14-Bar", atr: "Macro S/R" },
  };
  const w = weights[horizon];

  return (
    <div style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, borderRadius: 6, padding: 14, fontFamily: FONT_MONO }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontSize: 10, color: HT.textNeutral, fontWeight: 700 }}>TECHNICAL &amp; ORDER-FLOW FACTOR MATRIX</span>
        <div style={{ display: "flex", gap: 4 }}>
          {(["5M", "15M", "1H", "1D"] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              style={{
                background: horizon === h ? HT.accent : HT.bg,
                color: horizon === h ? HT.textPrimary : HT.textDim,
                border: `1px solid ${horizon === h ? HT.accentLight : HT.border}`,
                borderRadius: 3,
                padding: "2px 7px",
                fontSize: 9.5,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 440 185" style={{ width: "100%", height: "auto", display: "block", background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
        {[38, 82, 126].map((y) => (
          <line key={y} x1="14" y1={y} x2="426" y2={y} stroke="#0F1822" strokeWidth="1" strokeDasharray="3 4" />
        ))}
        {/* Candlestick + OB zone structural illustration (explicitly labeled schematic) */}
        <rect x="26" y="112" width="185" height="28" fill="rgba(0, 217, 154, 0.1)" stroke="rgba(0, 217, 154, 0.45)" strokeWidth="1" strokeDasharray="3 2" />
        <path d="M 28 108 C 85 102, 125 82, 185 74 C 245 66, 295 44, 405 32" fill="none" stroke="#00D99A" strokeWidth="2" />
        <path d="M 28 120 C 95 114, 155 96, 235 84 C 305 74, 355 64, 405 54" fill="none" stroke="#60A5FA" strokeWidth="1.4" strokeDasharray="4 3" />
        <circle cx="185" cy="74" r="3.5" fill="#00D99A" />
        <circle cx="405" cy="32" r="4" fill="#00D99A" stroke="#05080D" strokeWidth="1.5" />

        <text x="28" y="24" fill="#64748B" fontSize="8.5" fontFamily={FONT_MONO}>OHLCV + VWAP / EMA SCHEMATIC ({horizon} HORIZON)</text>
        <text x="28" y="154" fill="#00D99A" fontSize="8" fontFamily={FONT_MONO}>ORDER-BLOCK SUPPORT ZONE (ATR MODEL)</text>
        <text x="412" y="172" fill="#64748B" fontSize="8" textAnchor="end" fontFamily={FONT_MONO}>ILLUSTRATIVE STRUCTURE · NOT LIVE TRADE TAPE</text>
      </svg>

      <div className="gl-preserve-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginTop: 10 }}>
        {[
          { k: "EMA SLOPE", v: w.ema, c: HT.bull },
          { k: "VWAP ALIGN", v: w.vw, c: HT.accentLight },
          { k: "RSI (14)", v: w.rsi, c: HT.amber },
          { k: "VOL / ATR", v: w.atr, c: HT.textPrimary },
        ].map((m) => (
          <div key={m.k} style={{ background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 3, padding: "6px 8px" }}>
            <div style={{ fontSize: 8.5, color: HT.textDim }}>{m.k}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: m.c, marginTop: 2 }}>{m.v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CapabilityPortfolioSvg({ fxInfo }: { fxInfo: FxRateInfo }) {
  const fxText = fxInfo.rate !== null ? `₹${fxInfo.rate.toFixed(2)}/USD` : "FX Unavailable";
  return (
    <div style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, borderRadius: 6, padding: 14, fontFamily: FONT_MONO }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontSize: 10, color: HT.textNeutral, fontWeight: 700 }}>CROSS-CURRENCY LEDGER &amp; MARGIN GATE</span>
        <span style={{ fontSize: 9, color: fxInfo.rate !== null ? HT.amber : HT.bear, border: `1px solid ${HT.border}`, padding: "2px 6px", borderRadius: 3 }}>
          {fxText} · {formatSourceStatusLabel(fxInfo.status, fxInfo.source)}
        </span>
      </div>

      <svg viewBox="0 0 440 190" style={{ width: "100%", height: "auto", display: "block", background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
        {/* Left column: INR & USD positions */}
        <rect x="18" y="24" width="128" height="58" rx="3" fill="#0A1018" stroke="#253848" />
        <text x="28" y="42" fill="#60A5FA" fontSize="8.5" fontWeight="700" fontFamily={FONT_MONO}>INDIAN EQUITIES</text>
        <text x="28" y="58" fill="#E5EDF4" fontSize="10" fontWeight="700" fontFamily={FONT_MONO}>NSE / BSE · INR</text>
        <text x="28" y="72" fill="#64748B" fontSize="8" fontFamily={FONT_MONO}>Direct INR Margin</text>

        <rect x="18" y="106" width="128" height="58" rx="3" fill="#0A1018" stroke="#253848" />
        <text x="28" y="124" fill="#00D99A" fontSize="8.5" fontWeight="700" fontFamily={FONT_MONO}>US EQUITIES</text>
        <text x="28" y="140" fill="#E5EDF4" fontSize="10" fontWeight="700" fontFamily={FONT_MONO}>NASDAQ · USD</text>
        <text x="28" y="154" fill="#F59E0B" fontSize="8" fontFamily={FONT_MONO}>Requires Live FX Check</text>

        {/* Flow connectors */}
        <path d="M 146 53 C 185 53, 185 95, 224 95" fill="none" stroke="#60A5FA" strokeWidth="1.6" />
        <path d="M 146 135 C 185 135, 185 95, 224 95" fill="none" stroke="#00D99A" strokeWidth="1.6" />

        {/* Center FX Gate */}
        <rect x="224" y="64" width="96" height="62" rx="3" fill="#0E1726" stroke="#2563EB" />
        <text x="272" y="83" fill="#60A5FA" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>FX SAFETY GATE</text>
        <text x="272" y="100" fill="#E5EDF4" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>{fxText}</text>
        <text x="272" y="115" fill="#94A3B8" fontSize="7.5" textAnchor="middle" fontFamily={FONT_MONO}>Rejects if Stale/Null</text>

        <path d="M 320 95 L 348 95" fill="none" stroke="#00D99A" strokeWidth="1.6" />

        {/* Right Wallet & Risk */}
        <rect x="348" y="42" width="76" height="106" rx="3" fill="#0A1018" stroke="#00D99A" strokeOpacity="0.45" />
        <text x="386" y="66" fill="#00D99A" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>PAPER LEDGER</text>
        <text x="386" y="88" fill="#E5EDF4" fontSize="8.5" textAnchor="middle" fontFamily={FONT_MONO}>INR CASH</text>
        <text x="386" y="106" fill="#A7B5C2" fontSize="8" textAnchor="middle" fontFamily={FONT_MONO}>NO DOUBLE CONV.</text>
        <text x="386" y="128" fill="#64748B" fontSize="7.5" textAnchor="middle" fontFamily={FONT_MONO}>LOCAL STATE</text>
      </svg>
    </div>
  );
}

function CapabilityInfraSvg({ feedHealth }: { feedHealth: BrokerFeedHealthClient }) {
  return (
    <div style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, borderRadius: 6, padding: 14, fontFamily: FONT_MONO }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontSize: 10, color: HT.textNeutral, fontWeight: 700 }}>SHARED MARKET TRANSPORT &amp; WORKSPACE STACK</span>
        <span style={{ fontSize: 9, color: feedHealth.authenticated ? HT.bull : HT.textNeutral, border: `1px solid ${HT.border}`, padding: "2px 6px", borderRadius: 3 }}>
          {feedHealth.authenticated ? feedHealth.provider.toUpperCase() : "SNAPSHOT FEED"}
        </span>
      </div>

      <svg viewBox="0 0 440 190" style={{ width: "100%", height: "auto", display: "block", background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
        {/* Layer 1: Sources */}
        <rect x="18" y="18" width="404" height="38" rx="3" fill="#0A1018" stroke="#1E3044" />
        <text x="30" y="34" fill="#60A5FA" fontSize="8.5" fontWeight="700" fontFamily={FONT_MONO}>LAYER 1 · MARKET FEEDS</text>
        <text x="30" y="48" fill="#A7B5C2" fontSize="8.5" fontFamily={FONT_MONO}>Exchange OHLCV &amp; Quotes · Optional Broker WebSocket Adapters</text>

        <line x1="220" y1="56" x2="220" y2="72" stroke="#2563EB" strokeWidth="1.5" />

        {/* Layer 2: Shared Stream */}
        <rect x="18" y="72" width="404" height="42" rx="3" fill="#0B1320" stroke="#2563EB" />
        <text x="30" y="89" fill="#E5EDF4" fontSize="8.5" fontWeight="700" fontFamily={FONT_MONO}>LAYER 2 · UNIFIED CLIENT SUBSCRIPTION (useSharedMarketFeed)</text>
        <text x="30" y="104" fill="#94A3B8" fontSize="8.5" fontFamily={FONT_MONO}>Single SSE Snapshot Channel + Provenance Labels + Session Market-Hours Classifier</text>

        <line x1="110" y1="114" x2="110" y2="132" stroke="#00D99A" strokeWidth="1.5" />
        <line x1="220" y1="114" x2="220" y2="132" stroke="#00D99A" strokeWidth="1.5" />
        <line x1="330" y1="114" x2="330" y2="132" stroke="#00D99A" strokeWidth="1.5" />

        {/* Layer 3: Workspaces */}
        <rect x="18" y="132" width="128" height="40" rx="3" fill="#0A1018" stroke="#253848" />
        <text x="82" y="150" fill="#E5EDF4" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>STANDARD &amp; F1</text>
        <text x="82" y="164" fill="#64748B" fontSize="7.5" textAnchor="middle" fontFamily={FONT_MONO}>Charts &amp; Sim Depth</text>

        <rect x="156" y="132" width="128" height="40" rx="3" fill="#0A1018" stroke="#00D99A" strokeOpacity="0.5" />
        <text x="220" y="150" fill="#00D99A" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>F2 – F5 ANALYTICS</text>
        <text x="220" y="164" fill="#64748B" fontSize="7.5" textAnchor="middle" fontFamily={FONT_MONO}>X-Ray · Flows · Screener</text>

        <rect x="294" y="132" width="128" height="40" rx="3" fill="#0A1018" stroke="#253848" />
        <text x="358" y="150" fill="#E5EDF4" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>PORTFOLIO &amp; F6</text>
        <text x="358" y="164" fill="#64748B" fontSize="7.5" textAnchor="middle" fontFamily={FONT_MONO}>Ledger &amp; AI Doctor</text>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. PRODUCT WORKSPACE SHOWCASE ITEMS (ALL 8 REAL MODULES)
// ─────────────────────────────────────────────────────────────────────────────
type ShowcaseId =
  | "STANDARD"
  | "PRO_F1"
  | "L2_DEPTH"
  | "MONEY_FLOW"
  | "FO_XRAY"
  | "OPTIONS_OI"
  | "RADAR"
  | "PORTFOLIO";

interface ShowcaseSpec {
  id: ShowcaseId;
  code: string;
  name: string;
  dataTag: string;
  tagColor: string;
  summary: string;
  capabilities: string[];
  actionLabel: string;
}

const WORKSPACE_SHOWCASE: ShowcaseSpec[] = [
  {
    id: "STANDARD",
    code: "STD",
    name: "Standard Terminal",
    dataTag: "REAL OHLCV + PAPER TICKET",
    tagColor: HT.bull,
    summary: "Clean multi-asset execution view with Watchlist, InteractiveStockChart indicators, currency-aware INR/USD margin previews, and paper order simulation.",
    capabilities: [
      "1D, 5D, 1M, 6M, and 1Y historical OHLCV candles",
      "EMA, VWAP, Bollinger Bands, Supertrend, RSI & MACD",
      "Paper buy/sell ticket gated by INR wallet balance & FX",
    ],
    actionLabel: "Open Standard Terminal",
  },
  {
    id: "PRO_F1",
    code: "F1",
    name: "Pro Terminal",
    dataTag: "SHARED FEED + PROVENANCE",
    tagColor: HT.accentLight,
    summary: "Institutional multi-pane terminal uniting watchlist search, CMD shortcut bar, Broker Connection Diagnostics, and an 8-field Data Provenance strip.",
    capabilities: [
      "Keyboard CMD bar for symbol routing & F1–F6 switching",
      "Full 8-field timestamp, exchange, and calculation provenance",
      "Unified watchlist + VWAP/TWAP/Iceberg paper algo ticket",
    ],
    actionLabel: "Open Pro Terminal (F1)",
  },
  {
    id: "L2_DEPTH",
    code: "F1·L2",
    name: "L2 Depth",
    dataTag: "BROKER WS REQUIRED",
    tagColor: HT.amber,
    summary: "Level-1 quote spread monitor and Level-2 order-book interface that enforces genuine broker feed availability without fabricated depth queues.",
    capabilities: [
      "Displays verified Level-1 LTP, previous close, and volume when available",
      "Renders UNAVAILABLE when Angel One / Upstox L2 WebSocket is unauthenticated",
      "Integrated paper algo routing gated by real FX & cash checks",
    ],
    actionLabel: "Open L2 Depth View (F1)",
  },
  {
    id: "MONEY_FLOW",
    code: "F2",
    name: "Money Flow",
    dataTag: "EXCHANGE CASH TURNOVER",
    tagColor: HT.bull,
    summary: "Sector-to-stock Sankey turnover visualizer aggregating real underlying cash-market traded turnover (LTP × Volume) and day % direction across NSE sectors.",
    capabilities: [
      "Interactive sector turnover inflow/outflow curve inspection",
      "Computed dynamically from real underlying quotes & traded volume",
      "Direct symbol click-through to inspect quotes in Terminal",
    ],
    actionLabel: "Open Money Flow (F2)",
  },
  {
    id: "FO_XRAY",
    code: "F3",
    name: "F&O X-Ray",
    dataTag: "REAL OHLCV · OI UNAVAILABLE",
    tagColor: HT.bull,
    summary: "Institutional branching flow network combining real NSE cash OHLCV across 5M/15M/1H/1D timeframes with model S1/S2/R1/R2 order-block cards.",
    capabilities: [
      "6-layer data disclosure separating real quotes, models, and N/A OI",
      "Synchronized LTP & day % matching F1 and Watchlist",
      "Interactive card drill-down & paper OB limit simulation",
    ],
    actionLabel: "Open F&O X-Ray (F3)",
  },
  {
    id: "OPTIONS_OI",
    code: "F4",
    name: "Options / OI",
    dataTag: "DERIVATIVES FEED UNAVAILABLE",
    tagColor: HT.amber,
    summary: "Live underlying spot index/equity tracking alongside honest derivatives chain status—never substituting synthetic OI, IV, or Greeks.",
    capabilities: [
      "Tracks genuine underlying spot prices across NSE benchmarks",
      "Discloses UNAVAILABLE status until broker derivatives feed connects",
      "Direct transition to cash OHLCV & paper execution tools",
    ],
    actionLabel: "Open Options / OI (F4)",
  },
  {
    id: "RADAR",
    code: "F5",
    name: "Radar",
    dataTag: "REAL OHLCV SCREENER",
    tagColor: HT.bull,
    summary: "Multi-factor price momentum, volatility range, and liquidity velocity screener computed from live cash-market quotes and historical OHLCV bars.",
    capabilities: [
      "Filter instruments by live session price velocity and range",
      "Zero static hardcoded datasets; marks unavailable OI as N/A",
      "One-click inspect jump into F3 Order-Flow X-Ray",
    ],
    actionLabel: "Open Radar (F5)",
  },
  {
    id: "PORTFOLIO",
    code: "PORT",
    name: "Portfolio",
    dataTag: "REAL MARK-TO-MARKET · PAPER LEDGER",
    tagColor: HT.bull,
    summary: "Consolidated Indian & US equity holdings valued against live shared quotes, safe USD/INR conversion, P&L Calendar, and AI Portfolio Doctor.",
    capabilities: [
      "Prevents double FX conversion on US equity holdings",
      "Blocks simulated US paper buys when INR=X is stale or missing",
      "Order book ledger, cash wallet, and portfolio risk summary",
    ],
    actionLabel: "Open Portfolio & AI",
  },
];

function ShowcaseVisualPreview({ active, prices }: { active: ShowcaseSpec; prices: SharedQuoteEntry[] }) {
  const rel = prices.find((p) => p.sym === "RELIANCE.NS");
  const relLtp = typeof rel?.price === "number" ? `₹${rel.price.toFixed(2)}` : "N/A";
  const nvda = prices.find((p) => p.sym === "NVDA");
  const nvdaLtp = typeof nvda?.price === "number" ? `$${nvda.price.toFixed(2)}` : "N/A";

  return (
    <div style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, borderRadius: 6, padding: 14, fontFamily: FONT_MONO, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${HT.border}`, paddingBottom: 8, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ background: HT.accentMuted, color: HT.accentLight, border: `1px solid rgba(96,165,250,0.35)`, padding: "2px 7px", borderRadius: 3, fontSize: 10, fontWeight: 700 }}>
            {active.code}
          </span>
          <strong style={{ fontSize: 13, color: HT.textPrimary }}>{active.name} Interface</strong>
        </div>
        <span style={{ fontSize: 9, fontWeight: 700, color: active.tagColor, border: `1px solid ${active.tagColor}`, padding: "2px 6px", borderRadius: 3 }}>
          {active.dataTag}
        </span>
      </div>

      {/* Crisp Recreated Wireframe Preview per Module */}
      {active.id === "FO_XRAY" ? (
        <svg viewBox="0 0 460 155" style={{ width: "100%", height: "auto", background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4 }}>
          <rect x="14" y="54" width="76" height="46" rx="3" fill="#0A1018" stroke="#253848" />
          <text x="52" y="74" fill="#E5EDF4" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily={FONT_MONO}>CASH FLOW</text>
          <text x="52" y="88" fill="#F59E0B" fontSize="7" textAnchor="middle" fontFamily={FONT_MONO}>OI: N/A</text>
          <path d="M 90 77 C 130 77, 130 38, 175 38" fill="none" stroke="#00D99A" strokeWidth="2" />
          <path d="M 90 77 C 130 77, 130 116, 175 116" fill="none" stroke="#FF4268" strokeWidth="2" />
          <rect x="175" y="18" width="120" height="40" rx="3" fill="#0A1018" stroke="#00D99A" strokeOpacity="0.5" />
          <text x="185" y="34" fill="#00D99A" fontSize="8" fontWeight="700" fontFamily={FONT_MONO}>BULLISH FLOW (PX)</text>
          <text x="185" y="48" fill="#A7B5C2" fontSize="7.5" fontFamily={FONT_MONO}>HDFCBANK · OB SUPPORT</text>
          <rect x="175" y="96" width="120" height="40" rx="3" fill="#0A1018" stroke="#FF4268" strokeOpacity="0.5" />
          <text x="185" y="112" fill="#FF4268" fontSize="8" fontWeight="700" fontFamily={FONT_MONO}>BEARISH FLOW (PX)</text>
          <text x="185" y="126" fill="#A7B5C2" fontSize="7.5" fontFamily={FONT_MONO}>RELIANCE {relLtp}</text>
          <rect x="315" y="18" width="130" height="118" rx="3" fill="#0A1018" stroke="#253848" />
          <text x="325" y="36" fill="#E5EDF4" fontSize="8" fontWeight="700" fontFamily={FONT_MONO}>SIGNAL CARDS</text>
          <text x="325" y="54" fill="#00D99A" fontSize="7.5" fontFamily={FONT_MONO}>REAL: OHLCV + LTP</text>
          <text x="325" y="72" fill="#F59E0B" fontSize="7.5" fontFamily={FONT_MONO}>MODEL: STR / S1 / R1</text>
          <text x="325" y="90" fill="#FF4268" fontSize="7.5" fontFamily={FONT_MONO}>N/A: F&amp;O OPEN INT</text>
          <text x="325" y="116" fill="#64748B" fontSize="7" fontFamily={FONT_MONO}>5M · 15M · 1H · 1D</text>
        </svg>
      ) : active.id === "L2_DEPTH" ? (
        <div style={{ background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: 14, fontSize: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ color: HT.amber, fontWeight: 700 }}>L2 ORDER BOOK UNAVAILABLE</span>
            <span style={{ color: HT.textDim }}>L1 REF: RELIANCE {relLtp}</span>
          </div>
          <div style={{ color: HT.textNeutral, fontFamily: FONT_BODY, fontSize: 12, lineHeight: 1.55 }}>
            No synthetic bid/offer rows are fabricated. Connect authenticated Angel One SmartAPI WS 2.0 or Upstox Market Data Feed V3 credentials in server config to stream exchange depth.
          </div>
        </div>
      ) : active.id === "PORTFOLIO" ? (
        <div className="gl-preserve-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: 12, fontSize: 10 }}>
          <div style={{ borderRight: `1px solid ${HT.border}`, paddingRight: 8 }}>
            <div style={{ color: HT.textDim, fontSize: 8.5 }}>INDIAN HOLDING</div>
            <div style={{ color: HT.textPrimary, fontWeight: 700, marginTop: 3 }}>RELIANCE.NS</div>
            <div style={{ color: HT.bull, marginTop: 2 }}>{relLtp}</div>
          </div>
          <div style={{ borderRight: `1px solid ${HT.border}`, paddingRight: 8 }}>
            <div style={{ color: HT.textDim, fontSize: 8.5 }}>US HOLDING (USD)</div>
            <div style={{ color: HT.textPrimary, fontWeight: 700, marginTop: 3 }}>NVDA (NASDAQ)</div>
            <div style={{ color: HT.accentLight, marginTop: 2 }}>{nvdaLtp}</div>
          </div>
          <div>
            <div style={{ color: HT.textDim, fontSize: 8.5 }}>EXECUTION LEDGER</div>
            <div style={{ color: HT.amber, fontWeight: 700, marginTop: 3 }}>PAPER / LOCAL</div>
            <div style={{ color: HT.textDim, marginTop: 2 }}>INR Margin Gated</div>
          </div>
        </div>
      ) : (
        <div className="gl-preserve-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 8, background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: 10, fontSize: 10 }}>
          <div style={{ borderRight: `1px solid ${HT.border}`, paddingRight: 8 }}>
            <div style={{ color: HT.textDim, fontSize: 8.5, marginBottom: 4 }}>MODULE TELEMETRY</div>
            <div style={{ color: HT.textPrimary, fontWeight: 700 }}>{active.name.toUpperCase()}</div>
            <div style={{ color: active.tagColor, fontSize: 9, marginTop: 4 }}>{active.dataTag}</div>
            <div style={{ color: HT.textDim, fontSize: 8.5, marginTop: 8 }}>REF QUOTE: {relLtp}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 5 }}>
            {active.capabilities.map((cap, idx) => (
              <div key={idx} style={{ background: HT.surfaceAlt, border: `1px solid ${HT.border}`, borderRadius: 3, padding: "5px 8px", color: HT.textNeutral, fontSize: 9.5 }}>
                {cap}
              </div>
            ))}
          </div>
        </div>
      )}

      <p style={{ margin: 0, fontSize: 13, fontFamily: FONT_BODY, color: HT.textNeutral, lineHeight: 1.6 }}>
        {active.summary}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN INSTITUTIONAL HOMEPAGE
// ─────────────────────────────────────────────────────────────────────────────
const LEGAL_DISCLOSURES = [
  {
    title: "Terms of Simulation & Execution",
    summary: "Local prototype and paper-order execution disclosure.",
    details: [
      "Grandline Capital is running locally for research, quantitative analysis, and paper-trading workflow simulation.",
      "Order execution tickets (CNC, Algo VWAP/TWAP/Iceberg, Order-Block Limit) record positions locally in browser memory and do not send orders to NSE, BSE, NYSE, or NASDAQ.",
      "No real brokerage routing, custody, or clearing occurs in this local workspace.",
    ],
  },
  {
    title: "Data Sources & Limitations",
    summary: "Quote provenance, FX rates, and simulated module boundaries.",
    details: [
      "Equity quotes and historical OHLCV bars reflect delayed or last-traded closing data depending on exchange session hours.",
        "Angel One SmartAPI and Upstox integrations require valid server-side authentication credentials; unauthenticated environments keep broker WebSocket streaming, L2 order-book depth, and F&O option chains inactive (UNAVAILABLE).",
        "Paper execution workflows simulate fills locally without routing real capital; F2 Cash Turnover Flow and F5 Momentum Screener compute analytics directly from underlying exchange quotes and historical OHLCV.",
    ],
  },
  {
    title: "Regulatory & Derivatives Risk Notice",
    summary: "SEBI derivatives risk disclosure and registration transparency.",
    details: [
      "9 out of 10 individual traders in equity Futures and Options Segment incurred net losses according to a SEBI study. On average, loss-makers registered net trading losses close to ₹50,000 plus transaction costs.",
      "Grandline Capital does NOT claim active SEBI broker registration, CDSL Depository Participant membership, or direct exchange co-location in this prototype.",
      "Investments in securities markets are subject to market risks; read all relevant regulatory documents before committing real capital on licensed platforms.",
    ],
  },
  {
    title: "Privacy & Local Storage Policy",
    summary: "Session handling and credential protection.",
    details: [
      "Watchlists, paper wallet balances, and order history remain inside your local browser session.",
      "Server-side API keys or broker secrets read from .env.local are never serialized or transmitted to client-side browser JavaScript.",
    ],
  },
];

const PIPELINE_STEPS = [
  {
    id: 0,
    num: "01",
    title: "Market Data",
    tag: "INGESTION & PROVENANCE",
    color: HT.accentLight,
    input: "Delayed market quotes + multi-horizon OHLCV + exchange session checks.",
    output: "Normalized quotes tagged with Exchange, Currency, Timestamp, and Status (DELAYED / LAST TRADED / UNAVAILABLE).",
  },
  {
    id: 1,
    num: "02",
    title: "Analysis",
    tag: "TECHNICAL & FLOW MODELS",
    color: HT.bull,
    input: "Verified historical OHLCV bars (5M, 15M, 1H, 1D, 1M, 1Y).",
    output: "EMA, VWAP, Bollinger Bands, RSI, MACD, Order-Block S/R estimates, and F3 price-flow classification.",
  },
  {
    id: 2,
    num: "03",
    title: "Risk Assessment",
    tag: "MARGIN & FX VALIDATION",
    color: HT.amber,
    input: "INR cash wallet balance, native order notional, and live INR=X FX rate.",
    output: "Rejects US simulated orders if USD/INR FX is unavailable/stale or INR margin is insufficient.",
  },
  {
    id: 3,
    num: "04",
    title: "Decision Support",
    tag: "PAPER LEDGER & REVIEW",
    color: HT.textPrimary,
    input: "Structured signals, chart levels, and multi-currency paper positions.",
    output: "Deterministic local paper ledger logging, P&L Calendar metrics, and AI portfolio diagnostics (non-automated).",
  },
] as const;

const HOME_NEWS_CATEGORIES: ("ALL" | NewsCategory)[] = [
  "ALL",
  "India Markets",
  "US Markets",
  "Corporate Announcements",
  "Earnings",
  "IPO",
  "Mergers & Acquisitions",
  "Economy and Macroeconomics",
  "Global Markets",
];

export function InstitutionalHome({
  isLoggedIn,
  prices,
  news = [],
  fxInfo,
  feedHealth,
  marketSessions,
  onOpenExplore,
  onOpenTerminal,
  onOpenStandardTerminal,
  onOpenProWorkspace,
  onOpenPortfolio,
  onOpenMutualFunds,
  onOpenFnO,
  onOpenAIAdvisor,
}: InstitutionalHomeProps) {
  const [selectedShowcase, setSelectedShowcase] = useState<ShowcaseId>("FO_XRAY");
  const [activePipelineStep, setActivePipelineStep] = useState<number>(0);
  const [selectedNewsCategory, setSelectedNewsCategory] = useState<"ALL" | NewsCategory>("ALL");
  const [legalDoc, setLegalDoc] = useState<{ title: string; summary: string; details: string[] } | null>(null);

  const filteredNews = useMemo(() => {
    if (selectedNewsCategory === "ALL") return news.slice(0, 12);
    return news
      .filter((item) => {
        if (item.category === selectedNewsCategory) return true;
        if (selectedNewsCategory === "India Markets" && item.region === "INDIA") return true;
        if (selectedNewsCategory === "US Markets" && item.region === "US") return true;
        if (selectedNewsCategory === "Global Markets" && item.region === "GLOBAL") return true;
        return false;
      })
      .slice(0, 12);
  }, [news, selectedNewsCategory]);

  const fmtTimestamp = (ms: number | null | undefined) =>
    ms
      ? new Date(ms).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }) + " IST"
      : "Unavailable";

  const pulseItems = useMemo(() => {
    const targets = [
      { sym: "NIFTY 50", label: "NIFTY 50", fallbackExch: "NSE", fallbackCur: "INR" },
      { sym: "SENSEX", label: "SENSEX", fallbackExch: "BSE", fallbackCur: "INR" },
      { sym: "RELIANCE.NS", label: "RELIANCE", fallbackExch: "NSE", fallbackCur: "INR" },
      { sym: "HDFCBANK.NS", label: "HDFC BANK", fallbackExch: "NSE", fallbackCur: "INR" },
      { sym: "TCS.NS", label: "TCS", fallbackExch: "NSE", fallbackCur: "INR" },
      { sym: "NVDA", label: "NVIDIA (NASDAQ)", fallbackExch: "NASDAQ", fallbackCur: "USD" },
    ];
    return targets.map((t) => {
      const q = prices.find((p) => p.sym === t.sym);
      const hasPrice = typeof q?.price === "number" && Number.isFinite(q.price);
      const exchange = q?.exchange || t.fallbackExch;
      const currency = q?.currency || t.fallbackCur;
      const status = q?.dataStatus || "UNAVAILABLE";
      return {
        ...t,
        q,
        hasPrice,
        exchange,
        currency,
        status,
        statusLabel: formatSourceStatusLabel(status, q?.provider || "Exchange Feed"),
      };
    });
  }, [prices]);

  const activeShowcaseSpec = useMemo(
    () => WORKSPACE_SHOWCASE.find((w) => w.id === selectedShowcase) || WORKSPACE_SHOWCASE[0],
    [selectedShowcase]
  );

  function launchShowcaseWorkspace(id: ShowcaseId) {
    if (id === "STANDARD") onOpenStandardTerminal();
    else if (id === "PRO_F1" || id === "L2_DEPTH") onOpenProWorkspace("L2_DESK");
    else if (id === "MONEY_FLOW") onOpenProWorkspace("MONEY_FLOW");
    else if (id === "FO_XRAY") onOpenProWorkspace("FO_XRAY");
    else if (id === "OPTIONS_OI") onOpenProWorkspace("OI_OPTIONS");
    else if (id === "RADAR") onOpenProWorkspace("FO_RADAR");
    else if (id === "PORTFOLIO") onOpenPortfolio();
  }

  return (
    <div style={{ background: HT.bg, color: HT.textPrimary, fontFamily: FONT_BODY }}>
      {/* ─── SECTION 1 & 2: SPLIT-LAYOUT INSTITUTIONAL HERO ─── */}
      <section
        aria-label="Grandline Capital Institutional Hero"
        style={{
          borderBottom: `1px solid ${HT.border}`,
          background: `linear-gradient(180deg, #05080D 0%, #070C14 100%)`,
          padding: "48px 4% 56px",
        }}
      >
        <div className="gl-home-split" style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div className="gl-hero-seq" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontFamily: FONT_MONO }}>
                <span
                  style={{
                    background: HT.accentMuted,
                    border: `1px solid rgba(96, 165, 250, 0.35)`,
                    color: HT.accentLight,
                    padding: "3px 8px",
                    borderRadius: 3,
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                  }}
                >
                  MULTI-ASSET DECISION TERMINAL
                </span>
              <span
                style={{
                  background: HT.surface,
                  border: `1px solid ${HT.border}`,
                  color: marketSessions.IN.isTradingOpen || marketSessions.US.isTradingOpen ? HT.bull : HT.amber,
                  padding: "3px 8px",
                  borderRadius: 3,
                  fontSize: 10,
                  fontWeight: 600,
                }}
              >
                IN {marketSessions.IN.session} · US {marketSessions.US.session}
              </span>
            </div>

            <h1
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: "clamp(32px, 4.1vw, 54px)",
                fontWeight: 800,
                lineHeight: 1.07,
                letterSpacing: "-0.03em",
                color: HT.textPrimary,
                margin: 0,
              }}
            >
              Institutional Market Intelligence &amp; Decision Architecture
            </h1>

            <p
              style={{
                fontSize: 15.5,
                lineHeight: 1.65,
                color: HT.textNeutral,
                margin: 0,
                maxWidth: 540,
              }}
            >
              Analyze Indian (NSE/BSE) and US (NYSE/NASDAQ) equities in one precision terminal—combining real historical OHLCV charting, branching order-flow diagnostics, FX-aware portfolio analytics, and paper execution workflows.
            </p>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", paddingTop: 4 }}>
              <button
                type="button"
                onClick={() => onOpenProWorkspace("L2_DESK")}
                style={{
                  background: HT.accent,
                  color: HT.textPrimary,
                  border: `1px solid ${HT.accentLight}`,
                  borderRadius: 4,
                  padding: "11px 22px",
                  fontSize: 13.5,
                  fontWeight: 700,
                  fontFamily: FONT_MONO,
                  cursor: "pointer",
                  letterSpacing: "0.02em",
                }}
              >
                {isLoggedIn ? "Explore Platform →" : "Explore Platform (Demo) →"}
              </button>
              <button
                type="button"
                onClick={onOpenExplore}
                style={{
                  background: HT.surface,
                  color: HT.textPrimary,
                  border: `1px solid ${HT.borderActive}`,
                  borderRadius: 4,
                  padding: "11px 20px",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Explore Markets
              </button>
              <button
                type="button"
                onClick={() => onOpenProWorkspace("FO_XRAY")}
                style={{
                  background: "transparent",
                  color: HT.bull,
                  border: `1px solid ${HT.bullBorder}`,
                  borderRadius: 4,
                  padding: "11px 14px",
                  fontSize: 11.5,
                  fontWeight: 700,
                  fontFamily: FONT_MONO,
                  cursor: "pointer",
                }}
              >
                F3 Order-Flow X-Ray
              </button>
            </div>

            <div
              className="gl-preserve-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 8,
                marginTop: 6,
                paddingTop: 14,
                borderTop: `1px solid ${HT.border}`,
                fontFamily: FONT_MONO,
              }}
            >
              {[
                { k: "EXCHANGES TRACKED", v: "NSE · BSE · NASDAQ · NYSE" },
                { k: "WORKSPACE ARCHITECTURE", v: "Standard + F1–F6 Suite" },
                { k: "CHART TIMEFRAMES", v: "5M · 15M · 1H · 1D OHLCV" },
                { k: "DATA PROVENANCE", v: "Exchange-Derived +FX Gated" },
              ].map((spec) => (
                <div key={spec.k} style={{ background: HT.surfaceAlt, border: `1px solid ${HT.border}`, borderRadius: 4, padding: "8px 10px" }}>
                  <div style={{ fontSize: 9, color: HT.textDim, letterSpacing: "0.05em" }}>{spec.k}</div>
                  <div style={{ fontSize: 11, color: HT.textPrimary, fontWeight: 600, marginTop: 2 }}>{spec.v}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <HeroInteractiveMarketCanvas
              prices={prices}
              marketSessions={marketSessions}
              onOpenTerminal={(sym) => onOpenTerminal(sym)}
            />
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: MARKET PULSE (3×2 SYMMETRIC GRID ON DESKTOP) ─── */}
      <section
        id="market-pulse"
        aria-label="Market Pulse Live Overview"
        style={{
          padding: "56px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.bg,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.accentLight, letterSpacing: "0.08em", marginBottom: 6 }}>
                SHARED MARKET DATA ENGINE
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 800, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Market Pulse &amp; Session Provenance
              </h2>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontFamily: FONT_MONO, fontSize: 10 }}>
              <span style={{ background: HT.surface, border: `1px solid ${HT.border}`, padding: "5px 9px", borderRadius: 4, color: HT.textNeutral }}>
                USD/INR:{" "}
                <strong style={{ color: HT.textPrimary }}>
                  {fxInfo.rate !== null ? `₹${fxInfo.rate.toFixed(2)}` : "N/A"}
                </strong>{" "}
                ({formatSourceStatusLabel(fxInfo.status, fxInfo.source)})
              </span>
              <span style={{ background: HT.surface, border: `1px solid ${HT.border}`, padding: "5px 9px", borderRadius: 4, color: HT.textDim }}>
                Click any instrument to inspect in Terminal
              </span>
            </div>
          </div>

          <div className="gl-pulse-grid">
            {pulseItems.map((item) => {
              const q = item.q;
              const isUs = item.currency === "USD";
              const chg = typeof q?.change === "number" ? q.change : null;
              const pct = typeof q?.pct === "number" ? q.pct : null;
              const isUp = (pct ?? 0) >= 0;
              const statusColor =
                item.status === "LIVE"
                  ? HT.bull
                  : item.status === "UNAVAILABLE" || item.status === "STALE"
                  ? HT.bear
                  : HT.amber;

              return (
                <button
                  key={item.sym}
                  type="button"
                  onClick={() => onOpenTerminal(item.sym)}
                  style={{
                    textAlign: "left",
                    background: HT.surface,
                    border: `1px solid ${HT.border}`,
                    borderRadius: 5,
                    padding: "14px 16px",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    fontFamily: FONT_MONO,
                    transition: "border-color 150ms ease, background 150ms ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: HT.textPrimary }}>{item.label}</div>
                      <div style={{ fontSize: 9.5, color: HT.textDim, marginTop: 2 }}>
                        {item.exchange} · {item.currency}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 8.5,
                        fontWeight: 700,
                        color: statusColor,
                        border: `1px solid ${statusColor}`,
                        padding: "2px 6px",
                        borderRadius: 3,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.statusLabel}
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", width: "100%" }}>
                    <span style={{ fontSize: 21, fontWeight: 700, color: HT.textPrimary, fontVariantNumeric: "tabular-nums" }}>
                      {item.hasPrice && q?.price !== null && q?.price !== undefined
                        ? `${isUs ? "$" : "₹"}${Number(q.price).toLocaleString(isUs ? "en-US" : "en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : "N/A"}
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: pct === null ? HT.textDim : isUp ? HT.bull : HT.bear }}>
                      {chg !== null && pct !== null
                        ? `${chg >= 0 ? "+" : ""}${chg.toFixed(2)} (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%)`
                        : "UNAVAILABLE"}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      width: "100%",
                      paddingTop: 8,
                      borderTop: `1px solid ${HT.border}`,
                      fontSize: 9.5,
                      color: HT.textDim,
                    }}
                  >
                    <span>UPDATE: {fmtTimestamp(q?.marketTimeMs)}</span>
                    <span style={{ color: HT.accentLight }}>OPEN →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── SECTION 3B: ORIGINAL FINANCIAL NEWS & REGULATORY WIRE ─── */}
      <section
        id="financial-news"
        aria-label="Original Financial News Wire"
        style={{
          padding: "56px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.bg,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.accentLight, letterSpacing: "0.08em", marginBottom: 6 }}>
                ORIGINAL FINANCIAL NEWS &amp; FILINGS WIRE
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(22px, 2.8vw, 30px)", fontWeight: 800, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Verified Headlines, Dispatches &amp; SEC Disclosures
              </h2>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.textDim }}>
              Sources: Economic Times · Mint · CNBC · SEC EDGAR {news.length > 0 ? `(${news.length} articles)` : ""}
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 18 }}>
            {HOME_NEWS_CATEGORIES.map((cat) => {
              const active = selectedNewsCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedNewsCategory(cat)}
                  style={{
                    background: active ? HT.accent : HT.surface,
                    color: active ? HT.textPrimary : HT.textNeutral,
                    border: `1px solid ${active ? HT.accentLight : HT.border}`,
                    borderRadius: 4,
                    padding: "5px 10px",
                    fontSize: 10,
                    fontWeight: active ? 700 : 500,
                    fontFamily: FONT_MONO,
                    cursor: "pointer",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredNews.length === 0 ? (
            <div style={{ background: HT.surface, border: `1px solid ${HT.border}`, borderRadius: 5, padding: "24px 18px", fontFamily: FONT_MONO, fontSize: 11.5, color: HT.textDim }}>
              {news.length === 0
                ? "GENUINE NEWS FEED LOADING OR UNAVAILABLE — No synthetic headlines substituted."
                : `No recent dispatches matched category "${selectedNewsCategory}". Switch category or view All.`}
            </div>
          ) : (
            <div className="gl-pulse-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
              {filteredNews.map((item) => (
                <a
                  key={item.id}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: "none",
                    background: HT.surface,
                    border: `1px solid ${HT.border}`,
                    borderRadius: 5,
                    padding: "14px 16px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 8, fontFamily: FONT_MONO, fontSize: 9.5 }}>
                      <span style={{ color: item.region === "INDIA" ? HT.bull : item.region === "US" ? HT.accentLight : HT.amber, fontWeight: 700 }}>
                        {item.category || item.tag}
                      </span>
                      <span style={{ color: HT.textDim }}>
                        {item.ticker ? `${item.ticker} · ` : ""}{item.time}
                      </span>
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: HT.textPrimary, lineHeight: 1.45 }}>
                      {item.title}
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: `1px solid ${HT.border}`, fontFamily: FONT_MONO, fontSize: 9.5, color: HT.textDim }}>
                    <span>{item.publisher}</span>
                    <span style={{ color: HT.accentLight }}>READ SOURCE ↗</span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── SECTION 4: INSTITUTIONAL CAPABILITIES (ALTERNATING EDITORIAL) ─── */}
      <section
        id="capabilities"
        aria-label="Institutional Capabilities"
        style={{
          padding: "64px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.surfaceAlt,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 56 }}>
          <div style={{ maxWidth: 680 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.bull, letterSpacing: "0.08em", marginBottom: 6 }}>
              SYSTEMS ARCHITECTURE &amp; RESEARCH CAPABILITIES
            </div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(24px, 3vw, 34px)", fontWeight: 800, color: HT.textPrimary, margin: "0 0 10px", letterSpacing: "-0.02em" }}>
              Six Analytical Pillars Built on Unified Market Data
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: HT.textNeutral, lineHeight: 1.6 }}>
              Every visual, chart, and risk computation reads from consistent exchange timestamps and explicitly separates real market inputs from model estimates and simulations.
            </p>
          </div>

          {/* Row 1: Quantitative Analysis & Market Intelligence */}
          <div className="gl-cap-row">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.bull, fontWeight: 700, letterSpacing: "0.06em" }}>
                01 · QUANTITATIVE ANALYSIS &amp; MARKET INTELLIGENCE
              </div>
              <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 700, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Multi-Timeframe OHLCV &amp; Order-Flow Signal Modeling
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: HT.textNeutral, lineHeight: 1.65 }}>
                Compute exponential moving averages, VWAP, Bollinger Bands, RSI, and MACD directly from historical 5M, 15M, 1H, and 1D OHLCV bars. Inside F3 Order-Flow X-Ray, intraday cash equity pressure is mapped alongside model-estimated support/resistance levels while flagging unavailable F&amp;O open interest transparently.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => onOpenProWorkspace("FO_XRAY")}
                  style={{ background: HT.surface, border: `1px solid ${HT.bullBorder}`, color: HT.bull, borderRadius: 4, padding: "8px 14px", fontSize: 11.5, fontFamily: FONT_MONO, fontWeight: 700, cursor: "pointer" }}
                >
                  Open F3 Order-Flow X-Ray →
                </button>
              </div>
            </div>
            <div className="gl-cap-visual">
              <CapabilityQuantSvg />
            </div>
          </div>

          {/* Row 2 (Alternating): Portfolio Analytics & Risk Management */}
          <div className="gl-cap-row gl-cap-row-rev">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.accentLight, fontWeight: 700, letterSpacing: "0.06em" }}>
                02 · PORTFOLIO ANALYTICS &amp; RISK MANAGEMENT
              </div>
              <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 700, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                FX-Gated Cross-Currency Valuation &amp; Margin Checks
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: HT.textNeutral, lineHeight: 1.65 }}>
                Holdings across Indian (INR) and US (USD) equities maintain strict currency separation without double conversion. Paper buy orders verify available INR wallet balance and require a fresh, non-stale USD/INR reference rate before simulating US executions.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={onOpenPortfolio}
                  style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, color: HT.accentLight, borderRadius: 4, padding: "8px 14px", fontSize: 11.5, fontFamily: FONT_MONO, fontWeight: 700, cursor: "pointer" }}
                >
                  Inspect Portfolio Valuation →
                </button>
              </div>
            </div>
            <div className="gl-cap-visual">
              <CapabilityPortfolioSvg fxInfo={fxInfo} />
            </div>
          </div>

          {/* Row 3: Trading Infrastructure & Financial Research */}
          <div className="gl-cap-row">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.amber, fontWeight: 700, letterSpacing: "0.06em" }}>
                03 · TRADING INFRASTRUCTURE &amp; FINANCIAL RESEARCH
              </div>
              <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 700, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Shared Snapshot Transport, Broker Diagnostics &amp; Research Desk
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: HT.textNeutral, lineHeight: 1.65 }}>
                A single shared SSE snapshot subscription synchronizes Homepage, Watchlist, Standard Terminal, and F1–F6 desks without duplicate polling. Inspect live broker WebSocket readiness, server authentication status, mutual funds, IPO pipelines, and AI-assisted portfolio diagnostics from one unified workspace.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={onOpenAIAdvisor}
                  style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, color: HT.textPrimary, borderRadius: 4, padding: "8px 14px", fontSize: 11.5, fontFamily: FONT_MONO, fontWeight: 700, cursor: "pointer" }}
                >
                  Open Financial Research &amp; AI →
                </button>
              </div>
            </div>
            <div className="gl-cap-visual">
              <CapabilityInfraSvg feedHealth={feedHealth} />
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 5: PRODUCT WORKSPACE SHOWCASE (ALL 8 MODULES) ─── */}
      <section
        id="workspaces"
        aria-label="Product Workspace Showcase"
        style={{
          padding: "64px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.bg,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.accentLight, letterSpacing: "0.08em", marginBottom: 6 }}>
                WORKING APPLICATION MODULES
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 800, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Product Workspace Suite
              </h2>
            </div>
            <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.textDim }}>
              Select any module to inspect capabilities &amp; simulation labels
            </span>
          </div>

          <div className="gl-showcase-grid">
            {/* Left Selector Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {WORKSPACE_SHOWCASE.map((item) => {
                const isActive = item.id === selectedShowcase;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedShowcase(item.id)}
                    style={{
                      textAlign: "left",
                      background: isActive ? "#0E1726" : HT.surface,
                      border: `1px solid ${isActive ? HT.accentLight : HT.border}`,
                      borderLeft: `3px solid ${isActive ? HT.accentLight : HT.border}`,
                      borderRadius: 4,
                      padding: "10px 12px",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      fontFamily: FONT_MONO,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: isActive ? HT.textPrimary : HT.textNeutral }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 8.5, color: item.tagColor, marginTop: 2 }}>{item.dataTag}</div>
                    </div>
                    <span style={{ fontSize: 9.5, color: isActive ? HT.accentLight : HT.textDim, fontWeight: 700, flexShrink: 0 }}>
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Module Preview + Direct Deep-Link Action */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <ShowcaseVisualPreview active={activeShowcaseSpec} prices={prices} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, background: HT.surface, border: `1px solid ${HT.border}`, borderRadius: 5, padding: "12px 14px" }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.textNeutral }}>
                  STATUS: <strong style={{ color: activeShowcaseSpec.tagColor }}>{activeShowcaseSpec.dataTag}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => launchShowcaseWorkspace(activeShowcaseSpec.id)}
                  style={{
                    background: HT.accent,
                    color: HT.textPrimary,
                    border: `1px solid ${HT.accentLight}`,
                    borderRadius: 4,
                    padding: "8px 16px",
                    fontSize: 11.5,
                    fontFamily: FONT_MONO,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {activeShowcaseSpec.actionLabel} →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 6: INTERACTIVE DECISION-SUPPORT PIPELINE ─── */}
      <section
        id="pipeline"
        aria-label="Analytical and Paper Decision Pipeline"
        style={{
          padding: "64px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.surfaceAlt,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.bull, letterSpacing: "0.08em", marginBottom: 6 }}>
                PLATFORM ARCHITECTURE FLOW
              </div>
              <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 800, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                Market Data → Analysis → Risk Assessment → Decision Support
              </h2>
            </div>
            <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: HT.amber }}>
              DISCLOSURE: Analytical &amp; local paper-simulation flow — not automated live exchange execution
            </span>
          </div>

          {/* Interactive SVG Flow Header */}
          <div style={{ background: HT.surface, border: `1px solid ${HT.borderActive}`, borderRadius: 6, padding: "14px 14px 10px", marginBottom: 14 }}>
            <svg viewBox="0 0 920 96" style={{ width: "100%", height: "auto", display: "block" }}>
              {[0, 1, 2].map((i) => {
                const x1 = 195 + i * 235;
                const x2 = x1 + 45;
                const isActive = activePipelineStep >= i;
                return (
                  <g key={i}>
                    <line
                      x1={x1}
                      y1="48"
                      x2={x2}
                      y2="48"
                      stroke={isActive ? HT.bull : HT.borderActive}
                      strokeWidth={isActive ? "2.4" : "1.5"}
                      strokeDasharray="4 3"
                    />
                    <polygon points={`${x2},48 ${x2 - 7},43 ${x2 - 7},53`} fill={isActive ? HT.bull : HT.borderActive} />
                  </g>
                );
              })}
              {PIPELINE_STEPS.map((st, idx) => {
                const x = 10 + idx * 235;
                const selected = idx === activePipelineStep;
                return (
                  <g
                    key={st.id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setActivePipelineStep(idx)}
                  >
                    <rect
                      x={x}
                      y="14"
                      width="185"
                      height="68"
                      rx="4"
                      fill={selected ? "#0E1726" : HT.bg}
                      stroke={selected ? st.color : HT.borderActive}
                      strokeWidth={selected ? "1.8" : "1"}
                    />
                    <text x={x + 14} y="34" fill={st.color} fontSize="10" fontWeight="700" fontFamily={FONT_MONO}>
                      {st.num} · {st.title.toUpperCase()}
                    </text>
                    <text x={x + 14} y="54" fill="#A7B5C2" fontSize="9" fontFamily={FONT_MONO}>
                      {st.tag}
                    </text>
                    <text x={x + 14} y="70" fill="#64748B" fontSize="8" fontFamily={FONT_MONO}>
                      {selected ? "INSPECTING STAGE" : "CLICK TO INSPECT"}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="gl-pipeline-grid">
            {PIPELINE_STEPS.map((st, idx) => {
              const selected = idx === activePipelineStep;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActivePipelineStep(idx)}
                  style={{
                    textAlign: "left",
                    background: selected ? "#0E1726" : HT.surface,
                    border: `1px solid ${selected ? st.color : HT.border}`,
                    borderRadius: 5,
                    padding: "14px",
                    cursor: "pointer",
                    fontFamily: FONT_MONO,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ color: st.color, fontSize: 11, fontWeight: 700 }}>{st.num} · {st.title}</span>
                    <span style={{ color: HT.textDim, fontSize: 9 }}>{selected ? "ACTIVE" : "SELECT"}</span>
                  </div>
                  <div style={{ fontSize: 11.5, fontFamily: FONT_BODY, color: HT.textNeutral, lineHeight: 1.5 }}>
                    <strong style={{ color: HT.textPrimary }}>Input:</strong> {st.input}
                  </div>
                  <div style={{ fontSize: 11.5, fontFamily: FONT_BODY, color: HT.textNeutral, lineHeight: 1.5 }}>
                    <strong style={{ color: HT.textPrimary }}>Output:</strong> {st.output}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── SECTION 7: TRUST, CAPABILITIES & COMPLIANCE ─── */}
      <section
        id="compliance"
        aria-label="Trust, Capabilities and Regulatory Disclosures"
        style={{
          padding: "64px 4%",
          borderBottom: `1px solid ${HT.border}`,
          background: HT.bg,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div style={{ marginBottom: 26 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700, color: HT.amber, letterSpacing: "0.08em", marginBottom: 6 }}>
              TRANSPARENCY &amp; GOVERNANCE
            </div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 800, color: HT.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
              Platform Capabilities, Data Boundaries &amp; Risk Disclosures
            </h2>
          </div>

          <div className="gl-cap-row" style={{ alignItems: "stretch", gap: 20 }}>
            {/* Left: Platform Capabilities & Limitations */}
            <div style={{ background: HT.surface, border: `1px solid ${HT.border}`, borderRadius: 6, padding: "20px", fontFamily: FONT_BODY }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: HT.textPrimary, margin: "0 0 12px", fontFamily: FONT_MONO }}>
                DATA &amp; INFRASTRUCTURE TRANSPARENCY
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13, color: HT.textNeutral, lineHeight: 1.55 }}>
                <div style={{ background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: "10px 12px" }}>
                  <strong style={{ color: HT.bull, fontFamily: FONT_MONO, fontSize: 11 }}>MARKET DATA TRANSPARENCY</strong>
                  <div style={{ marginTop: 4 }}>
                    NSE/BSE and US equity quotes, historical OHLCV bars, and USD/INR FX rates carry exchange timestamps and accurate session states (DELAYED, LAST TRADED, or UNAVAILABLE).
                  </div>
                </div>
                <div style={{ background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: "10px 12px" }}>
                  <strong style={{ color: HT.amber, fontFamily: FONT_MONO, fontSize: 11 }}>PAPER EXECUTION &amp; ANALYTICAL MODELS</strong>
                  <div style={{ marginTop: 4 }}>
                    Order execution tickets record simulated paper positions locally in your browser. Order-Block zones and momentum scores are deterministic models derived from OHLCV; L2 Depth queues (F1) and F&amp;O Option Chains (F4) display UNAVAILABLE until broker WebSocket auth is supplied.
                  </div>
                </div>
                <div style={{ background: HT.bg, border: `1px solid ${HT.border}`, borderRadius: 4, padding: "10px 12px" }}>
                  <strong style={{ color: HT.bear, fontFamily: FONT_MONO, fontSize: 11 }}>BROKER STREAMING &amp; F&amp;O OI</strong>
                  <div style={{ marginTop: 4 }}>
                    Real-time Angel One / Upstox WebSocket ticks and verified F&amp;O Open Interest require authenticated broker credentials and remain inactive until configured.
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Accurate Risk & Regulatory Status */}
            <div style={{ background: HT.surface, border: `1px solid ${HT.border}`, borderRadius: 6, padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: HT.textPrimary, margin: "0 0 12px", fontFamily: FONT_MONO }}>
                  REGULATORY &amp; DERIVATIVES RISK NOTICE
                </h3>
                <p style={{ fontSize: 13, color: HT.textNeutral, lineHeight: 1.65, margin: "0 0 12px" }}>
                  <strong style={{ color: HT.amber }}>SEBI Derivatives Risk Study Notice:</strong> 9 out of 10 individual traders in equity Futures and Options Segment incurred net losses according to a SEBI study. On average, loss-makers registered net trading losses close to ₹50,000, plus additional transaction costs.
                </p>
                <p style={{ fontSize: 13, color: HT.textNeutral, lineHeight: 1.65, margin: 0 }}>
                  Grandline Capital is a local financial technology and quantitative analytics environment. It holds no active SEBI brokerage registration, exchange trading membership, or depository participant license in this build.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 12, borderTop: `1px solid ${HT.border}` }}>
                {LEGAL_DISCLOSURES.map((doc) => (
                  <button
                    key={doc.title}
                    type="button"
                    onClick={() => setLegalDoc(doc)}
                    style={{
                      background: HT.bg,
                      border: `1px solid ${HT.borderActive}`,
                      color: HT.accentLight,
                      borderRadius: 4,
                      padding: "6px 10px",
                      fontSize: 10.5,
                      fontFamily: FONT_MONO,
                      cursor: "pointer",
                    }}
                  >
                    {doc.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 8: REFINED INSTITUTIONAL FOOTER ─── */}
      <footer
        style={{
          background: "#04060A",
          borderTop: `1px solid ${HT.border}`,
          padding: "56px 4% 36px",
          fontSize: 12,
          color: HT.textDim,
        }}
      >
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <div className="gl-footer-grid" style={{ marginBottom: 40 }}>
            <div>
              <div style={{ color: HT.textPrimary, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 15, letterSpacing: "0.05em", marginBottom: 10 }}>
                GRANDLINE<span style={{ color: HT.accentLight, marginLeft: 5 }}>CAPITAL</span>
              </div>
              <p style={{ fontSize: 12.5, color: HT.textNeutral, lineHeight: 1.6, margin: "0 0 14px", maxWidth: 280 }}>
                Multi-asset quantitative market intelligence, historical OHLCV charting, and local paper decision-support terminal.
              </p>
              <div style={{ fontSize: 10, fontFamily: FONT_MONO, color: HT.amber }}>
                LOCAL RESEARCH ENVIRONMENT · NOT A REGISTERED BROKER
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 10.5, color: HT.textPrimary, marginBottom: 12, letterSpacing: "0.06em" }}>
                WORKSPACES
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: HT.textNeutral }}>
                <button type="button" onClick={onOpenStandardTerminal} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Standard Terminal</button>
                <button type="button" onClick={() => onOpenProWorkspace("L2_DESK")} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>F1 · L2 Market Depth</button>
                <button type="button" onClick={() => onOpenProWorkspace("MONEY_FLOW")} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>F2 · Money Flow Sankey</button>
                <button type="button" onClick={() => onOpenProWorkspace("FO_XRAY")} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>F3 · F&amp;O Order-Flow X-Ray</button>
                <button type="button" onClick={() => onOpenProWorkspace("OI_OPTIONS")} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>F4 · Options &amp; OI Walls</button>
                <button type="button" onClick={() => onOpenProWorkspace("FO_RADAR")} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>F5 · Basis &amp; Regime Radar</button>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 10.5, color: HT.textPrimary, marginBottom: 12, letterSpacing: "0.06em" }}>
                PRODUCTS &amp; MARKETS
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: HT.textNeutral }}>
                <button type="button" onClick={onOpenExplore} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Indian &amp; US Equities</button>
                <button type="button" onClick={onOpenFnO} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Futures &amp; Options</button>
                <button type="button" onClick={onOpenMutualFunds} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Mutual Funds &amp; SIP</button>
                <button type="button" onClick={onOpenPortfolio} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Portfolio &amp; FX Ledger</button>
                <button type="button" onClick={onOpenAIAdvisor} style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}>Grandline AI Advisor</button>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 10.5, color: HT.textPrimary, marginBottom: 12, letterSpacing: "0.06em" }}>
                SECTIONS
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: HT.textNeutral }}>
                {[
                  { label: "Market Pulse", id: "market-pulse" },
                  { label: "Institutional Capabilities", id: "capabilities" },
                  { label: "Workspace Showcase", id: "workspaces" },
                  { label: "Decision Pipeline", id: "pipeline" },
                  { label: "Trust & Compliance", id: "compliance" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" })}
                    style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 10.5, color: HT.textPrimary, marginBottom: 12, letterSpacing: "0.06em" }}>
                LEGAL &amp; DISCLOSURES
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, color: HT.textNeutral }}>
                {LEGAL_DISCLOSURES.map((doc) => (
                  <button
                    key={doc.title}
                    type="button"
                    onClick={() => setLegalDoc(doc)}
                    style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left", cursor: "pointer" }}
                  >
                    {doc.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              paddingTop: 18,
              borderTop: `1px solid ${HT.border}`,
              fontSize: 11,
              fontFamily: FONT_MONO,
            }}
          >
            <div>© 2026 Grandline Capital · Research &amp; Simulation Platform</div>
            <div style={{ color: HT.textNeutral }}>
              IN: {marketSessions.IN.session} · US: {marketSessions.US.session}
            </div>
          </div>
        </div>
      </footer>

      {legalDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalDoc.title}
          onClick={() => setLegalDoc(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 260,
            background: "rgba(5, 8, 13, 0.82)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 520,
              width: "100%",
              background: HT.surface,
              border: `1px solid ${HT.borderActive}`,
              borderRadius: 6,
              padding: 22,
              boxShadow: "0 24px 64px rgba(0,0,0,0.75)",
              fontFamily: FONT_BODY,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, color: HT.accentLight, letterSpacing: "0.06em" }}>
                DISCLOSURE DOCUMENT
              </span>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                style={{
                  background: HT.bg,
                  border: `1px solid ${HT.borderActive}`,
                  color: HT.textNeutral,
                  borderRadius: 4,
                  padding: "4px 10px",
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                  fontSize: 11,
                }}
              >
                CLOSE ×
              </button>
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: HT.textPrimary, margin: "0 0 6px" }}>{legalDoc.title}</h3>
            <p style={{ fontSize: 12.5, color: HT.textNeutral, margin: "0 0 14px" }}>{legalDoc.summary}</p>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8, fontSize: 13, color: HT.textPrimary, lineHeight: 1.55 }}>
              {legalDoc.details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
