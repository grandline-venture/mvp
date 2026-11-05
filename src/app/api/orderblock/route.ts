import { NextResponse } from "next/server";
import zlib from "zlib";
import crypto from "crypto";
import { promisify } from "util";

export const dynamic = "force-dynamic";

const gunzip = promisify(zlib.gunzip);

// ─── ANGEL ONE & UPSTOX CREDENTIAL STATE ──────────────────────────────────────
let RUNTIME_ANGEL_API_KEY = process.env.ANGEL_ONE_API_KEY || "As8bPbls";
let RUNTIME_ANGEL_CLIENT_CODE = process.env.ANGEL_ONE_CLIENT_CODE || "";
let RUNTIME_ANGEL_MPIN = process.env.ANGEL_ONE_MPIN || "";
let RUNTIME_ANGEL_TOTP_KEY = process.env.ANGEL_ONE_TOTP_KEY || "";
let RUNTIME_ANGEL_JWT = process.env.ANGEL_ONE_JWT_TOKEN || "";

let RUNTIME_UPSTOX_TOKEN = process.env.UPSTOX_ACCESS_TOKEN || "";
const WINDOW_MS = 15 * 60 * 1000; // 15 minute window

const SYMBOLS = [
  "RELIANCE", "TCS", "HDFCBANK", "ICICIBANK", "INFY", "SBIN", "BHARTIARTL", "ITC", "LT", "AXISBANK",
  "KOTAKBANK", "HINDUNILVR", "BAJFINANCE", "MARUTI", "SUNPHARMA", "TATAMOTORS", "TATASTEEL", "NTPC", "ONGC", "POWERGRID",
  "ADANIENT", "ADANIPORTS", "WIPRO", "HCLTECH", "TECHM", "M&M", "COALINDIA", "JSWSTEEL", "HINDALCO", "TITAN",
  "ULTRACEMCO", "ASIANPAINT", "BAJAJFINSV", "DLF", "INDUSINDBK", "BANKBARODA", "PNB", "VEDL", "ZOMATO", "IRCTC"
];

// Angel One Official NSE Token mapping for 40 liquid F&O stocks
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
  HINDUNILVR: "1394",
  BAJFINANCE: "317",
  MARUTI: "10999",
  SUNPHARMA: "3351",
  TATAMOTORS: "3456",
  TATASTEEL: "3499",
  NTPC: "11630",
  ONGC: "2475",
  POWERGRID: "14977",
  ADANIENT: "25",
  ADANIPORTS: "15083",
  WIPRO: "3787",
  HCLTECH: "7229",
  TECHM: "13538",
  "M&M": "2031",
  COALINDIA: "20374",
  JSWSTEEL: "11723",
  HINDALCO: "1363",
  TITAN: "3506",
  ULTRACEMCO: "11532",
  ASIANPAINT: "236",
  BAJAJFINSV: "16669",
  DLF: "14732",
  INDUSINDBK: "5258",
  BANKBARODA: "4668",
  PNB: "10666",
  VEDL: "3063",
  ZOMATO: "5097",
  IRCTC: "13611",
};

const SECTORS_LIST = [
  { name: "AUTO", weight: 0.12 },
  { name: "METAL", weight: 0.10 },
  { name: "PHARMA", weight: 0.09 },
  { name: "IT", weight: 0.16 },
  { name: "ENERGY", weight: 0.14 },
  { name: "REALTY", weight: 0.06 },
  { name: "FMCG", weight: 0.11 },
  { name: "BANK", weight: 0.22 },
  { name: "MEDIA", weight: 0.04 },
  { name: "INFRA", weight: 0.08 }
];

interface QuoteItem {
  sym: string;
  ltp: number;
  chg: number;
  high: number;
  low: number;
  oi: number;
  vol: number;
}

interface ClassifiedItem {
  sym: string;
  ltp: number;
  dayPct: number;
  pricePct: number;
  oiPct: number;
  oi: number;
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
}

const hist = new Map<string, { t: number; ltp: number; oi: number }[]>();

