"use client";
import React, { useMemo } from "react";
import {
  C,
  FONT_BODY,
  FONT_MONO,
  Tag,
  ExecuteOrderPayload,
  SharedQuoteEntry,
} from "./terminalData";

const UNDERLYING_SPOT_SYMBOLS = [
  "NIFTY 50",
  "SENSEX",
  "RELIANCE.NS",
  "HDFCBANK.NS",
  "HAL.NS",
  "BEL.NS",
  "SBIN.NS",
  "TCS.NS",
  "INFY.NS",
];

export function NormalFOTradingPage({
  prices,
  onOpenStockInTerminal,
}: {
  prices: SharedQuoteEntry[];
  onOpenStockInTerminal?: (sym: string, name: string, cat: string) => void;
  onExecuteOrder?: (order: ExecuteOrderPayload) => void;
}) {
  const spotRows = useMemo(() => {
    return UNDERLYING_SPOT_SYMBOLS.map((sym) => {
      const q = prices.find((p) => p.sym === sym);
      return {
        sym,
        name: q?.name || sym,
        cat: q?.cat || "EQUITY",
        price: typeof q?.price === "number" && Number.isFinite(q.price) ? q.price : null,
        change: typeof q?.change === "number" && Number.isFinite(q.change) ? q.change : null,
        pct: typeof q?.pct === "number" && Number.isFinite(q.pct) ? q.pct : null,
        status: q?.dataStatus || "UNAVAILABLE",
      };
    });
  }, [prices]);

  return (
    <div style={{ padding: "20px 3% 50px", background: C.bg, minHeight: "85vh", color: C.text, fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <Tag color={C.amber}>DERIVATIVES DESK · SPOT + BROKER F&amp;O GATE</Tag>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: C.white, margin: "8px 0 4px" }}>
            Futures &amp; Options Underlying Spot Monitor
          </h1>
          <p style={{ margin: 0, fontSize: 12.5, color: C.textSub }}>
            Live underlying spot prices from the shared market feed. Live NSE Option Chain, strike OI, IV, and futures basis remain UNAVAILABLE until broker derivatives credentials are configured.
          </p>
        </div>
      </div>

      {/* Real Underlying Spot Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginBottom: 20 }}>
        {spotRows.map((row) => {
          const isUp = (row.pct ?? 0) >= 0;
          return (
            <button
              key={row.sym}
              type="button"
              onClick={() => onOpenStockInTerminal && onOpenStockInTerminal(row.sym, row.name, row.cat)}
              style={{
                textAlign: "left",
                background: C.bgCard,
                border: `1px solid ${C.border}`,
                borderRadius: 8,
                padding: "14px 16px",
                cursor: "pointer",
                fontFamily: FONT_MONO,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <strong style={{ fontSize: 13, color: C.white }}>{row.sym}</strong>
                <span style={{ fontSize: 9, color: row.status === "LIVE" ? C.green : row.status === "UNAVAILABLE" ? C.red : C.amber }}>
                  {row.status === "LAST_TRADED" ? "LAST TRADED" : row.status}
                </span>
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: C.white }}>
                {row.price !== null ? `₹${row.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "N/A"}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: row.pct === null ? C.textMuted : isUp ? C.green : C.red, marginTop: 4 }}>
                {row.change !== null && row.pct !== null
                  ? `${isUp ? "+" : ""}${row.change.toFixed(2)} (${isUp ? "+" : ""}${row.pct.toFixed(2)}%)`
                  : "UNAVAILABLE"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Honest Derivatives Data Unavailable Card */}
      <div
        style={{
          background: C.bgCard,
          border: `1px solid rgba(245, 158, 11, 0.35)`,
          borderRadius: 10,
          padding: "24px",
          fontFamily: FONT_MONO,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 800, color: C.amber, marginBottom: 8 }}>
          NSE F&amp;O OPTION CHAIN, OI &amp; FUTURES BASIS UNAVAILABLE
        </div>
        <p style={{ margin: "0 0 12px", fontFamily: FONT_BODY, fontSize: 13.5, color: C.textSub, lineHeight: 1.6 }}>
          Real strike-by-strike Open Interest, Implied Volatility, Put-Call Ratio, and Futures Rollover require an authenticated exchange-authorized broker derivatives feed. Static/fabricated contracts and synthetic strikes have been removed so non-exchange numbers are never displayed.
        </p>
        <div style={{ fontSize: 11, color: C.textMuted }}>
          Required credentials: ANGEL_ONE_API_KEY + ANGEL_ONE_CLIENT_CODE + ANGEL_ONE_MPIN + ANGEL_ONE_TOTP_KEY (or UPSTOX_ACCESS_TOKEN) in .env.local.
        </div>
      </div>
    </div>
  );
}
