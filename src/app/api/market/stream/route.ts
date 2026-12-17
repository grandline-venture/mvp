import { getMarketSessionInfo } from "@/lib/marketHours";
import { getBrokerFeedHealth } from "@/lib/brokerFeed";
import { fetchYahooQuote, resolveYahooSymbol, type MarketQuotePayload } from "@/lib/yahooMarket";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbolsParam = searchParams.get("symbols") || "";
  const symbols = symbolsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const lastFingerprint = new Map<string, string>();
      let lastPushAtMs = 0;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const pushSnapshot = async (forceFresh = false, emitOnlyIfChanged = false) => {
        if (closed) return;
        const quotes: Record<string, MarketQuotePayload> = {};
        let anyChanged = !emitOnlyIfChanged;

        if (symbols.length > 0) {
          const results = await Promise.allSettled(
            symbols.map((sym) => fetchYahooQuote(sym, resolveYahooSymbol(sym), { bypassCache: forceFresh }))
          );
          for (const res of results) {
            if (res.status === "fulfilled" && res.value) {
              const r = res.value;
              quotes[r.sym] = r;
              const fp = `${r.price}:${r.marketTimeMs ?? ""}:${r.dataStatus}`;
              if (lastFingerprint.get(r.sym) !== fp) {
                lastFingerprint.set(r.sym, fp);
                anyChanged = true;
              }
            }
          }
        }

        const nowMs = Date.now();
        if (!anyChanged && nowMs - lastPushAtMs < 12_000) {
          return;
        }
        lastPushAtMs = nowMs;

        sendEvent("snapshot", {
          quotes,
          feedHealth: getBrokerFeedHealth(symbols.length),
          marketSessions: {
            IN: getMarketSessionInfo("IN"),
            US: getMarketSessionInfo("US"),
            FX: getMarketSessionInfo("FX"),
          },
          provider: "Exchange Feed",
          timestamp: new Date(nowMs).toISOString(),
        });
      };

      // Initial snapshot immediately on subscribe (uses warm cache if present for sub-second TTFB)
      await pushSnapshot(false, false);

      // Refresh every 4 seconds during active exchange hours bypassing short cache so live price ticks flow smoothly
      const pollId = setInterval(async () => {
        if (closed) return;
        const inOpen = getMarketSessionInfo("IN").isTradingOpen;
        const usOpen = getMarketSessionInfo("US").isTradingOpen;
        const fxOpen = getMarketSessionInfo("FX").isTradingOpen;
        if (inOpen || usOpen || fxOpen) {
          await pushSnapshot(true, true);
        }
      }, 4_000);

      const heartbeatId = setInterval(() => {
        if (closed) return;
        sendEvent("heartbeat", {
          t: Date.now(),
          feedHealth: getBrokerFeedHealth(symbols.length),
          marketSessions: {
            IN: getMarketSessionInfo("IN"),
            US: getMarketSessionInfo("US"),
            FX: getMarketSessionInfo("FX"),
          },
        });
      }, 12_000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(pollId);
        clearInterval(heartbeatId);
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
