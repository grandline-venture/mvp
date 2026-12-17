"use client";
import React, { useState, useMemo, useEffect } from "react";
import { C, FONT_BODY, FONT_MONO } from "./terminalData";

interface MoneyFlowApiItem {
  sym: string;
  sector?: string;
  ltp: number;
  dayPct: number;
  vol: number;
  dataStatus?: string;
}

interface SectorFlowRow {
  id: string;
  name: string;
  inflow: number; // ₹ Cr (LTP * Vol on advancing stocks)
  outflow: number; // ₹ Cr (LTP * Vol on declining stocks)
  stockCount: number;
  advCount: number;
  surge: boolean;
}

interface StockFlowRow {
  sym: string;
  val: number; // ₹ Cr
  pct: number;
}

const MONEY_FLOW_SECTOR_MAP: Record<string, string> = {
  "HDFCBANK.NS": "Banking",
  "ICICIBANK.NS": "Banking",
  "SBIN.NS": "Banking",
  "AXISBANK.NS": "Banking",
  "KOTAKBANK.NS": "Banking",
  "TCS.NS": "IT Services",
  "INFY.NS": "IT Services",
  "WIPRO.NS": "IT Services",
  "HCLTECH.NS": "IT Services",
  "BAJFINANCE.NS": "Financials",
  "MARUTI.NS": "Auto",
  "M&M.NS": "Auto",
  "HAL.NS": "Defence",
  "BEL.NS": "Defence",
  "NTPC.NS": "Energy & Power",
  "ONGC.NS": "Energy & Power",
  "TATASTEEL.NS": "Metals",
  "JSWSTEEL.NS": "Metals",
  "LT.NS": "Industrials",
  "ADANIENT.NS": "Industrials",
  "BHARTIARTL.NS": "Telecom",
  "ITC.NS": "FMCG",
  "SUNPHARMA.NS": "Pharma",
  "RELIANCE.NS": "Conglomerate",
};

const MONEY_FLOW_SYMBOLS = Object.keys(MONEY_FLOW_SECTOR_MAP);

const SECTOR_ORDER = [
  "Banking",
  "IT Services",
  "Financials",
  "Auto",
  "Defence",
  "Energy & Power",
  "Metals",
  "Industrials",
  "Telecom",
  "FMCG",
  "Pharma",
  "Conglomerate",
];

function sectorDisplayName(sym: string, raw?: string): string {
  if (MONEY_FLOW_SECTOR_MAP[sym]) return MONEY_FLOW_SECTOR_MAP[sym];
  if (!raw) return "Other";
  return raw;
}

