import {
  classifyQuoteStatus,
  getMarketSessionInfo,
  inferMarketRegion,
  type DataFeedStatus,
} from "./marketHours";

export const YAHOO_SYMBOLS: Record<string, string> = {
  "NIFTY 50": "^NSEI",
  SENSEX: "^BSESN",
  "INDIA VIX": "^INDIAVIX",
  "S&P 500": "^GSPC",
  NASDAQ: "^IXIC",
  "DOW JONES": "^DJI",
  RELIANCE: "RELIANCE.NS",
  "RELIANCE.NS": "RELIANCE.NS",
  TCS: "TCS.NS",
  "TCS.NS": "TCS.NS",
  "HDFC BANK": "HDFCBANK.NS",
  "HDFCBANK.NS": "HDFCBANK.NS",
  INFOSYS: "INFY.NS",
  "INFY.NS": "INFY.NS",
  HAL: "HAL.NS",
  "HAL.NS": "HAL.NS",
  BEL: "BEL.NS",
  "BEL.NS": "BEL.NS",
  ZOMATO: "ETERNAL.NS",
  "ZOMATO.NS": "ETERNAL.NS",
  ETERNAL: "ETERNAL.NS",
  "ETERNAL.NS": "ETERNAL.NS",
  SBI: "SBIN.NS",
  "SBIN.NS": "SBIN.NS",
  ICICIBANK: "ICICIBANK.NS",
  "ICICIBANK.NS": "ICICIBANK.NS",
  BHARTIARTL: "BHARTIARTL.NS",
  "BHARTIARTL.NS": "BHARTIARTL.NS",
  ITC: "ITC.NS",
  "ITC.NS": "ITC.NS",
  LT: "LT.NS",
  "LT.NS": "LT.NS",
  AXISBANK: "AXISBANK.NS",
  "AXISBANK.NS": "AXISBANK.NS",
  KOTAKBANK: "KOTAKBANK.NS",
  "KOTAKBANK.NS": "KOTAKBANK.NS",
  BAJFINANCE: "BAJFINANCE.NS",
  "BAJFINANCE.NS": "BAJFINANCE.NS",
  MARUTI: "MARUTI.NS",
  "MARUTI.NS": "MARUTI.NS",
  SUNPHARMA: "SUNPHARMA.NS",
  "SUNPHARMA.NS": "SUNPHARMA.NS",
  TATASTEEL: "TATASTEEL.NS",
  "TATASTEEL.NS": "TATASTEEL.NS",
  NTPC: "NTPC.NS",
  "NTPC.NS": "NTPC.NS",
  ONGC: "ONGC.NS",
  "ONGC.NS": "ONGC.NS",
  ADANIENT: "ADANIENT.NS",
  "ADANIENT.NS": "ADANIENT.NS",
  WIPRO: "WIPRO.NS",
  "WIPRO.NS": "WIPRO.NS",
  HCLTECH: "HCLTECH.NS",
  "HCLTECH.NS": "HCLTECH.NS",
  "M&M": "M&M.NS",
  "M&M.NS": "M&M.NS",
  JSWSTEEL: "JSWSTEEL.NS",
  "JSWSTEEL.NS": "JSWSTEEL.NS",
  TECHM: "TECHM.NS",
  "TECHM.NS": "TECHM.NS",
  HINDUNILVR: "HINDUNILVR.NS",
  "HINDUNILVR.NS": "HINDUNILVR.NS",
  GOLD: "GC=F",
  "CRUDE OIL": "CL=F",
  "USD/INR": "INR=X",
  AAPL: "AAPL",
  MSFT: "MSFT",
  GOOGL: "GOOGL",
  AMZN: "AMZN",
  NVDA: "NVDA",
  META: "META",
  TSLA: "TSLA",
  "BRK.B": "BRK-B",
};

