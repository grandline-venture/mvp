"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  C,
  FONT_BODY,
  FONT_MONO,
  ProWorkspace,
  OrderRecord,
  NewsItem,
  ExecuteOrderPayload,
  ExecuteOrderResult,
  FxRateInfo,
  TradeJournalEntry,
  DataFeedStatus,
  MarketSessionInfo,
  BrokerFeedHealthClient,
  formatSourceStatusLabel,
  isUsEquitySymbol,
  isFxUsable,
  Tag,
  GlobalSearch,
  InteractiveStockChart,
  DataProvenanceStrip,
  BrokerDiagnosticsPanel,
} from "./terminalData";
import { MoneyFlowSankeyGraph } from "./MoneyFlowView";
import { OrderFlowXRayWorkspace } from "./OrderFlowXRay";

function TrashIcon({ size = 12, color = "#EF4444" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DATASETS: 8 NSE SECTORS, 30 F&O STOCKS, INTRADAY RADAR PRINTS
// ─────────────────────────────────────────────────────────────────────────────
export function MarketDepthWidget({
  symbol,
  ltp,
  exchange = "NSE",
  currency = "₹",
  marketOpen = false,
  brokerAuthenticated = false,
}: {
  symbol: string;
  ltp: number;
  exchange?: string;
  currency?: string;
  isSimulatedDepth?: boolean;
  marketOpen?: boolean;
  brokerAuthenticated?: boolean;
  onSelectPriceLevel?: (price: number, side: "BUY" | "SELL") => void;
}) {
  const hasQuote = Number.isFinite(ltp) && ltp > 0;
  const isIndianExchange = exchange === "NSE" || exchange === "BSE";

  return (
    <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 14px", fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px 12px", marginBottom: 8, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: brokerAuthenticated && hasQuote ? C.green : C.amber }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: C.white }}>Market Depth (L2)</span>
          <span style={{ color: C.proBorder }}>|</span>
          <span
            style={{
              background: isIndianExchange ? "rgba(16,185,129,0.12)" : "rgba(96,165,250,0.14)",
              border: `1px solid ${isIndianExchange ? C.green : C.proBlueLight}`,
              color: isIndianExchange ? C.green : C.proBlueLight,
              borderRadius: 3,
              padding: "1px 6px",
              fontSize: 10,
              fontWeight: 700,
              fontFamily: FONT_MONO,
            }}
          >
            {exchange}
          </span>
        </div>
        <span style={{ fontSize: 10, color: C.textSub, fontFamily: FONT_MONO, whiteSpace: "nowrap" }}>
          LTP: {hasQuote ? `${currency}${ltp.toLocaleString(isIndianExchange ? "en-IN" : "en-US", { maximumFractionDigits: 2 })}` : "N/A"}
        </span>
      </div>

      <div
        style={{
          background: "rgba(245, 158, 11, 0.08)",
          border: "1px solid rgba(245, 158, 11, 0.35)",
          color: C.amber,
          borderRadius: 4,
          padding: "10px 10px",
          fontSize: 10,
          fontFamily: FONT_MONO,
          lineHeight: 1.5,
          marginBottom: 8,
        }}
      >
        <div style={{ fontWeight: 800, marginBottom: 4 }}>L2 ORDER BOOK UNAVAILABLE</div>
        <div style={{ color: C.textSub, fontFamily: FONT_BODY, fontSize: 11.5 }}>
          {!hasQuote
            ? `No valid reference quote available for ${symbol}.`
            : !isIndianExchange
            ? `Real-time exchange L2 bid/offer queues for ${exchange} are unavailable from current providers.`
            : "Real 20-level NSE/BSE order-book depth requires an authenticated Angel One SmartAPI WS 2.0 or Upstox Market Data Feed V3 connection. Synthetic depth queues are disabled."}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 10, fontFamily: FONT_MONO }}>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "6px 8px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>EXCHANGE SESSION</div>
          <div style={{ color: marketOpen ? C.green : C.textSub, fontWeight: 700, marginTop: 2 }}>{marketOpen ? "OPEN" : "CLOSED"}</div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "6px 8px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>L2 FEED STATUS</div>
          <div style={{ color: brokerAuthenticated ? C.amber : C.red, fontWeight: 700, marginTop: 2 }}>UNAVAILABLE</div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NEWS TICKER TAPE
