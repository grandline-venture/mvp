"use client";
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  formatSourceStatusLabel,
  getMarketSessionInfo,
  inferMarketRegion,
  type DataFeedStatus,
  type MarketSessionInfo,
} from "@/lib/marketHours";

export { formatSourceStatusLabel };
export type { DataFeedStatus, MarketSessionInfo };

export type UserTier = "standard" | "premium";
export type ChartType = "candles" | "heikin-ashi" | "bars" | "area" | "line";
export type ProWorkspace =
  | "L2_DESK"
  | "MONEY_FLOW"
  | "PULSE_FLOW"
  | "FO_XRAY"
  | "OI_OPTIONS"
  | "FO_RADAR"
  | "MAESTRO_GRID"
  | "PRO_JOURNAL"
  | "ORDER_BLOCK"
  | "MCP_BUS"
  | "QUANT_LAB"
  | "GLOBAL_MACRO"
  | "NODE_FLOW";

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

export interface OHLCPoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Position {
  sym: string;
  qty: number;
  avg: number;
  ltp: number;
  assetType?: "STOCK" | "MF" | "IPO";
}

export interface OrderRecord {
  id: string;
  sym: string;
  side: "BUY" | "SELL";
  qty: number;
  price: number;
  type: string;
  time: string;
  status: string;
  currency?: "INR" | "USD";
  inrValue?: number;
  fxRateUsed?: number;
  fxSource?: string;
}

export interface ExecuteOrderResult {
  ok: boolean;
  message: string;
}