export interface OHLCPoint {
  time: string;
  timestampMs?: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketQuotePayload {
  sym: string;
  instrument: string;
  price: number;
  previousClose: number;
  change: number;
  pct: number;
  high52?: number;
  low52?: number;
  dayHigh?: number;
  dayLow?: number;
  volumeNumber: number | null;
  volume?: string;
  exchange: string;
  currency: string;
  marketTimeMs: number | null;
  fetchedAtMs: number;
  region: "IN" | "US" | "FX";
  marketSession: string;
  dataStatus: DataFeedStatus;
  provider: string;
  calculationMethod: string;
  isLive: boolean;
  isRealQuote: boolean;
  timestamp: string;
}

export interface ChartFetchResult {
  points: OHLCPoint[];
  instrument: string;
  price: number | null;
  previousClose: number | null;
  volumeNumber: number | null;
  exchange: string;
  currency: string;
  marketTimeMs: number | null;
  fetchedAtMs: number;
  dataStatus: DataFeedStatus;
  intervalUsed: string;
  rangeUsed: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAtMs: number;
}

const quoteCache = new Map<string, CacheEntry<MarketQuotePayload>>();
const chartCache = new Map<string, CacheEntry<ChartFetchResult>>();
const inflightQuotes = new Map<string, Promise<MarketQuotePayload | null>>();
const inflightCharts = new Map<string, Promise<ChartFetchResult | null>>();

function getQuoteCacheTtlMs(region: "IN" | "US" | "FX"): number {
  const session = getMarketSessionInfo(region);
  // Keep quote cache short during live market hours so real-time ticks propagate smoothly
  return session.isTradingOpen ? 2_500 : 120_000;
}

function getChartCacheTtlMs(region: "IN" | "US" | "FX", interval: string): number {
  const session = getMarketSessionInfo(region);
  if (!session.isTradingOpen) return 120_000;
  return interval === "1m" || interval === "5m" ? 4_000 : 12_000;
}

function normalizeExchangeName(exchRaw: string, region: "IN" | "US" | "FX"): string {
  if (exchRaw === "NSI") return "NSE";
  if (exchRaw === "BSE") return "BSE";
  if (exchRaw === "NMS" || exchRaw === "NGM") return "NASDAQ";
  if (exchRaw === "NYQ") return "NYSE";
  return exchRaw || (region === "IN" ? "NSE" : region === "FX" ? "FX" : "US");
}

export function resolveYahooSymbol(sym: string): string {
  const clean = (sym || "").trim();
  if (YAHOO_SYMBOLS[clean]) return YAHOO_SYMBOLS[clean];
  const upper = clean.toUpperCase();
  if (YAHOO_SYMBOLS[upper]) return YAHOO_SYMBOLS[upper];
  return clean;
}

async function fetchFinnhubUsQuote(sym: string): Promise<MarketQuotePayload | null> {
  const key = (process.env.FINNHUB_API_KEY || "").trim();
  if (!key) return null;
  const region = inferMarketRegion(sym);
  if (region !== "US") return null;
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${encodeURIComponent(key)}`,
      { cache: "no-store", signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return null;
    const q = await res.json();
    const price = Number(q?.c);
    const prevClose = Number(q?.pc);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(prevClose) || prevClose <= 0) {
      return null;
    }
    const change = +(price - prevClose).toFixed(2);
    const pct = +((change / prevClose) * 100).toFixed(2);
    const marketTimeMs = typeof q?.t === "number" && q.t > 0 ? q.t * 1000 : null;
    const nowMs = Date.now();
    const sessionInfo = getMarketSessionInfo("US");
    const isFreshLiveTick =
      sessionInfo.isTradingOpen && marketTimeMs !== null && nowMs - marketTimeMs <= 45_000;
    const dataStatus = classifyQuoteStatus({
      hasValidPrice: true,
      isAuthenticatedRealtimeFeed: isFreshLiveTick,
      region: "US",
      lastUpdatedMs: marketTimeMs ?? nowMs,
    });
    return {
      sym,
      instrument: sym,
      price: +price.toFixed(2),
      previousClose: +prevClose.toFixed(2),
      change,
      pct,
      dayHigh: typeof q?.h === "number" && q.h > 0 ? +q.h.toFixed(2) : undefined,
      dayLow: typeof q?.l === "number" && q.l > 0 ? +q.l.toFixed(2) : undefined,
      volumeNumber: null,
      exchange: "US",
      currency: "USD",
      marketTimeMs,
      fetchedAtMs: nowMs,
      region: "US",
      marketSession: sessionInfo.session,
      dataStatus,
      provider: "Finnhub",
      calculationMethod: "Change = LTP - PreviousClose; Pct = (Change / PreviousClose) * 100",
      isLive: dataStatus === "LIVE",
      isRealQuote: true,
      timestamp: new Date(nowMs).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function fetchYahooQuote(
  name: string,
  yahooSym: string,
  options?: { bypassCache?: boolean }
): Promise<MarketQuotePayload | null> {
  const bypass = Boolean(options?.bypassCache);
  const cacheKey = `${name}::${yahooSym}`;
  const now = Date.now();
  const cached = quoteCache.get(cacheKey);
  if (!bypass && cached && cached.expiresAtMs > now) {
    return cached.value;
  }

  if (!bypass) {
    const existingInflight = inflightQuotes.get(cacheKey);
    if (existingInflight) {
      return existingInflight;
    }
  }

  const task = (async (): Promise<MarketQuotePayload | null> => {
    try {
      // Optional authenticated Finnhub real-time US quote when FINNHUB_API_KEY is configured
      const fh = await fetchFinnhubUsQuote(name);
      if (fh) {
        quoteCache.set(cacheKey, {
          value: fh,
          expiresAtMs: Date.now() + getQuoteCacheTtlMs("US"),
        });
        return fh;
      }

      // Use 1m intraday interval so regularMarketPrice & regularMarketTime reflect newest ticks
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?interval=1m&range=1d`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return cached ? cached.value : null;
      const data = await res.json();
      const result = data?.chart?.result?.[0];
      const meta = result?.meta;
      if (!meta || meta.regularMarketPrice == null) return cached ? cached.value : null;

      const price = Number(meta.regularMarketPrice);
      if (!Number.isFinite(price) || price <= 0) return cached ? cached.value : null;

      const prevCloseRaw = Number(
        meta.regularMarketPreviousClose ?? meta.previousClose ?? meta.chartPreviousClose ?? 0
      );
      const prevClose = Number.isFinite(prevCloseRaw) && prevCloseRaw > 0 ? prevCloseRaw : price;

      const change = +(price - prevClose).toFixed(2);
      const pct = prevClose > 0 ? +((change / prevClose) * 100).toFixed(2) : 0;
      const high52 = meta.fiftyTwoWeekHigh ? +Number(meta.fiftyTwoWeekHigh).toFixed(2) : undefined;
      const low52 = meta.fiftyTwoWeekLow ? +Number(meta.fiftyTwoWeekLow).toFixed(2) : undefined;
      const dayHigh = meta.regularMarketDayHigh ? +Number(meta.regularMarketDayHigh).toFixed(2) : undefined;
      const dayLow = meta.regularMarketDayLow ? +Number(meta.regularMarketDayLow).toFixed(2) : undefined;
      const rawVol =
        typeof meta.regularMarketVolume === "number" && meta.regularMarketVolume > 0
          ? Number(meta.regularMarketVolume)
          : null;
      const volume = rawVol !== null ? rawVol.toLocaleString("en-IN") : undefined;

      const marketTimeMs =
        typeof meta.regularMarketTime === "number" && meta.regularMarketTime > 0
          ? meta.regularMarketTime * 1000
          : null;

      const region = inferMarketRegion(name);
      const sessionInfo = getMarketSessionInfo(region);
      const nowMs = Date.now();
      const dataStatus = classifyQuoteStatus({
        hasValidPrice: true,
        isAuthenticatedRealtimeFeed: false,
        region,
        lastUpdatedMs: nowMs,
      });

      const exchange = normalizeExchangeName(String(meta.exchangeName || ""), region);

      const payload: MarketQuotePayload = {
        sym: name,
        instrument: yahooSym,
        price: +price.toFixed(2),
        previousClose: +prevClose.toFixed(2),
        change,
        pct,
        high52,
        low52,
        dayHigh,
        dayLow,
        volumeNumber: rawVol,
        volume,
        exchange,
        currency: String(meta.currency || (region === "IN" || region === "FX" ? "INR" : "USD")),
        marketTimeMs,
        fetchedAtMs: nowMs,
        region,
        marketSession: sessionInfo.session,
        dataStatus,
        provider: "Yahoo Finance",
        calculationMethod: "Change = LTP - PreviousClose; Pct = (Change / PreviousClose) * 100",
        isLive: false,
        isRealQuote: true,
        timestamp: new Date(nowMs).toISOString(),
      };

      quoteCache.set(cacheKey, {
        value: payload,
        expiresAtMs: nowMs + getQuoteCacheTtlMs(region),
      });

      return payload;
    } catch {
      return cached ? cached.value : null;
    } finally {
      if (!bypass) inflightQuotes.delete(cacheKey);
    }
  })();

  if (!bypass) inflightQuotes.set(cacheKey, task);
  return task;
}

