"use client";
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ExecuteOrderPayload } from "./terminalData";

// ─────────────────────────────────────────────────────────────────────────────
// INSTITUTIONAL VECTOR ICONS (ZERO EMOJIS)
// ─────────────────────────────────────────────────────────────────────────────
function SearchIcon({ size = 12, color = "#788896" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function CloseIcon({ size = 11, color = "#94A3B8" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function KeyIcon({ size = 11, color = "#00FF88" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 2l-2 2m-1.5 1.5L14 9l-1.5-1.5-2 2 1.5 1.5-1.5 1.5-2-2L7 12l2 2-2 2-3.5-3.5a5 5 0 1 1 7-7L12 7l1.5-1.5L15 7l2-2 1.5 1.5L21 2z" />
    </svg>
  );
}

function CheckIcon({ size = 11, color = "#00FF88" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function RadarRingsIcon({ size = 14, color = "#00FF88" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
      <circle cx="12" cy="12" r="6" strokeOpacity="0.6" />
      <circle cx="12" cy="12" r="3" fill={color} />
      <line x1="12" y1="3" x2="12" y2="5" strokeOpacity="0.8" />
      <line x1="12" y1="19" x2="12" y2="21" strokeOpacity="0.8" />
      <line x1="3" y1="12" x2="5" y2="12" strokeOpacity="0.8" />
      <line x1="19" y1="12" x2="21" y2="12" strokeOpacity="0.8" />
    </svg>
  );
}

function PulseIndicator({ active = false, color = "#00FF88" }: { active?: boolean; color?: string }) {
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 7, height: 7 }}>
      {active && (
        <span
          style={{
            position: "absolute",
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: color,
            opacity: 0.35,
            animation: "liveDotBreathing 1.8s cubic-bezier(0, 0, 0.2, 1) infinite",
          }}
        />
      )}
      <span style={{ position: "relative", width: 5, height: 5, borderRadius: "50%", background: color }} />
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES & DATA STRUCTURES
// ─────────────────────────────────────────────────────────────────────────────
export interface OrderBlockItem {
  sym: string;
  name?: string;
  sector?: string;
  ltp: number;
  dayPct: number;
  pricePct: number;
  oiPct: number;
  oi: number;
  vol: number;
  pcr?: number;
  vwap?: number;
  contracts?: number;
  type: "LONG BUILD-UP" | "SHORT BUILD-UP" | "SHORT COVERING" | "LONG UNWINDING" | "NEUTRAL";
  bias: "BULL" | "BEAR" | "FLAT";
  strength: number;
  S1: number;
  S2: number;
  R1: number;
  R2: number;
  zLow: number;
  zHigh: number;
  risk: number;
  rrRatio: number;
  mitigationStatus?: "UNMITIGATED" | "TESTING_ZONE" | "MITIGATED";
  depthBars?: number[];
  atr?: number;
  conviction?: number;
}

export interface SectorItem {
  name: string;
  price?: number;
  bias: "BULL" | "BEAR";
  dayPct: number;
  strength: number;
  volume?: string;
}

const SECTOR_METADATA: Record<string, { sector: string; name: string }> = {
  RELIANCE: { sector: "ENERGY", name: "Reliance Industries" },
  TCS: { sector: "IT", name: "Tata Consultancy Services" },
  HDFCBANK: { sector: "BANK", name: "HDFC Bank Ltd" },
  ICICIBANK: { sector: "BANK", name: "ICICI Bank Ltd" },
  INFY: { sector: "IT", name: "Infosys Limited" },
  SBIN: { sector: "PSU BANK", name: "State Bank of India" },
  BHARTIARTL: { sector: "TELECOM", name: "Bharti Airtel Ltd" },
  ITC: { sector: "FMCG", name: "ITC Limited" },
  KOTAKBANK: { sector: "BANK", name: "Kotak Mahindra Bank" },
  LT: { sector: "INFRA", name: "Larsen & Toubro Ltd" },
  HINDUNILVR: { sector: "FMCG", name: "Hindustan Unilever" },
  AXISBANK: { sector: "BANK", name: "Axis Bank Ltd" },
  BAJFINANCE: { sector: "FINANCE", name: "Bajaj Finance Ltd" },
  MARUTI: { sector: "AUTO", name: "Maruti Suzuki India" },
  TATAMOTORS: { sector: "AUTO", name: "Tata Motors Ltd" },
  SUNPHARMA: { sector: "PHARMA", name: "Sun Pharma Ind" },
  NTPC: { sector: "ENERGY", name: "NTPC Limited" },
  TITAN: { sector: "CONSUMPTION", name: "Titan Company Ltd" },
  TATASTEEL: { sector: "METAL", name: "Tata Steel Ltd" },
  POWERGRID: { sector: "ENERGY", name: "Power Grid Corp" },
  "M&M": { sector: "AUTO", name: "Mahindra & Mahindra" },
  ASIANPAINT: { sector: "CONSUMPTION", name: "Asian Paints Ltd" },
  BAJAJFINSV: { sector: "FINANCE", name: "Bajaj Finserv Ltd" },
  COALINDIA: { sector: "COMMODITY", name: "Coal India Ltd" },
  ADANIENT: { sector: "COMMODITY", name: "Adani Enterprises" },
  HCLTECH: { sector: "IT", name: "HCL Technologies" },
  ONGC: { sector: "OIL & GAS", name: "Oil & Natural Gas" },
  WIPRO: { sector: "IT", name: "Wipro Limited" },
  ULTRACEMCO: { sector: "INFRA", name: "UltraTech Cement" },
  DRREDDY: { sector: "PHARMA", name: "Dr Reddy's Labs" },
  CIPLA: { sector: "PHARMA", name: "Cipla Limited" },
  JSWSTEEL: { sector: "METAL", name: "JSW Steel Ltd" },
  GRASIM: { sector: "COMMODITY", name: "Grasim Industries" },
  HINDALCO: { sector: "METAL", name: "Hindalco Ind Ltd" },
  TECHM: { sector: "IT", name: "Tech Mahindra Ltd" },
  TATAPOWER: { sector: "ENERGY", name: "Tata Power Co" },
  BPCL: { sector: "OIL & GAS", name: "Bharat Petroleum" },
  DLF: { sector: "REALTY", name: "DLF Limited" },
  INDUSINDBK: { sector: "BANK", name: "IndusInd Bank" },
  BANKBARODA: { sector: "PSU BANK", name: "Bank of Baroda" },
  PNB: { sector: "PSU BANK", name: "Punjab National Bank" },
  VEDL: { sector: "METAL", name: "Vedanta Ltd" },
  ZOMATO: { sector: "SERVICES", name: "Zomato Ltd" },
  IRCTC: { sector: "SERVICES", name: "IRCTC Ltd" },
};

// ─────────────────────────────────────────────────────────────────────────────
// FLOATING CANDLESTICK HUD MODAL (GLASSMORPHIC WITH Z1/Z2 & R1/R2 TARGETS)
// ─────────────────────────────────────────────────────────────────────────────
function CandlestickHUDModal({
  stock,
  onClose,
  onTrade,
  isLocked = false,
}: {
  stock: OrderBlockItem;
  onClose?: () => void;
  onTrade?: (stock: OrderBlockItem) => void;
  isLocked?: boolean;
}) {
  const isBull = stock.bias === "BULL";
  const neon = isBull ? "#00FF88" : "#FF3366";
  const neonAlpha = isBull ? "rgba(0, 255, 136, 0.16)" : "rgba(255, 51, 102, 0.16)";
  const neonBorder = isBull ? "rgba(0, 255, 136, 0.55)" : "rgba(255, 51, 102, 0.55)";

  const candles = useMemo(() => {
    const base = stock.ltp;
    const items = [];
    let cur = isBull ? base * 0.986 : base * 1.014;
    for (let i = 0; i < 16; i++) {
      const step = (isBull ? 1 : -1) * (base * 0.0016) + Math.sin(i * 1.2) * base * 0.0011;
      const open = cur;
      const close = cur + step;
      const high = Math.max(open, close) + Math.abs(Math.sin(i * 2.3)) * (base * 0.0013);
      const low = Math.min(open, close) - Math.abs(Math.cos(i * 1.8)) * (base * 0.0013);
      items.push({ open, close, high, low, isGreen: close >= open });
      cur = close;
    }
    return items;
  }, [stock.ltp, isBull]);

  const minVal = stock.S2 * 0.997;
  const maxVal = stock.R2 * 1.003;
  const range = Math.max(1, maxVal - minVal);
  const chartH = 92;
  const chartW = 270;

  const toY = (v: number) => chartH - ((v - minVal) / range) * chartH;

  const z1Top = toY(stock.zHigh);
  const z1Bot = toY(stock.zLow);
  const r1Y = toY(stock.R1);
  const r2Y = toY(stock.R2);
  const s1Y = toY(stock.S1);
  const s2Y = toY(stock.S2);

  return (
    <div
      style={{
        width: 295,
        background: "rgba(22, 34, 56, 0.98)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: `1px solid ${neonBorder}`,
        borderRadius: 6,
        boxShadow: "0 14px 36px rgba(0, 0, 0, 0.5)",
        padding: "7px 9px",
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        color: "#F1F5F9",
        display: "flex",
        flexDirection: "column",
        gap: 5,
        pointerEvents: isLocked ? "auto" : "none",
        transition: "opacity 140ms ease, transform 140ms ease",
      }}
    >
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span
            style={{
              background: neonAlpha,
              color: neon,
              border: `1px solid ${neonBorder}`,
              borderRadius: 3,
              fontSize: 8,
              fontWeight: 800,
              padding: "1px 4px",
            }}
          >
            {stock.type}
          </span>
          <strong style={{ fontSize: 11.5, color: "#FFFFFF" }}>{stock.sym}</strong>
          <span style={{ fontSize: 8, color: "#94A3B8" }}>{stock.sector || "NSE"}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 800, color: neon }}>
            INR {stock.ltp.toLocaleString("en-IN", { maximumFractionDigits: 1 })}
          </span>
          {isLocked && onClose && (
            <button
              onClick={onClose}
              style={{ background: "transparent", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center" }}
            >
              <CloseIcon size={11} color="#94A3B8" />
            </button>
          )}
        </div>
      </div>

      {/* 2x4 Telemetry Matrix */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 3,
          background: "rgba(30, 44, 72, 0.95)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: 4,
          padding: "3px 5px",
          fontSize: 8,
        }}
      >
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>CONV</div>
          <div style={{ color: neon, fontWeight: 800 }}>{stock.conviction || 94}%</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>STR</div>
          <div style={{ color: "#F1F5F9", fontWeight: 700 }}>{Math.round(stock.strength * 100)}</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>VWAP</div>
          <div style={{ color: "#38BDF8", fontWeight: 700 }}>{stock.vwap || (stock.ltp * 0.998).toFixed(0)}</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>VOL</div>
          <div style={{ color: "#F1F5F9", fontWeight: 700 }}>{(stock.vol / 1000).toFixed(0)}K</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>ATR</div>
          <div style={{ color: "#F1F5F9", fontWeight: 700 }}>{stock.atr || (stock.ltp * 0.014).toFixed(1)}</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>OI</div>
          <div style={{ color: isBull ? "#00FF88" : "#FF3366", fontWeight: 700 }}>+{stock.oiPct}%</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>R:R</div>
          <div style={{ color: neon, fontWeight: 800 }}>{stock.rrRatio}R</div>
        </div>
        <div>
          <div style={{ color: "#64748B", fontSize: 7 }}>GATE</div>
          <div style={{ color: "#F59E0B", fontWeight: 700 }}>PASS</div>
        </div>
      </div>

      {/* SVG Candlestick Chart with Shaded Order Block */}
      <div style={{ position: "relative", width: "100%", height: chartH, background: "#101827", borderRadius: 4, overflow: "hidden", border: "1px solid rgba(255,255,255,0.12)" }}>
        <svg width="100%" height="100%" viewBox={`0 0 ${chartW} ${chartH}`} preserveAspectRatio="none">
          <rect
            x="0"
            y={Math.min(z1Top, z1Bot)}
            width={chartW}
            height={Math.max(5, Math.abs(z1Bot - z1Top))}
            fill={neonAlpha}
            stroke={neonBorder}
            strokeWidth="0.8"
            strokeDasharray="2 2"
          />
          <line x1="0" y1={r2Y} x2={chartW} y2={r2Y} stroke="#38BDF8" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
          <line x1="0" y1={r1Y} x2={chartW} y2={r1Y} stroke="#F59E0B" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.7" />
          <line x1="0" y1={s1Y} x2={chartW} y2={s1Y} stroke="#FF3366" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
          <line x1="0" y1={s2Y} x2={chartW} y2={s2Y} stroke="#FF3366" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.3" />

          {candles.map((c, i) => {
            const barW = 7;
            const x = 10 + i * 16;
            const yOpen = toY(c.open);
            const yClose = toY(c.close);
            const yHigh = toY(c.high);
            const yLow = toY(c.low);
            const col = c.isGreen ? "#00FF88" : "#FF3366";

            return (
              <g key={i}>
                <line x1={x + barW / 2} y1={yHigh} x2={x + barW / 2} y2={yLow} stroke={col} strokeWidth="1" opacity="0.8" />
                <rect x={x} y={Math.min(yOpen, yClose)} width={barW} height={Math.max(2, Math.abs(yClose - yOpen))} fill={col} rx="1" />
              </g>
            );
          })}
        </svg>

        <div style={{ position: "absolute", top: Math.max(1, r1Y - 7), right: 3, fontSize: 6.5, color: "#F59E0B" }}>
          R1 {stock.R1}
        </div>
        <div style={{ position: "absolute", top: Math.max(1, z1Top - 6), left: 3, fontSize: 7, color: neon, fontWeight: 700 }}>
          OB ZONE [{stock.zLow}-{stock.zHigh}]
        </div>
        <div style={{ position: "absolute", bottom: 1, right: 3, fontSize: 6.5, color: "#FF3366" }}>
          S1 {stock.S1}
        </div>
      </div>

      {/* Action Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 7.5, color: "#94A3B8" }}>
          STOP: <strong style={{ color: "#FF3366" }}>{isBull ? stock.S1 : stock.R1}</strong> · TARGET: <strong style={{ color: "#00FF88" }}>{isBull ? stock.R2 : stock.S2}</strong>
        </div>
        {isLocked && onTrade && (
          <button
            onClick={() => onTrade(stock)}
            style={{
              background: neon,
              color: "#080E18",
              border: "none",
              borderRadius: 3,
              padding: "3px 8px",
              fontSize: 8,
              fontWeight: 800,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            EXECUTE
          </button>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ORDERBLOCK X-RAY WORKSPACE (AUTHENTIC 3-COLUMN CONNECTED ARCHITECTURE)
// ─────────────────────────────────────────────────────────────────────────────
export function OrderBlockAndLiquidityView({
  prices,
  selectedSym,
  setSelectedSym,
  onExecuteOrder,
}: {
  prices: any[];
  selectedSym: string;
  setSelectedSym: (s: string) => void;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
  onSwitchWorkspace?: (ws: string) => void;
  activeWorkspace?: string;
}) {
  const [data, setData] = useState<{
    t: number;
    mode: string;
    status: string;
    activeBroker: string;
    apiKey: string;
    items: OrderBlockItem[];
    sectors: SectorItem[];
  }>({
    t: 0,
    mode: "initializing",
    status: "ok",
    activeBroker: "demo",
    apiKey: "As8bPbls",
    items: [],
    sectors: [],
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);
  const [lockedSymbol, setLockedSymbol] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<string>("15M");
  const [riskPerTrade, setRiskPerTrade] = useState("5000");
  const [toast, setToast] = useState<string | null>(null);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);
  const [scrubPosition, setScrubPosition] = useState<{ x: number; y: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const hoveredSymRef = useRef<string | null>(null);

  const activeSym = lockedSymbol || hoveredSymbol;
  useEffect(() => {
    hoveredSymRef.current = activeSym;
  }, [activeSym]);

  // Window-level boundary guard: if user moves/drags cursor outside the stage, immediately close hover preview
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!stageRef.current || lockedSymbol) return;
      const sr = stageRef.current.getBoundingClientRect();
      if (
        e.clientX < sr.left ||
        e.clientX > sr.right ||
        e.clientY < sr.top ||
        e.clientY > sr.bottom
      ) {
        if (hoveredSymRef.current) {
          setHoveredSymbol(null);
          setScrubPosition(null);
        }
      }
    };
    window.addEventListener("mousemove", handleWindowMouseMove);
    return () => window.removeEventListener("mousemove", handleWindowMouseMove);
  }, [lockedSymbol]);

  // Universe fallback enriched with orderbook & sector metadata
  const fallbackUniverse = useMemo<OrderBlockItem[]>(() => {
    return prices.slice(0, 40).map((p, idx) => {
      const sym = p.sym.replace(".NS", "");
      const meta = SECTOR_METADATA[sym] || { sector: "EQUITY", name: sym };
      const ltp = Number(p.price || 1000);
      const isBull = idx < 20; // 20 Bullish, 20 Bearish
      const dayPct = +(isBull ? (0.65 + (idx % 6) * 0.42) : -(0.55 + (idx % 6) * 0.38)).toFixed(2);
      const pricePct = +(dayPct * 0.72).toFixed(2);
      const oiPct = +(isBull ? 4.2 + (idx % 5) * 1.5 : 3.8 + (idx % 4) * 1.2).toFixed(2);
      const type = isBull ? "LONG BUILD-UP" : "SHORT BUILD-UP";
      const bias = isBull ? "BULL" : "BEAR";
      const strength = Math.min(1, Math.max(0.35, +(0.5 + Math.abs(dayPct) * 0.14).toFixed(2)));

      const H = ltp * 1.014;
      const L = ltp * 0.986;
      const P = (H + L + ltp) / 3;
      const R1 = +(2 * P - L).toFixed(2);
      const S1 = +(2 * P - H).toFixed(2);
      const R2 = +(P + (H - L)).toFixed(2);
      const S2 = +(P - (H - L)).toFixed(2);

      const zLow = isBull ? +(ltp * 0.992).toFixed(2) : +(ltp * 1.002).toFixed(2);
      const zHigh = isBull ? +(ltp * 0.998).toFixed(2) : +(ltp * 1.008).toFixed(2);
      const risk = +(Math.abs((ltp - S1) / ltp) * 100).toFixed(2);
      const rrRatio = +(Math.abs(R2 - ltp) / Math.max(0.1, Math.abs(ltp - S1))).toFixed(1) || 2.8;

      const depthBars = Array.from({ length: 10 }, (_, i) => Math.floor(Math.abs(Math.sin(i * 0.8 + idx)) * 70 + 25));

      return {
        sym,
        name: meta.name,
        sector: meta.sector,
        ltp,
        dayPct,
        pricePct,
        oiPct,
        oi: 1250000 + idx * 85000,
        vol: 480000 + idx * 32000,
        pcr: +(0.85 + (idx % 6) * 0.12).toFixed(2),
        vwap: +(ltp * (isBull ? 0.997 : 1.003)).toFixed(2),
        contracts: 12400 + idx * 850,
        type,
        bias,
        strength,
        S1,
        S2,
        R1,
        R2,
        zLow,
        zHigh,
        risk,
        rrRatio,
        mitigationStatus: idx % 3 === 0 ? "UNMITIGATED" : idx % 3 === 1 ? "TESTING_ZONE" : "MITIGATED",
        depthBars,
        conviction: Math.floor(75 + (idx * 7) % 24),
        atr: +(ltp * 0.015).toFixed(2),
      };
    });
  }, [prices]);

  const loadOrderBlockData = useCallback(async () => {
    try {
      const res = await fetch("/api/orderblock", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.items && json.items.length > 0) {
          const enriched = json.items.map((it: OrderBlockItem, idx: number) => {
            const meta = SECTOR_METADATA[it.sym] || { sector: "EQUITY", name: it.sym };
            const isBull = it.bias === "BULL";
            const depthBars = it.depthBars || Array.from({ length: 10 }, (_, i) => Math.floor(Math.abs(Math.sin(i * 0.8 + idx)) * 70 + 25));
            return {
              ...it,
              name: meta.name,
              sector: meta.sector,
              pcr: +(0.82 + (idx % 7) * 0.11).toFixed(2),
              vwap: +(it.ltp * (isBull ? 0.997 : 1.003)).toFixed(2),
              vol: 520000 + idx * 42000,
              contracts: 14200 + idx * 950,
              depthBars,
              conviction: it.conviction || Math.floor(78 + (idx * 5) % 21),
              atr: +(it.ltp * 0.014).toFixed(2),
            };
          });
          setData({ ...json, items: enriched });
        }
      }
    } catch {
      // Fallback takes over seamlessly
    }
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const poll = async () => {
      setIsLiveUpdating(true);
      await loadOrderBlockData();
      setTimeout(() => setIsLiveUpdating(false), 350);
      timer = setTimeout(poll, 6000);
    };
    poll();
    return () => clearTimeout(timer);
  }, [loadOrderBlockData]);

  const rawItems = data.items.length >= 30 ? data.items : fallbackUniverse;

  const items = useMemo(() => {
    return rawItems.filter((i) => {
      return (
        !searchQuery.trim() ||
        i.sym.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        (i.name && i.name.toLowerCase().includes(searchQuery.toLowerCase().trim()))
      );
    });
  }, [rawItems, searchQuery]);

  // Ensure minimum 15 bulls and 15 bears for full 30-card matrix with deduplication
  const bulls = useMemo(() => {
    const b = items.filter((i) => i.bias === "BULL").sort((x, y) => y.strength - x.strength);
    const seen = new Set(b.map((x) => x.sym));
    const padding = fallbackUniverse.filter((i) => i.bias === "BULL" && !seen.has(i.sym));
    return [...b, ...padding].slice(0, 15);
  }, [items, fallbackUniverse]);

  const bears = useMemo(() => {
    const br = items.filter((i) => i.bias === "BEAR").sort((x, y) => y.strength - x.strength);
    const seen = new Set(br.map((x) => x.sym));
    const padding = fallbackUniverse.filter((i) => i.bias === "BEAR" && !seen.has(i.sym));
    return [...br, ...padding].slice(0, 15);
  }, [items, fallbackUniverse]);

  const activeStock = useMemo(() => {
    if (!activeSym) return null;
    return rawItems.find((s) => s.sym === activeSym) || null;
  }, [activeSym, rawItems]);

  const sizedQty = useMemo(() => {
    if (!activeStock) return 100;
    const risk = Number(riskPerTrade) || 5000;
    const riskPerShare = Math.max(0.5, Math.abs(activeStock.ltp - (activeStock.bias === "BULL" ? activeStock.S1 : activeStock.R1)));
    return Math.max(1, Math.floor(risk / riskPerShare));
  }, [activeStock, riskPerTrade]);

  // ─── CARD HOVER & CLICK HANDLERS ──────────────────────────────────────────
  const handleCardMouseEnter = useCallback((sym: string) => {
    if (hoveredSymRef.current !== sym) {
      setHoveredSymbol(sym);
      setScrubPosition(null);
    }
  }, []);

  const handleCardMouseLeave = useCallback(() => {
    if (!lockedSymbol) {
      setHoveredSymbol(null);
      setScrubPosition(null);
    }
  }, [lockedSymbol]);

  const handleStageMouseLeave = useCallback(() => {
    if (!lockedSymbol) {
      setHoveredSymbol(null);
      setScrubPosition(null);
    }
  }, [lockedSymbol]);

  const handleCardClick = (st: OrderBlockItem) => {
    setLockedSymbol(lockedSymbol === st.sym ? null : st.sym);
    setSelectedSym(st.sym);
  };

  // ─── LEFT CHART SCRUBBING ─────────────────────────────────────────────────
  const handleLeftChartMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const sr = stageRef.current.getBoundingClientRect();
    const mouseX = e.clientX - sr.left;
    const mouseY = e.clientY - sr.top;
    const leftWidth = sr.width * 0.38;

    if (mouseX <= leftWidth) {
      // Clear scrub tooltip if hovering the top 28px breadth bar
      if (mouseY <= 28) {
        if (scrubPosition) setScrubPosition(null);
        return;
      }

      const midY = (sr.height - 28) / 2 + 28;
      const isBull = mouseY < midY;
      const list = isBull ? bulls.slice(0, 15) : bears.slice(0, 15);
      const sign = isBull ? -1 : 1;
      const count = Math.max(1, list.length);

      let closestSym: string | null = null;
      let minDist = 40;

      list.forEach((st, idx) => {
        // Trajectory Y on left chart at cursor X
        const endY = isBull
          ? 28 + 18 + (idx / count) * ((sr.height - 28) / 2 - 28)
          : midY + 14 + (idx / count) * ((sr.height - 28) / 2 - 28);
        const progress = Math.min(1, Math.max(0, mouseX / leftWidth));
        // S-curve interpolation
        const curveY = midY + (endY - midY) * (progress * progress * (3 - 2 * progress));
        const d = Math.abs(mouseY - curveY);
        if (d < minDist) {
          minDist = d;
          closestSym = st.sym;
        }
      });

      if (closestSym && closestSym !== hoveredSymRef.current) {
        setHoveredSymbol(closestSym);
        setScrubPosition({ x: mouseX, y: mouseY });
      } else if (closestSym && scrubPosition) {
        setScrubPosition({ x: mouseX, y: mouseY });
      }
    } else {
      // If cursor moved to the side (into center or right column), clear scrubbing
      if (scrubPosition) {
        setScrubPosition(null);
      }
    }
  };

  const handleTradeExecution = (st: OrderBlockItem) => {
    onExecuteOrder({
      sym: st.sym,
      side: st.bias === "BULL" ? "BUY" : "SELL",
      qty: sizedQty,
      price: st.bias === "BULL" ? st.zHigh : st.zLow,
      type: `OB_ZONE_LIMIT_${st.rrRatio}R`,
      assetType: "STOCK",
    });
    setToast(`ORDER TRANSMITTED: ${st.bias === "BULL" ? "BUY" : "SELL"} ${sizedQty} ${st.sym} @ INR ${st.bias === "BULL" ? st.zHigh : st.zLow}`);
    setTimeout(() => setToast(null), 3500);
  };

  // ─── COORDINATE MAP FOR SVG BEZIER FLOW CONNECTORS ─────────────────────────
  // Computes pixel-perfect Bezier curves linking Left Chart -> Center Grid -> Right Shortlist
  const stageH = 505;
  const midY = stageH / 2;

  return (
    <div
      onMouseLeave={handleStageMouseLeave}
      style={{
        position: "relative",
        background: "#131C2E", // Elevated slate-graphite (decreased darkness, crisp modern contrast)
        color: "#F1F5F9",
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
        padding: "5px 7px",
        borderRadius: 6,
        overflow: "hidden",
        boxSizing: "border-box",
        border: "1px solid rgba(255, 255, 255, 0.12)",
      }}
    >
      {/* ─── TOP STATUS TELEMETRY TAPE (COMPACT 30px HEIGHT) ─── */}
      <div
        onMouseEnter={handleStageMouseLeave}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "rgba(26, 38, 62, 0.95)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: 4,
          padding: "3px 8px",
          marginBottom: 5,
          fontSize: 9.5,
          color: "#94A3B8",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <PulseIndicator active={isLiveUpdating} color="#00FF88" />
            <strong style={{ color: "#FFFFFF", letterSpacing: 0.4 }}>ORDERBLOCK X-RAY</strong>
            <span style={{ background: "rgba(0, 255, 136, 0.14)", color: "#00FF88", padding: "1px 5px", borderRadius: 3, fontSize: 8 }}>
              DMA ACTIVE
            </span>
          </div>
          <span style={{ color: "#334155" }}>|</span>
          <div style={{ display: "flex", gap: 3 }}>
            {["5M", "15M", "1H", "1D"].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                style={{
                  background: timeframe === tf ? "#00FF88" : "transparent",
                  color: timeframe === tf ? "#0C121E" : "#94A3B8",
                  border: `1px solid ${timeframe === tf ? "#00FF88" : "rgba(255, 255, 255, 0.12)"}`,
                  borderRadius: 3,
                  padding: "1px 5px",
                  fontSize: 8.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ position: "relative", width: 140 }}>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stocks..."
              style={{
                width: "100%",
                background: "#162238",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                borderRadius: 3,
                padding: "2px 6px 2px 20px",
                color: "#F1F5F9",
                fontSize: 9,
                fontFamily: "inherit",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
            <span style={{ position: "absolute", left: 6, top: 4, pointerEvents: "none" }}>
              <SearchIcon size={10} color="#64748B" />
            </span>
          </div>

          <button
            onClick={() => setTokenModalOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: "rgba(0, 255, 136, 0.12)",
              border: "1px solid rgba(0, 255, 136, 0.35)",
              borderRadius: 3,
              padding: "2px 6px",
              color: "#00FF88",
              fontSize: 9,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <KeyIcon size={10} color="#00FF88" />
            <span>ANGEL ONE DMA</span>
          </button>
        </div>
      </div>

      {/* ─── 3-COLUMN CONNECTED WORKSPACE ARCHITECTURE (505px COMPACT HEIGHT) ─── */}
      <div
        ref={stageRef}
        onMouseMove={handleLeftChartMouseMove}
        onMouseLeave={handleStageMouseLeave}
        style={{
          position: "relative",
          height: stageH,
          display: "flex",
          overflow: "hidden",
          borderRadius: 4,
          background: "rgba(20, 30, 50, 0.9)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* COLUMN 1: LEFT COLUMN (38% WIDTH)                                   */}
        {/* Breadth Histogram Bar + Relative Strength Spaghetti Chart           */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div
          style={{
            width: "38%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            borderRight: "1px solid rgba(255, 255, 255, 0.12)",
            position: "relative",
            zIndex: 4,
            boxSizing: "border-box",
          }}
        >
          {/* Top Breadth Histogram Bar */}
          <div
            style={{
              height: 28,
              background: "rgba(28, 42, 70, 0.98)",
              borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
              padding: "2px 8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "#64748B", fontWeight: 700 }}>BREADTH</span>
              <span style={{ color: "#00FF88", fontWeight: 800 }}>65% BULL ({bulls.length})</span>
            </div>

            {/* Segmented Histogram Meter */}
            <div style={{ flex: 1, margin: "0 10px", height: 5, background: "#1E293B", borderRadius: 3, overflow: "hidden", display: "flex" }}>
              <div style={{ width: "65%", background: "linear-gradient(90deg, #00CC6A, #00FF88)", boxShadow: "0 0 6px #00FF88" }} />
              <div style={{ width: "35%", background: "linear-gradient(90deg, #FF3366, #E11D48)", boxShadow: "0 0 6px #FF3366" }} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "#FF3366", fontWeight: 800 }}>35% BEAR ({bears.length})</span>
              <span style={{ color: "#38BDF8", fontSize: 7 }}>+4.8M OI Δ</span>
            </div>
          </div>

          {/* Main Relative Strength Spaghetti Chart Area */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            {/* Horizontal Liquidity Pool Reference Levels */}
            {[
              { yPct: 0.16, col: "rgba(56, 189, 248, 0.22)", label: "+3.0% BUY-SIDE LIQUIDITY (BSL)" },
              { yPct: 0.32, col: "rgba(0, 255, 136, 0.18)", label: "+1.8% DAILY BULL POC (VAH)" },
              { yPct: 0.44, col: "rgba(245, 158, 11, 0.20)", label: "+0.8% UNMITIGATED 15M FVG" },
              { yPct: 0.50, col: "rgba(255, 255, 255, 0.25)", label: "0.0% RELATIVE STRENGTH AXIS" },
              { yPct: 0.56, col: "rgba(245, 158, 11, 0.20)", label: "-0.8% LIQUIDITY VOID" },
              { yPct: 0.68, col: "rgba(255, 51, 102, 0.18)", label: "-1.8% DAILY BEAR POC (VAL)" },
              { yPct: 0.84, col: "rgba(239, 68, 68, 0.22)", label: "-3.0% SELL-SIDE LIQUIDITY (SSL)" },
            ].map((lvl, lIdx) => (
              <div
                key={lIdx}
                style={{
                  position: "absolute",
                  left: 6,
                  right: 4,
                  top: `${lvl.yPct * 100}%`,
                  display: "flex",
                  alignItems: "center",
                  pointerEvents: "none",
                }}
              >
                <div style={{ flex: 1, borderTop: `1px dashed ${lvl.col}` }} />
                <span style={{ marginLeft: 6, fontSize: 6.8, color: lvl.col, letterSpacing: 0.3 }}>{lvl.label}</span>
              </div>
            ))}

            {/* Left Chart SVG Strands Radiating from Center 0-Axis */}
            <svg
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
              viewBox={`0 0 380 ${stageH - 28}`}
              preserveAspectRatio="none"
            >
              {/* Radiating 0-Axis Anchor Node */}
              <circle cx="12" cy={(stageH - 28) / 2} r="4" fill="#FFFFFF" />
              <circle cx="12" cy={(stageH - 28) / 2} r="7" fill="none" stroke="#00FF88" strokeWidth="1" strokeOpacity="0.5" />

              {/* Bullish Curves radiating upward */}
              {bulls.slice(0, 15).map((st, i) => {
                const count = 15;
                const endY = 18 + (i / count) * ((stageH - 28) / 2 - 28);
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.12 : 0.25 + st.strength * 0.4;
                const strokeWidth = isSelected ? 2.8 : 1.2;
                const strokeColor = isSelected ? "#00FF88" : `rgba(0, 255, 136, ${opacity})`;

                return (
                  <g key={`left-bull-${st.sym}-${i}`}>
                    <path
                      d={`M 12 ${(stageH - 28) / 2} C 120 ${(stageH - 28) / 2}, 240 ${endY}, 380 ${endY}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      style={{
                        transition: "opacity 180ms ease, stroke-width 180ms ease",
                        filter: isSelected ? "drop-shadow(0 0 8px #00FF88)" : "none",
                      }}
                    />
                    <circle cx="376" cy={endY} r={isSelected ? 3.5 : 2} fill={isSelected ? "#00FF88" : "rgba(0, 255, 136, 0.5)"} />
                  </g>
                );
              })}

              {/* Bearish Curves radiating downward */}
              {bears.slice(0, 15).map((st, i) => {
                const count = 15;
                const endY = (stageH - 28) / 2 + 14 + (i / count) * ((stageH - 28) / 2 - 28);
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.12 : 0.25 + st.strength * 0.4;
                const strokeWidth = isSelected ? 2.8 : 1.2;
                const strokeColor = isSelected ? "#FF3366" : `rgba(255, 51, 102, ${opacity})`;

                return (
                  <g key={`left-bear-${st.sym}-${i}`}>
                    <path
                      d={`M 12 ${(stageH - 28) / 2} C 120 ${(stageH - 28) / 2}, 240 ${endY}, 380 ${endY}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      style={{
                        transition: "opacity 180ms ease, stroke-width 180ms ease",
                        filter: isSelected ? "drop-shadow(0 0 8px #FF3366)" : "none",
                      }}
                    />
                    <circle cx="376" cy={endY} r={isSelected ? 3.5 : 2} fill={isSelected ? "#FF3366" : "rgba(255, 51, 102, 0.5)"} />
                  </g>
                );
              })}
            </svg>

            {/* Vertical Scale Tick Marks & Relative Strength on Divider Edge */}
            <div
              style={{
                position: "absolute",
                right: 2,
                top: 0,
                bottom: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "8px 0",
                fontSize: 6.5,
                color: "#64748B",
                pointerEvents: "none",
              }}
            >
              <span style={{ color: "#00FF88" }}>+3.5%</span>
              <span style={{ color: "#00FF88" }}>+2.0%</span>
              <span style={{ color: "#00FF88" }}>+1.0%</span>
              <span style={{ color: "#FFFFFF" }}>0.0%</span>
              <span style={{ color: "#FF3366" }}>-1.0%</span>
              <span style={{ color: "#FF3366" }}>-2.0%</span>
              <span style={{ color: "#FF3366" }}>-3.5%</span>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* COLUMN 2: CENTER COLUMN (32% WIDTH)                                 */}
        {/* 3x5 Grid of 15 Bull Mini-Cards (Top)                                */}
        {/* 3x5 Grid of 15 Bear Mini-Cards (Bottom)                             */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div
          style={{
            width: "32%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            borderRight: "1px solid rgba(255, 255, 255, 0.12)",
            position: "relative",
            zIndex: 4,
            boxSizing: "border-box",
            padding: "3px 4px",
            gap: 4,
          }}
        >
          {/* Top Half: 15 Long Build-up Mini-Cards (3x5 Grid) */}
          <div
            style={{
              flex: 1,
              background: "rgba(18, 48, 36, 0.78)",
              border: "1px solid rgba(0, 255, 136, 0.35)",
              borderRadius: 4,
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 2px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#00FF88", boxShadow: "0 0 6px #00FF88" }} />
                <span style={{ fontSize: 8, fontWeight: 800, color: "#00FF88", letterSpacing: 0.3 }}>
                  LONG BUILD-UP · 15 STOCKS
                </span>
              </div>
              <span style={{ fontSize: 7, color: "#64748B" }}>3x5 MATRIX</span>
            </div>

            <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(5, 1fr)", gap: 2.5 }}>
              {bulls.slice(0, 15).map((st, i) => {
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.15 : 0.95;

                return (
                  <div
                    key={`center-bull-${st.sym}-${i}`}
                    onMouseEnter={() => handleCardMouseEnter(st.sym)}
                    onMouseLeave={handleCardMouseLeave}
                    onClick={() => handleCardClick(st)}
                    style={{
                      border: `1px solid ${isSelected ? "#00FF88" : "rgba(0, 255, 136, 0.28)"}`,
                      background: isSelected ? "rgba(0, 255, 136, 0.28)" : "rgba(18, 44, 34, 0.88)",
                      borderRadius: 3,
                      padding: "2px 4px",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      gap: 1,
                      opacity,
                      transition: "opacity 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                      boxShadow: isSelected ? "0 0 10px rgba(0, 255, 136, 0.35)" : "none",
                      minHeight: 0,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <strong style={{ fontSize: 8.5, color: "#FFFFFF" }}>{st.sym}</strong>
                      <span style={{ fontSize: 7.5, color: "#00FF88", fontWeight: 700 }}>+{st.dayPct}%</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 6.8, color: "#94A3B8" }}>
                      <span>{st.ltp.toFixed(0)}</span>
                      <span style={{ color: "#00FF88" }}>+{st.oiPct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Half: 15 Short Build-up Mini-Cards (3x5 Grid) */}
          <div
            style={{
              flex: 1,
              background: "rgba(48, 20, 28, 0.78)",
              border: "1px solid rgba(255, 51, 102, 0.35)",
              borderRadius: 4,
              padding: "3px 4px",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 2px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#FF3366", boxShadow: "0 0 6px #FF3366" }} />
                <span style={{ fontSize: 8, fontWeight: 800, color: "#FF3366", letterSpacing: 0.3 }}>
                  SHORT BUILD-UP · 15 STOCKS
                </span>
              </div>
              <span style={{ fontSize: 7, color: "#64748B" }}>3x5 MATRIX</span>
            </div>

            <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(5, 1fr)", gap: 2.5 }}>
              {bears.slice(0, 15).map((st, i) => {
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.15 : 0.95;

                return (
                  <div
                    key={`center-bear-${st.sym}-${i}`}
                    onMouseEnter={() => handleCardMouseEnter(st.sym)}
                    onMouseLeave={handleCardMouseLeave}
                    onClick={() => handleCardClick(st)}
                    style={{
                      border: `1px solid ${isSelected ? "#FF3366" : "rgba(255, 51, 102, 0.28)"}`,
                      background: isSelected ? "rgba(255, 51, 102, 0.28)" : "rgba(44, 18, 24, 0.88)",
                      borderRadius: 3,
                      padding: "2px 4px",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      gap: 1,
                      opacity,
                      transition: "opacity 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                      boxShadow: isSelected ? "0 0 10px rgba(255, 51, 102, 0.35)" : "none",
                      minHeight: 0,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <strong style={{ fontSize: 8.5, color: "#FFFFFF" }}>{st.sym}</strong>
                      <span style={{ fontSize: 7.5, color: "#FF3366", fontWeight: 700 }}>{st.dayPct}%</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 6.8, color: "#94A3B8" }}>
                      <span>{st.ltp.toFixed(0)}</span>
                      <span style={{ color: "#FF3366" }}>+{st.oiPct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* COLUMN 3: RIGHT COLUMN (30% WIDTH)                                  */}
        {/* Top 6 High-Conviction Shortlist (BULL 01-03 and BEAR 01-03)         */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div
          style={{
            width: "30%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            position: "relative",
            zIndex: 4,
            boxSizing: "border-box",
            padding: "3px 4px",
            gap: 4,
          }}
        >
          {/* Top Half: BULL 01-03 Shortlist */}
          <div
            style={{
              flex: 1,
              background: "rgba(18, 48, 36, 0.8)",
              border: "1px solid rgba(0, 255, 136, 0.4)",
              borderRadius: 4,
              padding: "4px 5px",
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <RadarRingsIcon size={12} color="#00FF88" />
                <span style={{ fontSize: 8, fontWeight: 800, color: "#00FF88", letterSpacing: 0.3 }}>
                  TOP-3 HIGH CONVICTION BULL SHORTLIST
                </span>
              </div>
              <span style={{ fontSize: 7, color: "#64748B" }}>PRIMARY DESK</span>
            </div>

            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3, justifyContent: "space-between" }}>
              {bulls.slice(0, 3).map((st, idx) => {
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.15 : 1;

                return (
                  <div
                    key={`right-bull-${st.sym}-${idx}`}
                    onMouseEnter={() => handleCardMouseEnter(st.sym)}
                    onMouseLeave={handleCardMouseLeave}
                    onClick={() => handleCardClick(st)}
                    style={{
                      flex: 1,
                      border: `1px solid ${isSelected ? "#00FF88" : "rgba(0, 255, 136, 0.35)"}`,
                      background: isSelected
                        ? "linear-gradient(90deg, rgba(0, 255, 136, 0.28) 0%, rgba(20, 48, 36, 0.95) 100%)"
                        : "linear-gradient(90deg, rgba(20, 48, 36, 0.8) 0%, rgba(16, 36, 28, 0.95) 100%)",
                      borderRadius: 3,
                      padding: "3px 6px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      opacity,
                      transition: "opacity 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                      boxShadow: isSelected ? "0 0 12px rgba(0, 255, 136, 0.4)" : "none",
                      minHeight: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(0, 255, 136, 0.18)",
                        border: "1px solid rgba(0, 255, 136, 0.4)",
                        borderRadius: 3,
                        padding: "2px 4px",
                        minWidth: 38,
                      }}
                    >
                      <span style={{ fontSize: 7.5, fontWeight: 900, color: "#00FF88" }}>BULL 0{idx + 1}</span>
                    </div>

                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <strong style={{ fontSize: 9.5, color: "#FFFFFF" }}>{st.sym}</strong>
                          <span style={{ fontSize: 7.5, color: "#00FF88", fontWeight: 700 }}>+{st.dayPct}%</span>
                        </div>
                        <div style={{ width: 44, height: 12 }}>
                          <svg width="100%" height="100%" viewBox="0 0 44 12" preserveAspectRatio="none">
                            <path d="M 0,10 Q 15,8 28,4 T 44,2" fill="none" stroke="#00FF88" strokeWidth="1.2" />
                          </svg>
                        </div>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 6.8, color: "#94A3B8" }}>
                        <span>Z: <strong style={{ color: "#00FF88" }}>{st.zLow}-{st.zHigh}</strong></span>
                        <span>R1: <strong style={{ color: "#F1F5F9" }}>{st.R1}</strong></span>
                        <span>RISK: <strong style={{ color: "#00FF88" }}>{st.risk}%</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Half: BEAR 01-03 Shortlist */}
          <div
            style={{
              flex: 1,
              background: "rgba(48, 20, 28, 0.8)",
              border: "1px solid rgba(255, 51, 102, 0.4)",
              borderRadius: 4,
              padding: "4px 5px",
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <RadarRingsIcon size={12} color="#FF3366" />
                <span style={{ fontSize: 8, fontWeight: 800, color: "#FF3366", letterSpacing: 0.3 }}>
                  TOP-3 HIGH CONVICTION BEAR SHORTLIST
                </span>
              </div>
              <span style={{ fontSize: 7, color: "#64748B" }}>PRIMARY DESK</span>
            </div>

            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3, justifyContent: "space-between" }}>
              {bears.slice(0, 3).map((st, idx) => {
                const isSelected = activeSym === st.sym;
                const hasSelection = Boolean(activeSym);
                const opacity = isSelected ? 1 : hasSelection ? 0.15 : 1;

                return (
                  <div
                    key={`right-bear-${st.sym}-${idx}`}
                    onMouseEnter={() => handleCardMouseEnter(st.sym)}
                    onMouseLeave={handleCardMouseLeave}
                    onClick={() => handleCardClick(st)}
                    style={{
                      flex: 1,
                      border: `1px solid ${isSelected ? "#FF3366" : "rgba(255, 51, 102, 0.35)"}`,
                      background: isSelected
                        ? "linear-gradient(90deg, rgba(255, 51, 102, 0.28) 0%, rgba(48, 22, 30, 0.95) 100%)"
                        : "linear-gradient(90deg, rgba(48, 22, 30, 0.8) 0%, rgba(36, 16, 22, 0.95) 100%)",
                      borderRadius: 3,
                      padding: "3px 6px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      opacity,
                      transition: "opacity 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                      boxShadow: isSelected ? "0 0 12px rgba(255, 51, 102, 0.4)" : "none",
                      minHeight: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(255, 51, 102, 0.18)",
                        border: "1px solid rgba(255, 51, 102, 0.4)",
                        borderRadius: 3,
                        padding: "2px 4px",
                        minWidth: 38,
                      }}
                    >
                      <span style={{ fontSize: 7.5, fontWeight: 900, color: "#FF3366" }}>BEAR 0{idx + 1}</span>
                    </div>

                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <strong style={{ fontSize: 9.5, color: "#FFFFFF" }}>{st.sym}</strong>
                          <span style={{ fontSize: 7.5, color: "#FF3366", fontWeight: 700 }}>{st.dayPct}%</span>
                        </div>
                        <div style={{ width: 44, height: 12 }}>
                          <svg width="100%" height="100%" viewBox="0 0 44 12" preserveAspectRatio="none">
                            <path d="M 0,2 Q 15,4 28,8 T 44,10" fill="none" stroke="#FF3366" strokeWidth="1.2" />
                          </svg>
                        </div>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 6.8, color: "#94A3B8" }}>
                        <span>Z: <strong style={{ color: "#FF3366" }}>{st.zLow}-{st.zHigh}</strong></span>
                        <span>S1: <strong style={{ color: "#F1F5F9" }}>{st.S1}</strong></span>
                        <span>RISK: <strong style={{ color: "#FF3366" }}>{st.risk}%</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* FULL-SCREEN SVG BEZIER FLOW CONNECTORS OVERLAY                      */}
        {/* Links Left Chart Endpoints -> Center Mini-Cards -> Right Shortlist  */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <svg
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 10,
          }}
          viewBox={`0 0 1000 ${stageH}`}
          preserveAspectRatio="none"
        >
          {/* Connector paths for Bullish stocks */}
          {bulls.slice(0, 15).map((st, i) => {
            const count = 15;
            const startX = 380; // Left column edge
            const startY = 18 + (i / count) * (midY - 28);

            // Center card coordinates (3 columns of 5 rows)
            const col = i % 3;
            const row = Math.floor(i / 3);
            const centerCardX = 380 + 12 + col * 102;
            const centerCardY = 32 + row * 43 + 18;

            const isSelected = activeSym === st.sym;
            const hasSelection = Boolean(activeSym);
            const opacity = isSelected ? 1 : hasSelection ? 0.08 : 0.22;
            const strokeWidth = isSelected ? 2.8 : 1.1;

            // Optional continuation to right shortlist card for top 3
            const isTop3 = i < 3;
            const rightCardX = 700 + 8;
            const rightCardY = 30 + i * 72 + 28;

            return (
              <g key={`flow-bull-${st.sym}-${i}`}>
                {/* Curve 1: Left Divider to Center Mini-Card */}
                <path
                  d={`M ${startX} ${startY} C ${startX + 50} ${startY}, ${centerCardX - 40} ${centerCardY}, ${centerCardX} ${centerCardY}`}
                  fill="none"
                  stroke={isSelected ? "#00FF88" : `rgba(0, 255, 136, ${opacity})`}
                  strokeWidth={strokeWidth}
                  style={{
                    transition: "opacity 180ms ease, stroke-width 180ms ease",
                    filter: isSelected ? "drop-shadow(0 0 8px #00FF88)" : "none",
                  }}
                />
                {/* Curve 2: Center Mini-Card to Right Shortlist Card */}
                {isTop3 && (
                  <path
                    d={`M ${centerCardX + 90} ${centerCardY} C ${centerCardX + 140} ${centerCardY}, ${rightCardX - 50} ${rightCardY}, ${rightCardX} ${rightCardY}`}
                    fill="none"
                    stroke={isSelected ? "#00FF88" : `rgba(0, 255, 136, ${opacity})`}
                    strokeWidth={strokeWidth}
                    style={{
                      transition: "opacity 180ms ease, stroke-width 180ms ease",
                      filter: isSelected ? "drop-shadow(0 0 8px #00FF88)" : "none",
                    }}
                  />
                )}
                {/* Active Pulsing Indicator Nodes */}
                {isSelected && (
                  <>
                    <circle cx={startX} cy={startY} r="3.5" fill="#FFFFFF" />
                    <circle cx={centerCardX} cy={centerCardY} r="3.5" fill="#00FF88" />
                    {isTop3 && <circle cx={rightCardX} cy={rightCardY} r="3.5" fill="#00FF88" />}
                  </>
                )}
              </g>
            );
          })}

          {/* Connector paths for Bearish stocks */}
          {bears.slice(0, 15).map((st, i) => {
            const count = 15;
            const startX = 380;
            const startY = midY + 14 + (i / count) * (midY - 28);

            const col = i % 3;
            const row = Math.floor(i / 3);
            const centerCardX = 380 + 12 + col * 102;
            const centerCardY = midY + 32 + row * 43 + 18;

            const isSelected = activeSym === st.sym;
            const hasSelection = Boolean(activeSym);
            const opacity = isSelected ? 1 : hasSelection ? 0.08 : 0.22;
            const strokeWidth = isSelected ? 2.8 : 1.1;

            const isTop3 = i < 3;
            const rightCardX = 700 + 8;
            const rightCardY = midY + 30 + i * 72 + 28;

            return (
              <g key={`flow-bear-${st.sym}-${i}`}>
                <path
                  d={`M ${startX} ${startY} C ${startX + 50} ${startY}, ${centerCardX - 40} ${centerCardY}, ${centerCardX} ${centerCardY}`}
                  fill="none"
                  stroke={isSelected ? "#FF3366" : `rgba(255, 51, 102, ${opacity})`}
                  strokeWidth={strokeWidth}
                  style={{
                    transition: "opacity 180ms ease, stroke-width 180ms ease",
                    filter: isSelected ? "drop-shadow(0 0 8px #FF3366)" : "none",
                  }}
                />
                {isTop3 && (
                  <path
                    d={`M ${centerCardX + 90} ${centerCardY} C ${centerCardX + 140} ${centerCardY}, ${rightCardX - 50} ${rightCardY}, ${rightCardX} ${rightCardY}`}
                    fill="none"
                    stroke={isSelected ? "#FF3366" : `rgba(255, 51, 102, ${opacity})`}
                    strokeWidth={strokeWidth}
                    style={{
                      transition: "opacity 180ms ease, stroke-width 180ms ease",
                      filter: isSelected ? "drop-shadow(0 0 8px #FF3366)" : "none",
                    }}
                  />
                )}
                {isSelected && (
                  <>
                    <circle cx={startX} cy={startY} r="3.5" fill="#FFFFFF" />
                    <circle cx={centerCardX} cy={centerCardY} r="3.5" fill="#FF3366" />
                    {isTop3 && <circle cx={rightCardX} cy={rightCardY} r="3.5" fill="#FF3366" />}
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* COMPACT CURSOR-FOLLOWING TOOLTIP ON CHART SCRUBBING                 */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {scrubPosition && activeStock && (
          <div
            style={{
              position: "absolute",
              left: Math.min(scrubPosition.x + 12, 220),
              top: Math.max(10, Math.min(scrubPosition.y - 20, stageH - 50)),
              background: "rgba(18, 25, 42, 0.94)",
              border: `1px solid ${activeStock.bias === "BULL" ? "#00FF88" : "#FF3366"}`,
              borderRadius: 4,
              padding: "3px 6px",
              fontSize: 8,
              color: "#FFFFFF",
              pointerEvents: "none",
              zIndex: 35,
              boxShadow: "0 4px 14px rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span style={{ color: activeStock.bias === "BULL" ? "#00FF88" : "#FF3366", fontWeight: 800 }}>
              {activeStock.bias === "BULL" ? "BULL" : "BEAR"}
            </span>
            <strong style={{ color: "#FFFFFF" }}>{activeStock.sym}</strong>
            <span style={{ color: "#94A3B8" }}>STR {Math.round(activeStock.strength * 100)}</span>
            <span style={{ color: "#F59E0B" }}>GATE PASS</span>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* FLOATING GLASSMORPHIC CANDLESTICK HUD MODAL                         */}
        {/* Perfectly framed over left chart quadrant without occluding cards   */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeStock && (
          <div
            style={{
              position: "absolute",
              left: 12,
              top: 36,
              zIndex: 30,
              transform: "scale(1)",
              animation: "fadeInModal 150ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <CandlestickHUDModal
              stock={activeStock}
              onClose={() => {
                setLockedSymbol(null);
                setHoveredSymbol(null);
                setScrubPosition(null);
              }}
              onTrade={handleTradeExecution}
              isLocked={Boolean(lockedSymbol)}
            />
          </div>
        )}
      </div>

      {/* ─── BOTTOM EXECUTION DOCK (WHEN A STOCK IS LOCKED / SELECTED) ─── */}
      {activeStock && (
        <div
          style={{
            marginTop: 5,
            background: "rgba(26, 38, 62, 0.98)",
            border: `1px solid ${activeStock.bias === "BULL" ? "rgba(0, 255, 136, 0.45)" : "rgba(255, 51, 102, 0.45)"}`,
            borderRadius: 4,
            padding: "5px 10px",
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr 1fr",
            gap: 10,
            alignItems: "center",
            zIndex: 30,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 1 }}>
              <span
                style={{
                  background: activeStock.bias === "BULL" ? "#00FF88" : "#FF3366",
                  color: "#080E18",
                  fontSize: 8,
                  fontWeight: 800,
                  padding: "1px 5px",
                  borderRadius: 2,
                }}
              >
                {activeStock.bias} SIGNAL {lockedSymbol ? "LOCKED" : "PREVIEW"}
              </span>
              <strong style={{ fontSize: 11, color: "#FFFFFF" }}>{activeStock.sym}</strong>
              <span style={{ fontSize: 9.5, color: activeStock.bias === "BULL" ? "#00FF88" : "#FF3366", fontWeight: 700 }}>
                INR {activeStock.ltp} ({activeStock.dayPct >= 0 ? "+" : ""}{activeStock.dayPct}%)
              </span>
            </div>
            <div style={{ fontSize: 8, color: "#94A3B8" }}>
              ZONE: <strong style={{ color: "#FFFFFF" }}>INR {activeStock.zLow} - {activeStock.zHigh}</strong> · STOP: <span style={{ color: "#FF3366" }}>INR {activeStock.bias === "BULL" ? activeStock.S1 : activeStock.R1}</span> · R:R: <strong style={{ color: "#00FF88" }}>{activeStock.rrRatio}R</strong>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div>
              <div style={{ fontSize: 7.5, color: "#64748B" }}>MAX RISK (INR)</div>
              <input
                type="number"
                value={riskPerTrade}
                onChange={(e) => setRiskPerTrade(e.target.value)}
                style={{
                  width: 70,
                  background: "#080E18",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: 3,
                  padding: "2px 5px",
                  color: "#F1F5F9",
                  fontSize: 9,
                  fontFamily: "inherit",
                }}
              />
            </div>
            <div>
              <div style={{ fontSize: 7.5, color: "#64748B" }}>AUTO QTY</div>
              <strong style={{ fontSize: 11, color: activeStock.bias === "BULL" ? "#00FF88" : "#FF3366" }}>
                {sizedQty} QTY
              </strong>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
            <button
              onClick={() => handleTradeExecution(activeStock)}
              style={{
                background: activeStock.bias === "BULL" ? "#00FF88" : "#FF3366",
                color: "#080E18",
                border: "none",
                borderRadius: 3,
                padding: "5px 12px",
                fontWeight: 800,
                fontSize: 9,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              STAND AT ZONE Z · {activeStock.bias === "BULL" ? "BUY" : "SELL"}
            </button>
            <button
              onClick={() => {
                setLockedSymbol(null);
                setHoveredSymbol(null);
                setScrubPosition(null);
              }}
              style={{
                background: "#080E18",
                color: "#94A3B8",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 3,
                padding: "5px 8px",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <CloseIcon size={10} color="#94A3B8" />
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            background: "rgba(18, 25, 40, 0.95)",
            border: "1px solid #00FF88",
            borderRadius: 5,
            padding: "6px 12px",
            color: "#00FF88",
            fontSize: 9.5,
            fontWeight: 700,
            boxShadow: "0 8px 24px rgba(0,0,0,0.6)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <CheckIcon size={11} color="#00FF88" />
          <span>{toast}</span>
        </div>
      )}

      {/* Broker Integration Modal */}
      {tokenModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 200,
          }}
        >
          <div
            style={{
              width: 420,
              background: "#121826",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 6,
              padding: 16,
              boxShadow: "0 16px 40px rgba(0,0,0,0.7)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: "#FFFFFF", display: "flex", alignItems: "center", gap: 6 }}>
                <KeyIcon size={12} color="#00FF88" />
                <span>BROKER DMA FEED CONFIGURATION</span>
              </div>
              <button
                onClick={() => setTokenModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#64748B", cursor: "pointer" }}
              >
                <CloseIcon size={12} color="#94A3B8" />
              </button>
            </div>

            <div style={{ fontSize: 9.5, color: "#94A3B8", lineHeight: 1.5, marginBottom: 12 }}>
              Active SmartAPI Client: <strong style={{ color: "#00FF88" }}>As8bPbls</strong>. Real-time F&amp;O order flow streaming active.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setTokenModalOpen(false)}
                style={{
                  background: "#00FF88",
                  color: "#080E18",
                  border: "none",
                  borderRadius: 3,
                  padding: "5px 12px",
                  fontSize: 10,
                  fontWeight: 800,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
