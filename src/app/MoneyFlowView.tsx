"use client";
import React, { useState, useMemo } from "react";
import { C, FONT_BODY, FONT_MONO } from "./terminalData";

// ─────────────────────────────────────────────────────────────────────────────
// DATASETS: 23 SECTORS & TOP 16 STOCKS (EXACT MATCH TO SANKEY MONEY FLOW)
// ─────────────────────────────────────────────────────────────────────────────
interface SectorFlowRow {
  id: string;
  name: string;
  inflow: number; // in crores
  outflow: number; // in crores (positive magnitude)
  surge?: boolean;
}

const SECTORS_MONEY_FLOW: SectorFlowRow[] = [
  { id: "bank", name: "Bank", inflow: 12248, outflow: 10 },
  { id: "nbfc", name: "NBFC", inflow: 9166, outflow: 486 },
  { id: "auto", name: "Auto", inflow: 9169, outflow: 1589 },
  { id: "cap_mkts", name: "Cap mkts", inflow: 5656, outflow: 16 },
  { id: "psu_bank", name: "PSU Bank", inflow: 3802, outflow: 0 },
  { id: "new_age", name: "New-age", inflow: 3247, outflow: 542, surge: true },
  { id: "it", name: "IT", inflow: 2680, outflow: 487 },
  { id: "consumer", name: "Consumer", inflow: 2783, outflow: 706 },
  { id: "pharma", name: "Pharma", inflow: 2056, outflow: 1575 },
  { id: "cement", name: "Cement", inflow: 1417, outflow: 1 },
  { id: "realty", name: "Realty", inflow: 1220, outflow: 2 },
  { id: "infra", name: "Infra", inflow: 1338, outflow: 262 },
  { id: "metal", name: "Metal", inflow: 1127, outflow: 350 },
  { id: "fmcg", name: "FMCG", inflow: 1248, outflow: 766 },
  { id: "power", name: "Power", inflow: 967, outflow: 512 },
  { id: "insurance", name: "Insurance", inflow: 427, outflow: 136 },
  { id: "others", name: "Others", inflow: 0, outflow: 5 },
  { id: "logistics", name: "Logistics", inflow: 1151, outflow: 7 },
  { id: "telecom", name: "Telecom", inflow: 1344, outflow: 207 },
  { id: "oil_gas", name: "Oil & gas", inflow: 1731, outflow: 404 },
  { id: "defence", name: "Defence", inflow: 0, outflow: 1339 },
  { id: "chem", name: "Chem", inflow: 2451, outflow: 319 },
  { id: "cap_goods", name: "Cap goods", inflow: 6077, outflow: 2902 },
];

const TOP_INFLOW_STOCKS = [
  { sym: "ICICIBANK", val: 5382 },
  { sym: "HDFCBANK", val: 3779 },
  { sym: "BSE", val: 2830 },
  { sym: "BAJFINANCE", val: 2816 },
  { sym: "M&M", val: 2426 },
  { sym: "SBIN", val: 2075 },
  { sym: "MARUTI", val: 1392 },
  { sym: "ASHOKLEY", val: 1382 },
];

const TOP_OUTFLOW_STOCKS = [
  { sym: "CUMMINSIND", val: 2126 },
  { sym: "PIIND", val: 1723 },
  { sym: "BHARTIARTL", val: 803 },
  { sym: "APOLLOHOSP", val: 766 },
  { sym: "BHARATFORG", val: 696 },
  { sym: "ATHERENERG", val: 564 },
  { sym: "SOLARINDS", val: 510 },
  { sym: "NYKAA", val: 492 },
];

