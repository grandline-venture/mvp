import { NextResponse } from "next/server";
import zlib from "zlib";
import { promisify } from "util";
import {
  classifyQuoteStatus,
  getMarketSessionInfo,
  type DataFeedStatus,
} from "@/lib/marketHours";
import {
  getBrokerFeedHealth,
  getServerAngelConfig,
  getServerUpstoxToken,
  loginAngelOneServer,
  setServerAngelSession,
  setServerUpstoxSession,
} from "@/lib/brokerFeed";
import { fetchYahooChart } from "@/lib/yahooMarket";

export const dynamic = "force-dynamic";

const gunzip = promisify(zlib.gunzip);

export type OrderFlowTimeframe = "5M" | "15M" | "1H" | "1D";

const TIMEFRAME_WINDOWS_MS: Record<OrderFlowTimeframe, number> = {
  "5M": 5 * 60 * 1000,
  "15M": 15 * 60 * 1000,
  "1H": 60 * 60 * 1000,
  "1D": 24 * 60 * 60 * 1000,
};

const TIMEFRAME_YAHOO_PARAMS: Record<OrderFlowTimeframe, { interval: string; range: string }> = {
  "5M": { interval: "5m", range: "1d" },
  "15M": { interval: "15m", range: "5d" },
  "1H": { interval: "60m", range: "1mo" },
  "1D": { interval: "1d", range: "3mo" },
};

const SYMBOLS = [
  "RELIANCE", "TCS", "HDFCBANK", "ICICIBANK", "INFY", "SBIN",
  "BHARTIARTL", "ITC", "LT", "AXISBANK", "KOTAKBANK", "BAJFINANCE",
  "MARUTI", "SUNPHARMA", "TATASTEEL", "NTPC", "ONGC", "ADANIENT",
  "WIPRO", "HCLTECH", "M&M", "JSWSTEEL", "HAL", "BEL",
];

const ANGEL_NSE_TOKENS: Record<string, string> = {
  RELIANCE: "2885",
  TCS: "11536",
  HDFCBANK: "1333",
  ICICIBANK: "4963",
  INFY: "1594",
  SBIN: "3045",
  BHARTIARTL: "10604",
  ITC: "1660",
  LT: "11483",
  AXISBANK: "5900",
  KOTAKBANK: "1922",
  BAJFINANCE: "317",
  MARUTI: "10999",
  SUNPHARMA: "3351",
  TATASTEEL: "3499",
  NTPC: "11630",
  ONGC: "2475",
  ADANIENT: "25",
  WIPRO: "3787",
  HCLTECH: "7229",
  "M&M": "2031",
  JSWSTEEL: "11723",
  HAL: "2303",
  BEL: "383",
};

interface BrokerQuoteItem {
  sym: string;
  ltp: number;
  prevClose: number;
  chg: number;
  high: number;
  low: number;
  oi: number;
  vol: number;
}

export interface ClassifiedItem {
  sym: string;
  ltp: number;
  previousClose: number;
  dayPct: number;
  pricePct: number;
  oiPct: number | null;
  oi: number | null;
  vol: number | null;
  oiAvailable: boolean;
  classificationVerified: boolean;
  type:
    | "LONG BUILD-UP"
    | "SHORT BUILD-UP"
    | "SHORT COVERING"
    | "LONG UNWINDING"
    | "BULLISH FLOW"
    | "BEARISH FLOW"
    | "NEUTRAL";
  bias: "BULL" | "BEAR" | "FLAT";
  strength: number;
  strengthMethod: string;
  S1: number;
  S2: number;
  R1: number;
  R2: number;
  zLow: number;
  zHigh: number;
  risk: number;
  rrRatio: number;
  marketTimeMs: number | null;
  dataStatus: DataFeedStatus;
  source: string;
  candles?: { open: number; high: number; low: number; close: number; time: string }[];
}

const brokerHist = new Map<string, { t: number; ltp: number; oi: number }[]>();