export function MoneyFlowSankeyGraph({
  onOpenStockInTerminal,
}: {
  onOpenStockInTerminal?: (sym: string, name: string, cat: string) => void;
}) {
  const [items, setItems] = useState<MoneyFlowApiItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [unavailable, setUnavailable] = useState<boolean>(false);
  const [marketOpen, setMarketOpen] = useState<boolean>(false);
  const [updatedLabel, setUpdatedLabel] = useState<string>("");
  const [hoveredSector, setHoveredSector] = useState<string | null>(null);
  const [hoveredStock, setHoveredStock] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    async function loadFlow() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/market?symbols=${encodeURIComponent(MONEY_FLOW_SYMBOLS.join(","))}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (cancelled) return;
        const quotesObj = json?.quotes || {};
        const rows: MoneyFlowApiItem[] = MONEY_FLOW_SYMBOLS.map((sym) => {
          const q = quotesObj[sym];
          if (!q || typeof q.price !== "number" || q.price <= 0) return null;
          return {
            sym: sym.replace(".NS", ""),
            sector: MONEY_FLOW_SECTOR_MAP[sym],
            ltp: Number(q.price),
            dayPct: typeof q.pct === "number" ? Number(q.pct) : 0,
            vol: typeof q.volumeNumber === "number" ? Number(q.volumeNumber) : 0,
            dataStatus: q.dataStatus,
          };
        }).filter(Boolean) as MoneyFlowApiItem[];

        if (rows.length > 0) {
          setItems(rows);
          setMarketOpen(Boolean(json?.marketSessions?.IN?.isTradingOpen));
          setUpdatedLabel(
            json?.timestamp
              ? new Date(json.timestamp).toLocaleTimeString("en-IN", { hour12: false, timeZone: "Asia/Kolkata" }) + " IST"
              : ""
          );
          setUnavailable(false);
        } else {
          setUnavailable(true);
        }
      } catch {
        if (!cancelled) setUnavailable(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadFlow();
    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  const { sectors, topInflow, topOutflow, totalInflowCr, totalOutflowCr } = useMemo(() => {
    const sectorMap = new Map<string, { inflow: number; outflow: number; count: number; adv: number; maxAbsPct: number }>();
    const advancingStocks: StockFlowRow[] = [];
    const decliningStocks: StockFlowRow[] = [];

    for (const item of items) {
      if (typeof item.ltp !== "number" || item.ltp <= 0 || typeof item.vol !== "number" || item.vol <= 0) {
        continue;
      }
      const sec = sectorDisplayName(`${item.sym}.NS`, item.sector);
      const turnoverCr = +((item.ltp * item.vol) / 1e7).toFixed(1);
      if (!Number.isFinite(turnoverCr) || turnoverCr <= 0) continue;

      const cur = sectorMap.get(sec) || { inflow: 0, outflow: 0, count: 0, adv: 0, maxAbsPct: 0 };
      cur.count += 1;
      cur.maxAbsPct = Math.max(cur.maxAbsPct, Math.abs(item.dayPct || 0));

      if ((item.dayPct ?? 0) >= 0) {
        cur.inflow += turnoverCr;
        cur.adv += 1;
        advancingStocks.push({ sym: item.sym, val: turnoverCr, pct: item.dayPct || 0 });
      } else {
        cur.outflow += turnoverCr;
        decliningStocks.push({ sym: item.sym, val: turnoverCr, pct: item.dayPct || 0 });
      }
      sectorMap.set(sec, cur);
    }

    const sectorRows: SectorFlowRow[] = Array.from(sectorMap.entries())
      .map(([name, s]) => ({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        name,
        inflow: Math.round(s.inflow),
        outflow: Math.round(s.outflow),
        stockCount: s.count,
        advCount: s.adv,
        surge: s.maxAbsPct >= 2.0,
      }))
      .sort((a, b) => {
        const ai = SECTOR_ORDER.indexOf(a.name);
        const bi = SECTOR_ORDER.indexOf(b.name);
        if (ai !== -1 && bi !== -1) return ai - bi;
        return b.inflow + b.outflow - (a.inflow + a.outflow);
      });

    advancingStocks.sort((a, b) => b.val - a.val);
    decliningStocks.sort((a, b) => b.val - a.val);

    const totalIn = advancingStocks.reduce((acc, s) => acc + s.val, 0);
    const totalOut = decliningStocks.reduce((acc, s) => acc + s.val, 0);

    return {
      sectors: sectorRows,
      topInflow: advancingStocks.slice(0, 8),
      topOutflow: decliningStocks.slice(0, 8),
      totalInflowCr: Math.round(totalIn),
      totalOutflowCr: Math.round(totalOut),
    };
  }, [items]);

  const svgWidth = 1140;
  const rowStartY = 48;
  const rowSpacing = 44;
  const sectorCount = Math.max(1, sectors.length);
  const svgHeight = Math.max(660, rowStartY + sectorCount * rowSpacing + 40);

  const sectorZeroX = 240;
  const ribbonStartX = 404;
  const collectorX = 650;
  const inflowCollectorTopY = 140;
  const inflowCollectorBottomY = 390;
  const outflowCollectorTopY = 430;
  const outflowCollectorBottomY = 580;

  const stockDotX = 718;
  const stockTextX = 734;
  const stockValX = 1090;
  const inflowStockStartY = 175;
  const inflowStockSpacing = 30;
  const outflowStockStartY = 475;
  const outflowStockSpacing = 28;

  const maxSectorIn = Math.max(...sectors.map((s) => s.inflow), 1);
  const maxSectorOut = Math.max(...sectors.map((s) => s.outflow), 1);

  const sectorRibbons = useMemo(() => {
    const denom = Math.max(1, sectors.length - 1);
    return sectors.map((sec, idx) => {
      const y = rowStartY + idx * rowSpacing;

      let inflowPath: string | null = null;
      let inflowWidth = 0;
      if (sec.inflow > 0) {
        inflowWidth = Math.max(2, Math.min(14, (sec.inflow / maxSectorIn) * 14));
        const targetCollectorY = inflowCollectorTopY + (idx / denom) * (inflowCollectorBottomY - inflowCollectorTopY);
        const cp1X = ribbonStartX + (collectorX - ribbonStartX) * 0.45;
        const cp2X = ribbonStartX + (collectorX - ribbonStartX) * 0.85;
        inflowPath = `M ${ribbonStartX} ${y} C ${cp1X} ${y}, ${cp2X} ${targetCollectorY}, ${collectorX} ${targetCollectorY}`;
      }

      let outflowPath: string | null = null;
      let outflowWidth = 0;
      if (sec.outflow > 0) {
        outflowWidth = Math.max(1.8, Math.min(11, (sec.outflow / maxSectorOut) * 11));
        const targetCollectorY = outflowCollectorTopY + (idx / denom) * (outflowCollectorBottomY - outflowCollectorTopY);
        const cp1X = ribbonStartX + (collectorX - ribbonStartX) * 0.45;
        const cp2X = ribbonStartX + (collectorX - ribbonStartX) * 0.85;
        outflowPath = `M ${ribbonStartX} ${y} C ${cp1X} ${y}, ${cp2X} ${targetCollectorY}, ${collectorX} ${targetCollectorY}`;
      }

      return { ...sec, y, inflowPath, inflowWidth, outflowPath, outflowWidth };
    });
  }, [sectors, maxSectorIn, maxSectorOut]);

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
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 12,
          paddingBottom: 12,
          borderBottom: `1px solid ${C.proBorder}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.white }}>Sector Cash Turnover Flow</span>
          <span
            style={{
              background: unavailable ? "rgba(239,68,68,0.14)" : "rgba(16,185,129,0.12)",
              border: `1px solid ${unavailable ? C.red : C.green}`,
              color: unavailable ? C.red : C.green,
              borderRadius: 4,
              padding: "2px 7px",
              fontSize: 9.5,
              fontWeight: 700,
              fontFamily: FONT_MONO,
            }}
          >
            {unavailable ? "UNAVAILABLE" : marketOpen ? "DELAYED · LTP × VOL" : "LAST TRADED · LTP × VOL"}
          </span>
          <span style={{ fontSize: 10.5, color: C.textSub, fontFamily: FONT_MONO }}>
            Derived from exchange LTP × traded volume (FII/DII block flows unavailable)
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: FONT_MONO, fontSize: 10 }}>
          {updatedLabel && <span style={{ color: C.textMuted }}>{updatedLabel}</span>}
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            style={{
              background: "#05070B",
              border: `1px solid ${C.proBorder}`,
              color: C.text,
              borderRadius: 5,
              padding: "4px 10px",
              fontSize: 10,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            {loading ? "LOADING..." : "REFRESH"}
          </button>
        </div>
      </div>

      {unavailable ? (
        <div style={{ padding: "40px 20px", textAlign: "center", fontFamily: FONT_MONO, fontSize: 12, color: C.red }}>
          EXCHANGE TURNOVER DATA UNAVAILABLE — Unable to load underlying sector quotes. No simulated flows are substituted.
        </div>
      ) : loading && sectors.length === 0 ? (
        <div style={{ padding: "40px 20px", textAlign: "center", fontFamily: FONT_MONO, fontSize: 11.5, color: C.textSub }}>
          Computing real cash turnover across NSE sectors...
        </div>
      ) : (
        <div style={{ position: "relative", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          <svg width="100%" viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ display: "block", minWidth: 780, height: "auto" }}>
            <defs>
              <linearGradient id="inflowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.1" />
                <stop offset="60%" stopColor="#10B981" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.6" />
              </linearGradient>
              <linearGradient id="outflowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#EF4444" stopOpacity="0.08" />
                <stop offset="60%" stopColor="#EF4444" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="0.6" />
              </linearGradient>
            </defs>

            {sectorRibbons.map((sec) => {
              const isHovered = hoveredSector === sec.id;
              const isDimmed = hoveredSector && hoveredSector !== sec.id;
              return (
                <g key={sec.id} opacity={isDimmed ? 0.16 : 1} style={{ transition: "opacity 180ms ease" }}>
                  {sec.inflowPath && (
                    <path
                      d={sec.inflowPath}
                      fill="none"
                      stroke="url(#inflowGrad)"
                      strokeWidth={isHovered ? sec.inflowWidth * 1.4 : sec.inflowWidth}
                      opacity={0.65}
                    />
                  )}
                  {sec.outflowPath && (
                    <path
                      d={sec.outflowPath}
                      fill="none"
                      stroke="url(#outflowGrad)"
                      strokeWidth={isHovered ? sec.outflowWidth * 1.4 : sec.outflowWidth}
                      opacity={0.6}
                    />
                  )}
                </g>
              );
            })}

            <rect
              x={collectorX - 5}
              y={inflowCollectorTopY}
              width={10}
              height={inflowCollectorBottomY - inflowCollectorTopY}
              rx={5}
              fill="#10B981"
            />
            <rect
              x={collectorX - 5}
              y={outflowCollectorTopY}
              width={10}
              height={outflowCollectorBottomY - outflowCollectorTopY}
              rx={5}
              fill="#EF4444"
            />

            {topInflow.map((st, i) => {
              const stockY = inflowStockStartY + i * inflowStockSpacing;
              const startY = inflowCollectorTopY + (i / Math.max(1, topInflow.length - 1)) * (inflowCollectorBottomY - inflowCollectorTopY);
              const pathD = `M ${collectorX + 5} ${startY} C ${collectorX + 40} ${startY}, ${stockDotX - 25} ${stockY}, ${stockDotX} ${stockY}`;
              const isHovered = hoveredStock === st.sym;
              return (
                <path
                  key={`in-path-${st.sym}`}
                  d={pathD}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  strokeDasharray="2 4"
                  opacity={isHovered ? 1 : 0.65}
                />
              );
            })}

            {topOutflow.map((st, i) => {
              const stockY = outflowStockStartY + i * outflowStockSpacing;
              const startY = outflowCollectorTopY + (i / Math.max(1, topOutflow.length - 1)) * (outflowCollectorBottomY - outflowCollectorTopY);
              const pathD = `M ${collectorX + 5} ${startY} C ${collectorX + 40} ${startY}, ${stockDotX - 25} ${stockY}, ${stockDotX} ${stockY}`;
              const isHovered = hoveredStock === st.sym;
              return (
                <path
                  key={`out-path-${st.sym}`}
                  d={pathD}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  strokeDasharray="2 4"
                  opacity={isHovered ? 1 : 0.65}
                />
              );
            })}

            {sectors.map((sec, idx) => {
              const y = rowStartY + idx * rowSpacing;
              const isHovered = hoveredSector === sec.id;
              const inWidth = sec.inflow > 0 ? Math.min(90, Math.max(6, (sec.inflow / maxSectorIn) * 90)) : 0;
              const outWidth = sec.outflow > 0 ? Math.min(44, Math.max(4, (sec.outflow / maxSectorOut) * 44)) : 0;

              return (
                <g
                  key={sec.id}
                  onMouseEnter={() => setHoveredSector(sec.id)}
                  onMouseLeave={() => setHoveredSector(null)}
                  style={{ cursor: "pointer" }}
                >
                  <title>{`${sec.name} (${sec.advCount}/${sec.stockCount} adv) — Positive Turnover: ₹${sec.inflow.toLocaleString("en-IN")} Cr | Negative Turnover: ₹${sec.outflow.toLocaleString("en-IN")} Cr`}</title>
                  <text
                    x="118"
                    y={y + 4}
                    textAnchor="end"
                    fill={isHovered ? C.white : C.text}
                    fontSize="11.5"
                    fontWeight={isHovered ? "700" : "500"}
                    fontFamily={FONT_BODY}
                  >
                    {sec.name}
                  </text>
                  {sec.outflow > 0 && (
                    <>
                      <rect x={sectorZeroX - outWidth} y={y - 3.5} width={outWidth} height={7} rx={2} fill="#EF4444" />
                      <text x="186" y={y + 3.5} textAnchor="end" fill={C.textSub} fontSize="9.5" fontFamily={FONT_MONO}>
                        -₹{sec.outflow.toLocaleString("en-IN")}
                      </text>
                    </>
                  )}
                  {sec.inflow > 0 && (
                    <>
                      <rect x={sectorZeroX} y={y - 3.5} width={inWidth} height={7} rx={2} fill="#10B981" />
                      <text x={sectorZeroX + inWidth + 6} y={y + 3.5} textAnchor="start" fill={C.textSub} fontSize="9.5" fontFamily={FONT_MONO}>
                        +₹{sec.inflow.toLocaleString("en-IN")}
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            <circle cx="700" cy="120" r="4" fill="#10B981" />
            <text x="712" y="124" fill="#10B981" fontSize="10.5" fontWeight="800" fontFamily={FONT_MONO} letterSpacing="0.06em">
              ADVANCING TURNOVER
            </text>
            <text x="698" y="150" fill={C.white} fontSize="21" fontWeight="800" fontFamily={FONT_MONO}>
              ₹{totalInflowCr.toLocaleString("en-IN")} cr
            </text>

            {topInflow.map((st, i) => {
              const stockY = inflowStockStartY + i * inflowStockSpacing;
              const isHovered = hoveredStock === st.sym;
              return (
                <g
                  key={st.sym}
                  onMouseEnter={() => setHoveredStock(st.sym)}
                  onMouseLeave={() => setHoveredStock(null)}
                  onClick={() => onOpenStockInTerminal && onOpenStockInTerminal(`${st.sym}.NS`, st.sym, "EQUITY")}
                  style={{ cursor: "pointer" }}
                >
                  <circle cx={stockDotX} cy={stockY} r={isHovered ? 4.5 : 3.5} fill="#10B981" />
                  <text x={stockTextX} y={stockY + 4} fill={isHovered ? C.white : C.text} fontSize="12" fontWeight="700" fontFamily={FONT_MONO}>
                    {st.sym}
                  </text>
                  <text x={stockValX} y={stockY + 4} textAnchor="end" fill={isHovered ? C.green : C.textSub} fontSize="11.5" fontWeight="600" fontFamily={FONT_MONO}>
                    +{st.pct.toFixed(2)}% · ₹{st.val.toLocaleString("en-IN")} cr
                  </text>
                </g>
              );
            })}

            <circle cx="700" cy="422" r="4" fill="#EF4444" />
            <text x="712" y="426" fill="#EF4444" fontSize="10.5" fontWeight="800" fontFamily={FONT_MONO} letterSpacing="0.06em">
              DECLINING TURNOVER
            </text>
            <text x="698" y="452" fill={C.white} fontSize="21" fontWeight="800" fontFamily={FONT_MONO}>
              ₹{totalOutflowCr.toLocaleString("en-IN")} cr
            </text>

            {topOutflow.map((st, i) => {
              const stockY = outflowStockStartY + i * outflowStockSpacing;
              const isHovered = hoveredStock === st.sym;
              return (
                <g
                  key={st.sym}
                  onMouseEnter={() => setHoveredStock(st.sym)}
                  onMouseLeave={() => setHoveredStock(null)}
                  onClick={() => onOpenStockInTerminal && onOpenStockInTerminal(`${st.sym}.NS`, st.sym, "EQUITY")}
                  style={{ cursor: "pointer" }}
                >
                  <circle cx={stockDotX} cy={stockY} r={isHovered ? 4.5 : 3.5} fill="#EF4444" />
                  <text x={stockTextX} y={stockY + 4} fill={isHovered ? C.white : C.text} fontSize="12" fontWeight="700" fontFamily={FONT_MONO}>
                    {st.sym}
                  </text>
                  <text x={stockValX} y={stockY + 4} textAnchor="end" fill={isHovered ? C.red : C.textSub} fontSize="11.5" fontWeight="600" fontFamily={FONT_MONO}>
                    {st.pct.toFixed(2)}% · ₹{st.val.toLocaleString("en-IN")} cr
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