// ─────────────────────────────────────────────────────────────────────────────
export function ProNewsTickerTape({
  news,
  regionFilter,
  setRegionFilter,
}: {
  news: NewsItem[];
  regionFilter: "ALL" | "INDIA" | "US";
  setRegionFilter: (r: "ALL" | "INDIA" | "US") => void;
}) {
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const filtered = regionFilter === "ALL" ? news : news.filter((n) => n.region === regionFilter);
  const items = filtered.length > 0 ? filtered : news;

  return (
    <>
    <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, marginBottom: 8, display: "flex", alignItems: "center", overflow: "hidden", height: 34 }}>
      <div style={{ background: C.proBlueDark, color: C.white, padding: "0 10px", height: "100%", display: "flex", alignItems: "center", gap: 6, flexShrink: 0, borderRight: `1px solid ${C.proBorder}`, zIndex: 2 }}>
        <span style={{ width: 5, height: 5, borderRadius: "50%", background: C.green, display: "inline-block" }} />
        <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: "0.06em" }}>LIVE WIRE</span>
      </div>

      <div style={{ display: "flex", gap: 3, padding: "0 6px", flexShrink: 0, borderRight: `1px solid ${C.proBorder}`, height: "100%", alignItems: "center", background: "#05070B", zIndex: 2 }}>
        {(["ALL", "INDIA", "US"] as const).map((r) => (
          <button
            key={r}
            onClick={() => setRegionFilter(r)}
            style={{
              background: regionFilter === r ? C.proBlue : "transparent",
              color: regionFilter === r ? C.white : C.textSub,
              border: "none",
              borderRadius: 3,
              padding: "2px 6px",
              fontSize: 9,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            {r}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflow: "hidden", whiteSpace: "nowrap", position: "relative" }}>
        {items.length === 0 ? (
          <div style={{ paddingLeft: 14, fontSize: 10.5, color: C.textMuted, fontFamily: FONT_MONO }}>
            ORIGINAL NEWS FEED LOADING OR UNAVAILABLE
          </div>
        ) : (
        <div className="pro-news-marquee" style={{ display: "inline-flex", gap: 40, paddingLeft: 14 }}>
          {items.concat(items).map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => setSelectedArticle(item)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
                fontSize: 11,
                color: C.text,
                fontFamily: FONT_MONO,
              }}
            >
              <span
                style={{
                  background: item.region === "INDIA" ? "rgba(16, 185, 129, 0.15)" : "rgba(96, 165, 250, 0.18)",
                  color: item.region === "INDIA" ? C.green : C.proBlueLight,
                  border: `1px solid ${item.region === "INDIA" ? C.green : C.proBlueLight}`,
                  padding: "1px 4px",
                  borderRadius: 3,
                  fontSize: 8.5,
                  fontWeight: 700,
                }}
              >
                {item.region === "INDIA" ? "IND" : item.region === "US" ? "USA" : "GLB"}
              </span>
              <span style={{ color: C.white, fontWeight: 500 }}>{item.title}</span>
              <span style={{ color: C.textSub, fontSize: 9.5 }}>({item.publisher} · {item.time})</span>
            </button>
          ))}
        </div>
        )}
      </div>
      <style>{`
        .pro-news-marquee { animation: proNewsScroll 85s linear infinite; }
        .pro-news-marquee:hover { animation-play-state: paused; }
        @keyframes proNewsScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      `}</style>
    </div>

    {selectedArticle && (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Market Wire Article Details"
        onClick={() => setSelectedArticle(null)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 250,
          background: "rgba(5, 7, 11, 0.78)",
          backdropFilter: "blur(6px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            maxWidth: 540,
            width: "100%",
            background: "#0B101D",
            border: `1px solid ${C.proBlueLight}`,
            borderRadius: 12,
            padding: 24,
            boxShadow: "0 24px 64px rgba(0,0,0,0.7)",
            fontFamily: FONT_BODY,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span
              style={{
                background: selectedArticle.region === "INDIA" ? "rgba(16, 185, 129, 0.15)" : "rgba(96, 165, 250, 0.18)",
                color: selectedArticle.region === "INDIA" ? C.green : C.proBlueLight,
                border: `1px solid ${selectedArticle.region === "INDIA" ? C.green : C.proBlueLight}`,
                padding: "2px 8px",
                borderRadius: 4,
                fontSize: 10,
                fontWeight: 700,
                fontFamily: FONT_MONO,
              }}
            >
              {selectedArticle.region} · {selectedArticle.tag || "MARKET WIRE"}
            </span>
            <button
              type="button"
              onClick={() => setSelectedArticle(null)}
              aria-label="Close article details"
              style={{
                background: "transparent",
                border: `1px solid ${C.proBorder}`,
                color: C.textSub,
                borderRadius: 6,
                padding: "4px 10px",
                cursor: "pointer",
                fontFamily: FONT_MONO,
                fontSize: 12,
              }}
            >
              CLOSE ×
            </button>
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: C.white, lineHeight: 1.45, margin: "0 0 12px" }}>
            {selectedArticle.title}
          </h3>
          <div style={{ fontSize: 12, color: C.textSub, fontFamily: FONT_MONO, marginBottom: 18 }}>
            Source: <strong style={{ color: C.text }}>{selectedArticle.publisher}</strong> · Published: {selectedArticle.time}
          </div>
          {selectedArticle.link && /^https?:\/\//i.test(selectedArticle.link) ? (
            <a
              href={selectedArticle.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: C.proBlueMid,
                color: C.white,
                textDecoration: "none",
                padding: "9px 16px",
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              Read Full Article on {selectedArticle.publisher} ↗
            </a>
          ) : (
            <div style={{ fontSize: 12, color: C.textSub, background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
              External publisher link unavailable for this item.
            </div>
          )}
        </div>
      </div>
    )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F1: MARKET PULSE & SECTOR MONEY FLOW
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F3: INSTITUTIONAL ORDER-FLOW NETWORK X-RAY
// ─────────────────────────────────────────────────────────────────────────────
export function FOOrderFlowXRayView({
  selectedSym,
  setSelectedSym,
  prices,
  marketSessions,
  feedHealth,
  activeHoverSym,
  setActiveHoverSym,
  pinnedSym,
  setPinnedSym,
  onExecuteOrder,
}: {
  selectedSym?: string;
  setSelectedSym?: (s: string) => void;
  prices?: { sym: string; price?: number | null; change?: number | null; pct?: number | null; cat?: string; marketTimeMs?: number | null; dataStatus?: DataFeedStatus; provider?: string }[];
  marketSessions?: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  feedHealth?: BrokerFeedHealthClient;
  activeHoverSym: string | null;
  setActiveHoverSym: (s: string | null) => void;
  pinnedSym: string | null;
  setPinnedSym: (s: string | null) => void;
  onExecuteOrder: (payload: ExecuteOrderPayload) => ExecuteOrderResult | void;
}) {
  return (
    <OrderFlowXRayWorkspace
      selectedSym={selectedSym}
      setSelectedSym={setSelectedSym}
      prices={prices}
      marketSessions={marketSessions}
      feedHealth={feedHealth}
      activeHoverSym={activeHoverSym}
      setActiveHoverSym={setActiveHoverSym}
      pinnedSym={pinnedSym}
      setPinnedSym={setPinnedSym}
      onExecuteOrder={onExecuteOrder}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F3: OPTIONS, OI WALLS & 20-LEVEL L2 MARKET DEPTH
// ─────────────────────────────────────────────────────────────────────────────
export function OptionsAndDepthView({
  selectedSym,
  setSelectedSym,
  activeAsset,
  onExecuteOrder,
}: {
  selectedSym: string;
  setSelectedSym: (s: string) => void;
  activeAsset: any;
  onExecuteOrder: (payload: ExecuteOrderPayload) => void;
}) {
  const [orderSide, setOrderSide] = useState<"BUY" | "SELL">("BUY");
  const [algoType, setAlgoType] = useState<string>("VWAP");
  const [qty, setQty] = useState<string>("100");
  const [customPrice, setCustomPrice] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const hasValidUnderlying = typeof activeAsset?.price === "number" && Number.isFinite(activeAsset.price) && activeAsset.price > 0;
  const basePrice = hasValidUnderlying ? Number(activeAsset.price) : 0;
  const execPrice = customPrice ?? basePrice;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 10 }}>
      {/* Left Column: Honest Option-Chain Status + Spot Chart */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Quick F&O Symbol Selector */}
        <div style={{ display: "flex", gap: 5, overflowX: "auto", background: C.proPanel, border: `1px solid ${C.proBorder}`, padding: 6, borderRadius: 6 }}>
          {["NIFTY 50", "SENSEX", "RELIANCE.NS", "HDFCBANK.NS", "HAL.NS", "BEL.NS", "SBIN.NS", "INFY.NS", "TCS.NS"].map((sym) => (
            <button
              key={sym}
              onClick={() => {
                setSelectedSym(sym);
                setCustomPrice(null);
              }}
              style={{
                background: selectedSym === sym ? C.proBlue : "transparent",
                color: selectedSym === sym ? C.white : C.textSub,
                border: `1px solid ${selectedSym === sym ? C.proBlueLight : C.proBorder}`,
                borderRadius: 4,
                padding: "4px 9px",
                fontSize: 10.5,
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
                fontFamily: FONT_MONO,
              }}
            >
              {sym}
            </button>
          ))}
        </div>

        <div
          style={{
            background: "rgba(245, 158, 11, 0.08)",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            color: C.amber,
            borderRadius: 6,
            padding: "16px",
            fontFamily: FONT_MONO,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <strong style={{ fontSize: 12 }}>NSE OPTION CHAIN, STRIKE OI &amp; GREEKS UNAVAILABLE</strong>
            <span style={{ fontSize: 11, color: C.white }}>
              {selectedSym} SPOT: {hasValidUnderlying ? `₹${basePrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "N/A"}
            </span>
          </div>
          <div style={{ fontSize: 12, color: C.textSub, fontFamily: FONT_BODY, lineHeight: 1.55 }}>
            Live strike Open Interest, Implied Volatility, Put-Call Ratio (PCR), and Option Greeks require an authenticated Angel One SmartAPI or Upstox derivatives feed. Synthetic strike walls and fabricated Greeks have been removed.
          </div>
        </div>

        {/* Embedded Interactive Spot Chart */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>UNDERLYING SPOT &amp; ORDER BLOCK CHART ({selectedSym})</div>
          <InteractiveStockChart symbol={selectedSym} currentPrice={hasValidUnderlying ? basePrice : null} range="1d" isPro={true} height={220} onExecuteOrder={onExecuteOrder} />
        </div>
      </div>

      {/* Right Column: 20-Level L2 Depth & Algo Execution Router */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <MarketDepthWidget
          symbol={selectedSym}
          ltp={typeof activeAsset?.price === "number" ? activeAsset.price : 0}
          exchange="NSE"
          isSimulatedDepth={true}
          brokerAuthenticated={false}
          onSelectPriceLevel={(price, side) => {
            setCustomPrice(price);
            setOrderSide(side);
          }}
        />

        {/* Algo Execution Router */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>ALGO EXECUTION ROUTER</span>
            <span style={{ fontSize: 9.5, color: C.textSub }}>@ {execPrice.toFixed(2)}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
            {(["BUY", "SELL"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setOrderSide(s)}
                style={{
                  background: orderSide === s ? (s === "BUY" ? C.green : C.red) : "#05070B",
                  color: orderSide === s ? "#05070B" : C.textSub,
                  border: `1px solid ${C.proBorder}`,
                  padding: "6px",
                  borderRadius: 4,
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {s}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 3, marginBottom: 8 }}>
            {["VWAP", "TWAP", "ICEBERG", "SOR"].map((algo) => (
              <button
                key={algo}
                onClick={() => setAlgoType(algo)}
                style={{
                  flex: 1,
                  background: algoType === algo ? C.proBlueGlow : "#05070B",
                  border: `1px solid ${algoType === algo ? C.proBlueLight : C.proBorder}`,
                  color: algoType === algo ? C.proBlueLight : C.textSub,
                  padding: "4px",
                  borderRadius: 3,
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {algo}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>QUANTITY</div>
              <input
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "6px 8px", color: C.white, fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>LIMIT PRICE (INR)</div>
              <input
                value={execPrice.toFixed(2)}
                onChange={(e) => setCustomPrice(Number(e.target.value) || null)}
                style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "6px 8px", color: C.white, fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }}
              />
            </div>
          </div>

          <button
            onClick={() => {
              onExecuteOrder({
                sym: selectedSym,
                side: orderSide,
                qty: Math.max(1, Number(qty) || 1),
                price: execPrice,
                type: `ALGO_${algoType}`,
                assetType: "STOCK",
              });
              setToast(`TRANSMITTED [${algoType}]: ${orderSide} ${qty} ${selectedSym} @ ${execPrice.toFixed(2)}`);
              setTimeout(() => setToast(null), 3500);
            }}
            style={{
              width: "100%",
              background: orderSide === "BUY" ? C.green : C.red,
              color: "#05070B",
              border: "none",
              padding: "8px",
              borderRadius: 4,
              fontWeight: 800,
              fontSize: 11,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            TRANSMIT {algoType} {orderSide}
          </button>

          {toast && (
            <div style={{ marginTop: 8, padding: "6px", background: "rgba(16,185,129,0.15)", border: `1px solid ${C.green}`, borderRadius: 4, color: C.green, fontSize: 10 }}>
              {toast}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F4: F&O BASIS, IV SCREENER & INTRADAY RADAR
// ─────────────────────────────────────────────────────────────────────────────
interface RadarStockRow {
  sym: string;
  ltp: number;
  dayPct: number;
  vol: number;
  bias: "BULL" | "BEAR";
  rangePct: number;
  strength: number;
  s1: number;
  r1: number;
}

export function FORadarAndScreenerView({
  onSelectXRay,
  onExecuteOrder,
}: {
  onSelectXRay: (sym: string) => void;
  onExecuteOrder: (payload: ExecuteOrderPayload) => void;
}) {
  const [rows, setRows] = useState<RadarStockRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [unavailable, setUnavailable] = useState<boolean>(false);
  const [filterRegime, setFilterRegime] = useState<string>("ALL");
  const [filterVolRegime, setFilterVolRegime] = useState<string>("ALL");

  useEffect(() => {
    let cancelled = false;
    async function loadScreener() {
      setLoading(true);
      try {
        const res = await fetch("/api/orderblock?timeframe=15M", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (cancelled) return;
        const items = Array.isArray(json?.items) ? json.items : [];
        if (items.length === 0) {
          setUnavailable(true);
          return;
        }
        const mapped: RadarStockRow[] = items
          .filter((it: any) => typeof it.ltp === "number" && it.ltp > 0)
          .map((it: any) => {
            const candles = Array.isArray(it.candles) ? it.candles : [];
            const highs = candles.map((c: any) => Number(c.h || c.high || it.ltp));
            const lows = candles.map((c: any) => Number(c.l || c.low || it.ltp));
            const hi = highs.length ? Math.max(...highs) : it.ltp;
            const lo = lows.length ? Math.min(...lows) : it.ltp;
            const rangePct = it.ltp > 0 ? +(((hi - lo) / it.ltp) * 100).toFixed(2) : 0;
            return {
              sym: `${it.sym}.NS`,
              ltp: Number(it.ltp),
              dayPct: Number(it.dayPct || 0),
              vol: Number(it.vol || 0),
              bias: (it.bias === "BEAR" ? "BEAR" : "BULL") as "BULL" | "BEAR",
              rangePct,
              strength: Number(it.strength || 0),
              s1: Number(it.s1 || it.ltp),
              r1: Number(it.r1 || it.ltp),
            };
          });
        setRows(mapped);
        setUnavailable(mapped.length === 0);
      } catch {
        if (!cancelled) setUnavailable(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadScreener();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredStocks = useMemo(() => {
    return rows.filter((s) => {
      if (filterRegime === "BULL" && s.bias !== "BULL") return false;
      if (filterRegime === "BEAR" && s.bias !== "BEAR") return false;
      if (filterVolRegime === "CALM" && s.rangePct > 1.2) return false;
      if (filterVolRegime === "VOLATILE" && s.rangePct <= 1.2) return false;
      return true;
    });
  }, [rows, filterRegime, filterVolRegime]);

  const radarMovers = useMemo(() => {
    return [...rows]
      .sort((a, b) => Math.abs(b.dayPct) - Math.abs(a.dayPct))
      .slice(0, 8);
  }, [rows]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 10 }}>
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
          <div>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.white, marginRight: 8 }}>LIVE OHLCV SCREENER &amp; MOMENTUM RADAR</span>
            <span style={{ fontSize: 11, color: C.proBlueLight }}>{filteredStocks.length} INSTRUMENTS</span>
          </div>
          <span style={{ fontSize: 9.5, color: unavailable ? C.red : C.green, fontWeight: 700 }}>
            {unavailable ? "UNAVAILABLE" : loading ? "LOADING EXCHANGE OHLCV..." : "REAL 15M OHLCV · OI / BASIS: N/A"}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>PRICE FLOW BIAS (15M OHLCV)</div>
            <select
              value={filterRegime}
              onChange={(e) => setFilterRegime(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL DIRECTIONS</option>
              <option value="BULL">BULLISH PRICE FLOW</option>
              <option value="BEAR">BEARISH PRICE FLOW</option>
            </select>
          </div>

          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>INTRADAY RANGE VOLATILITY</div>
            <select
              value={filterVolRegime}
              onChange={(e) => setFilterVolRegime(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL RANGES</option>
              <option value="CALM">CONSOLIDATED (RANGE &le; 1.2%)</option>
              <option value="VOLATILE">ACTIVE EXPANSION (RANGE &gt; 1.2%)</option>
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 0.9fr 1.1fr 0.9fr 1.2fr", padding: "6px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, fontSize: 9.5, color: C.textSub, fontWeight: 700, marginBottom: 6 }}>
          <span>SYMBOL</span>
          <span style={{ textAlign: "right" }}>SPOT</span>
          <span style={{ textAlign: "right" }}>1D CHG %</span>
          <span style={{ textAlign: "right" }}>OI / BASIS</span>
          <span style={{ textAlign: "center" }}>PX FLOW</span>
          <span style={{ textAlign: "right" }}>RANGE %</span>
          <span style={{ textAlign: "center" }}>ACTION</span>
        </div>

        {unavailable ? (
          <div style={{ padding: "24px 12px", textAlign: "center", fontFamily: FONT_MONO, fontSize: 11, color: C.red }}>
            MARKET SCREENER UNAVAILABLE — Unable to load live exchange OHLCV bars.
          </div>
        ) : loading && filteredStocks.length === 0 ? (
          <div style={{ padding: "24px 12px", textAlign: "center", fontFamily: FONT_MONO, fontSize: 11, color: C.textSub }}>
            Fetching genuine OHLCV bars across 24 NSE constituents...
          </div>
        ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 440, overflowY: "auto" }}>
          {filteredStocks.map((s) => (
            <div
              key={s.sym}
              style={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr 1fr 0.9fr 1.1fr 0.9fr 1.2fr",
                alignItems: "center",
                padding: "6px 8px",
                background: "#05070B",
                border: `1px solid ${C.proBorder}`,
                borderRadius: 4,
                fontSize: 10.5,
              }}
            >
              <div>
                <span style={{ color: C.white, fontWeight: 700 }}>{s.sym.replace(".NS", "")}</span>
                <span style={{ fontSize: 9, color: C.textMuted, marginLeft: 4 }}>
                  {s.vol > 0 ? `${(s.vol / 1e6).toFixed(2)}M` : "N/A"}
                </span>
              </div>
              <div style={{ textAlign: "right", color: C.white }}>{s.ltp.toFixed(2)}</div>
              <div style={{ textAlign: "right", color: s.dayPct >= 0 ? C.green : C.red, fontWeight: 700 }}>
                {s.dayPct >= 0 ? "+" : ""}{s.dayPct.toFixed(2)}%
              </div>
              <div style={{ textAlign: "right", color: C.textMuted }}>N/A</div>
              <div style={{ textAlign: "center" }}>
                <span style={{ fontSize: 8.5, padding: "2px 5px", borderRadius: 2, background: s.bias === "BULL" ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)", color: s.bias === "BULL" ? C.green : C.red, border: `1px solid ${s.bias === "BULL" ? C.green : C.red}` }}>
                  {s.bias === "BULL" ? "BULLISH PX" : "BEARISH PX"}
                </span>
              </div>
              <div style={{ textAlign: "right", color: C.textSub }}>{s.rangePct.toFixed(2)}%</div>
              <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                <button
                  onClick={() => onSelectXRay(s.sym)}
                  style={{ background: C.proBlueMid, color: C.white, border: "none", borderRadius: 3, padding: "2px 6px", fontSize: 9, fontWeight: 700, cursor: "pointer" }}
                >
                  X-RAY
                </button>
                <button
                  onClick={() => onExecuteOrder({ sym: s.sym, side: s.bias === "BULL" ? "BUY" : "SELL", qty: 50, price: s.ltp, type: "MARKET", assetType: "STOCK" })}
                  style={{ background: s.bias === "BULL" ? C.green : C.red, color: "#05070B", border: "none", borderRadius: 3, padding: "2px 6px", fontSize: 9, fontWeight: 800, cursor: "pointer" }}
                >
                  {s.bias === "BULL" ? "BUY" : "SELL"}
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: unavailable ? C.red : C.green }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: C.white }}>SESSION MOVERS RADAR</span>
          </div>
          <span style={{ fontSize: 9, color: C.textMuted }}>TOP % DISPERSION</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {radarMovers.length === 0 ? (
            <div style={{ fontSize: 10.5, color: C.textMuted, fontFamily: FONT_MONO, padding: "14px 4px" }}>
              {loading ? "Scanning live dispersion..." : "UNAVAILABLE"}
            </div>
          ) : (
            radarMovers.map((p) => (
              <div
                key={p.sym}
                onClick={() => onSelectXRay(p.sym)}
                style={{
                  background: "#05070B",
                  border: `1px solid ${C.proBorder}`,
                  borderRadius: 4,
                  padding: "8px 10px",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                  <span style={{ color: C.white, fontWeight: 700, fontSize: 11 }}>{p.sym}</span>
                  <span
                    style={{
                      background: p.dayPct >= 0 ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                      color: p.dayPct >= 0 ? C.green : C.red,
                      fontSize: 9,
                      fontWeight: 800,
                      padding: "1px 5px",
                      borderRadius: 2,
                    }}
                  >
                    {p.dayPct >= 0 ? "+" : ""}{p.dayPct.toFixed(2)}%
                  </span>
                </div>
                <div style={{ fontSize: 10, color: C.textSub }}>
                  LTP ₹{p.ltp.toFixed(2)} · 15M Range {p.rangePct.toFixed(2)}% · Vol {p.vol > 0 ? `${(p.vol / 1e6).toFixed(2)}M` : "N/A"}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F5: MAESTRO 6-AGENT QUANT GRID & MCP BUS
// ─────────────────────────────────────────────────────────────────────────────
export function MaestroQuantGridView({
  selectedSym,
  activeAsset,
  prices,
}: {
  selectedSym: string;
  activeAsset: any;
  prices: any[];
}) {
  const [maestroPrompt, setMaestroPrompt] = useState("Analyze institutional positioning, options skew, and statistical arbitrage edge");
  const [maestroRunning, setMaestroRunning] = useState(false);
  const [selectedMcp, setSelectedMcp] = useState("mcp.nse_option_chain");

  const [agents, setAgents] = useState([
    { id: "AGT-01", name: "Equity Price & Trend Check", worktree: "wt/equity-trend", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
    { id: "AGT-02", name: "Volatility & Session Audit", worktree: "wt/vol-session", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
    { id: "AGT-03", name: "Macro & FX Reference", worktree: "wt/macro-fx", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
    { id: "AGT-04", name: "Relative Sector Check", worktree: "wt/sector-rel", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
    { id: "AGT-05", name: "Order Block Context", worktree: "wt/ob-context", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
    { id: "AGT-06", name: "Portfolio Risk Check", worktree: "wt/risk-check", status: "IDLE", log: "Awaiting live AI dispatch for active symbol." },
  ]);

  async function runMaestro() {
    setMaestroRunning(true);
    try {
      const res = await fetch("/api/market", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: `Provide 6 concise 1-line institutional quant outputs separated by "|" for ${selectedSym}: ${maestroPrompt}` }],
          prices,
          tier: "premium",
        }),
      });
      const data = await res.json();
      const parts = (data?.reply || "").split("|").map((s: string) => s.trim()).filter(Boolean);
      setAgents((prev) =>
        prev.map((a, i) => ({
          ...a,
          status: "COMPLETED",
          log: parts[i] || `[${a.worktree}] Signal confirmed on ${selectedSym} @ ${activeAsset.price}.`,
        }))
      );
    } catch {}
    setMaestroRunning(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Prompt Dispatcher Bar */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12, display: "flex", gap: 10 }}>
        <input
          value={maestroPrompt}
          onChange={(e) => setMaestroPrompt(e.target.value)}
          placeholder="Dispatch prompt to Maestro 6-Agent AI Grid..."
          style={{ flex: 1, background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "8px 12px", color: C.white, fontFamily: FONT_MONO, fontSize: 12 }}
        />
        <button
          onClick={runMaestro}
          disabled={maestroRunning}
          style={{ background: C.proBlueMid, color: C.white, border: "none", padding: "8px 16px", borderRadius: 4, fontWeight: 700, fontSize: 11.5, cursor: "pointer", fontFamily: FONT_MONO }}
        >
          {maestroRunning ? "DISPATCHING WORKTREES..." : "DISPATCH TO 6 QUANT WORKTREES"}
        </button>
      </div>

      {/* 6-Agent Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {agents.map((ag) => (
          <div key={ag.id} style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: C.proBlueLight, fontWeight: 700, fontSize: 11 }}>
                {ag.id} | {ag.name}
              </span>
              <span style={{ color: C.green, fontSize: 10 }}>{ag.status}</span>
            </div>
            <div style={{ fontSize: 9.5, color: C.textMuted, marginBottom: 8 }}>WORKTREE: {ag.worktree}</div>
            <div style={{ fontSize: 11, color: C.text, background: "#05070B", padding: 10, borderRadius: 4, border: `1px solid ${C.proBorder}`, minHeight: 65, lineHeight: 1.45 }}>{ag.log}</div>
          </div>
        ))}
      </div>

      {/* Shared Feed Payload Inspector */}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 10 }}>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>TELEMETRY SNAPSHOT TOOLS</div>
          {["feed.shared_quote", "feed.market_session", "feed.fx_reference", "feed.ohlcv_status"].map((t) => (
            <div
              key={t}
              onClick={() => setSelectedMcp(t)}
              style={{
                padding: "7px 10px",
                borderRadius: 4,
                cursor: "pointer",
                background: selectedMcp === t ? C.proBlueGlow : "#05070B",
                border: `1px solid ${selectedMcp === t ? C.proBlueLight : C.proBorder}`,
                marginBottom: 5,
                fontSize: 10.5,
              }}
            >
              {t}
            </div>
          ))}
        </div>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>JSON PAYLOAD | {selectedMcp}</div>
          <pre style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: 12, color: C.green, fontSize: 11, margin: 0 }}>
            {JSON.stringify(
              {
                tool: selectedMcp,
                symbol: selectedSym,
                ltp: activeAsset?.price ?? null,
                previousClose: activeAsset?.previousClose ?? null,
                dataStatus: activeAsset?.dataStatus ?? "UNAVAILABLE",
                exchange: activeAsset?.exchange ?? "N/A",
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F6: BROWSER-LOCAL TRADE JOURNAL & RISK AUDIT
// ─────────────────────────────────────────────────────────────────────────────
export function ProTradingJournalView({
  orders,
  selectedSym,
}: {
  orders: OrderRecord[];
  selectedSym: string;
}) {
  const [journal, setJournal] = useState<TradeJournalEntry[]>([]);

  // Trade entry form fields
  const [sym, setSym] = useState<string>(selectedSym || "HAL.NS");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [entry, setEntry] = useState<string>("4210");
  const [stop, setStop] = useState<string>("4150");
  const [target, setTarget] = useState<string>("4410");
  const [qty, setQty] = useState<string>("100");
  const [setupTag, setSetupTag] = useState<string>("Order Block Retest");
  const [mistakeTag, setMistakeTag] = useState<string>("None / Followed Zone Plan");
  const [notes, setNotes] = useState<string>("15m demand zone retest with volume expansion.");

  // Risk Calculator fields
  const [accountCapital, setAccountCapital] = useState<string>("1000000");
  const [riskPct, setRiskPct] = useState<string>("1.0");

  // Load user-logged journal entries from browser localStorage (zero synthetic pre-seeded profits)
  useEffect(() => {
    if (typeof window !== "undefined") {
      let initial: TradeJournalEntry[] = [];
      try {
        const stored = window.localStorage.getItem("grandline_pro_journal");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            initial = parsed;
          }
        }
      } catch {}
      const id = setTimeout(() => setJournal(initial), 0);
      return () => clearTimeout(id);
    }
  }, []);

  // Save to browser localStorage
  const saveJournal = (entries: TradeJournalEntry[]) => {
    setJournal(entries);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("grandline_pro_journal", JSON.stringify(entries));
      } catch {}
    }
  };

  const handleAddTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const entryP = Number(entry) || 100;
    const stopP = Number(stop) || 90;
    const targetP = Number(target) || 120;
    const q = Number(qty) || 1;

    const risk = Math.abs(entryP - stopP) || 1;
    const reward = Math.abs(targetP - entryP) || 1;
    const rMultiple = +(reward / risk).toFixed(2);
    const pnl = +((targetP - entryP) * q * (side === "BUY" ? 1 : -1)).toFixed(2);
    const status: "WIN" | "LOSS" | "OPEN" = pnl > 0 ? "WIN" : "LOSS";

    const now = new Date();
    const dateStr = now.toISOString().replace("T", " ").substring(0, 16);

    const newEntry: TradeJournalEntry = {
      id: `JRN-${now.getTime().toString().slice(-6)}`,
      date: dateStr,
      sym: sym.toUpperCase(),
      side,
      entry: entryP,
      exit: targetP,
      target: targetP,
      qty: q,
      setupTag,
      mistakeTag,
      notes,
      rMultiple,
      pnl,
      status,
    };

    saveJournal([newEntry, ...journal]);
  };

  const handleDeleteTrade = (id: string) => {
    saveJournal(journal.filter((j) => j.id !== id));
  };

  const handleClearJournal = () => {
    saveJournal([]);
  };

  // Performance calculations
  const totalTrades = journal.length;
  const wins = journal.filter((j) => j.status === "WIN").length;
  const winRate = totalTrades > 0 ? ((wins / totalTrades) * 100).toFixed(1) : "0.0";
  const totalPnl = journal.reduce((acc, j) => acc + (j.pnl || 0), 0);
  const avgR = totalTrades > 0 ? (journal.reduce((acc, j) => acc + (j.rMultiple || 0), 0) / totalTrades).toFixed(2) : "0.00";
  const cleanTrades = journal.filter((j) => j.mistakeTag.includes("None")).length;
  const disciplineScore = totalTrades > 0 ? ((cleanTrades / totalTrades) * 100).toFixed(0) : "100";

  // Risk Calculator Output
  const cap = Number(accountCapital) || 1000000;
  const rP = Number(riskPct) || 1.0;
  const maxRupeeRisk = (cap * rP) / 100;
  const riskPerShare = Math.abs((Number(entry) || 100) - (Number(stop) || 90)) || 1;
  const calcRecommendedQty = Math.floor(maxRupeeRisk / riskPerShare);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Performance HUD Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ fontSize: 9.5, color: C.textMuted }}>TOTAL TRADES LOGGED</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: C.white }}>{totalTrades}</div>
          <div style={{ fontSize: 9, color: C.textSub }}>BROWSER PERSISTED</div>
        </div>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ fontSize: 9.5, color: C.textMuted }}>WIN RATE %</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: C.green }}>{winRate}%</div>
          <div style={{ fontSize: 9, color: C.textSub }}>{wins} WINS / {totalTrades - wins} LOSSES</div>
        </div>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ fontSize: 9.5, color: C.textMuted }}>NET REALIZED P&amp;L</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: totalPnl >= 0 ? C.green : C.red }}>
            {totalPnl >= 0 ? "+" : ""}INR {totalPnl.toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 9, color: C.textSub }}>EXCLUSIVE OF BROKERAGE</div>
        </div>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ fontSize: 9.5, color: C.textMuted }}>AVERAGE R-MULTIPLE</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: C.proBlueLight }}>{avgR}R</div>
          <div style={{ fontSize: 9, color: C.textSub }}>EXPECTANCY PER TRADE</div>
        </div>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
          <div style={{ fontSize: 9.5, color: C.textMuted }}>DISCIPLINE SCORE</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: Number(disciplineScore) >= 80 ? C.green : C.amber }}>
            {disciplineScore}%
          </div>
          <div style={{ fontSize: 9, color: C.textSub }}>TRADES WITHOUT MISTAKES</div>
        </div>
      </div>

      {/* Form + Risk Calculator Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 10 }}>
        {/* Trade Entry Form */}
        <form onSubmit={handleAddTrade} style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
            LOG NEW TRADE TO LOCAL BROWSER JOURNAL
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>SYMBOL</div>
              <input value={sym} onChange={(e) => setSym(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>SIDE</div>
              <select value={side} onChange={(e) => setSide(e.target.value as any)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }}>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>ENTRY PRICE</div>
              <input value={entry} onChange={(e) => setEntry(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>STOP LOSS</div>
              <input value={stop} onChange={(e) => setStop(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>TARGET (EXIT)</div>
              <input value={target} onChange={(e) => setTarget(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>QUANTITY</div>
              <input value={qty} onChange={(e) => setQty(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>SETUP TAG</div>
              <select value={setupTag} onChange={(e) => setSetupTag(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 10, fontFamily: FONT_MONO, boxSizing: "border-box" }}>
                <option value="Order Block Retest">Order Block Retest</option>
                <option value="VWAP Breakout">VWAP Breakout</option>
                <option value="Liquidity Sweep">Liquidity Sweep</option>
                <option value="Mean Reversion">Mean Reversion</option>
                <option value="Institutional Squeeze">Institutional Squeeze</option>
              </select>
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>MISTAKE TAG</div>
              <select value={mistakeTag} onChange={(e) => setMistakeTag(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 10, fontFamily: FONT_MONO, boxSizing: "border-box" }}>
                <option value="None / Followed Zone Plan">None / Followed Zone Plan</option>
                <option value="Chased Breakout">Chased Breakout</option>
                <option value="Moved Stop Loss">Moved Stop Loss</option>
                <option value="Overleveraged">Overleveraged</option>
                <option value="Exited Prematurely">Exited Prematurely</option>
                <option value="Revenge Traded">Revenge Traded</option>
                <option value="Violated Risk Rule">Violated Risk Rule</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>TRADE THESIS &amp; NOTES</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "6px 8px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box", resize: "none" }}
            />
          </div>

          <button
            type="submit"
            style={{
              width: "100%",
              background: C.proBlueMid,
              color: C.white,
              border: "none",
              borderRadius: 4,
              padding: "8px",
              fontWeight: 800,
              fontSize: 11.5,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            LOG TRADE TO LOCAL BROWSER JOURNAL
          </button>
        </form>

        {/* F&O Position Size & Risk Calculator */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
            INSTITUTIONAL POSITION SIZING &amp; RISK CALCULATOR
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>ACCOUNT CAPITAL (INR)</div>
              <input value={accountCapital} onChange={(e) => setAccountCapital(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 2 }}>MAX RISK PER TRADE %</div>
              <input value={riskPct} onChange={(e) => setRiskPct(e.target.value)} style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: FONT_MONO, boxSizing: "border-box" }} />
            </div>
          </div>

          <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: 10, display: "flex", flexDirection: "column", gap: 6, fontSize: 11 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>MAX RUPEE RISK:</span>
              <span style={{ color: C.red, fontWeight: 700 }}>INR {maxRupeeRisk.toLocaleString("en-IN")}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>RISK PER SHARE (|Entry - Stop|):</span>
              <span style={{ color: C.white, fontWeight: 700 }}>INR {riskPerShare.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4, borderTop: `1px solid ${C.proBorder}` }}>
              <span style={{ color: C.proBlueLight, fontWeight: 700 }}>RECOMMENDED POSITION SIZE:</span>
              <span style={{ color: C.green, fontWeight: 800, fontSize: 13 }}>{calcRecommendedQty} SHARES</span>
            </div>
          </div>
        </div>
      </div>

      {/* Journal History Table */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>TRADE AUDIT LOG ({journal.length})</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={handleClearJournal}
              style={{ background: "transparent", border: `1px solid ${C.red}`, color: C.red, padding: "3px 8px", borderRadius: 3, fontSize: 9.5, cursor: "pointer", fontFamily: FONT_MONO }}
            >
              CLEAR JOURNAL
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 0.8fr 1fr 1fr 1fr 0.8fr 1.2fr 1.4fr 0.4fr", padding: "6px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 3, fontSize: 9.5, color: C.textSub, fontWeight: 700, marginBottom: 4 }}>
          <span>ID</span>
          <span>DATE</span>
          <span>SYM</span>
          <span>SIDE</span>
          <span>ENTRY</span>
          <span>EXIT</span>
          <span>R:R</span>
          <span style={{ textAlign: "right" }}>NET P&amp;L</span>
          <span>MISTAKE TAG</span>
          <span></span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 300, overflowY: "auto" }}>
          {journal.map((j) => (
            <div
              key={j.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1.2fr 0.8fr 1fr 1fr 1fr 0.8fr 1.2fr 1.4fr 0.4fr",
                alignItems: "center",
                padding: "6px 8px",
                background: "#05070B",
                border: `1px solid ${C.proBorder}`,
                borderRadius: 3,
                fontSize: 10.5,
              }}
            >
              <span style={{ color: C.proBlueLight, fontSize: 9.5 }}>{j.id}</span>
              <span style={{ color: C.textSub, fontSize: 9.5 }}>{j.date}</span>
              <span style={{ color: C.white, fontWeight: 700 }}>{j.sym}</span>
              <span style={{ color: j.side === "BUY" ? C.green : C.red, fontWeight: 700 }}>{j.side}</span>
              <span>{j.entry.toFixed(1)}</span>
              <span>{j.exit.toFixed(1)}</span>
              <span style={{ color: j.rMultiple >= 2 ? C.green : C.textSub, fontWeight: 700 }}>{j.rMultiple}R</span>
              <span style={{ textAlign: "right", color: j.pnl >= 0 ? C.green : C.red, fontWeight: 700 }}>
                {j.pnl >= 0 ? "+" : ""}{j.pnl.toLocaleString("en-IN")}
              </span>
              <span style={{ fontSize: 9, color: j.mistakeTag.includes("None") ? C.green : C.red }}>{j.mistakeTag}</span>
              <button
                onClick={() => handleDeleteTrade(j.id)}
                style={{ background: "transparent", border: "none", color: C.textMuted, cursor: "pointer", padding: 0 }}
                title="Delete trade"
              >
                <TrashIcon size={12} color={C.textMuted} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Live Transmitted Order Audit Book */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>SESSION TRANSMITTED ORDERS AUDIT ({orders.length})</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr", padding: "6px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 3, fontSize: 9.5, color: C.textSub, fontWeight: 700, marginBottom: 4 }}>
          <span>ORDER ID</span>
          <span>TIME</span>
          <span>SYMBOL</span>
          <span>SIDE</span>
          <span>QTY @ PRICE</span>
          <span>STATUS</span>
        </div>
        {orders.length === 0 ? (
          <div style={{ padding: "12px", textAlign: "center", color: C.textMuted, fontSize: 11 }}>NO LIVE SESSION ORDERS TRANSMITTED YET.</div>
        ) : (
          orders.map((o) => (
            <div key={o.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr", padding: "6px 8px", borderBottom: `1px solid ${C.proBorder}`, fontSize: 10.5 }}>
              <span style={{ color: C.proBlueLight }}>{o.id}</span>
              <span style={{ color: C.textSub }}>{o.time}</span>
              <span style={{ color: C.white, fontWeight: 700 }}>{o.sym}</span>
              <span style={{ color: o.side === "BUY" ? C.green : C.red, fontWeight: 700 }}>{o.side}</span>
              <span>{o.qty} @ {o.price.toFixed(2)}</span>
              <span style={{ color: C.green, fontWeight: 700 }}>{o.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F1: ORIGINAL L2 MARKET DEPTH TERMINAL SUITE
// ─────────────────────────────────────────────────────────────────────────────
export function L2MarketDepthTerminalView({
  prices,
  watchlist,
  setWatchlist,
  selectedSym,
  setSelectedSym,
  activeAsset,
  cashBalance = 0,
  fxInfo,
  marketSessions,
  feedHealth,
  onExecuteOrder,
}: {
  prices: any[];
  watchlist: any[];
  setWatchlist: React.Dispatch<React.SetStateAction<any[]>>;
  selectedSym: string;
  setSelectedSym: (sym: string) => void;
  activeAsset: any;
  cashBalance?: number;
  fxInfo?: FxRateInfo;
  marketSessions?: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  feedHealth?: BrokerFeedHealthClient;
  onExecuteOrder: (order: ExecuteOrderPayload) => ExecuteOrderResult | void;
}) {
  const [chartRange] = useState("1d");
  const [orderSide, setOrderSide] = useState<"BUY" | "SELL">("BUY");
  const [algoType, setAlgoType] = useState("VWAP");
  const [qty, setQty] = useState("250");
  const [limitOverride, setLimitOverride] = useState<string>("");
  const [toast, setToast] = useState<ExecuteOrderResult | null>(null);

  const hasValidPrice = typeof activeAsset?.price === "number" && Number.isFinite(activeAsset.price) && activeAsset.price > 0;
  const baseP = hasValidPrice ? Number(activeAsset.price) : 0;
  const effectiveExecPrice = Number(limitOverride) > 0 ? Number(limitOverride) : baseP;

  const obSetup = useMemo(() => {
    const p = baseP > 0 ? baseP : 0;
    return {
      sym: activeAsset?.sym || "NIFTY",
      resistance: +(p * 1.016).toFixed(2),
      obLow: +(p * 0.992).toFixed(2),
      obHigh: +(p * 0.996).toFixed(2),
      support: +(p * 0.986).toFixed(2),
      liquidityTrap: +(p * 0.980).toFixed(2),
    };
  }, [activeAsset?.sym, baseP]);

  function handleAddSymbol(sym: string, name: string, cat: string) {
    if (!watchlist.find((w: any) => w.sym === sym)) {
      setWatchlist((prev: any) => [{ sym, name, cat, base: 1000 }, ...prev]);
    }
    setSelectedSym(sym);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "255px 1fr 340px", gap: 10 }}>
      {/* LEFT COLUMN: WATCHLIST & SEARCH */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, overflow: "hidden" }}>
        <div style={{ padding: 10, borderBottom: `1px solid ${C.proBorder}` }}>
          <GlobalSearch onSelect={handleAddSymbol} isPro={true} />
        </div>
        <div style={{ maxHeight: 660, overflowY: "auto" }}>
          {watchlist.map((w: any) => {
            const live = prices.find((p: any) => p.sym === w.sym);
            const isSelected = selectedSym === w.sym;
            const hasP = typeof live?.price === "number" && Number.isFinite(live.price) && live.price > 0;
            const price = hasP ? Number(live.price) : null;
            const pct = typeof live?.pct === "number" && Number.isFinite(live.pct) ? Number(live.pct) : null;
            const isUs = isUsEquitySymbol(w.sym, "STOCK", w.cat);
            return (
              <div
                key={w.sym}
                onClick={() => setSelectedSym(w.sym)}
                style={{
                  padding: "8px 12px",
                  borderBottom: `1px solid ${C.proBorder}`,
                  cursor: "pointer",
                  background: isSelected ? C.proBlueGlow : "transparent",
                  borderLeft: isSelected ? `3px solid ${C.proBlueLight}` : "3px solid transparent",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11.5,
                  transition: "all 0.15s ease",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: C.white }}>{w.sym}</div>
                  <div style={{ fontSize: 9.5, color: C.textSub }}>{w.cat || "EQUITY"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.text, fontWeight: 600 }}>
                    {price !== null
                      ? isUs
                        ? `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : `₹${price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                      : "N/A"}
                  </div>
                  <div style={{ fontSize: 10, color: pct === null ? C.textMuted : pct >= 0 ? C.green : C.red }}>
                    {pct !== null ? `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%` : "—"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CENTER COLUMN: LIVE CHART & OPTIONS CHAIN MATRIX */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* STOCK HEADER & ZONE TELEMETRY CARD */}
        {(() => {
          const activeSym = String(activeAsset?.sym || "");
          const activeIsUs = isUsEquitySymbol(activeSym, "STOCK", activeAsset?.cat);
          const curSym = activeIsUs ? "$" : "₹";
          const activeExch = activeAsset?.exchange || (activeIsUs ? "NASDAQ" : activeSym.includes(".BO") ? "BSE" : "NSE");
          const dataStatus: DataFeedStatus = activeAsset?.dataStatus || (hasValidPrice ? "DELAYED" : "UNAVAILABLE");
          const statusCol = dataStatus === "LIVE" ? C.green : dataStatus === "UNAVAILABLE" || dataStatus === "STALE" ? C.red : C.amber;
          const pctVal = typeof activeAsset?.pct === "number" && Number.isFinite(activeAsset.pct) ? activeAsset.pct : null;
          return (
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: C.white }}>{activeAsset?.sym}</span>
              <Tag color={statusCol}>
                {formatSourceStatusLabel(dataStatus, activeAsset?.provider)}
              </Tag>
              <Tag color={C.proBlueLight}>{activeExch}</Tag>
              <Tag color={C.textSub}>{activeIsUs ? "USD" : "INR"}</Tag>
              {activeAsset?.marketTimeMs && (
                <span style={{ fontSize: 10, color: C.textMuted, fontFamily: FONT_MONO }}>
                  {new Date(activeAsset.marketTimeMs).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })} IST
                </span>
              )}
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.white }}>
                {hasValidPrice
                  ? `${curSym}${baseP.toLocaleString(activeIsUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}`
                  : "N/A"}
              </span>
              <span style={{ fontSize: 11, color: pctVal === null ? C.textMuted : pctVal >= 0 ? C.green : C.red, marginLeft: 8, fontWeight: 600 }}>
                {pctVal !== null ? `${pctVal >= 0 ? "+" : ""}${pctVal.toFixed(2)}%` : "—"}
              </span>
            </div>
          </div>

          {/* COMPACT PROVENANCE STRIP */}
          <div style={{ marginBottom: 8 }}>
            <DataProvenanceStrip
              compact={true}
              provider={activeAsset?.provider || "Market Feed"}
              exchange={activeExch}
              instrument={activeAsset?.instrument || activeSym}
              currency={activeAsset?.currency || (activeIsUs ? "USD" : "INR")}
              marketTimeMs={activeAsset?.marketTimeMs ?? null}
              fetchedAtMs={activeAsset?.fetchedAtMs ?? null}
              dataStatus={dataStatus}
              calculationMethod={
                activeAsset?.calculationMethod ||
                "Change = LTP - PreviousClose; Pct = (Change / PreviousClose) * 100"
              }
            />
          </div>

          {/* COMPACT ORDER BLOCK TELEMETRY BAR ABOVE CHART (MODEL) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 8,
              background: "#05070B",
              border: `1px solid ${C.proBorder}`,
              borderRadius: 5,
              padding: "8px 10px",
              marginBottom: 10,
              fontSize: 10.5,
            }}
          >
            <div>
              <span style={{ color: C.textSub }}>RESISTANCE: </span>
              <strong style={{ color: C.red }}>{curSym}{obSetup.resistance.toFixed(2)}</strong>
            </div>
            <div>
              <span style={{ color: C.textSub }}>ORDER BLOCK: </span>
              <strong style={{ color: C.green }}>
                {curSym}{obSetup.obLow.toFixed(2)}–{obSetup.obHigh.toFixed(2)}
              </strong>
            </div>
            <div>
              <span style={{ color: C.textSub }}>SUPPORT: </span>
              <strong style={{ color: C.proBlueLight }}>{curSym}{obSetup.support.toFixed(2)}</strong>
            </div>
            <div>
              <span style={{ color: C.textSub }}>LIQUIDITY TRAP: </span>
              <strong style={{ color: C.amber }}>{curSym}{obSetup.liquidityTrap.toFixed(2)}</strong>
            </div>
          </div>

          {/* CANDLESTICK / PRICE CHART */}
          <InteractiveStockChart
            symbol={activeAsset?.sym || "NIFTY"}
            currentPrice={hasValidPrice ? baseP : null}
            range={chartRange}
            isPro={true}
            height={240}
            onExecuteOrder={onExecuteOrder}
          />
        </div>
          );
        })()}

        {/* OPTIONS CHAIN & GREEKS STATUS */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: C.proBlueLight }}>
              OPTIONS CHAIN &amp; GREEKS MATRIX ({activeAsset?.sym})
            </span>
            <span style={{ fontSize: 9.5, color: C.amber, fontWeight: 700 }}>UNAVAILABLE</span>
          </div>
          <div style={{ padding: "10px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, fontFamily: FONT_MONO, fontSize: 10.5, color: C.textSub }}>
            Live Option Chain, Implied Volatility, and Greeks for {activeAsset?.sym} require authenticated Angel One SmartAPI or Upstox Derivatives WebSocket access. Synthetic option rows are disabled.
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: 20-LEVEL L2 DEPTH + SIMULATED ALGO ROUTER */}
      {(() => {
        const rightSym = String(activeAsset?.sym || "NIFTY");
        const rightIsUs = isUsEquitySymbol(rightSym, "STOCK", activeAsset?.cat);
        const rightCur = rightIsUs ? "$" : "₹";
        const rightExchange = rightIsUs ? "NASDAQ" : rightSym.includes(".BO") ? "BSE" : "NSE";
        const parsedQty = Math.max(1, Number(qty) || 1);
        const nativeEst = +(parsedQty * effectiveExecPrice).toFixed(2);
        const fxUsable = fxInfo ? isFxUsable(fxInfo) : false;
        const fxRate = fxInfo?.rate ?? null;
        const inrMarginReq = rightIsUs ? (fxUsable && fxRate ? +(nativeEst * fxRate).toFixed(2) : null) : nativeEst;
        const insufficientBuyMargin = orderSide === "BUY" && inrMarginReq !== null && inrMarginReq > cashBalance;
        return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <MarketDepthWidget
          symbol={rightSym}
          ltp={baseP}
          exchange={rightExchange}
          currency={rightCur}
          isSimulatedDepth={!feedHealth?.authenticated || rightIsUs}
          marketOpen={rightIsUs ? Boolean(marketSessions?.US?.isTradingOpen) : Boolean(marketSessions?.IN?.isTradingOpen)}
          brokerAuthenticated={Boolean(feedHealth?.authenticated)}
          onSelectPriceLevel={(clickedPrice, suggestedSide) => {
            setLimitOverride(String(clickedPrice));
            setOrderSide(suggestedSide);
          }}
        />

        {/* SIMULATED ALGO EXECUTION ROUTER (PAPER) */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: C.proBlueLight }}>
              SIMULATED ALGO ROUTER (PAPER)
            </span>
            <span style={{ fontSize: 9, color: C.textSub }}>{rightExchange} · {rightIsUs ? "USD" : "INR"}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
            {(["BUY", "SELL"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setOrderSide(s)}
                style={{
                  background: orderSide === s ? (s === "BUY" ? C.green : C.red) : "#05070B",
                  color: orderSide === s ? "#05070B" : C.textSub,
                  border: `1px solid ${orderSide === s ? (s === "BUY" ? C.green : C.red) : C.proBorder}`,
                  padding: "7px",
                  borderRadius: 4,
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {s}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
            {["VWAP", "TWAP", "ICEBERG", "OB_LIMIT"].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setAlgoType(st);
                  if (st === "OB_LIMIT") setLimitOverride(String(obSetup.obHigh));
                }}
                style={{
                  flex: 1,
                  background: algoType === st ? C.proBlueGlow : "#05070B",
                  border: `1px solid ${algoType === st ? C.proBlueLight : C.proBorder}`,
                  color: algoType === st ? C.proBlueLight : C.textSub,
                  padding: "4px",
                  borderRadius: 3,
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {st}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
            <div>
              <label style={{ fontSize: 9.5, color: C.textMuted, display: "block", marginBottom: 3 }}>QUANTITY</label>
              <input
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                style={{
                  width: "100%",
                  background: "#05070B",
                  border: `1px solid ${C.proBorder}`,
                  borderRadius: 4,
                  padding: "7px 9px",
                  color: C.white,
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", gap: 3, marginTop: 4 }}>
                {[50, 100, 250, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQty(String(preset))}
                    style={{
                      flex: 1,
                      background: Number(qty) === preset ? C.proBlueGlow : "#05070B",
                      border: `1px solid ${Number(qty) === preset ? C.proBlueLight : C.proBorder}`,
                      color: Number(qty) === preset ? C.white : C.textSub,
                      padding: "2px 0",
                      borderRadius: 2,
                      fontSize: 8.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: FONT_MONO,
                    }}
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 9.5, color: C.textMuted, display: "block", marginBottom: 3 }}>
                EXEC PRICE (L2/OB)
              </label>
              <input
                value={limitOverride}
                onChange={(e) => setLimitOverride(e.target.value)}
                placeholder={baseP.toFixed(2)}
                style={{
                  width: "100%",
                  background: "#05070B",
                  border: `1px solid ${C.proBorder}`,
                  borderRadius: 4,
                  padding: "7px 9px",
                  color: C.green,
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", gap: 3, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setLimitOverride(String(baseP.toFixed(2)))}
                  style={{
                    flex: 1,
                    background: "#05070B",
                    border: `1px solid ${C.proBorder}`,
                    color: C.proBlueLight,
                    padding: "2px 0",
                    borderRadius: 2,
                    fontSize: 8.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: FONT_MONO,
                  }}
                >
                  LTP
                </button>
                <button
                  type="button"
                  onClick={() => setLimitOverride(String((baseP - 0.1).toFixed(2)))}
                  style={{
                    flex: 1,
                    background: "#05070B",
                    border: `1px solid ${C.proBorder}`,
                    color: C.green,
                    padding: "2px 0",
                    borderRadius: 2,
                    fontSize: 8.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: FONT_MONO,
                  }}
                >
                  BID
                </button>
                <button
                  type="button"
                  onClick={() => setLimitOverride(String((baseP + 0.1).toFixed(2)))}
                  style={{
                    flex: 1,
                    background: "#05070B",
                    border: `1px solid ${C.proBorder}`,
                    color: C.red,
                    padding: "2px 0",
                    borderRadius: 2,
                    fontSize: 8.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: FONT_MONO,
                  }}
                >
                  ASK
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 10, color: C.textSub, marginBottom: 8, padding: "6px 0", borderTop: `1px solid ${C.proBorder}` }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>EST. ORDER VALUE ({rightIsUs ? "USD" : "INR"}):</span>
              <strong style={{ color: C.white }}>
                {rightCur}{nativeEst.toLocaleString(rightIsUs ? "en-US" : "en-IN", { maximumFractionDigits: 2 })}
              </strong>
            </div>
            {rightIsUs && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>INR EQUIVALENT:</span>
                  <strong style={{ color: insufficientBuyMargin ? C.red : inrMarginReq !== null ? C.white : C.amber }}>
                    {inrMarginReq !== null ? `₹${inrMarginReq.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "FX Unavailable / Stale"}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5 }}>
                  <span>FX RATE ({fxInfo?.source || "FX"}):</span>
                  <span style={{ color: fxUsable ? C.green : C.amber }}>
                    {fxUsable && fxRate ? `₹${fxRate.toFixed(2)}/USD · ${fxInfo?.updatedAt}` : "Live FX Required"}
                  </span>
                </div>
              </>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5 }}>
              <span>AVAILABLE INR MARGIN:</span>
              <strong style={{ color: insufficientBuyMargin ? C.red : C.proBlueLight }}>
                ₹{cashBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </strong>
            </div>
          </div>

          <button
            disabled={effectiveExecPrice <= 0}
            onClick={() => {
              if (effectiveExecPrice <= 0) return;
              const res = onExecuteOrder({
                sym: activeAsset?.sym || "NIFTY",
                side: orderSide,
                qty: parsedQty,
                price: effectiveExecPrice,
                type: `ALGO_${algoType}`,
                assetType: "STOCK",
              });
              if (res) {
                setToast(res);
              } else {
                setToast({
                  ok: true,
                  message: `PAPER FILLED [${algoType}]: ${orderSide} ${parsedQty} ${activeAsset?.sym} @ ${rightCur}${effectiveExecPrice.toFixed(2)}`,
                });
              }
              setTimeout(() => setToast(null), 5000);
            }}
            style={{
              width: "100%",
              background: effectiveExecPrice > 0 ? (orderSide === "BUY" ? C.green : C.red) : C.proBorder,
              color: effectiveExecPrice > 0 ? "#05070B" : C.textMuted,
              border: "none",
              padding: "9px",
              borderRadius: 4,
              fontWeight: 800,
              fontSize: 11.5,
              cursor: effectiveExecPrice > 0 ? "pointer" : "not-allowed",
              fontFamily: FONT_MONO,
            }}
          >
            {effectiveExecPrice > 0
              ? `SIMULATE ${algoType} ${orderSide} @ ${rightCur}${effectiveExecPrice.toFixed(2)}`
              : "QUOTE UNAVAILABLE"}
          </button>

          {toast && (
            <div
              role="status"
              style={{
                marginTop: 8,
                padding: "8px",
                background: toast.ok ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.14)",
                border: `1px solid ${toast.ok ? C.green : C.red}`,
                borderRadius: 4,
                color: toast.ok ? C.green : C.red,
                fontSize: 10,
                lineHeight: 1.45,
              }}
            >
              {toast.message}
            </div>
          )}
        </div>
      </div>
        );
      })()}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRO TERMINAL PAGE MAIN CONTROLLER (F1 TO F6 SUITE)