export function isUsEquitySymbol(sym: string, assetType?: string, cat?: string): boolean {
  if (cat === "US_EQUITY") return true;
  if (assetType === "MF" || assetType === "IPO") return false;
  const s = (sym || "").trim().toUpperCase();
  if (!s || s.includes(".NS") || s.includes(".BO") || s.includes(" ")) return false;
  if (["NIFTY", "SENSEX", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY", "GOLD", "CRUDE OIL", "USD/INR"].some((k) => s.startsWith(k))) {
    return false;
  }
  return /^[A-Z.-]{1,6}$/.test(s);
}

export type NewsCategory =
  | "India Markets"
  | "US Markets"
  | "Corporate Announcements"
  | "Earnings"
  | "IPO"
  | "Mergers & Acquisitions"
  | "Economy and Macroeconomics"
  | "Global Markets";

export interface NewsItem {
  id: string;
  title: string;
  publisher: string;
  sourceFeed?: string;
  link: string;
  time: string;
  publishedAtIso?: string;
  publishedAtMs?: number;
  region: "INDIA" | "US" | "GLOBAL";
  category?: NewsCategory;
  tag: string;
  ticker?: string;
}

export interface WalletTx {
  id: string;
  date: string;
  method: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "MARGIN_BLOCK";
  amount: number;
  status: string;
}

export interface ExecuteOrderPayload {
  sym: string;
  side: "BUY" | "SELL";
  qty: number;
  price: number;
  type: string;
  assetType?: "STOCK" | "MF" | "IPO";
}

export interface IPOItem {
  id: string;
  company: string;
  symbol: string;
  board: "MAINBOARD" | "SME";
  status: "OPEN" | "UPCOMING" | "LISTED";
  sector: string;
  priceBand: string;
  cutoffPrice: number;
  lotSize: number;
  issueSizeCr: number;
  closeDate: string;
  listingDate: string;
  gmp: number;
  subQIB: number;
  subNII: number;
  subRetail: number;
  subTotal: number;
  listingGainPct?: number;
}

export interface TradeJournalEntry {
  id: string;
  date: string;
  sym: string;
  side: "BUY" | "SELL";
  entry: number;
  exit: number;
  target: number;
  qty: number;
  setupTag: string;
  mistakeTag: string;
  notes: string;
  rMultiple: number;
  pnl: number;
  status: "WIN" | "LOSS" | "OPEN";
}

export const C = {
  bg: "#05070B",
  bgCard: "#090D14",
  bgCardHover: "#111827",
  border: "#151F30",
  borderGlow: "#1E293B",
  accent: "#6D28D9",
  accentMid: "#7C3AED",
  accentLight: "#A78BFA",
  proBlue: "#1D4ED8",
  proBlueMid: "#2563EB",
  proBlueLight: "#60A5FA",
  proBlueDark: "#1E3A8A",
  proBlueGlow: "rgba(96, 165, 250, 0.12)",
  proBg: "#05070B",
  proPanel: "#090D14",
  proBorder: "#151F30",
  green: "#10B981",
  red: "#EF4444",
  amber: "#D97706",
  cyan: "#0891B2",
  white: "#F8FAFC",
  text: "#E2E8F0",
  textSub: "#94A3B8",
  textMuted: "#475569",
  sebi: "#0F291E",
  sebiBorder: "#1E4635",
  sebiText: "#34D399",
};

export const FONT_DISPLAY = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
export const FONT_BODY = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
export const FONT_MONO = "'JetBrains Mono', 'Fira Code', 'Consolas', monospace";

export const defaultWatchlist = [
  { sym: "NIFTY 50", name: "NIFTY 50 Index", cat: "INDEX", group: "Core India" },
  { sym: "SENSEX", name: "BSE SENSEX", cat: "INDEX", group: "Core India" },
  { sym: "RELIANCE.NS", name: "Reliance Industries", cat: "EQUITY", group: "Core India" },
  { sym: "HDFCBANK.NS", name: "HDFC Bank Ltd", cat: "EQUITY", group: "Core India" },
  { sym: "TCS.NS", name: "Tata Consultancy", cat: "EQUITY", group: "Core India" },
  { sym: "HAL.NS", name: "Hindustan Aeronautics", cat: "EQUITY", group: "Defence & PSU" },
  { sym: "BEL.NS", name: "Bharat Electronics", cat: "EQUITY", group: "Defence & PSU" },
  { sym: "INFY.NS", name: "Infosys Ltd", cat: "EQUITY", group: "Core India" },
  { sym: "ZOMATO.NS", name: "Zomato Ltd", cat: "EQUITY", group: "Core India" },
  { sym: "SBIN.NS", name: "State Bank of India", cat: "EQUITY", group: "Defence & PSU" },
  { sym: "AAPL", name: "Apple Inc.", cat: "US_EQUITY", group: "US Tech & AI" },
  { sym: "NVDA", name: "NVIDIA Corp.", cat: "US_EQUITY", group: "US Tech & AI" },
  { sym: "MSFT", name: "Microsoft Corp.", cat: "US_EQUITY", group: "US Tech & AI" },
  { sym: "TSLA", name: "Tesla Inc.", cat: "US_EQUITY", group: "US Tech & AI" },
];

export const IPO_PIPELINE_DATA: IPOItem[] = [
  { id: "ipo-1", company: "NSDL (National Securities Depository)", symbol: "NSDL", board: "MAINBOARD", status: "OPEN", sector: "Market Infrastructure", priceBand: "INR 760 - 800", cutoffPrice: 800, lotSize: 18, issueSizeCr: 4011, closeDate: "30 Oct", listingDate: "04 Nov", gmp: 145, subQIB: 18.4, subNII: 24.1, subRetail: 6.8, subTotal: 14.2 },
  { id: "ipo-2", company: "HDB Financial Services Ltd", symbol: "HDBFIN", board: "MAINBOARD", status: "OPEN", sector: "NBFC / Banking", priceBand: "INR 700 - 740", cutoffPrice: 740, lotSize: 20, issueSizeCr: 12500, closeDate: "31 Oct", listingDate: "05 Nov", gmp: 92, subQIB: 9.2, subNII: 11.6, subRetail: 4.1, subTotal: 7.4 },
  { id: "ipo-3", company: "Ather Energy Electric Mobility", symbol: "ATHER", board: "MAINBOARD", status: "OPEN", sector: "EV & CleanTech", priceBand: "INR 304 - 321", cutoffPrice: 321, lotSize: 46, issueSizeCr: 2980, closeDate: "31 Oct", listingDate: "06 Nov", gmp: 48, subQIB: 6.4, subNII: 8.9, subRetail: 5.2, subTotal: 6.3 },
  { id: "ipo-4", company: "Vikran Engineering & EPC", symbol: "VIKRAN", board: "SME", status: "OPEN", sector: "Power Transmission", priceBand: "INR 92 - 97", cutoffPrice: 97, lotSize: 1200, issueSizeCr: 772, closeDate: "30 Oct", listingDate: "04 Nov", gmp: 34, subQIB: 31.0, subNII: 64.5, subRetail: 42.8, subTotal: 45.1 },
  { id: "ipo-5", company: "Zepto Quick-Commerce India", symbol: "ZEPTO", board: "MAINBOARD", status: "UPCOMING", sector: "Consumer Tech", priceBand: "INR 520 - 550", cutoffPrice: 550, lotSize: 27, issueSizeCr: 8400, closeDate: "12 Nov", listingDate: "18 Nov", gmp: 110, subQIB: 0, subNII: 0, subRetail: 0, subTotal: 0 },
  { id: "ipo-6", company: "LG Electronics India Pvt Ltd", symbol: "LGEINDIA", board: "MAINBOARD", status: "UPCOMING", sector: "Consumer Durables", priceBand: "INR 1,080 - 1,140", cutoffPrice: 1140, lotSize: 13, issueSizeCr: 15200, closeDate: "19 Nov", listingDate: "25 Nov", gmp: 195, subQIB: 0, subNII: 0, subRetail: 0, subTotal: 0 },
  { id: "ipo-7", company: "Waaree Energies Ltd", symbol: "WAAREEENER", board: "MAINBOARD", status: "LISTED", sector: "Solar PV Modules", priceBand: "INR 1,427 - 1,503", cutoffPrice: 1503, lotSize: 9, issueSizeCr: 4321, closeDate: "Closed", listingDate: "Listed @ 2,500", gmp: 997, subQIB: 208.6, subNII: 62.4, subRetail: 10.7, subTotal: 76.3, listingGainPct: 66.33 },
  { id: "ipo-8", company: "Bajaj Housing Finance Ltd", symbol: "BAJAJHFL", board: "MAINBOARD", status: "LISTED", sector: "Housing Finance", priceBand: "INR 66 - 70", cutoffPrice: 70, lotSize: 214, issueSizeCr: 6560, closeDate: "Closed", listingDate: "Listed @ 150", gmp: 80, subQIB: 222.0, subNII: 43.9, subRetail: 7.5, subTotal: 67.4, listingGainPct: 114.28 },
];

export const MUTUAL_FUNDS_DATA = [
  { id: "mf-1", name: "Quant Small Cap Fund Direct Plan - Growth", amc: "Quant Mutual Fund", category: "Small Cap", risk: "Very High", rating: 5, nav: 284.65, aumCr: 26420, expenseDirect: 0.64, expenseRegular: 1.72, minSip: 1000, cagr1Y: 42.8, cagr3Y: 34.2, cagr5Y: 44.6 },
  { id: "mf-2", name: "Parag Parikh Flexi Cap Fund Direct - Growth", amc: "PPFAS Mutual Fund", category: "Flexi Cap", risk: "High", rating: 5, nav: 86.42, aumCr: 84150, expenseDirect: 0.63, expenseRegular: 1.38, minSip: 1000, cagr1Y: 28.4, cagr3Y: 22.9, cagr5Y: 26.1 },
  { id: "mf-3", name: "Motilal Oswal Midcap Fund Direct - Growth", amc: "Motilal Oswal AMC", category: "Mid Cap", risk: "Very High", rating: 5, nav: 104.18, aumCr: 18940, expenseDirect: 0.65, expenseRegular: 1.68, minSip: 500, cagr1Y: 51.2, cagr3Y: 33.8, cagr5Y: 32.4 },
  { id: "mf-4", name: "Nippon India Small Cap Fund Direct - Growth", amc: "Nippon India Mutual Fund", category: "Small Cap", risk: "Very High", rating: 5, nav: 182.90, aumCr: 61200, expenseDirect: 0.68, expenseRegular: 1.54, minSip: 500, cagr1Y: 36.5, cagr3Y: 30.1, cagr5Y: 37.8 },
  { id: "mf-5", name: "HDFC Mid-Cap Opportunities Direct - Growth", amc: "HDFC Mutual Fund", category: "Mid Cap", risk: "Very High", rating: 4, nav: 196.34, aumCr: 74800, expenseDirect: 0.76, expenseRegular: 1.52, minSip: 500, cagr1Y: 34.9, cagr3Y: 28.7, cagr5Y: 29.5 },
  { id: "mf-6", name: "SBI ELSS Tax Saver Fund Direct Plan - Growth", amc: "SBI Mutual Fund", category: "ELSS Tax Saver", risk: "High", rating: 5, nav: 438.20, aumCr: 27650, expenseDirect: 0.92, expenseRegular: 1.68, minSip: 500, cagr1Y: 33.1, cagr3Y: 25.4, cagr5Y: 26.9 },
];

// Initial news array stays empty until genuine RSS/EDGAR/API news articles arrive (never simulated fallback)
const QUOTE_CACHE_STORAGE_KEY = "grandline_quote_cache_v1";
const QUOTE_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface FxRateInfo {
  rate: number | null;
  status: DataFeedStatus;
  isLive: boolean;
  isStale: boolean;
  source: string;
  updatedAt: string;
  fetchedAtMs: number | null;
  marketTimeMs: number | null;
}

export const FX_STALE_THRESHOLD_MS = 90_000;

export function isFxUsable(fx: FxRateInfo): boolean {
  if (fx.rate === null || fx.rate <= 0 || fx.isStale || fx.fetchedAtMs === null) {
    return false;
  }
  if (fx.status !== "LIVE" && fx.status !== "DELAYED" && fx.status !== "LAST_TRADED") {
    return false;
  }
  return Date.now() - fx.fetchedAtMs <= FX_STALE_THRESHOLD_MS;
}

export interface SharedQuoteEntry {
  sym: string;
  name?: string;
  cat?: string;
  cap?: string;
  low52?: number;
  high52?: number;
  vol?: string;
  pe?: number;
  roe?: number;
  rsi?: number;
  delivery?: number;
  group?: string;
  price: number | null;
  previousClose: number | null;
  change: number | null;
  pct: number | null;
  instrument?: string;
  volume?: string;
  volumeNumber?: number | null;
  exchange?: string;
  currency?: string;
  marketTimeMs: number | null;
  region: "IN" | "US" | "FX";
  marketSession: string;
  dataStatus: DataFeedStatus;
  provider: string;
  calculationMethod?: string;
  isRealQuote: boolean;
  fetchedAtMs: number | null;
}

export interface BrokerCredentialReadinessClient {
  angelOne: {
    apiKeyConfigured: boolean;
    clientCodeConfigured: boolean;
    mpinConfigured: boolean;
    totpConfigured: boolean;
    sessionJwtActive: boolean;
  };
  upstox: {
    accessTokenConfigured: boolean;
  };
}

export interface BrokerFeedHealthClient {
  provider: "angel_one" | "upstox" | "none";
  credentialStatus?: "CONFIGURED" | "PARTIAL" | "MISSING";
  credentials?: BrokerCredentialReadinessClient;
  state: string;
  authenticated: boolean;
  wsSupported: boolean;
  wsConnected: boolean;
  wsStatusLabel?: string;
  reason: string;
  lastHeartbeatAt?: number | null;
  lastTickAt?: number | null;
  reconnectAttempts?: number;
  subscribedCount?: number;
}

export interface SharedMarketFeedState {
  prices: SharedQuoteEntry[];
  fxInfo: FxRateInfo;
  feedHealth: BrokerFeedHealthClient;
  marketSessions: {
    IN: MarketSessionInfo;
    US: MarketSessionInfo;
    FX: MarketSessionInfo;
  };
  connectionState: "CONNECTING" | "SSE_SNAPSHOT" | "HTTP_POLL" | "DISCONNECTED";
  lastSyncAtMs: number | null;
  lastHeartbeatAtMs: number | null;
  reconnectAttempts: number;
  lastError: string | null;
  provider: string;
}

export const QUOTE_STALE_THRESHOLD_MS = 65_000;

export function useSharedMarketFeed(watchlist: any[]): SharedMarketFeedState {
  const [rawQuotes, setRawQuotes] = useState<Record<string, any>>({});
  const [usingCachedQuotes, setUsingCachedQuotes] = useState<boolean>(false);
  const [fxInfo, setFxInfo] = useState<FxRateInfo>({
    rate: null,
    status: "UNAVAILABLE",
    isLive: false,
    isStale: true,
    source: "Awaiting Live FX",
    updatedAt: "Pending",
    fetchedAtMs: null,
    marketTimeMs: null,
  });
  const [feedHealth, setFeedHealth] = useState<BrokerFeedHealthClient>({
    provider: "none",
    credentialStatus: "MISSING",
    state: "AUTH_REQUIRED",
    authenticated: false,
    wsSupported: false,
    wsConnected: false,
    wsStatusLabel: "UNAVAILABLE (AUTH REQUIRED)",
    reason: "Checking server-side broker configuration...",
    lastHeartbeatAt: null,
    lastTickAt: null,
    reconnectAttempts: 0,
    subscribedCount: 0,
  });
  const [marketSessions, setMarketSessions] = useState<{
    IN: MarketSessionInfo;
    US: MarketSessionInfo;
    FX: MarketSessionInfo;
  }>(() => ({
    IN: getMarketSessionInfo("IN"),
    US: getMarketSessionInfo("US"),
    FX: getMarketSessionInfo("FX"),
  }));
  const [connectionState, setConnectionState] = useState<
    "CONNECTING" | "SSE_SNAPSHOT" | "HTTP_POLL" | "DISCONNECTED"
  >("CONNECTING");
  const [lastSyncAtMs, setLastSyncAtMs] = useState<number | null>(null);
  const [lastHeartbeatAtMs, setLastHeartbeatAtMs] = useState<number | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState<number>(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  const symbolsKey = useMemo(() => {
    const unique = Array.from(new Set([...watchlist.map((w) => w.sym), "USD/INR"]));
    return unique.join(",");
  }, [watchlist]);

  useEffect(() => {
    const id = setInterval(() => {
      setNowTickMs(Date.now());
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  // Hydrate previously fetched genuine quotes immediately after mount marked STALE / LAST_TRADED
  // so initial render avoids showing blank N/A while awaiting live SSE snapshot.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(QUOTE_CACHE_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.savedAtMs !== "number") return;
        if (Date.now() - parsed.savedAtMs > QUOTE_CACHE_MAX_AGE_MS) return;
        if (parsed.quotes && typeof parsed.quotes === "object") {
          setRawQuotes((prev) => (Object.keys(prev).length === 0 ? parsed.quotes : prev));
          setUsingCachedQuotes(true);
        }
        if (parsed.fxInfo && parsed.fxInfo.rate) {
          setFxInfo((prev) =>
            prev.rate === null
              ? {
                  ...parsed.fxInfo,
                  isLive: false,
                  isStale: true,
                  status: getMarketSessionInfo("FX").isTradingOpen ? "STALE" : "LAST_TRADED",
                  source: "Cached FX Reference",
                }
              : prev
          );
        }
      } catch {}
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!symbolsKey) return;
    let cancelled = false;
    let eventSource: EventSource | null = null;
    let fallbackPollTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let backoffMs = 2000;

    const applyPayload = (data: any, mode: "SSE_SNAPSHOT" | "HTTP_POLL") => {
      if (cancelled || !data) return;
      const nowMs = Date.now();
      setNowTickMs(nowMs);
      setLastSyncAtMs(nowMs);
      setLastHeartbeatAtMs(nowMs);
      setConnectionState(mode);
      setLastError(null);
      setUsingCachedQuotes(false);

      if (data.feedHealth) setFeedHealth(data.feedHealth);
      if (data.marketSessions) setMarketSessions(data.marketSessions);
      if (data.quotes && typeof data.quotes === "object") {
        let nextFx: FxRateInfo | null = null;
        const fxQuote = data.quotes["USD/INR"];
        if (fxQuote && typeof fxQuote.price === "number" && fxQuote.price > 0) {
          nextFx = {
            rate: Number(fxQuote.price.toFixed(2)),
            status: (fxQuote.dataStatus as DataFeedStatus) || "DELAYED",
            isLive: Boolean(fxQuote.isLive),
            isStale: false,
            source: "FX Reference Rate (USD/INR)",
            updatedAt: new Date(fxQuote.marketTimeMs || nowMs).toLocaleTimeString("en-IN", { hour12: false }),
            fetchedAtMs: nowMs,
            marketTimeMs: fxQuote.marketTimeMs ?? null,
          };
          setFxInfo(nextFx);
        }
        setRawQuotes((prev) => ({ ...prev, ...data.quotes }));
      }
    };

    const runHttpFallbackPoll = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/market?symbols=${encodeURIComponent(symbolsKey)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data?.success) {
          applyPayload(data, "HTTP_POLL");
        }
      } catch (err: any) {
        if (!cancelled) {
          setConnectionState("DISCONNECTED");
          setLastError(err?.message || "Market API snapshot request failed.");
          setFxInfo((prev) => ({
            ...prev,
            isLive: false,
            isStale: true,
            status: prev.rate !== null ? "STALE" : "UNAVAILABLE",
            source: prev.rate !== null ? "Last FX Quote Stale (Feed Disconnected)" : "Live FX Unavailable",
          }));
        }
      }
    };

    const connectStream = () => {
      if (cancelled) return;
      if (typeof EventSource === "undefined") {
        runHttpFallbackPoll();
        fallbackPollTimer = setInterval(runHttpFallbackPoll, 12_000);
        return;
      }

      setConnectionState("CONNECTING");
      eventSource = new EventSource(`/api/market/stream?symbols=${encodeURIComponent(symbolsKey)}`);

      eventSource.addEventListener("snapshot", (evt) => {
        try {
          backoffMs = 2000;
          const payload = JSON.parse((evt as MessageEvent).data);
          applyPayload(payload, "SSE_SNAPSHOT");
        } catch {}
      });

      eventSource.addEventListener("heartbeat", (evt) => {
        try {
          const payload = JSON.parse((evt as MessageEvent).data);
          if (!cancelled) {
            const hbMs = Date.now();
            setNowTickMs(hbMs);
            setLastHeartbeatAtMs(hbMs);
            if (payload.feedHealth) setFeedHealth(payload.feedHealth);
            if (payload.marketSessions) setMarketSessions(payload.marketSessions);
          }
        } catch {}
      });

      eventSource.onerror = () => {
        if (cancelled) return;
        eventSource?.close();
        eventSource = null;
        setReconnectAttempts((prev) => prev + 1);
        setLastError("SSE snapshot channel interrupted; falling back to HTTP poll and retrying.");
        runHttpFallbackPoll();
        reconnectTimer = setTimeout(() => {
          backoffMs = Math.min(30_000, backoffMs * 2);
          connectStream();
        }, backoffMs);
      };
    };

    connectStream();

    return () => {
      cancelled = true;
      eventSource?.close();
      if (fallbackPollTimer) clearTimeout(fallbackPollTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [symbolsKey]);

  // Persist fresh genuine quotes outside React state updaters for instant next-visit hydration
  useEffect(() => {
    if (usingCachedQuotes || Object.keys(rawQuotes).length === 0) return;
    try {
      window.localStorage.setItem(
        QUOTE_CACHE_STORAGE_KEY,
        JSON.stringify({ savedAtMs: Date.now(), quotes: rawQuotes, fxInfo })
      );
    } catch {}
  }, [rawQuotes, fxInfo, usingCachedQuotes]);

  const prices = useMemo<SharedQuoteEntry[]>(() => {
    return watchlist.map((w) => {
      const q = rawQuotes[w.sym];
      const region = q?.region || inferMarketRegion(w.sym, w.cat);
      const sessionInfo = marketSessions[region as "IN" | "US" | "FX"] || getMarketSessionInfo(region);
      const hasPrice = q && typeof q.price === "number" && Number.isFinite(q.price) && q.price > 0;
      const fetchedAtMs = lastSyncAtMs;

      let status: DataFeedStatus = "UNAVAILABLE";
      if (hasPrice) {
        if (usingCachedQuotes || connectionState === "CONNECTING") {
          status = sessionInfo.isTradingOpen ? "STALE" : "LAST_TRADED";
        } else if (!sessionInfo.isTradingOpen) {
          status = "LAST_TRADED";
        } else if (
          connectionState === "DISCONNECTED" ||
          (fetchedAtMs !== null && nowTickMs - fetchedAtMs > QUOTE_STALE_THRESHOLD_MS)
        ) {
          status = "STALE";
        } else {
          status = (q.dataStatus as DataFeedStatus) || "DELAYED";
        }
      }

      return {
        ...w,
        price: hasPrice ? q.price : null,
        previousClose: hasPrice ? q.previousClose : null,
        change: hasPrice ? q.change : null,
        pct: hasPrice ? q.pct : null,
        high52: q?.high52 ?? w.high52,
        low52: q?.low52 ?? w.low52,
        instrument: q?.instrument || w.sym,
        volume: q?.volume,
        volumeNumber: q?.volumeNumber ?? null,
        exchange: q?.exchange || (region === "IN" ? "NSE" : "US"),
        currency: q?.currency || (region === "IN" ? "INR" : "USD"),
        marketTimeMs: q?.marketTimeMs ?? null,
        region,
        marketSession: sessionInfo.session,
        dataStatus: status,
        provider: q?.provider || "Market Feed",
        calculationMethod: q?.calculationMethod || "Change = LTP - PreviousClose; Pct = (Change / PreviousClose) * 100",
        isRealQuote: Boolean(hasPrice),
        fetchedAtMs: q?.fetchedAtMs ?? fetchedAtMs,
      };
    });
  }, [watchlist, rawQuotes, marketSessions, lastSyncAtMs, nowTickMs, connectionState, usingCachedQuotes]);

  const effectiveFxInfo = useMemo<FxRateInfo>(() => {
    const fxSession = marketSessions.FX;
    const isStale =
      fxInfo.fetchedAtMs === null ||
      (fxSession.isTradingOpen && nowTickMs - fxInfo.fetchedAtMs > FX_STALE_THRESHOLD_MS);
    return {
      ...fxInfo,
      isStale: fxInfo.isStale || isStale,
      status:
        fxInfo.rate === null
          ? "UNAVAILABLE"
          : !fxSession.isTradingOpen
          ? "LAST_TRADED"
          : isStale
          ? "STALE"
          : fxInfo.status,
    };
  }, [fxInfo, marketSessions.FX, nowTickMs]);

  return {
    prices,
    fxInfo: effectiveFxInfo,
    feedHealth,
    marketSessions,
    connectionState,
    lastSyncAtMs,
    lastHeartbeatAtMs,
    reconnectAttempts,
    lastError,
    provider: feedHealth.authenticated
      ? feedHealth.provider === "angel_one"
        ? "Angel One"
        : "Upstox"
      : "Exchange Feed",
  };
}

export function useUsdInrRate(): FxRateInfo {
  const { fxInfo } = useSharedMarketFeed([]);
  return fxInfo;
}

export function useLivePrices(watchlist: any[]) {
  const { prices } = useSharedMarketFeed(watchlist);
  return prices;
}

export function useLiveNews() {
  const [news, setNews] = useState<NewsItem[]>([]);
  useEffect(() => {
    let cancelled = false;
    async function loadNews() {
      try {
        const res = await fetch("/api/market?news=true", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success && Array.isArray(data.news) && !cancelled) {
          setNews(data.news);
        }
      } catch {}
    }
    loadNews();
    const id = setInterval(loadNews, 90_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);
  return news;
}

export function LogoIcon({ size = 26 }: { size?: number }) {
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

export function PortfolioBriefcaseIcon({ size = 18, color = "#F8FAFC" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      <path d="M6 12h4m4 0h4" />
    </svg>
  );
}

export function Tag({ children, color = C.accentLight }: { children: React.ReactNode; color?: string }) {
  return (
    <span
      style={{
        background: `${color}15`,
        color,
        border: `1px solid ${color}35`,
        padding: "3px 9px",
        borderRadius: 4,
        fontSize: 10.5,
        fontWeight: 600,
        fontFamily: FONT_MONO,
        letterSpacing: "0.05em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </span>
  );
}

export function MiniSparkline({ up, points }: { up: boolean; points?: number[] }) {
  const color = up ? C.green : C.red;
  if (Array.isArray(points) && points.length >= 2) {
    const min = Math.min(...points);
    const max = Math.max(...points);
    const span = Math.max(0.01, max - min);
    const poly = points
      .map((val, idx) => {
        const x = ((idx / (points.length - 1)) * 84).toFixed(1);
        const y = (23 - ((val - min) / span) * 19).toFixed(1);
        return `${x},${y}`;
      })
      .join(" ");
    return (
      <svg width="86" height="26" viewBox="0 0 86 26" style={{ display: "block" }}>
        <polyline fill="none" stroke={color} strokeWidth="1.8" points={poly} strokeLinecap="round" strokeLinejoin="round" />
        <line x1="0" y1="24" x2="86" y2="24" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 2" />
      </svg>
    );
  }
  return (
    <div
      style={{
        width: 86,
        height: 22,
        display: "flex",
        alignItems: "center",
        fontSize: 9.5,
        fontFamily: FONT_MONO,
        color: up ? C.green : C.red,
        opacity: 0.8,
      }}
    >
      {up ? "▲" : "▼"} INTRADAY
    </div>
  );
}

export function GlobalSearch({ onSelect, isPro }: { onSelect: (sym: string, name: string, cat: string) => void; isPro?: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (query.trim().length < 2) {
      return;
    }
    let ignore = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (!ignore) {
          setResults(data.results || []);
          setActiveIndex(-1);
        }
      } catch {
        if (!ignore) {
          setResults([]);
          setActiveIndex(-1);
        }
      } finally {
        if (!ignore) {
          setSearching(false);
        }
      }
    }, 350);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (query.trim().length < 2) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev <= 0 ? results.length - 1 : prev - 1) : -1));
    } else if (e.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      const r = results[activeIndex];
      onSelect(r.symbol, r.name, r.type || "EQUITY");
      setQuery("");
      setResults([]);
      setActiveIndex(-1);
    } else if (e.key === "Escape") {
      setQuery("");
      setResults([]);
      setActiveIndex(-1);
    }
  }

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (e.target.value.trim().length < 2) {
            setResults([]);
            setActiveIndex(-1);
          }
        }}
        onKeyDown={handleKeyDown}
        aria-label="Search equity or ETF symbol"
        placeholder="Search symbol (RELIANCE, AAPL)"
        style={{
          width: "100%",
          background: isPro ? "#05070B" : "#07080C",
          border: `1px solid ${isPro ? C.proBorder : C.border}`,
          borderRadius: 6,
          padding: "7px 10px",
          color: C.text,
          fontSize: 12,
          outline: "none",
          boxSizing: "border-box",
          fontFamily: FONT_MONO,
        }}
      />
      {query.trim().length >= 2 && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 4,
            background: isPro ? C.proPanel : C.bgCard,
            border: `1px solid ${isPro ? C.proBorder : C.borderGlow}`,
            borderRadius: 6,
            maxHeight: 260,
            overflowY: "auto",
            zIndex: 80,
            boxShadow: "0 12px 28px rgba(0,0,0,0.65)",
          }}
        >
          {searching && <div style={{ padding: 10, fontSize: 11, color: C.textSub, fontFamily: FONT_MONO }}>SEARCHING GLOBAL DIRECTORY...</div>}
          {!searching && results.length === 0 && (
            <div
              onClick={() => {
                onSelect(query.toUpperCase().trim(), query.toUpperCase().trim(), "EQUITY");
                setQuery("");
              }}
              style={{ padding: 10, fontSize: 11, color: C.proBlueLight, fontFamily: FONT_MONO, cursor: "pointer" }}
            >
              + Add &quot;{query.toUpperCase().trim()}&quot; directly
            </div>
          )}
          {!searching &&
            results.map((r, idx) => (
              <div
                key={r.symbol}
                title={`${r.symbol} — ${r.name} (${r.exchange})`}
                onClick={() => {
                  onSelect(r.symbol, r.name, r.type || "EQUITY");
                  setQuery("");
                  setResults([]);
                  setActiveIndex(-1);
                }}
                style={{
                  padding: "9px 12px",
                  borderBottom: `1px solid ${isPro ? C.proBorder : C.border}`,
                  background: idx === activeIndex ? "rgba(37, 99, 235, 0.18)" : "transparent",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 12, color: C.white, fontFamily: FONT_MONO, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.symbol}</div>
                  <div style={{ fontSize: 10.5, color: C.textSub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</div>
                </div>
                <span style={{ fontSize: 9.5, color: C.textSub, fontFamily: FONT_MONO, flexShrink: 0 }}>{r.exchange}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROVENANCE STRIP & BROKER CONNECTION READINESS DIAGNOSTICS
// ─────────────────────────────────────────────────────────────────────────────
export function DataProvenanceStrip({
  provider,
  exchange,
  instrument,
  currency,
  marketTimeMs,
  fetchedAtMs,
  dataStatus,
  calculationMethod,
  compact = false,
}: {
  provider: string;
  exchange: string;
  instrument: string;
  currency: string;
  marketTimeMs: number | null;
  fetchedAtMs: number | null;
  dataStatus: DataFeedStatus;
  calculationMethod: string;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const fmtTs = (ms: number | null) =>
    ms
      ? new Date(ms).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }) + " IST"
      : "Unavailable";

  const statusText = formatSourceStatusLabel(dataStatus, provider);
  const statusColor =
    dataStatus === "LIVE"
      ? C.green
      : dataStatus === "UNAVAILABLE" || dataStatus === "STALE"
      ? C.red
      : C.amber;

  return (
    <div
      style={{
        background: "#05070B",
        border: `1px solid ${C.proBorder}`,
        borderRadius: 4,
        padding: compact ? "5px 8px" : "7px 10px",
        fontFamily: FONT_MONO,
        fontSize: compact ? 9 : 9.5,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ color: statusColor, fontWeight: 700 }}>{statusText}</span>
          <span style={{ color: C.proBorder }}>·</span>
          <span style={{ color: C.white }}>{exchange}</span>
          <span style={{ color: C.proBorder }}>·</span>
          <span style={{ color: C.textSub }}>{instrument} ({currency})</span>
          <span style={{ color: C.proBorder }}>·</span>
          <span style={{ color: C.textMuted }}>{fmtTs(marketTimeMs)}</span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            background: "transparent",
            border: "none",
            color: C.proBlueLight,
            fontSize: 9,
            cursor: "pointer",
            padding: 0,
            fontFamily: FONT_MONO,
          }}
        >
          {expanded ? "Hide Details" : "Provenance"}
        </button>
      </div>
      {expanded && (
        <div
          style={{
            marginTop: 6,
            paddingTop: 6,
            borderTop: `1px solid ${C.proBorder}`,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 6,
            color: C.textSub,
          }}
        >
          <div>
            <span style={{ color: C.textMuted }}>FETCHED: </span>
            {fmtTs(fetchedAtMs)}
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <span style={{ color: C.textMuted }}>METHOD: </span>
            {calculationMethod}
          </div>
        </div>
      )}
    </div>
  );
}

export function BrokerDiagnosticsPanel({
  feedHealth,
  marketSessions,
  connectionState,
  lastSyncAtMs,
  lastHeartbeatAtMs,
  reconnectAttempts,
  lastError,
  subscribedCount,
  onClose,
}: {
  feedHealth: BrokerFeedHealthClient;
  marketSessions: { IN: MarketSessionInfo; US: MarketSessionInfo; FX: MarketSessionInfo };
  connectionState: string;
  lastSyncAtMs: number | null;
  lastHeartbeatAtMs: number | null;
  reconnectAttempts: number;
  lastError: string | null;
  subscribedCount: number;
  onClose?: () => void;
}) {
  const fmtTs = (ms: number | null | undefined) =>
    ms
      ? new Date(ms).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }) + " IST"
      : "None";

  const activeError = lastError || (!feedHealth.authenticated ? feedHealth.reason : "None");
  const totalReconnects = (feedHealth.reconnectAttempts ?? 0) + reconnectAttempts;
  const activeSubscriptions = subscribedCount || feedHealth.subscribedCount || 0;
  const cred = feedHealth.credentials;

  return (
    <div
      role="region"
      aria-label="Broker and Market Data Connection Diagnostics"
      style={{
        background: "#070B12",
        border: `1px solid ${C.proBorder}`,
        borderRadius: 6,
        padding: "12px 14px",
        margin: "8px 0 10px",
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        color: C.text,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, paddingBottom: 8, marginBottom: 10, borderBottom: `1px solid ${C.proBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <strong style={{ color: C.white, fontSize: 11.5 }}>BROKER CONNECTION &amp; MARKET FEED DIAGNOSTICS</strong>
          <span
            style={{
              background: feedHealth.authenticated ? "rgba(16,185,129,0.14)" : "rgba(245,158,11,0.14)",
              color: feedHealth.authenticated ? C.green : C.amber,
              border: `1px solid ${feedHealth.authenticated ? C.green : C.amber}`,
              padding: "2px 6px",
              borderRadius: 3,
              fontSize: 9.5,
              fontWeight: 700,
            }}
          >
            {feedHealth.authenticated ? `AUTHENTICATED (${feedHealth.provider.toUpperCase()})` : "AUTH REQUIRED"}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "#0C1320",
              border: `1px solid ${C.proBorder}`,
              color: C.textSub,
              borderRadius: 4,
              padding: "3px 8px",
              fontSize: 10,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            CLOSE DIAGNOSTICS
          </button>
        )}
      </div>

      {/* Independent Exchange Sessions Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8, marginBottom: 10 }}>
        {[
          { label: "INDIAN EQUITIES (NSE / BSE)", info: marketSessions.IN },
          { label: "US EQUITIES (NYSE / NASDAQ)", info: marketSessions.US },
          { label: "FX REFERENCE (USD/INR)", info: marketSessions.FX },
        ].map((item) => {
          const sCol =
            item.info.session === "OPEN"
              ? C.green
              : item.info.session === "PRE-MARKET"
              ? C.proBlueLight
              : item.info.session === "HOLIDAY"
              ? C.red
              : C.amber;
          return (
            <div key={item.label} style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
              <div style={{ color: C.textMuted, fontSize: 9 }}>{item.label}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 3 }}>
                <strong style={{ color: sCol }}>
                  {item.info.session}
                  {item.info.session === "CLOSED" && " · LAST TRADED"}
                  {item.info.holidayName ? ` (${item.info.holidayName})` : ""}
                </strong>
                <span style={{ color: C.textSub, fontSize: 9.5 }}>{item.info.localTimeLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Broker Telemetry Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 8 }}>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>ACTIVE DATA SOURCE</div>
          <div style={{ color: C.white, fontWeight: 700, marginTop: 2 }}>
            {feedHealth.authenticated ? feedHealth.provider.toUpperCase() : "DELAYED MARKET SNAPSHOT"}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>CREDENTIAL CONFIG STATUS</div>
          <div style={{ color: feedHealth.credentialStatus === "CONFIGURED" ? C.green : C.amber, fontWeight: 700, marginTop: 2 }}>
            {feedHealth.credentialStatus || "MISSING"}
            {cred
              ? ` (A1 Key:${cred.angelOne.apiKeyConfigured ? "Y" : "N"} JWT:${cred.angelOne.sessionJwtActive ? "Y" : "N"} | UTX:${cred.upstox.accessTokenConfigured ? "Y" : "N"})`
              : ""}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>AUTHENTICATION STATUS</div>
          <div style={{ color: feedHealth.authenticated ? C.green : C.red, fontWeight: 700, marginTop: 2 }}>
            {feedHealth.state}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>EXCHANGE WEBSOCKET STATUS</div>
          <div style={{ color: feedHealth.wsConnected ? C.green : C.amber, fontWeight: 700, marginTop: 2 }}>
            {feedHealth.wsConnected ? "CONNECTED" : feedHealth.wsStatusLabel || "UNAVAILABLE (AUTH REQUIRED)"}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>SUBSCRIPTION COUNT / TRANSPORT</div>
          <div style={{ color: C.white, fontWeight: 600, marginTop: 2 }}>
            {activeSubscriptions} Instruments · {connectionState}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>LAST BROKER WS TICK</div>
          <div style={{ color: feedHealth.lastTickAt ? C.green : C.textMuted, marginTop: 2 }}>
            {fmtTs(feedHealth.lastTickAt)}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>LAST HEARTBEAT / SYNC</div>
          <div style={{ color: C.textSub, marginTop: 2 }}>
            {fmtTs(lastHeartbeatAtMs || feedHealth.lastHeartbeatAt || lastSyncAtMs)}
          </div>
        </div>
        <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "7px 9px" }}>
          <div style={{ color: C.textMuted, fontSize: 9 }}>RECONNECTION ATTEMPTS</div>
          <div style={{ color: totalReconnects > 0 ? C.amber : C.white, marginTop: 2 }}>
            {totalReconnects}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 8, padding: "6px 9px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, color: C.textSub }}>
        <strong style={{ color: C.textMuted }}>CONNECTION NOTES / ERRORS: </strong>
        <span>{activeError} (No secrets or tokens exposed)</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TECHNICAL INDICATOR CALCULATION ENGINES
// ─────────────────────────────────────────────────────────────────────────────
function calcEMA(closes: number[], period: number): (number | null)[] {
  if (closes.length < period) return closes.map(() => null);
  const k = 2 / (period + 1);
  const result: (number | null)[] = new Array(closes.length).fill(null);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += closes[i];
  let prev = sum / period;
  result[period - 1] = +prev.toFixed(2);
  for (let i = period; i < closes.length; i++) {
    const cur = closes[i] * k + prev * (1 - k);
    result[i] = +cur.toFixed(2);
    prev = cur;
  }
  return result;
}

function calcVWAP(points: OHLCPoint[]): (number | null)[] {
  let cumVol = 0;
  let cumVolPrice = 0;
  return points.map((p) => {
    const typ = (p.high + p.low + p.close) / 3;
    const vol = p.volume || 1000;
    cumVol += vol;
    cumVolPrice += typ * vol;
    return cumVol > 0 ? +(cumVolPrice / cumVol).toFixed(2) : null;
  });
}

function calcBollinger(closes: number[], period = 20, mult = 2) {
  const upper: (number | null)[] = [];
  const middle: (number | null)[] = [];
  const lower: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      upper.push(null);
      middle.push(null);
      lower.push(null);
      continue;
    }
    const slice = closes.slice(i - period + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / period;
    const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period;
    const sd = Math.sqrt(variance);
    middle.push(+mean.toFixed(2));
    upper.push(+(mean + mult * sd).toFixed(2));
    lower.push(+(mean - mult * sd).toFixed(2));
  }
  return { upper, middle, lower };
}

function calcRSI(closes: number[], period = 14): (number | null)[] {
  if (closes.length <= period) return closes.map(() => null);
  const rsi: (number | null)[] = new Array(closes.length).fill(null);
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  rsi[period] = +(100 - 100 / (1 + rs)).toFixed(1);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi[i] = +(100 - 100 / (1 + rs)).toFixed(1);
  }
  return rsi;
}

function calcMACD(closes: number[]) {
  const ema12 = calcEMA(closes, 12);
  const ema26 = calcEMA(closes, 26);
  const macdLine: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (ema12[i] !== null && ema26[i] !== null) {
      macdLine.push(+((ema12[i] as number) - (ema26[i] as number)).toFixed(2));
    } else {
      macdLine.push(null);
    }
  }
  const validMacd = macdLine.filter((v): v is number => v !== null);
  const signalOfValid = calcEMA(validMacd, 9);
  const signalLine: (number | null)[] = [];
  let validIdx = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (macdLine[i] === null) {
      signalLine.push(null);
    } else {
      signalLine.push(signalOfValid[validIdx] ?? null);
      validIdx++;
    }
  }
  const hist: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (macdLine[i] !== null && signalLine[i] !== null) {
      hist.push(+((macdLine[i] as number) - (signalLine[i] as number)).toFixed(2));
    } else {
      hist.push(null);
    }
  }
  return { macdLine, signalLine, hist };
}

function calcSupertrend(points: OHLCPoint[], period = 10, mult = 2) {
  if (points.length < period) return points.map(() => null);
  const st: { val: number; trend: "UP" | "DOWN" }[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const hl2 = (p.high + p.low) / 2;
    const atr = Math.abs(p.high - p.low);
    const upper = hl2 + mult * atr;
    const lower = hl2 - mult * atr;
    if (i === 0) {
      st.push({ val: +lower.toFixed(2), trend: "UP" });
    } else {
      const prev = st[i - 1];
      if (prev.trend === "UP") {
        if (p.close < prev.val) {
          st.push({ val: +upper.toFixed(2), trend: "DOWN" });
        } else {
          st.push({ val: +Math.max(prev.val, lower).toFixed(2), trend: "UP" });
        }
      } else {
        if (p.close > prev.val) {
          st.push({ val: +lower.toFixed(2), trend: "UP" });
        } else {
          st.push({ val: +Math.min(prev.val, upper).toFixed(2), trend: "DOWN" });
        }
      }
    }
  }
  return st;
}

function calcHeikinAshi(points: OHLCPoint[]): OHLCPoint[] {
  if (!points.length) return [];
  const ha: OHLCPoint[] = [];
  for (let i = 0; i < points.length; i++) {
    const cur = points[i];
    const haClose = (cur.open + cur.high + cur.low + cur.close) / 4;
    const haOpen = i === 0 ? (cur.open + cur.close) / 2 : (ha[i - 1].open + ha[i - 1].close) / 2;
    const haHigh = Math.max(cur.high, haOpen, haClose);
    const haLow = Math.min(cur.low, haOpen, haClose);
    ha.push({
      time: cur.time,
      open: +haOpen.toFixed(2),
      high: +haHigh.toFixed(2),
      low: +haLow.toFixed(2),
      close: +haClose.toFixed(2),
      volume: cur.volume,
    });
  }
  return ha;
}

function makePathD(values: (number | null)[], svgWidth: number, yScale: (val: number) => number) {
  let d = "";
  let inSegment = false;
  const count = values.length;
  for (let i = 0; i < count; i++) {
    const val = values[i];
    if (val === null || isNaN(val)) {
      inSegment = false;
      continue;
    }
    const x = count === 1 ? svgWidth / 2 : (i / (count - 1)) * svgWidth;
    const y = yScale(val);
    if (!inSegment) {
      d += `M${x.toFixed(1)},${y.toFixed(1)} `;
      inSegment = true;
    } else {
      d += `L${x.toFixed(1)},${y.toFixed(1)} `;
    }
  }
  return d.trim();
}

function makeBandAreaD(
  upper: (number | null)[],
  lower: (number | null)[],
  svgWidth: number,
  yScale: (val: number) => number
) {
  const count = upper.length;
  const validIndices: number[] = [];
  for (let i = 0; i < count; i++) {
    if (upper[i] !== null && lower[i] !== null) validIndices.push(i);
  }
  if (validIndices.length === 0) return "";
  let d = "";
  for (let k = 0; k < validIndices.length; k++) {
    const i = validIndices[k];
    const x = (i / (count - 1)) * svgWidth;
    const y = yScale(upper[i] as number);
    d += `${k === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
  }
  for (let k = validIndices.length - 1; k >= 0; k--) {
    const i = validIndices[k];
    const x = (i / (count - 1)) * svgWidth;
    const y = yScale(lower[i] as number);
    d += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }
  return d + "Z";
}

export function InteractiveStockChart({
  symbol,
  currentPrice,
  range,
  isPro = false,
  height = 260,
  onExecuteOrder,
}: {
  symbol: string;
  currentPrice: number | null;
  range: string;
  isPro?: boolean;
  height?: number;
  onExecuteOrder?: (order: ExecuteOrderPayload) => void;
}) {
  const [points, setPoints] = useState<OHLCPoint[]>([]);
  const [prevCloseRef, setPrevCloseRef] = useState<number | null>(null);
  const [chartStatus, setChartStatus] = useState<DataFeedStatus | "LOADING">("LOADING");
  const [chartSource, setChartSource] = useState<string>("Exchange Feed");
  const [chartMeta, setChartMeta] = useState<{
    exchange: string;
    instrument: string;
    currency: string;
    marketTimeMs: number | null;
    fetchedAtMs: number | null;
  }>({ exchange: "NSE", instrument: symbol, currency: "INR", marketTimeMs: null, fetchedAtMs: null });
  const [chartError, setChartError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState<number>(0);
  const [chartType, setChartType] = useState<ChartType>("candles");
  const [userRange, setUserRange] = useState<string | null>(null);
  const [intervalChoice, setIntervalChoice] = useState<string>("auto");
  const [prevPropRange, setPrevPropRange] = useState(range);
  if (prevPropRange !== range) {
    setPrevPropRange(range);
    setUserRange(null);
  }
  const activeRange = userRange ?? range;

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showOBOverlay, setShowOBOverlay] = useState<boolean>(isPro);

  // Indicators toggle states
  const [showEMA20, setShowEMA20] = useState<boolean>(false);
  const [showEMA50, setShowEMA50] = useState<boolean>(false);
  const [showEMA200, setShowEMA200] = useState<boolean>(false);
  const [showVWAP, setShowVWAP] = useState<boolean>(isPro);
  const [showBB, setShowBB] = useState<boolean>(false);
  const [showSupertrend, setShowSupertrend] = useState<boolean>(false);
  const [showRSI, setShowRSI] = useState<boolean>(false);
  const [showMACD, setShowMACD] = useState<boolean>(false);
  const [showVolume, setShowVolume] = useState<boolean>(true);
  const [showCrosshair, setShowCrosshair] = useState<boolean>(true);

  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [windowSize, setWindowSize] = useState({ w: 1200, h: 700 });
  const [orderToast, setOrderToast] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Handle window resize for dynamic fullscreen scaling
  useEffect(() => {
    const fn = () => setWindowSize({ w: window.innerWidth, h: window.innerHeight });
    fn();
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  // Keyboard shortcut listener (ESC to exit fullscreen)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isFullscreen]);

  useEffect(() => {
    let cancelled = false;
    async function loadChart(isBackground = false) {
      if (!isBackground) {
        setChartStatus("LOADING");
        setChartError(null);
      }
      try {
        const intervalQs =
          intervalChoice !== "auto" && (activeRange === "1d" || activeRange === "5d")
            ? `&interval=${encodeURIComponent(intervalChoice)}`
            : "";
        const res = await fetch(
          `/api/market?symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(activeRange)}${intervalQs}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.success && Array.isArray(data.points) && data.points.length > 0 && !cancelled) {
            setPoints(data.points);
            setPrevCloseRef(typeof data.previousClose === "number" && data.previousClose > 0 ? data.previousClose : null);
            setChartStatus((data.dataStatus as DataFeedStatus) || "DELAYED");
            setChartSource(String(data.source || "Exchange Feed"));
            setChartMeta({
              exchange: String(data.exchange || "NSE"),
              instrument: String(data.instrument || symbol),
              currency: String(data.currency || "INR"),
              marketTimeMs: typeof data.marketTimeMs === "number" ? data.marketTimeMs : null,
              fetchedAtMs: typeof data.fetchedAtMs === "number" ? data.fetchedAtMs : Date.now(),
            });
            setChartError(null);
            return;
          }
          if (!cancelled && !isBackground) {
            setPoints([]);
            setChartStatus("UNAVAILABLE");
            setChartError(data?.error || `Historical data unavailable for ${symbol}`);
            return;
          }
        }
      } catch {}
      if (!cancelled && !isBackground) {
        setPoints([]);
        setChartStatus("UNAVAILABLE");
        setChartError(`Unable to load historical OHLCV data for ${symbol}.`);
      }
    }
    loadChart(false);
    const id = activeRange === "1d" || activeRange === "5d" ? setInterval(() => loadChart(true), 30_000) : null;
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [symbol, activeRange, intervalChoice, retryToken]);

  // Synchronize incoming real quote updates to the latest candle without fabricating new bars
  const syncedPoints = useMemo(() => {
    if (!points.length || !currentPrice || !Number.isFinite(currentPrice) || currentPrice <= 0) {
      return points;
    }
    const last = points[points.length - 1];
    if (Math.abs(last.close - currentPrice) < 0.001) return points;
    const updated = [...points];
    updated[updated.length - 1] = {
      ...last,
      close: +currentPrice.toFixed(2),
      high: +Math.max(last.high, currentPrice).toFixed(2),
      low: +Math.min(last.low, currentPrice).toFixed(2),
    };
    return updated;
  }, [points, currentPrice]);

  const effectivePoints = useMemo(() => {
    if (chartType === "heikin-ashi") return calcHeikinAshi(syncedPoints);
    return syncedPoints;
  }, [syncedPoints, chartType]);

  const closes = useMemo(() => effectivePoints.map((p) => p.close), [effectivePoints]);

  const ema20 = useMemo(() => (showEMA20 ? calcEMA(closes, 20) : []), [closes, showEMA20]);
  const ema50 = useMemo(() => (showEMA50 ? calcEMA(closes, 50) : []), [closes, showEMA50]);
  const ema200 = useMemo(() => (showEMA200 ? calcEMA(closes, 200) : []), [closes, showEMA200]);
  const vwap = useMemo(() => (showVWAP ? calcVWAP(effectivePoints) : []), [effectivePoints, showVWAP]);
  const bb = useMemo(() => (showBB ? calcBollinger(closes, 20, 2) : { upper: [], middle: [], lower: [] }), [closes, showBB]);
  const supertrend = useMemo(() => (showSupertrend ? calcSupertrend(effectivePoints, 10, 2) : []), [effectivePoints, showSupertrend]);
  const rsi = useMemo(() => (showRSI ? calcRSI(closes, 14) : []), [closes, showRSI]);
  const macd = useMemo(() => (showMACD ? calcMACD(closes) : { macdLine: [], signalLine: [], hist: [] }), [closes, showMACD]);

  const subPanesCount = (showRSI ? 1 : 0) + (showMACD ? 1 : 0);
  const totalSvgHeight = isFullscreen ? Math.max(520, windowSize.h - 180) : height;
  const svgWidth = isFullscreen ? Math.max(900, windowSize.w - 56) : 720;
  const subPaneH = isFullscreen ? 100 : 64;
  const mainHeight = totalSvgHeight - subPanesCount * subPaneH;

  const stats = useMemo(() => {
    if (!effectivePoints.length) return { min: (currentPrice || 100) * 0.98, max: (currentPrice || 100) * 1.02, first: currentPrice || 100, maxVol: 1 };
    let min = Math.min(...effectivePoints.map((p) => p.low));
    let max = Math.max(...effectivePoints.map((p) => p.high));
    const maxVol = Math.max(...effectivePoints.map((p) => (typeof p.volume === "number" && p.volume > 0 ? p.volume : 0)), 1000);

    if (showBB && bb.lower.length) {
      const validLower = bb.lower.filter((v): v is number => v !== null);
      const validUpper = bb.upper.filter((v): v is number => v !== null);
      if (validLower.length) min = Math.min(min, ...validLower);
      if (validUpper.length) max = Math.max(max, ...validUpper);
    }
    if (showVWAP && vwap.length) {
      const validVwap = vwap.filter((v): v is number => v !== null);
      if (validVwap.length) {
        min = Math.min(min, ...validVwap);
        max = Math.max(max, ...validVwap);
      }
    }
    const pad = (max - min) * 0.08 || 1;
    return { min: min - pad, max: max + pad, first: effectivePoints[0].open, maxVol };
  }, [effectivePoints, currentPrice, showBB, bb, showVWAP, vwap]);

  const yScale = (val: number) => {
    const r = stats.max - stats.min || 1;
    return mainHeight - 12 - ((val - stats.min) / r) * (mainHeight - 24);
  };

  const pathD = effectivePoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${((i / Math.max(1, effectivePoints.length - 1)) * svgWidth).toFixed(1)},${yScale(p.close).toFixed(1)}`)
    .join(" ");
  const areaD = pathD ? `${pathD} L${svgWidth},${mainHeight} L0,${mainHeight} Z` : "";
  const candleWidth = effectivePoints.length ? Math.max(3, Math.min(isFullscreen ? 18 : 11, (svgWidth / effectivePoints.length) * 0.65)) : 6;

  const obHigh = +(stats.min + (stats.max - stats.min) * 0.28).toFixed(2);
  const obLow = +(stats.min + (stats.max - stats.min) * 0.19).toFixed(2);
  const r1Pool = +(stats.min + (stats.max - stats.min) * 0.84).toFixed(2);

  const activeIdx = hoverIndex !== null && hoverIndex >= 0 && hoverIndex < effectivePoints.length ? hoverIndex : effectivePoints.length - 1;
  const activePoint = effectivePoints[activeIdx];
  const isUp = activePoint ? activePoint.close >= stats.first : true;
  const strokeColor = isPro ? C.proBlueLight : isUp ? C.green : C.red;

  const curEma20 = showEMA20 && ema20[activeIdx] !== undefined ? ema20[activeIdx] : null;
  const curEma50 = showEMA50 && ema50[activeIdx] !== undefined ? ema50[activeIdx] : null;
  const curEma200 = showEMA200 && ema200[activeIdx] !== undefined ? ema200[activeIdx] : null;
  const curVwap = showVWAP && vwap[activeIdx] !== undefined ? vwap[activeIdx] : null;
  const curBBLower = showBB && bb.lower[activeIdx] !== undefined ? bb.lower[activeIdx] : null;
  const curBBUpper = showBB && bb.upper[activeIdx] !== undefined ? bb.upper[activeIdx] : null;
  const curBBMid = showBB && bb.middle[activeIdx] !== undefined ? bb.middle[activeIdx] : null;
  const curSupertrend = showSupertrend && supertrend[activeIdx] ? supertrend[activeIdx] : null;
  const curRsi = showRSI && rsi[activeIdx] !== undefined ? rsi[activeIdx] : null;
  const curMacd = showMACD && macd.macdLine[activeIdx] !== undefined ? macd.macdLine[activeIdx] : null;
  const curSignal = showMACD && macd.signalLine[activeIdx] !== undefined ? macd.signalLine[activeIdx] : null;

  function handleQuickOrder(side: "BUY" | "SELL") {
    if (!activePoint) return;
    if (onExecuteOrder) {
      onExecuteOrder({
        sym: symbol,
        side,
        qty: 10,
        price: activePoint.close,
        type: "MARKET",
        assetType: "STOCK",
      });
    }
    setOrderToast(`QUICK ${side} EXECUTED: 10 ${symbol} @ ${activePoint.close.toFixed(2)}`);
    setTimeout(() => setOrderToast(null), 3000);
  }

  const chartBody = (
    <div
      style={
        isFullscreen
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              background: isFullscreen ? "#0D1424" : "#0F172A",
              padding: "16px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              boxSizing: "border-box",
              overflow: "hidden",
            }
          : { width: "100%", userSelect: "none" }
      }
    >
      {/* ─── FULLSCREEN & PRO HEADER CONTROLS ─── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          fontFamily: FONT_MONO,
          paddingBottom: 8,
          borderBottom: isFullscreen ? `1px solid ${C.proBorder}` : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          {isFullscreen && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: C.white, letterSpacing: "0.04em" }}>{symbol}</span>
              <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: C.proBlueGlow, color: C.proBlueLight, border: `1px solid ${C.proBlue}` }}>
                PRO FULLSCREEN
              </span>
              <span style={{ fontSize: 16, fontWeight: 800, color: isUp ? C.green : C.red, marginLeft: 6 }}>
                INR {activePoint?.close?.toFixed(2) || currentPrice?.toFixed(2)}
              </span>
            </div>
          )}

          {/* Timeframe Selectors */}
          <div style={{ display: "flex", gap: 2, background: "#06080D", border: `1px solid ${C.border}`, borderRadius: 4, padding: 2 }}>
            {[
              { l: "1D", r: "1d" },
              { l: "5D", r: "5d" },
              { l: "1M", r: "1mo" },
              { l: "3M", r: "3mo" },
              { l: "6M", r: "6mo" },
              { l: "1Y", r: "1y" },
              { l: "5Y", r: "5y" },
            ].map((tf) => (
              <button
                key={tf.r}
                onClick={() => setUserRange(tf.r)}
                style={{
                  background: activeRange === tf.r ? (isPro ? C.proBlue : C.accent) : "transparent",
                  color: activeRange === tf.r ? C.white : C.textSub,
                  border: "none",
                  borderRadius: 3,
                  padding: "3px 7px",
                  fontSize: 10,
                  fontWeight: activeRange === tf.r ? 700 : 500,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                {tf.l}
              </button>
            ))}
          </div>

          {(activeRange === "1d" || activeRange === "5d") && (
            <div style={{ display: "flex", gap: 2, background: "#06080D", border: `1px solid ${C.border}`, borderRadius: 4, padding: 2 }}>
              {[
                { l: "1m", v: "1m" },
                { l: "5m", v: "5m" },
                { l: "15m", v: "15m" },
                { l: "1h", v: "60m" },
              ].map((iv) => (
                <button
                  key={iv.v}
                  onClick={() => setIntervalChoice(intervalChoice === iv.v ? "auto" : iv.v)}
                  style={{
                    background: intervalChoice === iv.v ? "#1E3A8A" : "transparent",
                    color: intervalChoice === iv.v ? C.white : C.textMuted,
                    border: "none",
                    borderRadius: 3,
                    padding: "3px 6px",
                    fontSize: 9.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: FONT_MONO,
                  }}
                >
                  {iv.l}
                </button>
              ))}
            </div>
          )}

          {/* Chart Type Buttons */}
          <div style={{ display: "flex", gap: 2, background: "#06080D", border: `1px solid ${C.border}`, borderRadius: 4, padding: 2 }}>
            {(["candles", "heikin-ashi", "bars", "area", "line"] as ChartType[]).map((t) => (
              <button
                key={t}
                onClick={() => setChartType(t)}
                style={{
                  background: chartType === t ? (isPro ? C.proBlue : C.accent) : "transparent",
                  color: chartType === t ? C.white : C.textSub,
                  border: "none",
                  borderRadius: 3,
                  padding: "3px 8px",
                  fontSize: 10,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                  textTransform: "uppercase",
                }}
              >
                {t === "heikin-ashi" ? "HA" : t}
              </button>
            ))}
          </div>
        </div>

        {/* Action Controls & Fullscreen Trigger */}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {isFullscreen && (
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => handleQuickOrder("BUY")}
                style={{
                  background: C.green,
                  color: "#03110A",
                  border: "none",
                  borderRadius: 4,
                  padding: "4px 12px",
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                BUY
              </button>
              <button
                onClick={() => handleQuickOrder("SELL")}
                style={{
                  background: C.red,
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 4,
                  padding: "4px 12px",
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                }}
              >
                SELL
              </button>
            </div>
          )}

          {/* Fullscreen Button */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit Fullscreen (ESC)" : "View Chart Fullscreen"}
            style={{
              background: isFullscreen ? C.proBlueMid : "rgba(255, 255, 255, 0.05)",
              color: C.white,
              border: `1px solid ${isFullscreen ? C.proBlueLight : C.borderGlow}`,
              borderRadius: 4,
              padding: "4px 11px",
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              transition: "all 0.15s ease",
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {isFullscreen ? (
                <>
                  <polyline points="4 14 10 14 10 20" />
                  <polyline points="20 10 14 10 14 4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </>
              ) : (
                <>
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </>
              )}
            </svg>
            <span>{isFullscreen ? "EXIT FULLSCREEN [ESC]" : "FULLSCREEN"}</span>
          </button>
        </div>
      </div>

      {/* ─── INDICATORS TOOLBAR ─── */}
      <div
        style={{
          display: "flex",
          gap: 5,
          flexWrap: "wrap",
          alignItems: "center",
          background: isFullscreen ? "#070B12" : "transparent",
          padding: isFullscreen ? "6px 10px" : "2px 0 6px",
          borderRadius: 4,
          border: isFullscreen ? `1px solid ${C.proBorder}` : "none",
        }}
      >
        <span style={{ fontSize: 9.5, color: C.textMuted, fontFamily: FONT_MONO, fontWeight: 700, marginRight: 2 }}>
          INDICATORS:
        </span>
        {[
          { id: "ema20", label: "EMA 20", active: showEMA20, color: "#38bdf8", toggle: () => setShowEMA20(!showEMA20) },
          { id: "ema50", label: "EMA 50", active: showEMA50, color: "#fbbf24", toggle: () => setShowEMA50(!showEMA50) },
          { id: "ema200", label: "EMA 200", active: showEMA200, color: "#a855f7", toggle: () => setShowEMA200(!showEMA200) },
          { id: "vwap", label: "VWAP", active: showVWAP, color: "#2ee59d", toggle: () => setShowVWAP(!showVWAP) },
          { id: "bb", label: "BOLL (20,2)", active: showBB, color: "#60a5fa", toggle: () => setShowBB(!showBB) },
          { id: "supertrend", label: "SUPERTREND", active: showSupertrend, color: "#10b981", toggle: () => setShowSupertrend(!showSupertrend) },
          { id: "rsi", label: "RSI (14)", active: showRSI, color: "#f43f5e", toggle: () => setShowRSI(!showRSI) },
          { id: "macd", label: "MACD", active: showMACD, color: "#06b6d4", toggle: () => setShowMACD(!showMACD) },
          { id: "vol", label: "VOL", active: showVolume, color: "#94a3b8", toggle: () => setShowVolume(!showVolume) },
          { id: "ob", label: "OB & LIQ", active: showOBOverlay, color: "#10b981", toggle: () => setShowOBOverlay(!showOBOverlay) },
          { id: "cross", label: "CROSSHAIR", active: showCrosshair, color: "#e2e8f0", toggle: () => setShowCrosshair(!showCrosshair) },
        ].map((ind) => (
          <button
            key={ind.id}
            onClick={ind.toggle}
            style={{
              background: ind.active ? `${ind.color}22` : "rgba(255,255,255,0.03)",
              color: ind.active ? ind.color : C.textSub,
              border: `1px solid ${ind.active ? ind.color : C.border}`,
              borderRadius: 3,
              padding: "2px 7px",
              fontSize: 9.5,
              fontWeight: ind.active ? 700 : 500,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              transition: "all 0.15s ease",
            }}
          >
            <span style={{ width: 4.5, height: 4.5, borderRadius: "50%", background: ind.color, opacity: ind.active ? 1 : 0.4 }} />
            <span>{ind.label}</span>
          </button>
        ))}

        {orderToast && (
          <span style={{ fontSize: 10, color: C.green, background: "rgba(16,185,129,0.15)", padding: "2px 8px", borderRadius: 3, fontFamily: FONT_MONO, marginLeft: "auto" }}>
            {orderToast}
          </span>
        )}
      </div>

      {/* ─── LIVE CANDLE & INDICATOR VALUES HUD ─── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          fontFamily: FONT_MONO,
          fontSize: 10.5,
          fontVariantNumeric: "tabular-nums",
          background: isFullscreen ? "#080C16" : "rgba(255,255,255,0.02)",
          padding: "5px 10px",
          borderRadius: 4,
          border: `1px solid ${C.border}`,
        }}
      >
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <span>TIME: <strong style={{ color: C.white }}>{activePoint?.time || "--:--"}</strong></span>
          <span>O: <strong style={{ color: C.textSub }}>{activePoint?.open?.toFixed(2) || "--"}</strong></span>
          <span>H: <strong style={{ color: C.textSub }}>{activePoint?.high?.toFixed(2) || "--"}</strong></span>
          <span>L: <strong style={{ color: C.textSub }}>{activePoint?.low?.toFixed(2) || "--"}</strong></span>
          <span>C: <strong style={{ color: (activePoint?.close ?? 0) >= (activePoint?.open ?? 0) ? C.green : C.red }}>{activePoint?.close?.toFixed(2) || "--"}</strong></span>
          {showVolume && <span>VOL: <strong style={{ color: C.textSub }}>{activePoint?.volume && activePoint.volume > 0 ? activePoint.volume.toLocaleString("en-IN") : "N/A"}</strong></span>}
          <span style={{ color: chartStatus === "UNAVAILABLE" ? C.red : chartStatus === "LAST_TRADED" ? C.amber : C.proBlueLight }}>
            {chartStatus === "LOADING" ? "LOADING HISTORY..." : formatSourceStatusLabel(chartStatus, chartSource)}
          </span>
          <span style={{ color: C.textMuted }}>
            {chartMeta.exchange} · {chartMeta.currency}
          </span>
          {showEMA20 && curEma20 !== null && <span style={{ color: "#38bdf8" }}>EMA20: <strong>{curEma20}</strong></span>}
          {showEMA50 && curEma50 !== null && <span style={{ color: "#fbbf24" }}>EMA50: <strong>{curEma50}</strong></span>}
          {showEMA200 && curEma200 !== null && <span style={{ color: "#a855f7" }}>EMA200: <strong>{curEma200}</strong></span>}
          {showVWAP && curVwap !== null && <span style={{ color: "#2ee59d" }}>VWAP: <strong>{curVwap}</strong></span>}
          {showBB && curBBMid !== null && <span style={{ color: "#60a5fa" }}>BB: <strong>{curBBLower} / {curBBMid} / {curBBUpper}</strong></span>}
          {showSupertrend && curSupertrend && (
            <span style={{ color: curSupertrend.trend === "UP" ? C.green : C.red }}>
              ST: <strong>{curSupertrend.val} ({curSupertrend.trend})</strong>
            </span>
          )}
          {showRSI && curRsi !== null && <span style={{ color: "#f43f5e" }}>RSI: <strong>{curRsi}</strong></span>}
          {showMACD && curMacd !== null && <span style={{ color: "#06b6d4" }}>MACD: <strong>{curMacd}</strong></span>}
        </div>
      </div>

      {/* ─── MAIN SVG CANVAS CONTAINER ─── */}
      <div
        style={{
          flex: isFullscreen ? 1 : "none",
          height: isFullscreen ? "100%" : totalSvgHeight,
          background: isFullscreen ? "#0D1424" : "#0F172A",
          border: `1px solid ${isPro ? C.proBorder : C.border}`,
          borderRadius: 6,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {chartStatus === "UNAVAILABLE" || (chartStatus !== "LOADING" && effectivePoints.length === 0) ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: 16,
              fontFamily: FONT_MONO,
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: C.red }}>
              HISTORICAL CHART DATA UNAVAILABLE
            </span>
            <span style={{ fontSize: 10.5, color: C.textSub }}>
              {chartError || `No historical OHLCV bars returned for ${symbol} (${activeRange}).`}
            </span>
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              style={{
                background: "#17232D",
                border: `1px solid ${C.proBorder}`,
                color: C.white,
                borderRadius: 4,
                padding: "5px 12px",
                fontSize: 10,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              RETRY HISTORICAL FETCH
            </button>
          </div>
        ) : (
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${svgWidth} ${totalSvgHeight}`}
          preserveAspectRatio="none"
          onMouseMove={(e) => {
            if (!svgRef.current || !effectivePoints.length) return;
            const rect = svgRef.current.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setHoverIndex(Math.round(ratio * (effectivePoints.length - 1)));
          }}
          onMouseLeave={() => setHoverIndex(null)}
          style={{ display: "block", cursor: showCrosshair ? "crosshair" : "default" }}
        >
          <defs>
            <linearGradient id={`grad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity={0.25} />
              <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="rsiOverboughtGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#ef4444" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Gridlines & Price Scale Markers */}
          {[0.18, 0.42, 0.68, 0.9].map((r) => (
            <g key={r}>
              <line x1="0" y1={mainHeight * r} x2={svgWidth} y2={mainHeight * r} stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
              <text x={svgWidth - 65} y={mainHeight * r - 4} fill={C.textMuted} fontSize="9" fontFamily={FONT_MONO}>
                {(stats.max - r * (stats.max - stats.min)).toFixed(2)}
              </text>
            </g>
          ))}

          {/* Bollinger Bands Shaded Area & Lines */}
          {showBB && bb.upper.length > 0 && bb.lower.length > 0 && (
            <>
              <path d={makeBandAreaD(bb.upper, bb.lower, svgWidth, yScale)} fill="rgba(96, 165, 250, 0.07)" />
              <path d={makePathD(bb.upper, svgWidth, yScale)} fill="none" stroke="#60a5fa" strokeWidth="1" strokeDasharray="2 2" opacity={0.7} />
              <path d={makePathD(bb.middle, svgWidth, yScale)} fill="none" stroke="#93c5fd" strokeWidth="1" opacity={0.6} />
              <path d={makePathD(bb.lower, svgWidth, yScale)} fill="none" stroke="#60a5fa" strokeWidth="1" strokeDasharray="2 2" opacity={0.7} />
            </>
          )}

          {/* Actual Previous Close Reference Line */}
          {prevCloseRef !== null && prevCloseRef >= stats.min && prevCloseRef <= stats.max && (
            <>
              <line x1="0" y1={yScale(prevCloseRef)} x2={svgWidth} y2={yScale(prevCloseRef)} stroke="#64748B" strokeWidth="1" strokeDasharray="4 4" />
              <text x="10" y={yScale(prevCloseRef) - 4} fill="#94A3B8" fontSize="8.5" fontFamily={FONT_MONO}>
                PREV CLOSE: {prevCloseRef.toFixed(2)}
              </text>
            </>
          )}

          {/* OrderBlock & Liquidity Zones */}
          {showOBOverlay && (
            <>
              <line x1="0" y1={yScale(r1Pool)} x2={svgWidth} y2={yScale(r1Pool)} stroke={C.amber} strokeWidth="1.1" strokeDasharray="4 4" />
              <text x="10" y={yScale(r1Pool) - 5} fill={C.amber} fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                R1 LIQUIDITY POOL (EQUAL HIGHS): {r1Pool}
              </text>
              <rect
                x="0"
                y={Math.min(yScale(obHigh), yScale(obLow))}
                width={svgWidth}
                height={Math.max(10, Math.abs(yScale(obLow) - yScale(obHigh)))}
                fill="rgba(16, 185, 129, 0.12)"
                stroke={C.green}
                strokeWidth="0.9"
              />
              <text x="10" y={Math.min(yScale(obHigh), yScale(obLow)) + 11} fill={C.green} fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                Z · UNMITIGATED ORDER BLOCK ZONE ({obLow} - {obHigh})
              </text>
            </>
          )}

          {/* Volume Histogram (lower 20% of main price chart) */}
          {showVolume &&
            effectivePoints.map((p, i) => {
              const x = effectivePoints.length === 1 ? svgWidth / 2 : (i / (effectivePoints.length - 1)) * svgWidth;
              const vol = typeof p.volume === "number" && p.volume > 0 ? p.volume : 0;
              const barH = vol > 0 ? Math.min(mainHeight * 0.20, (vol / stats.maxVol) * (mainHeight * 0.20)) : 0;
              const col = p.close >= p.open ? C.green : C.red;
              return (
                <rect
                  key={`vol-${i}`}
                  x={x - candleWidth / 2}
                  y={mainHeight - barH}
                  width={candleWidth}
                  height={Math.max(1, barH)}
                  fill={col}
                  opacity={0.35}
                  rx="1"
                />
              );
            })}

          {/* Candlesticks & Bars */}
          {chartType === "candles" &&
            effectivePoints.map((p, i) => {
              const x = effectivePoints.length === 1 ? svgWidth / 2 : (i / (effectivePoints.length - 1)) * svgWidth;
              const col = p.close >= p.open ? C.green : C.red;
              return (
                <g key={i}>
                  <line x1={x} y1={yScale(p.high)} x2={x} y2={yScale(p.low)} stroke={col} strokeWidth="1.2" />
                  <rect
                    x={x - candleWidth / 2}
                    y={Math.min(yScale(p.open), yScale(p.close))}
                    width={candleWidth}
                    height={Math.max(1.5, Math.abs(yScale(p.close) - yScale(p.open)))}
                    fill={col}
                  />
                </g>
              );
            })}

          {chartType === "heikin-ashi" &&
            effectivePoints.map((p, i) => {
              const x = effectivePoints.length === 1 ? svgWidth / 2 : (i / (effectivePoints.length - 1)) * svgWidth;
              const col = p.close >= p.open ? C.green : C.red;
              return (
                <g key={`ha-${i}`}>
                  <line x1={x} y1={yScale(p.high)} x2={x} y2={yScale(p.low)} stroke={col} strokeWidth="1.2" />
                  <rect
                    x={x - candleWidth / 2}
                    y={Math.min(yScale(p.open), yScale(p.close))}
                    width={candleWidth}
                    height={Math.max(1.5, Math.abs(yScale(p.close) - yScale(p.open)))}
                    fill={col}
                  />
                </g>
              );
            })}

          {chartType === "bars" &&
            effectivePoints.map((p, i) => {
              const x = effectivePoints.length === 1 ? svgWidth / 2 : (i / (effectivePoints.length - 1)) * svgWidth;
              const col = p.close >= p.open ? C.green : C.red;
              const tick = Math.max(2, candleWidth / 2);
              return (
                <g key={i}>
                  <line x1={x} y1={yScale(p.high)} x2={x} y2={yScale(p.low)} stroke={col} strokeWidth="1.2" />
                  <line x1={x - tick} y1={yScale(p.open)} x2={x} y2={yScale(p.open)} stroke={col} strokeWidth="1.2" />
                  <line x1={x} y1={yScale(p.close)} x2={x + tick} y2={yScale(p.close)} stroke={col} strokeWidth="1.2" />
                </g>
              );
            })}

          {chartType === "area" && pathD && (
            <>
              <path d={areaD} fill={`url(#grad-${symbol})`} />
              <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="1.8" />
            </>
          )}

          {chartType === "line" && pathD && <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2" />}

          {/* Supertrend Indicator Line */}
          {showSupertrend &&
            supertrend.map((st, i) => {
              if (!st || i === 0 || !supertrend[i - 1]) return null;
              const prev = supertrend[i - 1]!;
              const x1 = ((i - 1) / (effectivePoints.length - 1)) * svgWidth;
              const x2 = (i / (effectivePoints.length - 1)) * svgWidth;
              const y1 = yScale(prev.val);
              const y2 = yScale(st.val);
              const col = st.trend === "UP" ? C.green : C.red;
              return <line key={`st-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="1.6" />;
            })}

          {/* EMA & VWAP Indicator Lines */}
          {showVWAP && vwap.length > 0 && <path d={makePathD(vwap, svgWidth, yScale)} fill="none" stroke="#2ee59d" strokeWidth="1.6" strokeDasharray="4 3" />}
          {showEMA20 && ema20.length > 0 && <path d={makePathD(ema20, svgWidth, yScale)} fill="none" stroke="#38bdf8" strokeWidth="1.6" />}
          {showEMA50 && ema50.length > 0 && <path d={makePathD(ema50, svgWidth, yScale)} fill="none" stroke="#fbbf24" strokeWidth="1.6" />}
          {showEMA200 && ema200.length > 0 && <path d={makePathD(ema200, svgWidth, yScale)} fill="none" stroke="#a855f7" strokeWidth="1.8" />}

          {/* ─── RSI (14) SUB-PANE ─── */}
          {showRSI && (
            <g transform={`translate(0, ${mainHeight})`}>
              <line x1="0" y1="0" x2={svgWidth} y2="0" stroke={C.proBorder} strokeWidth="1.5" />
              <rect x="0" y="0" width={svgWidth} height={subPaneH} fill="#05080E" opacity={0.8} />

              {/* 70 Overbought and 30 Oversold Zone Band */}
              <rect x="0" y={subPaneH * 0.3} width={svgWidth} height={subPaneH * 0.4} fill="rgba(255,255,255,0.02)" />
              <line x1="0" y1={subPaneH * 0.3} x2={svgWidth} y2={subPaneH * 0.3} stroke="#ef4444" strokeWidth="0.8" strokeDasharray="3 3" opacity={0.6} />
              <line x1="0" y1={subPaneH * 0.7} x2={svgWidth} y2={subPaneH * 0.7} stroke="#10b981" strokeWidth="0.8" strokeDasharray="3 3" opacity={0.6} />

              <text x="10" y="14" fill="#f43f5e" fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                RSI (14) {curRsi !== null ? `: ${curRsi}` : ""}
              </text>
              <text x={svgWidth - 45} y={subPaneH * 0.3 + 3} fill="#ef4444" fontSize="8" fontFamily={FONT_MONO}>
                70 OB
              </text>
              <text x={svgWidth - 45} y={subPaneH * 0.7 + 3} fill="#10b981" fontSize="8" fontFamily={FONT_MONO}>
                30 OS
              </text>

              {/* RSI Curve */}
              {(() => {
                const rsiScale = (val: number) => subPaneH - (val / 100) * subPaneH;
                const rsiPath = rsi
                  .map((val, i) => {
                    if (val === null) return "";
                    const x = (i / (rsi.length - 1)) * svgWidth;
                    const y = rsiScale(val);
                    return `${i === 14 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .filter(Boolean)
                  .join(" ");
                return <path d={rsiPath} fill="none" stroke="#f43f5e" strokeWidth="1.5" />;
              })()}
            </g>
          )}

          {/* ─── MACD (12, 26, 9) SUB-PANE ─── */}
          {showMACD && (
            <g transform={`translate(0, ${mainHeight + (showRSI ? subPaneH : 0)})`}>
              <line x1="0" y1="0" x2={svgWidth} y2="0" stroke={C.proBorder} strokeWidth="1.5" />
              <rect x="0" y="0" width={svgWidth} height={subPaneH} fill="#05080E" opacity={0.8} />

              {/* Zero line */}
              <line x1="0" y1={subPaneH * 0.5} x2={svgWidth} y2={subPaneH * 0.5} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
              <text x="10" y="14" fill="#06b6d4" fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                MACD (12, 26, 9) {curMacd !== null ? `Line: ${curMacd} · Sig: ${curSignal}` : ""}
              </text>

              {/* MACD Histogram & Lines */}
              {(() => {
                const maxVal = Math.max(
                  ...macd.macdLine.concat(macd.signalLine, macd.hist).filter((v): v is number => v !== null).map((v) => Math.abs(v)),
                  1
                );
                const macdScale = (val: number) => subPaneH * 0.5 - (val / maxVal) * (subPaneH * 0.42);

                return (
                  <>
                    {/* Histogram Bars */}
                    {macd.hist.map((h, i) => {
                      if (h === null) return null;
                      const x = (i / (macd.hist.length - 1)) * svgWidth;
                      const y0 = subPaneH * 0.5;
                      const y1 = macdScale(h);
                      const col = h >= 0 ? C.green : C.red;
                      return <line key={`hist-${i}`} x1={x} y1={y0} x2={x} y2={y1} stroke={col} strokeWidth={candleWidth * 0.8} opacity={0.65} />;
                    })}
                    {/* MACD Line */}
                    <path d={makePathD(macd.macdLine, svgWidth, macdScale)} fill="none" stroke="#06b6d4" strokeWidth="1.4" />
                    {/* Signal Line */}
                    <path d={makePathD(macd.signalLine, svgWidth, macdScale)} fill="none" stroke="#f97316" strokeWidth="1.2" strokeDasharray="3 2" />
                  </>
                );
              })()}
            </g>
          )}

          {/* ─── CROSSHAIRS & MEASUREMENT HUD ─── */}
          {showCrosshair && hoverIndex !== null && effectivePoints.length > 1 && activePoint && (
            <>
              {/* Vertical line across full height */}
              <line
                x1={(hoverIndex / (effectivePoints.length - 1)) * svgWidth}
                y1="0"
                x2={(hoverIndex / (effectivePoints.length - 1)) * svgWidth}
                y2={totalSvgHeight}
                stroke="rgba(255,255,255,0.35)"
                strokeDasharray="2 2"
              />
              {/* Horizontal line at candle close price */}
              <line x1="0" y1={yScale(activePoint.close)} x2={svgWidth} y2={yScale(activePoint.close)} stroke="rgba(255,255,255,0.35)" strokeDasharray="2 2" />

              {/* Price badge on Y-Axis */}
              <rect x={svgWidth - 62} y={yScale(activePoint.close) - 9} width="60" height="18" fill="#1D4ED8" rx="3" />
              <text x={svgWidth - 32} y={yScale(activePoint.close) + 3} fill="#FFFFFF" fontSize="9.5" fontWeight="bold" fontFamily={FONT_MONO} textAnchor="middle">
                {activePoint.close.toFixed(2)}
              </text>

              {/* Time badge on X-Axis */}
              <rect x={(hoverIndex / (effectivePoints.length - 1)) * svgWidth - 25} y={mainHeight - 16} width="50" height="16" fill="#111827" stroke="rgba(255,255,255,0.2)" rx="2" />
              <text x={(hoverIndex / (effectivePoints.length - 1)) * svgWidth} y={mainHeight - 4} fill="#FFFFFF" fontSize="9" fontFamily={FONT_MONO} textAnchor="middle">
                {activePoint.time}
              </text>
            </>
          )}
        </svg>
        )}
      </div>
    </div>
  );

  return chartBody;
}