function normalizeChartParams(range: string, explicitInterval?: string): { rangeUsed: string; intervalUsed: string } {
  const rRaw = (range || "1d").trim().toLowerCase();
  const iRaw = (explicitInterval || "").trim().toLowerCase();

  let rangeUsed = "1d";
  if (rRaw === "1d" || rRaw === "5m") rangeUsed = "1d";
  else if (rRaw === "5d" || rRaw === "15m") rangeUsed = "5d";
  else if (rRaw === "1m" || rRaw === "1mo") rangeUsed = "1mo";
  else if (rRaw === "3m" || rRaw === "3mo") rangeUsed = "3mo";
  else if (rRaw === "6m" || rRaw === "6mo") rangeUsed = "6mo";
  else if (rRaw === "1y") rangeUsed = "1y";
  else if (rRaw === "5y") rangeUsed = "5y";
  else if (rRaw === "1h") rangeUsed = "1mo";

  let intervalUsed = iRaw;
  if (intervalUsed === "1h") intervalUsed = "60m";

  if (!intervalUsed) {
    if (rRaw === "5m") intervalUsed = "5m";
    else if (rRaw === "15m") intervalUsed = "15m";
    else if (rRaw === "1h") intervalUsed = "60m";
    else if (rangeUsed === "1d") intervalUsed = "5m";
    else if (rangeUsed === "5d") intervalUsed = "15m";
    else if (rangeUsed === "1mo" || rangeUsed === "3mo" || rangeUsed === "6mo") intervalUsed = "1d";
    else intervalUsed = "1wk";
  }

  // Clamp interval/range combinations to limits supported by historical upstream endpoint
  if (intervalUsed === "1m" && !["1d", "5d"].includes(rangeUsed)) {
    rangeUsed = "1d";
  } else if (["5m", "15m"].includes(intervalUsed) && !["1d", "5d", "1mo"].includes(rangeUsed)) {
    rangeUsed = "5d";
  } else if (intervalUsed === "60m" && !["1d", "5d", "1mo", "3mo", "6mo"].includes(rangeUsed)) {
    rangeUsed = "1mo";
  }

  return { rangeUsed, intervalUsed };
}

