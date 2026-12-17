import crypto from "crypto";

export type NewsCategory =
  | "India Markets"
  | "US Markets"
  | "Corporate Announcements"
  | "Earnings"
  | "IPO"
  | "Mergers & Acquisitions"
  | "Economy and Macroeconomics"
  | "Global Markets";

export interface RealNewsArticle {
  id: string;
  title: string;
  publisher: string;
  sourceFeed: string;
  link: string;
  time: string;
  publishedAtIso: string;
  publishedAtMs: number;
  region: "INDIA" | "US" | "GLOBAL";
  category: NewsCategory;
  tag: string;
  ticker?: string;
}

export interface NewsFeedResult {
  articles: RealNewsArticle[];
  available: boolean;
  sourcesChecked: string[];
  sourcesSucceeded: string[];
  fetchedAtIso: string;
}

const SEC_CIKS: { sym: string; company: string; cik: string }[] = [
  { sym: "NVDA", company: "NVIDIA Corp", cik: "0001045810" },
  { sym: "AAPL", company: "Apple Inc", cik: "0000320193" },
  { sym: "MSFT", company: "Microsoft Corp", cik: "0000789019" },
  { sym: "TSLA", company: "Tesla Inc", cik: "0001318605" },
];

interface FeedSourceSpec {
  id: string;
  url: string;
  publisher: string;
  region: "INDIA" | "US" | "GLOBAL";
  defaultCategory: NewsCategory;
  tag: string;
}

const RSS_FEED_SOURCES: FeedSourceSpec[] = [
  {
    id: "et-markets",
    url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    publisher: "The Economic Times",
    region: "INDIA",
    defaultCategory: "India Markets",
    tag: "INDIA MARKETS",
  },
  {
    id: "et-stocks",
    url: "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms",
    publisher: "The Economic Times",
    region: "INDIA",
    defaultCategory: "India Markets",
    tag: "NSE / BSE",
  },
  {
    id: "et-ipos",
    url: "https://economictimes.indiatimes.com/markets/ipos/fpos/rssfeeds/14655708.cms",
    publisher: "The Economic Times",
    region: "INDIA",
    defaultCategory: "IPO",
    tag: "IPO / PRIMARY",
  },
  {
    id: "et-economy",
    url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms",
    publisher: "The Economic Times",
    region: "INDIA",
    defaultCategory: "Economy and Macroeconomics",
    tag: "MACRO / RBI",
  },
  {
    id: "mint-companies",
    url: "https://www.livemint.com/rss/companies",
    publisher: "Mint",
    region: "INDIA",
    defaultCategory: "Corporate Announcements",
    tag: "CORPORATES",
  },
  {
    id: "cnbc-finance",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664",
    publisher: "CNBC",
    region: "US",
    defaultCategory: "US Markets",
    tag: "US MARKETS",
  },
  {
    id: "cnbc-earnings",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839135",
    publisher: "CNBC",
    region: "US",
    defaultCategory: "Earnings",
    tag: "EARNINGS",
  },
  {
    id: "cnbc-economy",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258",
    publisher: "CNBC",
    region: "US",
    defaultCategory: "Economy and Macroeconomics",
    tag: "US MACRO / FED",
  },
  {
    id: "cnbc-world",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362",
    publisher: "CNBC",
    region: "GLOBAL",
    defaultCategory: "Global Markets",
    tag: "GLOBAL",
  },
];

let newsCache: { data: NewsFeedResult; expiresAtMs: number } | null = null;
let inflightNewsPromise: Promise<NewsFeedResult> | null = null;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/&#(\d+);/g, (_, num) => {
      const code = parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isCleanEquityNews(title: string): boolean {
  const lower = title.toLowerCase();
  const banned = [
    "bitcoin",
    "crypto",
    "ethereum",
    "solana",
    "dogecoin",
    "blockchain",
    "web3",
    "nft",
    "btc ",
    "eth ",
  ];
  return !banned.some((w) => lower.includes(w));
}

function formatRelativeAge(ms: number): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - ms) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function inferCategoryFromTitle(title: string, fallback: NewsCategory): NewsCategory {
  const t = title.toLowerCase();
  if (/\b(ipo|fpo|drhp|listing debut|initial public offering|grey market|allotment)\b/i.test(t)) {
    return "IPO";
  }
  if (/\b(acquir|acquisition|merger|buyout|stake buy|takeover|amalgamation|m&a)\b/i.test(t)) {
    return "Mergers & Acquisitions";
  }
  if (/\b(q1|q2|q3|q4|earnings|net profit|revenue|ebitda|eps|quarterly result|guidance|results)\b/i.test(t)) {
    return "Earnings";
  }
  if (/\b(fed|fomc|rbi|inflation|cpi|gdp|treasury|repo rate|payroll|tariff|central bank)\b/i.test(t)) {
    return "Economy and Macroeconomics";
  }
  if (/\b(sec form|8-k|10-q|10-k|board meeting|dividend|split|buyback|filing|exchange announcement)\b/i.test(t)) {
    return "Corporate Announcements";
  }
  return fallback;
}

