export type MarketRegion = "IN" | "US" | "FX";

export type MarketSessionState = "OPEN" | "PRE-MARKET" | "CLOSED" | "HOLIDAY";

export type DataFeedStatus =
  | "LIVE"
  | "DELAYED"
  | "LAST_TRADED"
  | "SIMULATED"
  | "STALE"
  | "UNAVAILABLE";

export interface MarketSessionInfo {
  region: MarketRegion;
  exchangeLabel: string;
  session: MarketSessionState;
  isTradingOpen: boolean;
  localTimeLabel: string;
  dateKey: string;
  holidayName?: string;
}

// Official 2026 weekday exchange holidays (YYYY-MM-DD in exchange local date)
const IN_HOLIDAYS_2026: Record<string, string> = {
  "2026-01-26": "Republic Day",
  "2026-03-03": "Holi",
  "2026-03-26": "Shri Ram Navami",
  "2026-03-31": "Shri Mahavir Jayanti",
  "2026-04-03": "Good Friday",
  "2026-04-14": "Dr. Baba Saheb Ambedkar Jayanti",
  "2026-05-01": "Maharashtra Day",
  "2026-05-28": "Bakri Id",
  "2026-06-26": "Muharram",
  "2026-09-14": "Ganesh Chaturthi",
  "2026-10-02": "Mahatma Gandhi Jayanti",
  "2026-10-20": "Dussehra",
  "2026-11-10": "Diwali Balipratipada",
  "2026-11-24": "Prakash Gurpurb Sri Guru Nanak Dev",
  "2026-12-25": "Christmas",
};

const US_HOLIDAYS_2026: Record<string, string> = {
  "2026-01-01": "New Year's Day",
  "2026-01-19": "Martin Luther King, Jr. Day",
  "2026-02-16": "Washington's Birthday",
  "2026-04-03": "Good Friday",
  "2026-05-25": "Memorial Day",
  "2026-06-19": "Juneteenth National Independence Day",
  "2026-07-03": "Independence Day (Observed)",
  "2026-09-07": "Labor Day",
  "2026-11-26": "Thanksgiving Day",
  "2026-12-25": "Christmas Day",
};

function getZonedParts(date: Date, timeZone: string): {
  weekday: string;
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
  dateKey: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = new Map(parts.map((p) => [p.type, p.value]));
  const rawHour = Number(map.get("hour") || 0);
  const year = map.get("year") || "2026";
  const month = map.get("month") || "01";
  const day = map.get("day") || "01";
  return {
    weekday: map.get("weekday") || "Mon",
    year,
    month,
    day,
    hour: rawHour === 24 ? 0 : rawHour,
    minute: Number(map.get("minute") || 0),
    dateKey: `${year}-${month}-${day}`,
  };
}

export function inferMarketRegion(symbol: string, cat?: string): MarketRegion {
  const s = (symbol || "").trim().toUpperCase();
  if (s === "USD/INR" || s === "INR=X" || cat === "FX") return "FX";
  if (
    s.endsWith(".NS") ||
    s.endsWith(".BO") ||
    s === "NIFTY 50" ||
    s === "SENSEX" ||
    s === "INDIA VIX" ||
    s === "BANK NIFTY"
  ) {
    return "IN";
  }
  if (cat === "US_EQUITY" || s === "S&P 500" || s === "NASDAQ" || s === "DOW JONES") {
    return "US";
  }
  if (!s.includes(".NS") && !s.includes(".BO") && !s.includes(" ") && /^[A-Z.-]{1,6}$/.test(s)) {
    return "US";
  }
  return "IN";
}