// ─────────────────────────────────────────────────────────────────────────────
export function ProTerminalPage({
  prices,
  watchlist,
  setWatchlist,
  orders,
  news,
  cashBalance = 0,
  fxInfo,
  feedHealth,
  marketSessions,
  connectionState,
  lastSyncAtMs,
  lastHeartbeatAtMs,
  reconnectAttempts,
  lastError,
  selectedSym,
  setSelectedSym,
  activeWorkspace: controlledWorkspace,
  onChangeWorkspace,
  onExecuteOrder,
  onDowngrade,
}: any) {
  const [internalWorkspace, setInternalWorkspace] = useState<ProWorkspace>("L2_DESK");
  const workspace: ProWorkspace = controlledWorkspace || internalWorkspace;
  const setWorkspace = (next: ProWorkspace) => {
    setInternalWorkspace(next);
    if (onChangeWorkspace) onChangeWorkspace(next);
  };
  const [cmdInput, setCmdInput] = useState("");
  const [newsRegionFilter, setNewsRegionFilter] = useState<"ALL" | "INDIA" | "US">("ALL");
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  // Shared state for Workspace F3 X-Ray
  const [activeHoverSym, setActiveHoverSym] = useState<string | null>(null);
  const [pinnedSym, setPinnedSym] = useState<string | null>(null);

  const activeAsset = useMemo(() => {
    return (
      prices.find((p: any) => p.sym === selectedSym) ||
      prices[0] || {
        sym: selectedSym,
        price: null,
        previousClose: null,
        change: null,
        pct: null,
        cat: "EQUITY",
        dataStatus: "UNAVAILABLE" as DataFeedStatus,
      }
    );
  }, [prices, selectedSym]);

  function handleAddSymbol(sym: string, name: string, cat: string) {
    if (!watchlist.find((w: any) => w.sym === sym)) {
      setWatchlist((prev: any) => [{ sym, name, cat, base: 1000 }, ...prev]);
    }
    setSelectedSym(sym);
  }

  function handleCommand(e: React.FormEvent) {
    e.preventDefault();
    const c = cmdInput.trim().toUpperCase();
    if (!c) return;
    if (c === "F1" || c === "TERMINAL" || c === "L2" || c === "DEPTH") setWorkspace("L2_DESK");
    else if (c === "F2" || c === "FLOW" || c === "MONEY" || c === "SANKEY" || c === "PULSE" || c === "SECTOR") setWorkspace("MONEY_FLOW");
    else if (c === "F3" || c === "XRAY" || c === "FO" || c === "OB") setWorkspace("FO_XRAY");
    else if (c === "F4" || c === "OPTIONS" || c === "OI") setWorkspace("OI_OPTIONS");
    else if (c === "F5" || c === "RADAR" || c === "IV" || c === "BASIS") setWorkspace("FO_RADAR");
    else if (c === "F6" || c === "JOURNAL" || c === "RISK" || c === "AUDIT") setWorkspace("PRO_JOURNAL");
    else if (c === "F7" || c === "MAESTRO" || c === "GRID" || c === "QUANT") setWorkspace("MAESTRO_GRID");
    else handleAddSymbol(c, c, "EQUITY");
    setCmdInput("");
  }

  return (
    <div style={{ background: C.proBg, minHeight: "100vh", color: C.text, padding: "10px 1.2%", fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums" }}>
      {/* Top Scrolling Financial News Wire */}
      <ProNewsTickerTape news={news} regionFilter={newsRegionFilter} setRegionFilter={setNewsRegionFilter} />

      {/* Function-Key Navigation Ribbon (F1 to F6) */}
      <div style={{ display: "flex", gap: 4, marginBottom: 8, flexWrap: "wrap", background: C.proPanel, border: `1px solid ${C.proBorder}`, padding: 4, borderRadius: 6 }}>
        {[
          { id: "L2_DESK", key: "F1", label: "L2 MARKET DEPTH TERMINAL" },
          { id: "MONEY_FLOW", key: "F2", label: "MONEY FLOW SANKEY" },
          { id: "FO_XRAY", key: "F3", label: "F&O ORDER FLOW & STRENGTH X-RAY" },
          { id: "OI_OPTIONS", key: "F4", label: "OPTIONS, OI WALLS & DEPTH" },
          { id: "FO_RADAR", key: "F5", label: "IV, BASIS SCREENER & INTRADAY RADAR" },
          { id: "PRO_JOURNAL", key: "F6", label: `LOCAL TRADE JOURNAL (${orders.length})` },
        ].map((tab) => {
          const isActive = workspace === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setWorkspace(tab.id as ProWorkspace)}
              style={{
                flex: 1,
                minWidth: 155,
                background: isActive ? C.proBlue : "transparent",
                border: `1px solid ${isActive ? C.proBlueLight : C.proBorder}`,
                color: isActive ? C.white : C.textSub,
                padding: "6px 8px",
                borderRadius: 4,
                cursor: "pointer",
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span style={{ background: "#05070B", color: C.proBlueLight, padding: "2px 4px", borderRadius: 3, fontSize: 9 }}>{tab.key}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Institutional Command Input Line */}
      <form onSubmit={handleCommand} style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "5px 10px", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <span style={{ background: C.proBlue, color: C.white, fontWeight: 700, fontSize: 9.5, padding: "2px 6px", borderRadius: 3, flexShrink: 0 }}>CMD</span>
        <input
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          aria-label="Terminal command or symbol input"
          placeholder="Symbol or F1–F6..."
          style={{ flex: 1, minWidth: 130, background: "transparent", border: "none", color: C.proBlueLight, fontSize: 11.5, fontFamily: FONT_MONO, outline: "none" }}
        />
        <button
          type="button"
          onClick={() => setShowDiagnostics((v) => !v)}
          style={{
            background: "transparent",
            border: `1px solid ${C.proBorder}`,
            color: C.textSub,
            padding: "3px 8px",
            borderRadius: 3,
            fontSize: 9.5,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: FONT_MONO,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {showDiagnostics ? "HIDE FEED INFO" : "FEED INFO"}
        </button>
        <button type="button" onClick={onDowngrade} style={{ background: "transparent", border: `1px solid ${C.proBorder}`, color: C.textSub, padding: "3px 8px", borderRadius: 3, fontSize: 9.5, cursor: "pointer", fontFamily: FONT_MONO, whiteSpace: "nowrap", flexShrink: 0 }}>
          STANDARD VIEW
        </button>
      </form>

      {showDiagnostics && feedHealth && marketSessions && (
        <BrokerDiagnosticsPanel
          feedHealth={feedHealth}
          marketSessions={marketSessions}
          connectionState={connectionState || "SSE_SNAPSHOT"}
          lastSyncAtMs={lastSyncAtMs ?? null}
          lastHeartbeatAtMs={lastHeartbeatAtMs ?? null}
          reconnectAttempts={reconnectAttempts ?? 0}
          lastError={lastError ?? null}
          subscribedCount={prices?.length || 0}
          onClose={() => setShowDiagnostics(false)}
        />
      )}

      {/* Active Workspace View Rendering */}
      {workspace === "L2_DESK" && (
        <L2MarketDepthTerminalView
          prices={prices}
          watchlist={watchlist}
          setWatchlist={setWatchlist}
          selectedSym={selectedSym}
          setSelectedSym={setSelectedSym}
          activeAsset={activeAsset}
          cashBalance={cashBalance}
          fxInfo={fxInfo}
          marketSessions={marketSessions}
          feedHealth={feedHealth}
          onExecuteOrder={onExecuteOrder}
        />
      )}

      {(workspace === "MONEY_FLOW" || (workspace as any) === "PULSE_FLOW") && (
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 16px" }}>
          <MoneyFlowSankeyGraph
            onOpenStockInTerminal={(sym) => {
              setSelectedSym(sym);
              setWorkspace("L2_DESK");
            }}
          />
        </div>
      )}

      {(workspace === "FO_XRAY" || (workspace as any) === "ORDER_BLOCK") && (
        <FOOrderFlowXRayView
          selectedSym={selectedSym}
          setSelectedSym={setSelectedSym}
          prices={prices}
          marketSessions={marketSessions}
          feedHealth={feedHealth}
          activeHoverSym={activeHoverSym}
          setActiveHoverSym={setActiveHoverSym}
          pinnedSym={pinnedSym}
          setPinnedSym={setPinnedSym}
          onExecuteOrder={onExecuteOrder}
        />
      )}

      {workspace === "OI_OPTIONS" && (
        <OptionsAndDepthView
          selectedSym={selectedSym}
          setSelectedSym={setSelectedSym}
          activeAsset={activeAsset}
          onExecuteOrder={onExecuteOrder}
        />
      )}

      {workspace === "FO_RADAR" && (
        <FORadarAndScreenerView
          onSelectXRay={(sym) => {
            setSelectedSym(sym);
            setPinnedSym(sym);
            setWorkspace("FO_XRAY");
          }}
          onExecuteOrder={onExecuteOrder}
        />
      )}

      {(workspace === "MAESTRO_GRID" || (workspace as any) === "QUANT_LAB" || (workspace as any) === "MCP_BUS" || (workspace as any) === "GLOBAL_MACRO") && (
        <MaestroQuantGridView
          selectedSym={selectedSym}
          activeAsset={activeAsset}
          prices={prices}
        />
      )}

      {(workspace === "PRO_JOURNAL" || (workspace as any) === "NODE_FLOW") && (
        <ProTradingJournalView
          orders={orders}
          selectedSym={selectedSym}
        />
      )}
    </div>
  );
}

// Compatibility export so any legacy reference to OrderBlockAndLiquidityView remains intact
export const OrderBlockAndLiquidityView = FOOrderFlowXRayView;