const KNOWN_TICKERS: { sym: string; match: RegExp }[] = [
  { sym: "RELIANCE.NS", match: /\b(reliance|ril)\b/i },
  { sym: "HDFCBANK.NS", match: /\bhdfc bank\b/i },
  { sym: "TCS.NS", match: /\btcs|tata consultancy\b/i },
  { sym: "INFY.NS", match: /\binfosys\b/i },
  { sym: "HAL.NS", match: /\bhindustan aeronautics|\bhal\b/i },
  { sym: "BEL.NS", match: /\bbharat electronics|\bbel\b/i },
  { sym: "SBIN.NS", match: /\bsbi|state bank of india\b/i },
  { sym: "ICICIBANK.NS", match: /\bicici bank\b/i },
  { sym: "NVDA", match: /\bnvidia|nvda\b/i },
  { sym: "AAPL", match: /\bapple|aapl\b/i },
  { sym: "MSFT", match: /\bmicrosoft|msft\b/i },
  { sym: "TSLA", match: /\btesla|tsla\b/i },
];

function extractTicker(title: string): string | undefined {
  for (const k of KNOWN_TICKERS) {
    if (k.match.test(title)) return k.sym;
  }
  return undefined;
}

function parseRssItems(xml: string, spec: FeedSourceSpec): RealNewsArticle[] {
  const articles: RealNewsArticle[] = [];
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const match of itemMatches) {
    const block = match[1];
    const titleRaw = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
    const linkRaw = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i)?.[1] || "";
    const pubRaw = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] || "";
    const sourceRaw = block.match(/<source\b[^>]*>([\s\S]*?)<\/source>/i)?.[1] || "";

    const title = decodeHtmlEntities(titleRaw);
    const link = decodeHtmlEntities(linkRaw);
    if (!title || !link || !/^https?:\/\//i.test(link) || !isCleanEquityNews(title)) {
      continue;
    }

    const parsedDateMs = pubRaw ? Date.parse(decodeHtmlEntities(pubRaw)) : NaN;
    const publishedAtMs = Number.isFinite(parsedDateMs) ? parsedDateMs : Date.now();
    const category = inferCategoryFromTitle(title, spec.defaultCategory);
    const ticker = extractTicker(title);

    articles.push({
      id: `${spec.id}-${crypto.createHash("sha1").update(link).digest("hex").slice(0, 14)}`,
      title,
      publisher: decodeHtmlEntities(sourceRaw) || spec.publisher,
      sourceFeed: spec.id,
      link,
      time: formatRelativeAge(publishedAtMs),
      publishedAtIso: new Date(publishedAtMs).toISOString(),
      publishedAtMs,
      region: spec.region,
      category,
      tag: spec.tag,
      ticker,
    });
    if (articles.length >= 8) break;
  }
  return articles;
}