export async function fetchYahooChart(
  name: string,
  yahooSym: string,
  range: string,
  explicitInterval?: string
): Promise<ChartFetchResult | null> {
  const { rangeUsed, intervalUsed } = normalizeChartParams(range, explicitInterval);
  const cacheKey = `${name}::${yahooSym}::${rangeUsed}::${intervalUsed}`;
  const now = Date.now();
  const cached = chartCache.get(cacheKey);
  if (cached && cached.expiresAtMs > now) {
    return cached.value;
  }

  const existingInflight = inflightCharts.get(cacheKey);
  if (existingInflight) {
    return existingInflight;
  }

  const task = (async (): Promise<ChartFetchResult | null> => {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?range=${encodeURIComponent(rangeUsed)}&interval=${encodeURIComponent(intervalUsed)}`;

      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
      });

      if (!res.ok) return cached ? cached.value : null;
      const data = await res.json();
      const result = data?.chart?.result?.[0];
      if (!result || !result.timestamp) return cached ? cached.value : null;

      const meta = result.meta || {};
      const timestamps: number[] = result.timestamp;
      const quotes = result.indicators?.quote?.[0];
      const opens: (number | null)[] = quotes?.open || [];
      const highs: (number | null)[] = quotes?.high || [];
      const lows: (number | null)[] = quotes?.low || [];
      const closes: (number | null)[] = quotes?.close || [];
      const volumes: (number | null)[] = quotes?.volume || [];

      const points: OHLCPoint[] = [];
      const isIntraday = ["1m", "5m", "15m", "60m"].includes(intervalUsed);

      for (let i = 0; i < timestamps.length; i++) {
        const c = closes[i];
        if (typeof c === "number" && !isNaN(c) && c > 0) {
          const o = typeof opens[i] === "number" && !isNaN(opens[i]!) ? opens[i]! : c;
          const h = typeof highs[i] === "number" && !isNaN(highs[i]!) ? Math.max(highs[i]!, o, c) : Math.max(o, c);
          const l = typeof lows[i] === "number" && !isNaN(lows[i]!) ? Math.min(lows[i]!, o, c) : Math.min(o, c);

          const tsMs = timestamps[i] * 1000;
          const d = new Date(tsMs);
          const timeLabel = isIntraday
            ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })
            : rangeUsed === "5y" || rangeUsed === "1y"
            ? d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
            : d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });

          points.push({
            time: timeLabel,
            timestampMs: tsMs,
            open: +o.toFixed(2),
            high: +h.toFixed(2),
            low: +l.toFixed(2),
            close: +c.toFixed(2),
            volume: typeof volumes[i] === "number" && volumes[i]! > 0 ? Number(volumes[i]) : 0,
          });
        }
      }

      if (points.length === 0) return cached ? cached.value : null;

      const region = inferMarketRegion(name);
      const rawPrice = Number(meta.regularMarketPrice ?? points[points.length - 1].close ?? 0);
      const price = Number.isFinite(rawPrice) && rawPrice > 0 ? +rawPrice.toFixed(2) : null;
      const prevCloseRaw = Number(
        meta.regularMarketPreviousClose ?? meta.previousClose ?? meta.chartPreviousClose ?? 0
      );
      const previousClose = Number.isFinite(prevCloseRaw) && prevCloseRaw > 0 ? +prevCloseRaw.toFixed(2) : null;
      const rawVol =
        typeof meta.regularMarketVolume === "number" && meta.regularMarketVolume > 0
          ? Number(meta.regularMarketVolume)
          : null;
      const marketTimeMs =
        typeof meta.regularMarketTime === "number" && meta.regularMarketTime > 0
          ? meta.regularMarketTime * 1000
          : null;
      const nowMs = Date.now();
      const dataStatus = classifyQuoteStatus({
        hasValidPrice: true,
        isAuthenticatedRealtimeFeed: false,
        region,
        lastUpdatedMs: nowMs,
      });
      const exchange = normalizeExchangeName(String(meta.exchangeName || ""), region);

      const chartResult: ChartFetchResult = {
        points,
        instrument: yahooSym,
        price,
        previousClose,
        volumeNumber: rawVol,
        exchange,
        currency: String(meta.currency || (region === "IN" ? "INR" : "USD")),
        marketTimeMs,
        fetchedAtMs: nowMs,
        dataStatus,
        intervalUsed,
        rangeUsed,
      };

      chartCache.set(cacheKey, {
        value: chartResult,
        expiresAtMs: nowMs + getChartCacheTtlMs(region, intervalUsed),
      });

      return chartResult;
    } catch {
      return cached ? cached.value : null;
    } finally {
      inflightCharts.delete(cacheKey);
    }
  })();

  inflightCharts.set(cacheKey, task);
  return task;
}