async function fetchAngelOneQuotes(jwt: string, apiKey: string): Promise<BrokerQuoteItem[]> {
  const tokenToSym = new Map<string, string>();
  const tokensList: string[] = [];

  for (const [sym, tok] of Object.entries(ANGEL_NSE_TOKENS)) {
    tokenToSym.set(tok, sym);
    tokensList.push(tok);
  }

  const res = await fetch("https://apiconnect.angelone.in/rest/secure/angelbroking/market/v1/quote/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-UserType": "USER",
      "X-SourceID": "WEB",
      "X-ClientLocalIP": "127.0.0.1",
      "X-ClientPublicIP": "127.0.0.1",
      "X-MACAddress": "00:00:00:00:00:00",
      "X-PrivateKey": apiKey,
      Authorization: jwt.startsWith("Bearer ") ? jwt : `Bearer ${jwt}`,
    },
    body: JSON.stringify({
      mode: "FULL",
      exchangeTokens: {
        NSE: tokensList,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Angel One quotes error HTTP ${res.status}`);
  }

  const json = await res.json();
  if (!json.status || !json.data?.fetched) {
    throw new Error(json.message || "Failed to fetch quotes from Angel One");
  }

  const out: BrokerQuoteItem[] = [];
  for (const q of json.data.fetched) {
    const sym = tokenToSym.get(String(q.token || q.symbolToken));
    if (!sym) continue;
    const ltp = Number(q.lastPrice || q.ltp || 0);
    const prevClose = Number(q.close || ltp - Number(q.netChange || 0));
    const chg = +(ltp - prevClose).toFixed(2);
    const high = Number(q.high || ltp);
    const low = Number(q.low || ltp);
    const oi = Number(q.opnInterest || q.openInterest || 0);
    const vol = Number(q.totTrdVol || q.volume || 0);

    out.push({ sym, ltp, prevClose, chg, high, low, oi, vol });
  }

  return out;
}

let cachedUniverse: { key: string; sym: string }[] = [];
let universeLoadedAt = 0;

async function loadUpstoxUniverse(): Promise<{ key: string; sym: string }[]> {
  if (cachedUniverse.length > 0 && Date.now() - universeLoadedAt < 12 * 3600 * 1000) {
    return cachedUniverse;
  }
  const r = await fetch("https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz", {
    cache: "no-store",
  });
  if (!r.ok) throw new Error("Instrument list fetch failed: " + r.status);
  const unzipped = await gunzip(Buffer.from(await r.arrayBuffer()));
  const list = JSON.parse(unzipped.toString());
  const now = Date.now();
  const best: Record<string, { instrument_key: string; underlying_symbol: string; expiry: number; segment: string; instrument_type: string }> = {};

  for (const i of list) {
    if (i.segment !== "NSE_FO" || i.instrument_type !== "FUT") continue;
    if (!SYMBOLS.includes(i.underlying_symbol) || i.expiry < now) continue;
    const b = best[i.underlying_symbol];
    if (!b || i.expiry < b.expiry) best[i.underlying_symbol] = i;
  }
  cachedUniverse = Object.values(best).map((i) => ({ key: i.instrument_key, sym: i.underlying_symbol }));
  universeLoadedAt = Date.now();
  return cachedUniverse;
}

async function fetchUpstoxQuotes(universe: { key: string; sym: string }[], token: string): Promise<BrokerQuoteItem[]> {
  const bySym = new Map(universe.map((u) => [u.key, u.sym]));
  const out: BrokerQuoteItem[] = [];

  for (let i = 0; i < universe.length; i += 100) {
    const keys = universe.slice(i, i + 100).map((u) => u.key).join(",");
    const r = await fetch("https://api.upstox.com/v2/market-quote/quotes?instrument_key=" + encodeURIComponent(keys), {
      headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      cache: "no-store",
    });
    if (!r.ok) throw new Error("Upstox quotes error: " + r.status);
    const j = await r.json();
    for (const q of Object.values(j.data || {}) as {
      instrument_token: string;
      last_price: number;
      net_change: number;
      ohlc?: { high?: number; low?: number; close?: number };
      oi?: number;
      volume?: number;
    }[]) {
      const sym = bySym.get(q.instrument_token);
      if (!sym) continue;
      const ltp = Number(q.last_price || 0);
      const prevClose = Number(q.ohlc?.close || ltp - Number(q.net_change || 0));
      out.push({
        sym,
        ltp,
        prevClose,
        chg: +(ltp - prevClose).toFixed(2),
        high: q.ohlc?.high || ltp,
        low: q.ohlc?.low || ltp,
        oi: q.oi || 0,
        vol: q.volume || 0,
      });
    }
  }
  return out;
}

function computePivotsAndRisk(ltp: number, high: number, low: number, bias: "BULL" | "BEAR" | "FLAT", zLowInput?: number, zHighInput?: number) {
  const H = high > 0 ? high : ltp;
  const L = low > 0 ? low : ltp;
  const C = ltp;
  const P = (H + L + C) / 3;
  const R1 = +(2 * P - L).toFixed(2);
  const S1 = +(2 * P - H).toFixed(2);
  const R2 = +(P + (H - L)).toFixed(2);
  const S2 = +(P - (H - L)).toFixed(2);

  const zLow = zLowInput ?? (bias === "BEAR" ? +(ltp * 1.001).toFixed(2) : +(ltp * 0.994).toFixed(2));
  const zHigh = zHighInput ?? (bias === "BEAR" ? +(ltp * 1.006).toFixed(2) : +(ltp * 0.999).toFixed(2));

  const stopLevel = bias === "BEAR" ? R1 : S1;
  const targetLevel = bias === "BEAR" ? S2 : R2;
  const riskPct = ltp > 0 ? +((Math.abs(ltp - stopLevel) / ltp) * 100).toFixed(2) : 0;
  const riskPts = Math.max(0.05, Math.abs(ltp - stopLevel));
  const rewardPts = Math.abs(targetLevel - ltp);
  const rrRatio = +(rewardPts / riskPts).toFixed(1);

  return { S1, S2, R1, R2, zLow, zHigh, risk: riskPct, rrRatio };
}

function classifyBrokerItem(
  q: BrokerQuoteItem,
  now: number,
  timeframe: OrderFlowTimeframe,
  source: string
): ClassifiedItem {
  const key = `${q.sym}:${timeframe}`;
  const windowMs = TIMEFRAME_WINDOWS_MS[timeframe];
  const h = brokerHist.get(key) || [];
  h.push({ t: now, ltp: q.ltp, oi: q.oi });
  while (h.length > 2 && h[1].t < now - windowMs) h.shift();
  brokerHist.set(key, h);

  const base = h[0];
  const pricePct = base && base.ltp > 0 ? +(((q.ltp - base.ltp) / base.ltp) * 100).toFixed(2) : 0;
  const hasOi = q.oi > 0 && base && base.oi > 0;
  const oiPct = hasOi ? +(((q.oi - base.oi) / base.oi) * 100).toFixed(2) : null;
  const dayPct = q.prevClose > 0 ? +(((q.ltp - q.prevClose) / q.prevClose) * 100).toFixed(2) : 0;

  let type: ClassifiedItem["type"] = "NEUTRAL";
  let classificationVerified = false;

  if (oiPct !== null && h.length >= 2) {
    classificationVerified = true;
    const up = pricePct > 0.02;
    const down = pricePct < -0.02;
    const oiUp = oiPct > 0.05;
    const oiDown = oiPct < -0.05;
    if (up && oiUp) type = "LONG BUILD-UP";
    else if (down && oiUp) type = "SHORT BUILD-UP";
    else if (up && oiDown) type = "SHORT COVERING";
    else if (down && oiDown) type = "LONG UNWINDING";
  } else {
    if (dayPct > 0.05) type = "BULLISH FLOW";
    else if (dayPct < -0.05) type = "BEARISH FLOW";
  }

  const bias: ClassifiedItem["bias"] =
    type === "LONG BUILD-UP" || type === "SHORT COVERING" || type === "BULLISH FLOW"
      ? "BULL"
      : type === "NEUTRAL"
      ? "FLAT"
      : "BEAR";

  const strength =
    oiPct !== null
      ? Math.min(1, Math.max(0.1, +((Math.abs(pricePct) / 1.2 + Math.abs(oiPct) / 3.5) / 2).toFixed(2)))
      : Math.min(1, Math.max(0.1, +(Math.abs(dayPct) / 2.5).toFixed(2)));

  const pivots = computePivotsAndRisk(q.ltp, q.high, q.low, bias);
  const dataStatus = classifyQuoteStatus({
    hasValidPrice: q.ltp > 0,
    isAuthenticatedRealtimeFeed: true,
    region: "IN",
    lastUpdatedMs: now,
  });

  return {
    sym: q.sym,
    ltp: q.ltp,
    previousClose: q.prevClose,
    dayPct,
    pricePct,
    oiPct,
    oi: q.oi > 0 ? q.oi : null,
    vol: q.vol > 0 ? q.vol : null,
    oiAvailable: q.oi > 0,
    classificationVerified,
    type,
    bias,
    strength,
    ...pivots,
    strengthMethod: oiPct !== null ? "Composite Price+OI Model" : "Price Momentum Estimate (No Historical OI)",
    marketTimeMs: now,
    dataStatus,
    source,
  };
}

const orderblockServerCache = new Map<string, { items: ClassifiedItem[]; expiresAtMs: number; fetchedAtMs: number }>();

async function fetchYahooOrderFlowUniverse(
  timeframe: OrderFlowTimeframe,
  requestedSymbols?: string[]
): Promise<{ items: ClassifiedItem[]; cacheHit: boolean; stale: boolean }> {
  const tfCfg = TIMEFRAME_YAHOO_PARAMS[timeframe];
  const targetSymbols =
    requestedSymbols && requestedSymbols.length > 0
      ? requestedSymbols.filter((s) => SYMBOLS.includes(s)).slice(0, 24)
      : SYMBOLS;

  if (targetSymbols.length === 0) {
    return { items: [], cacheHit: false, stale: false };
  }

  const cacheKey = `${timeframe}::${targetSymbols.join(",")}`;
  const now = Date.now();
  const cached = orderblockServerCache.get(cacheKey);
  if (cached && cached.expiresAtMs > now) {
    return { items: cached.items, cacheHit: true, stale: false };
  }

  const session = getMarketSessionInfo("IN");
  const ttlMs = session.isTradingOpen ? 12_000 : 120_000;

  // Concurrency-limited batches (6 at a time) using ONE fetchYahooChart request per symbol
  // (chart metadata already includes regularMarketPrice, previousClose, regularMarketVolume & regularMarketTime)
  const items: ClassifiedItem[] = [];
  const batchSize = 6;

  for (let offset = 0; offset < targetSymbols.length; offset += batchSize) {
    const chunk = targetSymbols.slice(offset, offset + batchSize);
    const settled = await Promise.allSettled(
      chunk.map(async (sym): Promise<ClassifiedItem | null> => {
        const yahooSym = `${sym}.NS`;
        const chart = await fetchYahooChart(yahooSym, yahooSym, tfCfg.range, tfCfg.interval);
        if (!chart || chart.points.length === 0) return null;

        const pts = chart.points;
        const latestBar = pts[pts.length - 1];
        const prevBar = pts.length > 1 ? pts[pts.length - 2] : latestBar;

        const ltp = chart.price ?? latestBar.close ?? 0;
        if (ltp <= 0) return null;

        const previousClose = chart.previousClose ?? ltp;
        const dayPct = previousClose > 0 ? +(((ltp - previousClose) / previousClose) * 100).toFixed(2) : 0;

        const pricePct =
          latestBar && prevBar && prevBar.close > 0
            ? +(((latestBar.close - prevBar.close) / prevBar.close) * 100).toFixed(2)
            : dayPct;

        const barHigh = Math.max(...pts.slice(-6).map((p) => p.high));
        const barLow = Math.min(...pts.slice(-6).map((p) => p.low));

        const effectiveDelta = timeframe === "1D" ? dayPct : pricePct !== 0 ? pricePct : dayPct;
        const type: ClassifiedItem["type"] =
          effectiveDelta > 0.02 ? "BULLISH FLOW" : effectiveDelta < -0.02 ? "BEARISH FLOW" : "NEUTRAL";
        const bias: ClassifiedItem["bias"] =
          type === "BULLISH FLOW" ? "BULL" : type === "BEARISH FLOW" ? "BEAR" : "FLAT";

        const refBar = prevBar || latestBar;
        const zLow = refBar ? +Math.min(refBar.open, refBar.close, refBar.low).toFixed(2) : undefined;
        const zHigh = refBar ? +Math.max(refBar.open, refBar.close).toFixed(2) : undefined;

        const pivots = computePivotsAndRisk(ltp, barHigh, barLow, bias, zLow, zHigh);
        const strength = Math.min(1, Math.max(0.1, +((Math.abs(dayPct) / 2.8 + Math.abs(pricePct) / 1.4) / 2).toFixed(2)));

        return {
          sym,
          ltp,
          previousClose,
          dayPct,
          pricePct,
          oiPct: null,
          oi: null,
          vol: chart.volumeNumber ?? (latestBar.volume > 0 ? latestBar.volume : null),
          oiAvailable: false,
          classificationVerified: false,
          type,
          bias,
          strength,
          strengthMethod: "Price Momentum Model (F&O OI Unavailable)",
          ...pivots,
          marketTimeMs: chart.marketTimeMs ?? null,
          dataStatus: chart.dataStatus,
          source: "Exchange Cash OHLCV",
          candles: pts.slice(-14).map((p) => ({
            open: p.open,
            high: p.high,
            low: p.low,
            close: p.close,
            time: p.time,
          })),
        };
      })
    );

    for (const r of settled) {
      if (r.status === "fulfilled" && r.value) {
        items.push(r.value);
      }
    }
  }

  if (items.length > 0) {
    orderblockServerCache.set(cacheKey, {
      items,
      expiresAtMs: Date.now() + ttlMs,
      fetchedAtMs: Date.now(),
    });
    return { items, cacheHit: false, stale: false };
  }

  if (cached) {
    return {
      items: cached.items.map((it) => ({ ...it, dataStatus: "STALE" })),
      cacheHit: true,
      stale: true,
    };
  }

  return { items: [], cacheHit: false, stale: false };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tfRaw = (searchParams.get("timeframe") || "15M").toUpperCase();
  const timeframe: OrderFlowTimeframe =
    tfRaw === "5M" || tfRaw === "15M" || tfRaw === "1H" || tfRaw === "1D" ? tfRaw : "15M";

  const symbolsParam = searchParams.get("symbols");
  const requestedSymbols = symbolsParam
    ? symbolsParam
        .split(",")
        .map((s) => s.trim().replace(/\.NS$|\.BO$/i, "").toUpperCase())
        .filter(Boolean)
    : undefined;

  let brokerQuotes: BrokerQuoteItem[] = [];
  let mode = "delayed_cash_ohlcv";
  let status = "ok";
  let activeBroker = "yahoo_finance";

  const angelCfg = getServerAngelConfig();
  if (angelCfg.apiKey && (angelCfg.jwt || (angelCfg.clientCode && angelCfg.mpin))) {
    try {
      let jwt = angelCfg.jwt;
      if (!jwt && angelCfg.clientCode && angelCfg.mpin) {
        jwt = (await loginAngelOneServer()) || "";
      }
      if (jwt) {
        brokerQuotes = await fetchAngelOneQuotes(jwt, angelCfg.apiKey);
        mode = "live_angel_one";
        status = "ok";
        activeBroker = "angel_one";
      }
    } catch {
      status = "angel_one_error";
    }
  }

  const upstoxToken = getServerUpstoxToken();
  if (brokerQuotes.length === 0 && upstoxToken) {
    try {
      const universe = await loadUpstoxUniverse();
      brokerQuotes = await fetchUpstoxQuotes(universe, upstoxToken);
      mode = "live_upstox";
      status = "ok";
      activeBroker = "upstox";
    } catch {
      status = "upstox_error";
    }
  }

  const now = Date.now();
  let items: ClassifiedItem[] = [];
  let cacheHit = false;
  let stale = false;

  if (brokerQuotes.length > 0) {
    const srcLabel = activeBroker === "angel_one" ? "Angel One" : "Upstox";
    const filteredBroker = requestedSymbols?.length
      ? brokerQuotes.filter((q) => requestedSymbols.includes(q.sym))
      : brokerQuotes;
    items = filteredBroker.map((q) => classifyBrokerItem(q, now, timeframe, srcLabel));
  } else {
    const res = await fetchYahooOrderFlowUniverse(timeframe, requestedSymbols);
    items = res.items;
    cacheHit = res.cacheHit;
    stale = res.stale;
    if (items.length === 0) {
      status = "unavailable";
      mode = "unavailable";
      activeBroker = "none";
    } else if (stale) {
      status = "stale";
      mode = "stale";
    }
  }

  const session = getMarketSessionInfo("IN");
  const feedHealth = getBrokerFeedHealth();

  return NextResponse.json({
    t: now,
    mode,
    status,
    cacheHit,
    stale,
    activeBroker,
    timeframe,
    oiAvailable: activeBroker === "angel_one" || activeBroker === "upstox",
    marketSession: session,
    feedHealth,
    items,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.broker === "angel_one" || body.jwtToken || body.clientCode) {
      if (typeof body.jwtToken === "string" && body.jwtToken.trim()) {
        setServerAngelSession(body.jwtToken);
        return NextResponse.json({ success: true, message: "Angel One session updated on server." });
      }
      if (body.clientCode && body.mpin) {
        const loggedInJwt = await loginAngelOneServer();
        if (loggedInJwt) {
          return NextResponse.json({ success: true, message: "Angel One SmartAPI login successful." });
        }
        return NextResponse.json({ success: false, message: "Angel One authentication failed." }, { status: 401 });
      }
    }

    if (typeof body.token === "string" && body.token.trim()) {
      setServerUpstoxSession(body.token);
      return NextResponse.json({ success: true, message: "Upstox token updated on server." });
    }

    return NextResponse.json({ error: "Missing configuration fields" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