async function fetchSecFilingsAsNews(): Promise<RealNewsArticle[]> {
  const out: RealNewsArticle[] = [];
  const results = await Promise.allSettled(
    SEC_CIKS.map(async (item) => {
      const res = await fetch(`https://data.sec.gov/submissions/CIK${item.cik}.json`, {
        headers: {
          "User-Agent": "GrandlineCapital MarketResearch/1.0 (local-dev@grandline.local)",
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return [];
      const data = await res.json();
      const recent = data?.filings?.recent;
      if (!recent || !Array.isArray(recent.form)) return [];
      const found: RealNewsArticle[] = [];
      for (let i = 0; i < Math.min(recent.form.length, 25); i++) {
        const form = String(recent.form[i] || "");
        if (!["8-K", "10-Q", "10-K"].includes(form)) continue;
        const filingDate = String(recent.filingDate?.[i] || "");
        const acc = String(recent.accessionNumber?.[i] || "");
        const primaryDoc = String(recent.primaryDocument?.[i] || "");
        const desc = String(recent.primaryDocDescription?.[i] || `Form ${form} filing`);
        if (!acc || !primaryDoc) continue;
        const cikNum = String(Number(item.cik));
        const accClean = acc.replace(/-/g, "");
        const url = `https://www.sec.gov/Archives/edgar/data/${cikNum}/${accClean}/${primaryDoc}`;
        const ms = filingDate ? Date.parse(`${filingDate}T16:00:00Z`) : Date.now();
        const publishedAtMs = Number.isFinite(ms) ? ms : Date.now();
        found.push({
          id: `sec-${item.sym}-${acc}`,
          title: `${item.company} (${item.sym}) filed SEC Form ${form}: ${desc}`,
          publisher: "SEC EDGAR",
          sourceFeed: "sec-edgar",
          link: url,
          time: filingDate || formatRelativeAge(publishedAtMs),
          publishedAtIso: new Date(publishedAtMs).toISOString(),
          publishedAtMs,
          region: "US",
          category: "Corporate Announcements",
          tag: `SEC ${form}`,
          ticker: item.sym,
        });
        if (found.length >= 2) break;
      }
      return found;
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled") {
      out.push(...r.value);
    }
  }
  return out;
}

async function fetchFinnhubNewsIfConfigured(): Promise<RealNewsArticle[]> {
  const key = (process.env.FINNHUB_API_KEY || "").trim();
  if (!key) return [];
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/news?category=general&token=${encodeURIComponent(key)}`,
      { cache: "no-store", signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    const out: RealNewsArticle[] = [];
    for (const row of data.slice(0, 12)) {
      if (!row?.headline || !row?.url || !isCleanEquityNews(row.headline)) continue;
      const ms = typeof row.datetime === "number" ? row.datetime * 1000 : Date.now();
      out.push({
        id: `finnhub-${row.id || out.length}`,
        title: String(row.headline).trim(),
        publisher: String(row.source || "Finnhub Wire").trim(),
        sourceFeed: "finnhub",
        link: String(row.url),
        time: formatRelativeAge(ms),
        publishedAtIso: new Date(ms).toISOString(),
        publishedAtMs: ms,
        region: "US",
        category: inferCategoryFromTitle(String(row.headline), "US Markets"),
        tag: String(row.category || "MARKET").toUpperCase(),
        ticker: row.related ? String(row.related).split(",")[0] : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function fetchRealFinancialNews(forceRefresh = false): Promise<NewsFeedResult> {
  const now = Date.now();
  if (!forceRefresh && newsCache && newsCache.expiresAtMs > now) {
    return newsCache.data;
  }
  if (!forceRefresh && inflightNewsPromise) {
    return inflightNewsPromise;
  }

  const task = (async (): Promise<NewsFeedResult> => {
    const sourcesChecked: string[] = [
      ...RSS_FEED_SOURCES.map((s) => s.id),
      "sec-edgar",
    ];
    if ((process.env.FINNHUB_API_KEY || "").trim()) {
      sourcesChecked.push("finnhub");
    }
    const sourcesSucceeded = new Set<string>();
    const rawArticles: RealNewsArticle[] = [];

    const rssResults = await Promise.allSettled(
      RSS_FEED_SOURCES.map(async (spec) => {
        const res = await fetch(spec.url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; GrandlineResearch/1.0)" },
          cache: "no-store",
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return { id: spec.id, items: [] as RealNewsArticle[] };
        const xml = await res.text();
        return { id: spec.id, items: parseRssItems(xml, spec) };
      })
    );

    for (const r of rssResults) {
      if (r.status === "fulfilled" && r.value.items.length > 0) {
        sourcesSucceeded.add(r.value.id);
        rawArticles.push(...r.value.items);
      }
    }

    const [secArticles, finnhubArticles] = await Promise.all([
      fetchSecFilingsAsNews(),
      fetchFinnhubNewsIfConfigured(),
    ]);

    if (secArticles.length > 0) {
      sourcesSucceeded.add("sec-edgar");
      rawArticles.push(...secArticles);
    }
    if (finnhubArticles.length > 0) {
      sourcesSucceeded.add("finnhub");
      rawArticles.push(...finnhubArticles);
    }

    // Deduplicate strictly by canonical link and normalized headline
    const seenLinks = new Set<string>();
    const seenTitles = new Set<string>();
    const deduped: RealNewsArticle[] = [];

    for (const item of rawArticles.sort((a, b) => b.publishedAtMs - a.publishedAtMs)) {
      const linkKey = item.link.split("?")[0].trim().toLowerCase();
      const titleKey = item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 72);
      if (seenLinks.has(linkKey) || seenTitles.has(titleKey)) continue;
      seenLinks.add(linkKey);
      seenTitles.add(titleKey);
      deduped.push(item);
    }

    // Interleave India, US, Global & SEC announcements cleanly while keeping recency
    const result: NewsFeedResult = {
      articles: deduped.slice(0, 48),
      available: deduped.length > 0,
      sourcesChecked,
      sourcesSucceeded: Array.from(sourcesSucceeded),
      fetchedAtIso: new Date().toISOString(),
    };

    newsCache = {
      data: result,
      expiresAtMs: Date.now() + (result.available ? 180_000 : 20_000),
    };
    return result;
  })().finally(() => {
    inflightNewsPromise = null;
  });

  inflightNewsPromise = task;
  return task;
}
