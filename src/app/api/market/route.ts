import { NextResponse } from "next/server";
import { getMarketSessionInfo } from "@/lib/marketHours";
import { getBrokerFeedHealth } from "@/lib/brokerFeed";
import { fetchRealFinancialNews } from "@/lib/newsFeed";
import {
  fetchYahooChart,
  fetchYahooQuote,
  resolveYahooSymbol,
  type MarketQuotePayload,
} from "@/lib/yahooMarket";

export const dynamic = "force-dynamic";

// Require GEMINI_API_KEY via environment variable (.env.local)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

function buildUnavailableAiReply(marketSnapshot: string, isPremium: boolean): string {
  const scope = isPremium ? "Grandline AI Pro" : "Grandline AI";
  return `${scope}: Real-time AI commentary is currently unavailable (API response unavailable). Current tracked snapshot: ${marketSnapshot || "N/A"}.`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const symbolQuery = searchParams.get("symbol");
    const rangeQuery = searchParams.get("range") || "1d";
    const intervalQuery = searchParams.get("interval") || undefined;
    const batchSymbols = searchParams.get("symbols");
    const newsQuery = searchParams.get("news");

    if (newsQuery === "true") {
      const feed = await fetchRealFinancialNews(searchParams.get("refresh") === "true");
      return NextResponse.json({
        success: true,
        available: feed.available,
        news: feed.articles,
        sourcesChecked: feed.sourcesChecked,
        sourcesSucceeded: feed.sourcesSucceeded,
        timestamp: feed.fetchedAtIso,
      });
    }

    if (symbolQuery) {
      const yahooSym = resolveYahooSymbol(symbolQuery);
      const chartResult = await fetchYahooChart(symbolQuery, yahooSym, rangeQuery, intervalQuery);

      if (!chartResult) {
        return NextResponse.json({
          success: false,
          isHistorical: false,
          symbol: symbolQuery,
          range: rangeQuery,
          dataStatus: "UNAVAILABLE",
          source: "Exchange Feed",
          error: `Historical market data unavailable for ${symbolQuery} (${rangeQuery}).`,
          points: [],
        });
      }

      return NextResponse.json({
        success: true,
        isHistorical: true,
        symbol: symbolQuery,
        instrument: chartResult.instrument,
        range: chartResult.rangeUsed,
        dataStatus: chartResult.dataStatus,
        source: "Exchange Feed",
        exchange: chartResult.exchange,
        currency: chartResult.currency,
        price: chartResult.price,
        previousClose: chartResult.previousClose,
        marketTimeMs: chartResult.marketTimeMs,
        fetchedAtMs: chartResult.fetchedAtMs,
        intervalUsed: chartResult.intervalUsed,
        points: chartResult.points,
      });
    }

    const targetSymbols = batchSymbols
      ? batchSymbols.split(",").filter(Boolean)
      : ["NIFTY 50", "SENSEX", "RELIANCE.NS", "HDFCBANK.NS", "TCS.NS", "HAL.NS", "AAPL", "NVDA", "MSFT"];

    const quotes: Record<string, MarketQuotePayload> = {};

    const results = await Promise.allSettled(
      targetSymbols.map((sym) => fetchYahooQuote(sym, resolveYahooSymbol(sym)))
    );

    for (const res of results) {
      if (res.status === "fulfilled" && res.value) {
        quotes[res.value.sym] = res.value;
      }
    }

    const feedHealth = getBrokerFeedHealth(targetSymbols.length);
    const marketSessions = {
      IN: getMarketSessionInfo("IN"),
      US: getMarketSessionInfo("US"),
      FX: getMarketSessionInfo("FX"),
    };

    return NextResponse.json({
      success: true,
      quotes,
      feedHealth,
      marketSessions,
      provider: "Exchange Feed",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch market data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { messages, prices, tier } = await req.json();
    const apiKey = (process.env.GEMINI_API_KEY || GEMINI_API_KEY || "").trim();
    const isPremium = tier === "premium";

    const marketSnapshot = Array.isArray(prices)
      ? prices.map((p: { sym: string; price?: number; pct?: number }) => `${p.sym}: ${p.price ?? "N/A"} (${(p.pct ?? 0) >= 0 ? "+" : ""}${p.pct ?? 0}%)`).join(", ")
      : "Market feed active.";

    const systemInstruction = isPremium
      ? `You are Grandline AI Pro, an institutional quantitative equity and derivatives research engine.
Never mention Google, Gemini, or third-party AI brands. Identify strictly as Grandline AI Pro.
Do not discuss cryptocurrency or digital tokens under any circumstances. Do not use any emojis.
Market prices: ${marketSnapshot}.
Deliver precise, structured quantitative analysis covering:
1. Order Block zones (Z), Break of Structure (BOS), R1/R2 liquidity pools, and Market Depth imbalance
2. Institutional order flow, options Greeks, and hedging perspective
3. Quantitative position sizing, stop-loss invalidation, and risk-to-reward parameters.`
      : `You are Grandline AI, an institutional-grade investment advisor for equity and mutual fund investors.
Never mention Google, Gemini, or third-party AI brands. Identify strictly as Grandline AI.
Do not discuss cryptocurrency under any circumstances. Do not use any emojis.
Market prices: ${marketSnapshot}.
Answer questions directly with clear, professional market commentary in 2 to 4 concise sentences.`;

    const contents = (messages || []).map((m: { role: string; text: string }) => ({
      role: m.role === "ai" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash"];

    if (apiKey && apiKey !== "PASTE_YOUR_KEY_HERE") {
      for (const modelName of modelsToTry) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
              },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents,
                generationConfig: {
                  temperature: isPremium ? 0.45 : 0.65,
                  maxOutputTokens: isPremium ? 1200 : 600,
                },
              }),
            }
          );

          if (response.ok) {
            const data = await response.json();
            const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (rawReply) {
              const cleanReply = rawReply.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "");
              return NextResponse.json({ reply: cleanReply.trim() });
            }
          }
        } catch {
          // Continue to next model or deterministic fallback
        }
      }
    }

    return NextResponse.json({
      reply: buildUnavailableAiReply(marketSnapshot, isPremium),
    });
  } catch {
    return NextResponse.json({
      reply: buildUnavailableAiReply("", true),
    });
  }
}