export function getMarketSessionInfo(region: MarketRegion, now = new Date()): MarketSessionInfo {
  if (region === "IN") {
    const { weekday, hour, minute, dateKey } = getZonedParts(now, "Asia/Kolkata");
    const mins = hour * 60 + minute;
    const isWeekday = !["Sat", "Sun"].includes(weekday);
    const holidayName = IN_HOLIDAYS_2026[dateKey];
    let session: MarketSessionState = "CLOSED";
    if (isWeekday && holidayName) {
      session = "HOLIDAY";
    } else if (isWeekday) {
      if (mins >= 9 * 60 && mins < 9 * 60 + 15) session = "PRE-MARKET";
      else if (mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30) session = "OPEN";
    }
    return {
      region,
      exchangeLabel: "NSE / BSE (IST)",
      session,
      isTradingOpen: session === "OPEN",
      localTimeLabel: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} IST`,
      dateKey,
      holidayName: session === "HOLIDAY" ? holidayName : undefined,
    };
  }

  if (region === "US") {
    const { weekday, hour, minute, dateKey } = getZonedParts(now, "America/New_York");
    const mins = hour * 60 + minute;
    const isWeekday = !["Sat", "Sun"].includes(weekday);
    const holidayName = US_HOLIDAYS_2026[dateKey];
    let session: MarketSessionState = "CLOSED";
    if (isWeekday && holidayName) {
      session = "HOLIDAY";
    } else if (isWeekday) {
      if (mins >= 4 * 60 && mins < 9 * 60 + 30) session = "PRE-MARKET";
      else if (mins >= 9 * 60 + 30 && mins <= 16 * 60) session = "OPEN";
    }
    return {
      region,
      exchangeLabel: "NYSE / NASDAQ (ET)",
      session,
      isTradingOpen: session === "OPEN",
      localTimeLabel: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ET`,
      dateKey,
      holidayName: session === "HOLIDAY" ? holidayName : undefined,
    };
  }

  // Global FX (Sun 17:00 ET -> Fri 17:00 ET)
  const { weekday, hour, minute, dateKey } = getZonedParts(now, "America/New_York");
  const mins = hour * 60 + minute;
  let session: MarketSessionState = "OPEN";
  if (weekday === "Sat") session = "CLOSED";
  else if (weekday === "Sun" && mins < 17 * 60) session = "CLOSED";
  else if (weekday === "Fri" && mins >= 17 * 60) session = "CLOSED";

  return {
    region,
    exchangeLabel: "GLOBAL FX (24/5)",
    session,
    isTradingOpen: session === "OPEN",
    localTimeLabel: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ET`,
    dateKey,
  };
}

export function classifyQuoteStatus(params: {
  hasValidPrice: boolean;
  isAuthenticatedRealtimeFeed: boolean;
  region: MarketRegion;
  lastUpdatedMs: number | null;
  staleThresholdMs?: number;
  now?: Date;
}): DataFeedStatus {
  const {
    hasValidPrice,
    isAuthenticatedRealtimeFeed,
    region,
    lastUpdatedMs,
    staleThresholdMs = 60_000,
    now = new Date(),
  } = params;

  if (!hasValidPrice) return "UNAVAILABLE";

  const session = getMarketSessionInfo(region, now);
  if (!session.isTradingOpen) {
    return "LAST_TRADED";
  }

  if (lastUpdatedMs !== null && now.getTime() - lastUpdatedMs > staleThresholdMs) {
    return "STALE";
  }

  return isAuthenticatedRealtimeFeed ? "LIVE" : "DELAYED";
}

export function formatSourceStatusLabel(
  status: DataFeedStatus,
  provider?: string,
  includeBroker = false
): string {
  const p = (provider || "").toLowerCase();
  if (status === "LIVE") {
    if (includeBroker && p.includes("upstox")) return "LIVE · UPSTOX";
    if (includeBroker && p.includes("angel")) return "LIVE · ANGEL ONE";
    return "LIVE";
  }
  if (status === "DELAYED") return "DELAYED";
  if (status === "LAST_TRADED") return "LAST TRADED";
  if (status === "SIMULATED") return "SIMULATED";
  if (status === "STALE") return "STALE";
  return "UNAVAILABLE";
}