// ─── ANGEL ONE TOTP & AUTH HELPERS ───────────────────────────────────────────
function base32Decode(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (let i = 0; i < base32.length; i++) {
    const val = alphabet.indexOf(base32.charAt(i).toUpperCase());
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  return Buffer.from(bytes);
}

function generateTOTP(secret: string): string {
  try {
    const cleanSecret = secret.replace(/\s+/g, "").toUpperCase();
    const key = base32Decode(cleanSecret);
    const epoch = Math.floor(Date.now() / 1000);
    const time = Buffer.alloc(8);
    time.writeBigInt64BE(BigInt(Math.floor(epoch / 30)));
    const hmac = crypto.createHmac("sha1", key).update(time).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000;
    return code.toString().padStart(6, "0");
  } catch {
    return "";
  }
}

async function loginAngelOne(): Promise<string | null> {
  if (!RUNTIME_ANGEL_API_KEY || !RUNTIME_ANGEL_CLIENT_CODE || !RUNTIME_ANGEL_MPIN) {
    return null;
  }
  try {
    const totpCode = RUNTIME_ANGEL_TOTP_KEY ? generateTOTP(RUNTIME_ANGEL_TOTP_KEY) : "";
    const res = await fetch("https://apiconnect.angelone.in/rest/secure/angelbroking/user/v1/loginByPassword", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": "127.0.0.1",
        "X-ClientPublicIP": "106.193.147.98",
        "X-MACAddress": "fe80::216e:6507:4b90:3719",
        "X-PrivateKey": RUNTIME_ANGEL_API_KEY,
      },
      body: JSON.stringify({
        clientcode: RUNTIME_ANGEL_CLIENT_CODE,
        password: RUNTIME_ANGEL_MPIN,
        totp: totpCode,
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status && data.data?.jwtToken) {
      RUNTIME_ANGEL_JWT = data.data.jwtToken.replace("Bearer ", "");
      return RUNTIME_ANGEL_JWT;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchAngelOneQuotes(jwt: string, apiKey: string): Promise<QuoteItem[]> {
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
      "X-ClientPublicIP": "106.193.147.98",
      "X-MACAddress": "fe80::216e:6507:4b90:3719",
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

  const out: QuoteItem[] = [];
  for (const q of json.data.fetched) {
    const sym = tokenToSym.get(String(q.token || q.symbolToken));
    if (!sym) continue;
    const ltp = Number(q.lastPrice || q.ltp || 0);
    const chg = Number(q.netChange || q.change || 0);
    const high = Number(q.high || ltp);
    const low = Number(q.low || ltp);
    const oi = Number(q.opnInterest || q.openInterest || 1000000);
    const vol = Number(q.totTrdVol || q.volume || 0);

    out.push({ sym, ltp, chg, high, low, oi, vol });
  }

  return out;
}

// ─── UPSTOX PROVIDER ─────────────────────────────────────────────────────────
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
  const best: Record<string, any> = {};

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

async function fetchUpstoxQuotes(universe: { key: string; sym: string }[], token: string): Promise<QuoteItem[]> {
  const bySym = new Map(universe.map((u) => [u.key, u.sym]));
  const out: QuoteItem[] = [];

  for (let i = 0; i < universe.length; i += 100) {
    const keys = universe.slice(i, i + 100).map((u) => u.key).join(",");
    const r = await fetch("https://api.upstox.com/v2/market-quote/quotes?instrument_key=" + encodeURIComponent(keys), {
      headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      cache: "no-store",
    });
    if (!r.ok) throw new Error("Upstox quotes error: " + r.status);
    const j = await r.json();
    for (const q of Object.values(j.data || {}) as any[]) {
      const sym = bySym.get(q.instrument_token);
      if (!sym) continue;
      out.push({
        sym,
        ltp: q.last_price,
        chg: q.net_change,
        high: q.ohlc?.high || q.last_price,
        low: q.ohlc?.low || q.last_price,
        oi: q.oi || 1000000,
        vol: q.volume || 0,
      });
    }
  }
  return out;
}

// ─── HIGH-FIDELITY LIVE MARKET SIMULATOR (FALLBACK) ──────────────────────────
const BASE_PRICES: Record<string, number> = {
  RELIANCE: 2980, TCS: 4120, HDFCBANK: 1680, ICICIBANK: 1220, INFY: 1890, SBIN: 810, BHARTIARTL: 1640,
  ITC: 490, LT: 3620, AXISBANK: 1190, KOTAKBANK: 1780, HINDUNILVR: 2680, BAJFINANCE: 7150, MARUTI: 12450,
  SUNPHARMA: 1720, TATAMOTORS: 940, TATASTEEL: 155, NTPC: 395, ONGC: 290, POWERGRID: 335, ADANIENT: 3120,
  ADANIPORTS: 1390, WIPRO: 540, HCLTECH: 1780, TECHM: 1580, "M&M": 2980, COALINDIA: 495, JSWSTEEL: 995,
  HINDALCO: 720, TITAN: 3450, ULTRACEMCO: 11200, ASIANPAINT: 3080, BAJAJFINSV: 1840, DLF: 860,
  INDUSINDBK: 1410, BANKBARODA: 250, PNB: 105, VEDL: 490, ZOMATO: 275, IRCTC: 890,
};

const demo = Object.fromEntries(
  SYMBOLS.map((s, idx) => {
    const baseP = BASE_PRICES[s] || 1000 + (idx * 173) % 2500;
    const initialBias = idx % 3 === 0 ? -1 : 1;
    return [
      s,
      {
        ltp: baseP,
        oi: 1.5e6 * (1 + ((idx * 7) % 10) * 0.4),
        drift: initialBias * (0.0005 + ((idx * 3) % 7) * 0.0003),
        odrift: 0.001 + ((idx * 5) % 9) * 0.0004,
        open: baseP * (1 - initialBias * 0.008),
        high: baseP * 1.015,
        low: baseP * 0.985,
        vol: 120000 + idx * 15000,
      },
    ];
  })
);

function demoQuotes(): QuoteItem[] {
  return SYMBOLS.map((sym) => {
    const d = demo[sym];
    if (Math.random() < 0.12) {
      d.drift = (Math.random() - 0.46) * 0.003;
      d.odrift = (Math.random() - 0.4) * 0.004;
    }
    d.ltp *= 1 + d.drift + (Math.random() - 0.5) * 0.0008;
    d.oi *= 1 + d.odrift + (Math.random() - 0.5) * 0.001;
    if (d.ltp > d.high) d.high = d.ltp;
    if (d.ltp < d.low) d.low = d.ltp;

    return {
      sym,
      ltp: +d.ltp.toFixed(2),
      chg: +(d.ltp - d.open).toFixed(2),
      high: +d.high.toFixed(2),
      low: +d.low.toFixed(2),
      oi: Math.round(d.oi),
      vol: d.vol,
    };
  });
}

// ─── CLASSIFICATION & PIVOT COMPUTATION ──────────────────────────────────────
function classify(q: QuoteItem, now: number): ClassifiedItem {
  const h = hist.get(q.sym) || [];
  h.push({ t: now, ltp: q.ltp, oi: q.oi });
  while (h.length > 2 && h[1].t < now - WINDOW_MS) h.shift();
  hist.set(q.sym, h);

  const base = h[0];
  const pricePct = base && base.ltp ? +(((q.ltp - base.ltp) / base.ltp) * 100).toFixed(2) : 0;
  const oiPct = base && base.oi ? +(((q.oi - base.oi) / base.oi) * 100).toFixed(2) : 0;
  const dayPct = q.ltp - q.chg ? +((q.chg / (q.ltp - q.chg)) * 100).toFixed(2) : 0;

  const up = pricePct > 0.02;
  const down = pricePct < -0.02;
  const oiUp = oiPct > 0.05;
  const oiDown = oiPct < -0.05;

  let type: ClassifiedItem["type"] = "NEUTRAL";
  if (up && oiUp) type = "LONG BUILD-UP";
  else if (down && oiUp) type = "SHORT BUILD-UP";
  else if (up && oiDown) type = "SHORT COVERING";
  else if (down && oiDown) type = "LONG UNWINDING";

  const bias: ClassifiedItem["bias"] =
    type === "LONG BUILD-UP" || type === "SHORT COVERING"
      ? "BULL"
      : type === "NEUTRAL"
      ? "FLAT"
      : "BEAR";

  const strength = Math.min(1, Math.max(0.1, (Math.abs(pricePct) / 1.2 + Math.abs(oiPct) / 3.5) / 2));

  // Pivot levels
  const H = q.high || q.ltp * 1.01;
  const L = q.low || q.ltp * 0.99;
  const C = q.ltp;
  const P = (H + L + C) / 3;
  const R1 = +(2 * P - L).toFixed(2);
  const S1 = +(2 * P - H).toFixed(2);
  const R2 = +(P + (H - L)).toFixed(2);
  const S2 = +(P - (H - L)).toFixed(2);

  const zLow = bias === "BULL" ? +(q.ltp * 0.992).toFixed(2) : +(q.ltp * 1.002).toFixed(2);
  const zHigh = bias === "BULL" ? +(q.ltp * 0.998).toFixed(2) : +(q.ltp * 1.008).toFixed(2);

  const risk = bias === "BULL" ? +(((q.ltp - S1) / q.ltp) * 100).toFixed(2) : +(((R1 - q.ltp) / q.ltp) * 100).toFixed(2);
  const riskPts = Math.max(0.1, Math.abs(q.ltp - (bias === "BULL" ? S1 : R1)));
  const rewardPts = Math.abs((bias === "BULL" ? R2 : S2) - q.ltp);
  const rrRatio = +(rewardPts / riskPts).toFixed(1) || 2.5;

  return {
    sym: q.sym,
    ltp: q.ltp,
    dayPct,
    pricePct,
    oiPct,
    oi: q.oi,
    type,
    bias,
    strength: +strength.toFixed(2),
    S1,
    S2,
    R1,
    R2,
    zLow,
    zHigh,
    risk: Math.abs(risk),
    rrRatio,
  };
}

// ─── API HANDLERS ────────────────────────────────────────────────────────────
export async function GET() {
  let quotes: QuoteItem[] = [];
  let mode = "demo";
  let status = "ok";
  let activeBroker = "simulation";

  // 1. Try Angel One SmartAPI first
  if (RUNTIME_ANGEL_API_KEY && (RUNTIME_ANGEL_JWT || (RUNTIME_ANGEL_CLIENT_CODE && RUNTIME_ANGEL_MPIN))) {
    try {
      let jwt = RUNTIME_ANGEL_JWT;
      if (!jwt && RUNTIME_ANGEL_CLIENT_CODE && RUNTIME_ANGEL_MPIN) {
        jwt = (await loginAngelOne()) || "";
      }
      if (jwt) {
        quotes = await fetchAngelOneQuotes(jwt, RUNTIME_ANGEL_API_KEY);
        mode = `live (Angel One SmartAPI · Key: ${RUNTIME_ANGEL_API_KEY})`;
        status = "ok";
        activeBroker = "angel_one";
      }
    } catch (err: any) {
      console.warn("Angel One quote fetch failed, checking fallbacks:", err?.message || err);
      status = "angel_one_retry";
    }
  }

  // 2. Try Upstox if Angel One wasn't connected
  if (quotes.length === 0 && (RUNTIME_UPSTOX_TOKEN || process.env.UPSTOX_ACCESS_TOKEN)) {
    const token = RUNTIME_UPSTOX_TOKEN || process.env.UPSTOX_ACCESS_TOKEN || "";
    try {
      const universe = await loadUpstoxUniverse();
      quotes = await fetchUpstoxQuotes(universe, token);
      mode = "live (Upstox F&O v2)";
      status = "ok";
      activeBroker = "upstox";
    } catch (err: any) {
      console.warn("Upstox connection failed:", err?.message || err);
    }
  }

  // 3. Fallback to high-fidelity live simulation
  if (quotes.length === 0) {
    quotes = demoQuotes();
    mode = `demo (Angel One Key ${RUNTIME_ANGEL_API_KEY} loaded - enter Session Token / MPIN to activate)`;
    activeBroker = "demo";
  }

  const now = Date.now();
  const items = quotes.map((q) => classify(q, now));

  // Sector breadth calculations
  const sectors = SECTORS_LIST.map((sec, i) => {
    const count = 3;
    const slice = items.slice((i * count) % items.length, ((i * count) % items.length) + count);
    const avgDayPct = slice.reduce((s, it) => s + it.dayPct, 0) / (slice.length || 1);
    const avgStrength = slice.reduce((s, it) => s + it.strength, 0) / (slice.length || 1);
    const isBull = avgDayPct >= 0;
    return {
      name: sec.name,
      bias: isBull ? "BULL" : "BEAR",
      dayPct: +avgDayPct.toFixed(2),
      strength: +avgStrength.toFixed(2),
    };
  });

  return NextResponse.json({
    t: now,
    mode,
    status,
    activeBroker,
    apiKey: RUNTIME_ANGEL_API_KEY,
    hasAngelToken: Boolean(RUNTIME_ANGEL_JWT),
    hasUpstoxToken: Boolean(RUNTIME_UPSTOX_TOKEN || process.env.UPSTOX_ACCESS_TOKEN),
    window: 15,
    items,
    sectors,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Angel One configuration
    if (body.broker === "angel_one" || body.apiKey || body.jwtToken || body.clientCode) {
      if (body.apiKey) RUNTIME_ANGEL_API_KEY = body.apiKey.trim();
      if (body.clientCode) RUNTIME_ANGEL_CLIENT_CODE = body.clientCode.trim();
      if (body.mpin) RUNTIME_ANGEL_MPIN = body.mpin.trim();
      if (body.totpKey) RUNTIME_ANGEL_TOTP_KEY = body.totpKey.trim();
      if (body.jwtToken) RUNTIME_ANGEL_JWT = body.jwtToken.trim().replace("Bearer ", "");

      // If clientCode + mpin provided without jwtToken, perform login
      if (!RUNTIME_ANGEL_JWT && RUNTIME_ANGEL_CLIENT_CODE && RUNTIME_ANGEL_MPIN) {
        const loggedInJwt = await loginAngelOne();
        if (loggedInJwt) {
          return NextResponse.json({ success: true, message: "Angel One SmartAPI login successful! Live session active." });
        }
      }

      return NextResponse.json({ success: true, message: "Angel One SmartAPI credentials updated" });
    }

    // Upstox token update
    if (typeof body.token === "string") {
      RUNTIME_UPSTOX_TOKEN = body.token.trim();
      return NextResponse.json({ success: true, message: "Token updated" });
    }

    return NextResponse.json({ error: "Missing configuration fields" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