// ─────────────────────────────────────────────────────────────────────────────
// MONEY FLOW SANKEY COMPONENT (PIXEL-PERFECT RECREATION OF USER DIAGRAM)
// ─────────────────────────────────────────────────────────────────────────────
export function MoneyFlowSankeyGraph({
  onOpenStockInTerminal,
}: {
  onOpenStockInTerminal?: (sym: string, name: string, cat: string) => void;
}) {
  const [sessionMode, setSessionMode] = useState<"LAST" | "LIVE">("LAST");
  const [hoveredSector, setHoveredSector] = useState<string | null>(null);
  const [hoveredStock, setHoveredStock] = useState<string | null>(null);

  // SVG dimensions
  const svgWidth = 1040;
  const svgHeight = 820;

  // Sector baseline coordinates on the left
  const sectorCount = SECTORS_MONEY_FLOW.length; // 23
  const rowStartY = 45;
  const rowSpacing = 33;
  const sectorZeroX = 148; // zero axis for dual bars

  // Inflow and Outflow Collector Pillars in center
  const collectorX = 570;
  const inflowCollectorTopY = 175;
  const inflowCollectorBottomY = 475;
  const outflowCollectorTopY = 510;
  const outflowCollectorBottomY = 605;

  // Stocks coordinates on right
  const stockDotX = 638;
  const stockTextX = 654;
  const stockValX = 920;

  // Inflow stocks vertical positions
  const inflowStockStartY = 210;
  const inflowStockSpacing = 32;

  // Outflow stocks vertical positions
  const outflowStockStartY = 595;
  const outflowStockSpacing = 26;

  // Compute Bezier ribbon paths from sectors to collector
  const sectorRibbons = useMemo(() => {
    return SECTORS_MONEY_FLOW.map((sec, idx) => {
      const y = rowStartY + idx * rowSpacing;

      // Inflow ribbon
      let inflowPath: string | null = null;
      let inflowWidth = 0;
      if (sec.inflow > 0) {
        inflowWidth = Math.max(1.8, Math.min(14, (sec.inflow / 12248) * 14));
        // Target Y on inflow collector proportional to idx
        const targetCollectorY = inflowCollectorTopY + (idx / (sectorCount - 1)) * (inflowCollectorBottomY - inflowCollectorTopY);
        const startX = sectorZeroX + Math.min(75, (sec.inflow / 12248) * 75) + 38;
        const cp1X = startX + (collectorX - startX) * 0.45;
        const cp2X = startX + (collectorX - startX) * 0.85;
        inflowPath = `M ${startX} ${y} C ${cp1X} ${y}, ${cp2X} ${targetCollectorY}, ${collectorX} ${targetCollectorY}`;
      }

      // Outflow ribbon
      let outflowPath: string | null = null;
      let outflowWidth = 0;
      if (sec.outflow > 0) {
        outflowWidth = Math.max(1.5, Math.min(10, (sec.outflow / 2902) * 10));
        // Target Y on outflow collector
        const targetCollectorY = outflowCollectorTopY + (idx / (sectorCount - 1)) * (outflowCollectorBottomY - outflowCollectorTopY);
        const startX = sectorZeroX - Math.min(35, (sec.outflow / 2902) * 35) - 30;
        const cp1X = startX + (collectorX - startX) * 0.45;
        const cp2X = startX + (collectorX - startX) * 0.85;
        outflowPath = `M ${startX} ${y} C ${cp1X} ${y}, ${cp2X} ${targetCollectorY}, ${collectorX} ${targetCollectorY}`;
      }

      return {
        ...sec,
        y,
        inflowPath,
        inflowWidth,
        outflowPath,
        outflowWidth,
      };
    });
  }, []);

  return (
    <div
      style={{
        background: "#090D14",
        border: `1px solid ${C.proBorder}`,
        borderRadius: 8,
        padding: "16px 20px",
        fontFamily: FONT_BODY,
        color: C.text,
        position: "relative",
        boxShadow: "0 12px 36px rgba(0,0,0,0.45)",
      }}
    >
      {/* ─── TOP CONTROL BAR (MATCHING IMAGE HEADER) ─── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          paddingBottom: 12,
          borderBottom: `1px solid ${C.proBorder}`,
        }}
      >
        {/* Left: Wave Icon + Title + Legend */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.white} strokeWidth="2" strokeLinecap="round">
              <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
              <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
              <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
            </svg>
            <span style={{ fontSize: 16, fontWeight: 700, color: C.white, letterSpacing: "-0.01em" }}>Money flow</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 11, color: C.textSub, fontFamily: FONT_MONO }}>
            <span>Thickness = ₹ flow</span>
            <span>Speed = volume intensity</span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#F59E0B", display: "inline-block" }} />
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span>Glow = surge</span>
            </div>
          </div>
        </div>

        {/* Right: Last session toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={() => setSessionMode(sessionMode === "LAST" ? "LIVE" : "LAST")}
            style={{
              background: "#05070B",
              border: `1px solid ${C.proBorder}`,
              color: C.text,
              borderRadius: 6,
              padding: "5px 12px",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.textSub} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{sessionMode === "LAST" ? "Last session" : "Live session"}</span>
          </button>
        </div>
      </div>

      {/* ─── SANKEY FLOW SVG CANVAS ─── */}
      <div style={{ position: "relative", overflowX: "auto", minWidth: 900 }}>
        <svg width="100%" height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ display: "block" }}>
          <defs>
            {/* Stream gradient for inflow */}
            <linearGradient id="inflowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.1" />
              <stop offset="60%" stopColor="#10B981" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.6" />
            </linearGradient>

            {/* Stream gradient for outflow */}
            <linearGradient id="outflowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.08" />
              <stop offset="60%" stopColor="#EF4444" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.6" />
            </linearGradient>

            {/* Neon Glow Filters */}
            <filter id="surgeGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* ─── 1. CONVERGING INFLOW & OUTFLOW SANKEY RIBBONS ─── */}
          {sectorRibbons.map((sec) => {
            const isHovered = hoveredSector === sec.id;
            const isDimmed = hoveredSector && hoveredSector !== sec.id;

            return (
              <g key={sec.id} opacity={isDimmed ? 0.15 : 1} style={{ transition: "opacity 180ms ease" }}>
                {/* Inflow Ribbon */}
                {sec.inflowPath && (
                  <>
                    <path
                      d={sec.inflowPath}
                      fill="none"
                      stroke="url(#inflowGrad)"
                      strokeWidth={isHovered ? sec.inflowWidth * 1.5 : sec.inflowWidth}
                      opacity={0.45}
                    />
                    {/* Animated moving particle stream */}
                    <path
                      d={sec.inflowPath}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth={1.5}
                      strokeDasharray="3 10"
                      strokeLinecap="round"
                      className="flow-stream-inflow"
                      opacity={isHovered ? 1 : 0.8}
                    />
                  </>
                )}

                {/* Outflow Ribbon */}
                {sec.outflowPath && (
                  <>
                    <path
                      d={sec.outflowPath}
                      fill="none"
                      stroke="url(#outflowGrad)"
                      strokeWidth={isHovered ? sec.outflowWidth * 1.5 : sec.outflowWidth}
                      opacity={0.4}
                    />
                    {/* Animated moving particle stream */}
                    <path
                      d={sec.outflowPath}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth={1.4}
                      strokeDasharray="3 10"
                      strokeLinecap="round"
                      className="flow-stream-outflow"
                      opacity={isHovered ? 1 : 0.8}
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* ─── 2. DUAL COLLECTOR PILLARS (CENTER VERTICAL BARS) ─── */}
          {/* Upper Emerald Pillar (INFLOW) */}
          <rect
            x={collectorX - 5}
            y={inflowCollectorTopY}
            width={10}
            height={inflowCollectorBottomY - inflowCollectorTopY}
            rx={5}
            fill="#10B981"
          />

          {/* Lower Crimson Pillar (OUTFLOW) */}
          <rect
            x={collectorX - 5}
            y={outflowCollectorTopY}
            width={10}
            height={outflowCollectorBottomY - outflowCollectorTopY}
            rx={5}
            fill="#EF4444"
          />

          {/* ─── 3. FANNING OUT STREAMS (COLLECTOR PILLARS -> STOCKS) ─── */}
          {/* Fanning to Inflow Stocks */}
          {TOP_INFLOW_STOCKS.map((st, i) => {
            const stockY = inflowStockStartY + i * inflowStockSpacing;
            const startY = inflowCollectorTopY + (i / 7) * (inflowCollectorBottomY - inflowCollectorTopY);
            const pathD = `M ${collectorX + 5} ${startY} C ${collectorX + 40} ${startY}, ${stockDotX - 25} ${stockY}, ${stockDotX} ${stockY}`;
            const isHovered = hoveredStock === st.sym;

            return (
              <g key={st.sym}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  strokeDasharray="2 4"
                  strokeLinecap="round"
                  opacity={isHovered ? 1 : 0.65}
                />
              </g>
            );
          })}

          {/* Fanning to Outflow Stocks */}
          {TOP_OUTFLOW_STOCKS.map((st, i) => {
            const stockY = outflowStockStartY + i * outflowStockSpacing;
            const startY = outflowCollectorTopY + (i / 7) * (outflowCollectorBottomY - outflowCollectorTopY);
            const pathD = `M ${collectorX + 5} ${startY} C ${collectorX + 40} ${startY}, ${stockDotX - 25} ${stockY}, ${stockDotX} ${stockY}`;
            const isHovered = hoveredStock === st.sym;

            return (
              <g key={st.sym}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  strokeDasharray="2 4"
                  strokeLinecap="round"
                  opacity={isHovered ? 1 : 0.65}
                />
              </g>
            );
          })}

          {/* ─── 4. LEFT COLUMN: 23 SECTOR ROWS & DUAL BARS ─── */}
          {SECTORS_MONEY_FLOW.map((sec, idx) => {
            const y = rowStartY + idx * rowSpacing;
            const isHovered = hoveredSector === sec.id;

            // Bar math
            const maxInflow = 12248;
            const inWidth = sec.inflow > 0 ? Math.min(85, Math.max(6, (sec.inflow / maxInflow) * 85)) : 0;
            const maxOutflow = 2902;
            const outWidth = sec.outflow > 0 ? Math.min(38, Math.max(4, (sec.outflow / maxOutflow) * 38)) : 0;

            return (
              <g
                key={sec.id}
                onMouseEnter={() => setHoveredSector(sec.id)}
                onMouseLeave={() => setHoveredSector(null)}
                style={{ cursor: "pointer" }}
              >
                {/* Surge Icon for New-age */}
                {sec.surge && (
                  <g filter="url(#surgeGlow)">
                    <circle cx="18" cy={y} r="3" fill="#F59E0B" />
                    <line x1="18" y1={y - 8} x2="18" y2={y + 8} stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="2 2" />
                  </g>
                )}

                {/* Sector Name */}
                <text
                  x="96"
                  y={y + 4}
                  textAnchor="end"
                  fill={isHovered ? C.white : C.text}
                  fontSize="11.5"
                  fontWeight={isHovered ? "700" : "500"}
                  fontFamily={FONT_BODY}
                >
                  {sec.name}
                </text>

                {/* Negative Bar (Outflow - Red, extends left from zero line) */}
                {sec.outflow > 0 && (
                  <>
                    <rect
                      x={sectorZeroX - outWidth}
                      y={y - 3.5}
                      width={outWidth}
                      height={7}
                      rx={2}
                      fill="#EF4444"
                    />
                    <text
                      x={sectorZeroX - outWidth - 5}
                      y={y + 3.5}
                      textAnchor="end"
                      fill={C.textSub}
                      fontSize="9.5"
                      fontFamily={FONT_MONO}
                    >
                      -₹{sec.outflow.toLocaleString("en-IN")}
                    </text>
                  </>
                )}

                {/* Positive Bar (Inflow - Green, extends right from zero line) */}
                {sec.inflow > 0 && (
                  <>
                    <rect
                      x={sectorZeroX}
                      y={y - 3.5}
                      width={inWidth}
                      height={7}
                      rx={2}
                      fill="#10B981"
                    />
                    <text
                      x={sectorZeroX + inWidth + 5}
                      y={y + 3.5}
                      textAnchor="start"
                      fill={C.textSub}
                      fontSize="9.5"
                      fontFamily={FONT_MONO}
                    >
                      +₹{sec.inflow.toLocaleString("en-IN")}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* ─── 5. RIGHT COLUMN: INFLOW HEADER & TOP 8 STOCKS ─── */}
          {/* Inflow Section Header */}
          <circle cx="620" cy="155" r="4" fill="#10B981" />
          <text x="632" y="159" fill="#10B981" fontSize="10.5" fontWeight="800" fontFamily={FONT_MONO} letterSpacing="0.08em">
            INFLOW
          </text>
          <text x="618" y="190" fill={C.white} fontSize="24" fontWeight="800" fontFamily={FONT_MONO}>
            ₹64,177 cr
          </text>

          {/* 8 Inflow Stocks List */}
          {TOP_INFLOW_STOCKS.map((st, i) => {
            const stockY = inflowStockStartY + i * inflowStockSpacing;
            const isHovered = hoveredStock === st.sym;

            return (
              <g
                key={st.sym}
                onMouseEnter={() => setHoveredStock(st.sym)}
                onMouseLeave={() => setHoveredStock(null)}
                onClick={() => onOpenStockInTerminal && onOpenStockInTerminal(st.sym, st.sym, "EQUITY")}
                style={{ cursor: "pointer" }}
              >
                <circle cx={stockDotX} cy={stockY} r={isHovered ? 4.5 : 3.5} fill="#10B981" />
                <text
                  x={stockTextX}
                  y={stockY + 4}
                  fill={isHovered ? C.white : C.text}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily={FONT_MONO}
                >
                  {st.sym}
                </text>
                <text
                  x={stockValX}
                  y={stockY + 4}
                  textAnchor="end"
                  fill={isHovered ? C.green : C.textSub}
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily={FONT_MONO}
                >
                  +₹{st.val.toLocaleString("en-IN")} cr
                </text>
              </g>
            );
          })}

          {/* ─── 6. RIGHT COLUMN: OUTFLOW HEADER & TOP 8 STOCKS ─── */}
          {/* Outflow Section Header */}
          <circle cx="620" cy="530" r="4" fill="#EF4444" />
          <text x="632" y="534" fill="#EF4444" fontSize="10.5" fontWeight="800" fontFamily={FONT_MONO} letterSpacing="0.08em">
            OUTFLOW
          </text>
          <text x="618" y="565" fill={C.white} fontSize="24" fontWeight="800" fontFamily={FONT_MONO}>
            ₹21,536 cr
          </text>

          {/* 8 Outflow Stocks List */}
          {TOP_OUTFLOW_STOCKS.map((st, i) => {
            const stockY = outflowStockStartY + i * outflowStockSpacing;
            const isHovered = hoveredStock === st.sym;

            return (
              <g
                key={st.sym}
                onMouseEnter={() => setHoveredStock(st.sym)}
                onMouseLeave={() => setHoveredStock(null)}
                onClick={() => onOpenStockInTerminal && onOpenStockInTerminal(st.sym, st.sym, "EQUITY")}
                style={{ cursor: "pointer" }}
              >
                <circle cx={stockDotX} cy={stockY} r={isHovered ? 4.5 : 3.5} fill="#EF4444" />
                <text
                  x={stockTextX}
                  y={stockY + 4}
                  fill={isHovered ? C.white : C.text}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily={FONT_MONO}
                >
                  {st.sym}
                </text>
                <text
                  x={stockValX}
                  y={stockY + 4}
                  textAnchor="end"
                  fill={isHovered ? C.red : C.textSub}
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily={FONT_MONO}
                >
                  -₹{st.val.toLocaleString("en-IN")} cr
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* CSS Animations for Streaming Particle Trails */}
      <style>{`
        @keyframes flowParticlesInward {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes flowParticlesOutward {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        .flow-stream-inflow {
          animation: flowParticlesInward 1.35s linear infinite;
        }
        .flow-stream-outflow {
          animation: flowParticlesOutward 1.55s linear infinite;
        }
      `}</style>
    </div>
  );
}
