"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  C,
  FONT_BODY,
  FONT_MONO,
  ProWorkspace,
  OrderRecord,
  NewsItem,
  ExecuteOrderPayload,
  TradeJournalEntry,
  Tag,
  GlobalSearch,
  InteractiveStockChart,
} from "./terminalData";
import { MoneyFlowSankeyGraph } from "./MoneyFlowView";

// ─────────────────────────────────────────────────────────────────────────────
// INSTITUTIONAL SVG ICONS (STRICTLY ZERO EMOJIS)
// ─────────────────────────────────────────────────────────────────────────────
function SearchIcon({ size = 12, color = "#94A3B8" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function CloseIcon({ size = 12, color = "#94A3B8" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PinIcon({ size = 12, color = "#60A5FA" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3l1 7-3 3v6l-2 2-2-2v-6l-3-3 1-7z" />
      <line x1="12" y1="19" x2="12" y2="23" />
    </svg>
  );
}

function CrosshairIcon({ size = 12, color = "#10B981" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="22" y1="12" x2="18" y2="12" />
      <line x1="6" y1="12" x2="2" y2="12" />
      <line x1="12" y1="6" x2="12" y2="2" />
      <line x1="12" y1="22" x2="12" y2="18" />
    </svg>
  );
}

function ShieldIcon({ size = 12, color = "#60A5FA" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function TrashIcon({ size = 12, color = "#EF4444" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

function CheckIcon({ size = 12, color = "#10B981" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ArrowUpIcon({ size = 10, color = "#10B981" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  );
}

function ArrowDownIcon({ size = 10, color = "#EF4444" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DATASETS: 8 NSE SECTORS, 30 F&O STOCKS, INTRADAY RADAR PRINTS
// ─────────────────────────────────────────────────────────────────────────────
interface SectorItem {
  id: string;
  name: string;
  flowCr: number;
  changePct: number;
  breadth: string;
  constituents: {
    sym: string;
    name: string;
    price: number;
    changePct: number;
    oiType: "LONG BUILD-UP" | "SHORT BUILD-UP" | "SHORT COVERING" | "LONG UNWINDING";
    deliveryPct: number;
  }[];
}

const NSE_SECTORS_DATA: SectorItem[] = [
  {
    id: "BANKING",
    name: "NIFTY BANK",
    flowCr: 1482.4,
    changePct: 1.84,
    breadth: "10 / 12",
    constituents: [
      { sym: "HDFCBANK.NS", name: "HDFC Bank Ltd", price: 1646.25, changePct: 1.94, oiType: "LONG BUILD-UP", deliveryPct: 72.4 },
      { sym: "ICICIBANK.NS", name: "ICICI Bank Ltd", price: 1264.8, changePct: 2.12, oiType: "LONG BUILD-UP", deliveryPct: 68.1 },
      { sym: "SBIN.NS", name: "State Bank of India", price: 832.1, changePct: 2.18, oiType: "LONG BUILD-UP", deliveryPct: 58.6 },
      { sym: "KOTAKBANK.NS", name: "Kotak Mahindra Bank", price: 1782.5, changePct: 1.25, oiType: "SHORT COVERING", deliveryPct: 62.3 },
      { sym: "AXISBANK.NS", name: "Axis Bank Ltd", price: 1198.4, changePct: 1.05, oiType: "SHORT COVERING", deliveryPct: 54.8 },
      { sym: "INDUSINDBK.NS", name: "IndusInd Bank", price: 1024.6, changePct: -1.92, oiType: "SHORT BUILD-UP", deliveryPct: 46.2 },
      { sym: "BANDHANBNK.NS", name: "Bandhan Bank", price: 168.3, changePct: -2.64, oiType: "SHORT BUILD-UP", deliveryPct: 38.9 },
    ],
  },
  {
    id: "NBFC",
    name: "FINANCIAL SERVICES",
    flowCr: 920.8,
    changePct: 1.42,
    breadth: "7 / 9",
    constituents: [
      { sym: "BAJFINANCE.NS", name: "Bajaj Finance Ltd", price: 6890.0, changePct: 1.82, oiType: "LONG BUILD-UP", deliveryPct: 64.2 },
      { sym: "BAJAJFINSV.NS", name: "Bajaj Finserv Ltd", price: 1740.5, changePct: 1.45, oiType: "LONG BUILD-UP", deliveryPct: 59.8 },
      { sym: "CHOLAFIN.NS", name: "Cholamandalam Inv", price: 1412.0, changePct: 2.35, oiType: "LONG BUILD-UP", deliveryPct: 61.2 },
      { sym: "PFC.NS", name: "Power Finance Corp", price: 486.2, changePct: 1.32, oiType: "LONG BUILD-UP", deliveryPct: 52.4 },
      { sym: "SHRIRAMFIN.NS", name: "Shriram Finance", price: 3120.4, changePct: -0.42, oiType: "LONG UNWINDING", deliveryPct: 48.7 },
    ],
  },
  {
    id: "DEFENCE_PSU",
    name: "DEFENCE & PSU",
    flowCr: 1154.6,
    changePct: 2.38,
    breadth: "8 / 8",
    constituents: [
      { sym: "HAL.NS", name: "Hindustan Aeronautics", price: 4300.0, changePct: 3.84, oiType: "LONG BUILD-UP", deliveryPct: 76.8 },
      { sym: "BEL.NS", name: "Bharat Electronics", price: 292.4, changePct: 3.22, oiType: "LONG BUILD-UP", deliveryPct: 69.4 },
      { sym: "BDL.NS", name: "Bharat Dynamics Ltd", price: 1140.2, changePct: 3.45, oiType: "LONG BUILD-UP", deliveryPct: 62.1 },
      { sym: "MAZDOCK.NS", name: "Mazagon Dock Ship", price: 4180.0, changePct: 2.92, oiType: "LONG BUILD-UP", deliveryPct: 58.9 },
      { sym: "COALINDIA.NS", name: "Coal India Ltd", price: 462.8, changePct: 1.62, oiType: "LONG BUILD-UP", deliveryPct: 64.5 },
      { sym: "NTPC.NS", name: "NTPC Ltd", price: 378.4, changePct: 1.44, oiType: "LONG BUILD-UP", deliveryPct: 61.2 },
    ],
  },
  {
    id: "AUTO",
    name: "NIFTY AUTO",
    flowCr: 640.2,
    changePct: 0.95,
    breadth: "9 / 15",
    constituents: [
      { sym: "M&M.NS", name: "Mahindra & Mahindra", price: 2840.0, changePct: 2.45, oiType: "LONG BUILD-UP", deliveryPct: 66.8 },
      { sym: "TATAMOTORS.NS", name: "Tata Motors Ltd", price: 812.5, changePct: 1.15, oiType: "LONG BUILD-UP", deliveryPct: 58.2 },
      { sym: "BHARATFORG.NS", name: "Bharat Forge Ltd", price: 1420.0, changePct: 1.34, oiType: "SHORT COVERING", deliveryPct: 53.4 },
      { sym: "MARUTI.NS", name: "Maruti Suzuki Ltd", price: 11320.0, changePct: -1.72, oiType: "SHORT BUILD-UP", deliveryPct: 47.9 },
      { sym: "BAJAJ-AUTO.NS", name: "Bajaj Auto Ltd", price: 9140.0, changePct: -1.35, oiType: "SHORT BUILD-UP", deliveryPct: 44.2 },
    ],
  },
  {
    id: "CAPITAL_MKTS",
    name: "CAPITAL MARKETS",
    flowCr: 512.8,
    changePct: 1.12,
    breadth: "5 / 6",
    constituents: [
      { sym: "BSE.NS", name: "BSE Limited", price: 4680.0, changePct: 3.12, oiType: "LONG BUILD-UP", deliveryPct: 61.8 },
      { sym: "MCX.NS", name: "Multi Commodity Exch", price: 5410.0, changePct: 2.44, oiType: "LONG BUILD-UP", deliveryPct: 58.4 },
      { sym: "CDSL.NS", name: "Central Depository", price: 1540.2, changePct: 1.85, oiType: "LONG BUILD-UP", deliveryPct: 64.9 },
      { sym: "ANGELONE.NS", name: "Angel One Ltd", price: 2740.0, changePct: -0.84, oiType: "LONG UNWINDING", deliveryPct: 42.1 },
    ],
  },
  {
    id: "IT_SERVICES",
    name: "NIFTY IT",
    flowCr: -420.5,
    changePct: -0.48,
    breadth: "2 / 10",
    constituents: [
      { sym: "TCS.NS", name: "Tata Consultancy", price: 3816.2, changePct: -1.62, oiType: "SHORT BUILD-UP", deliveryPct: 66.4 },
      { sym: "INFY.NS", name: "Infosys Ltd", price: 1551.6, changePct: -2.14, oiType: "SHORT BUILD-UP", deliveryPct: 71.2 },
      { sym: "TECHM.NS", name: "Tech Mahindra Ltd", price: 1412.0, changePct: -2.82, oiType: "SHORT BUILD-UP", deliveryPct: 52.4 },
      { sym: "WIPRO.NS", name: "Wipro Ltd", price: 492.4, changePct: -1.95, oiType: "SHORT BUILD-UP", deliveryPct: 56.1 },
      { sym: "LTIM.NS", name: "LTIMindtree Ltd", price: 5620.0, changePct: -2.25, oiType: "SHORT BUILD-UP", deliveryPct: 48.9 },
      { sym: "HCLTECH.NS", name: "HCL Technologies", price: 1680.0, changePct: 0.22, oiType: "SHORT COVERING", deliveryPct: 59.8 },
    ],
  },
  {
    id: "CONSUMER",
    name: "NIFTY FMCG",
    flowCr: -185.2,
    changePct: -0.22,
    breadth: "4 / 15",
    constituents: [
      { sym: "ITC.NS", name: "ITC Ltd", price: 482.5, changePct: 0.45, oiType: "SHORT COVERING", deliveryPct: 64.8 },
      { sym: "HINDUNILVR.NS", name: "Hindustan Unilever", price: 2420.0, changePct: -1.42, oiType: "SHORT BUILD-UP", deliveryPct: 68.2 },
      { sym: "NESTLEIND.NS", name: "Nestle India Ltd", price: 2280.0, changePct: -1.55, oiType: "SHORT BUILD-UP", deliveryPct: 62.4 },
      { sym: "TATACONSUM.NS", name: "Tata Consumer Prod", price: 1042.0, changePct: -2.42, oiType: "SHORT BUILD-UP", deliveryPct: 54.8 },
      { sym: "DABUR.NS", name: "Dabur India Ltd", price: 528.0, changePct: -1.82, oiType: "SHORT BUILD-UP", deliveryPct: 58.1 },
    ],
  },
  {
    id: "PHARMA",
    name: "NIFTY PHARMA",
    flowCr: 310.4,
    changePct: 0.64,
    breadth: "11 / 15",
    constituents: [
      { sym: "SUNPHARMA.NS", name: "Sun Pharma Ind", price: 1782.0, changePct: 1.24, oiType: "LONG BUILD-UP", deliveryPct: 62.1 },
      { sym: "CIPLA.NS", name: "Cipla Ltd", price: 1540.0, changePct: 0.88, oiType: "LONG BUILD-UP", deliveryPct: 58.4 },
      { sym: "DRREDDY.NS", name: "Dr Reddy Labs", price: 6380.0, changePct: 0.45, oiType: "SHORT COVERING", deliveryPct: 54.2 },
      { sym: "DIVISLAB.NS", name: "Divis Laboratories", price: 4890.0, changePct: -0.65, oiType: "LONG UNWINDING", deliveryPct: 49.8 },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 30 INSTITUTIONAL F&O EQUITIES UNIVERSE (15 LONG BUILD-UP + 15 SHORT BUILD-UP)
// ─────────────────────────────────────────────────────────────────────────────
export interface FOStockXRay {
  sym: string;
  name: string;
  bias: "BULL" | "BEAR";
  type: "LONG BUILD-UP" | "SHORT BUILD-UP";
  score: number;
  price: number;
  change: number;
  changePct: number;
  oiChgPct: number;
  vol: string;
  vwap: number;
  atr: number;
  conviction: string;
  basis: string;
  rr: string;
  z1: number;
  z2: number;
  r1: number;
  r2: number;
  rank?: number;
  candles: { o: number; h: number; l: number; c: number }[];
}

function generateCandles(base: number, isBull: boolean): { o: number; h: number; l: number; c: number }[] {
  const arr: { o: number; h: number; l: number; c: number }[] = [];
  let curr = base * (isBull ? 0.94 : 1.06);
  const step = (base * 0.08) / 20;
  for (let i = 0; i < 20; i++) {
    const trend = isBull ? 1 : -1;
    const noise = ((Math.sin(i * 1.7) * 43) % 1) * step * 0.6;
    const o = curr;
    const c = +(o + trend * (step * 0.7) + noise).toFixed(2);
    const h = +(Math.max(o, c) + Math.abs(noise * 0.8) + step * 0.2).toFixed(2);
    const l = +(Math.min(o, c) - Math.abs(noise * 0.8) - step * 0.2).toFixed(2);
    arr.push({ o, h, l, c });
    curr = c;
  }
  return arr;
}

export const FO_30_STOCKS: FOStockXRay[] = [
  // 15 LONG BUILD-UP (BULLISH)
  {
    sym: "HAL.NS",
    name: "Hindustan Aeronautics",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 94,
    price: 4300.0,
    change: 158.8,
    changePct: 3.84,
    oiChgPct: 14.2,
    vol: "4.82M",
    vwap: 4284.1,
    atr: 84.5,
    conviction: "94%",
    basis: "+0.48%",
    rr: "1:3.4",
    z1: 4210.0,
    z2: 4480.0,
    r1: 4380.0,
    r2: 4460.0,
    rank: 1,
    candles: generateCandles(4300.0, true),
  },
  {
    sym: "BEL.NS",
    name: "Bharat Electronics",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 91,
    price: 292.4,
    change: 9.1,
    changePct: 3.22,
    oiChgPct: 11.8,
    vol: "8.94M",
    vwap: 290.8,
    atr: 6.2,
    conviction: "91%",
    basis: "+0.42%",
    rr: "1:3.1",
    z1: 284.0,
    z2: 308.0,
    r1: 298.0,
    r2: 305.0,
    rank: 2,
    candles: generateCandles(292.4, true),
  },
  {
    sym: "HDFCBANK.NS",
    name: "HDFC Bank Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 88,
    price: 1646.25,
    change: 31.3,
    changePct: 1.94,
    oiChgPct: 9.4,
    vol: "14.2M",
    vwap: 1641.0,
    atr: 24.5,
    conviction: "88%",
    basis: "+0.38%",
    rr: "1:2.8",
    z1: 1625.0,
    z2: 1690.0,
    r1: 1665.0,
    r2: 1685.0,
    rank: 3,
    candles: generateCandles(1646.25, true),
  },
  {
    sym: "SBIN.NS",
    name: "State Bank of India",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 85,
    price: 832.1,
    change: 17.8,
    changePct: 2.18,
    oiChgPct: 8.7,
    vol: "11.5M",
    vwap: 828.4,
    atr: 14.2,
    conviction: "85%",
    basis: "+0.35%",
    rr: "1:2.6",
    z1: 818.0,
    z2: 855.0,
    r1: 842.0,
    r2: 852.0,
    candles: generateCandles(832.1, true),
  },
  {
    sym: "BHARTIARTL.NS",
    name: "Bharti Airtel Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 83,
    price: 1542.0,
    change: 25.8,
    changePct: 1.7,
    oiChgPct: 7.9,
    vol: "5.21M",
    vwap: 1536.0,
    atr: 22.0,
    conviction: "83%",
    basis: "+0.31%",
    rr: "1:2.5",
    z1: 1515.0,
    z2: 1585.0,
    r1: 1560.0,
    r2: 1580.0,
    candles: generateCandles(1542.0, true),
  },
  {
    sym: "LT.NS",
    name: "Larsen & Toubro",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 81,
    price: 3640.0,
    change: 64.2,
    changePct: 1.8,
    oiChgPct: 7.2,
    vol: "3.12M",
    vwap: 3625.0,
    atr: 54.0,
    conviction: "81%",
    basis: "+0.29%",
    rr: "1:2.4",
    z1: 3580.0,
    z2: 3740.0,
    r1: 3680.0,
    r2: 3720.0,
    candles: generateCandles(3640.0, true),
  },
  {
    sym: "TITAN.NS",
    name: "Titan Company Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 78,
    price: 3420.0,
    change: 50.6,
    changePct: 1.5,
    oiChgPct: 6.4,
    vol: "2.41M",
    vwap: 3408.0,
    atr: 48.0,
    conviction: "78%",
    basis: "+0.25%",
    rr: "1:2.3",
    z1: 3370.0,
    z2: 3510.0,
    r1: 3460.0,
    r2: 3495.0,
    candles: generateCandles(3420.0, true),
  },
  {
    sym: "TRENT.NS",
    name: "Trent Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 76,
    price: 6450.0,
    change: 151.2,
    changePct: 2.4,
    oiChgPct: 8.1,
    vol: "1.92M",
    vwap: 6410.0,
    atr: 120.0,
    conviction: "76%",
    basis: "+0.45%",
    rr: "1:2.9",
    z1: 6320.0,
    z2: 6650.0,
    r1: 6520.0,
    r2: 6620.0,
    candles: generateCandles(6450.0, true),
  },
  {
    sym: "COALINDIA.NS",
    name: "Coal India Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 74,
    price: 462.8,
    change: 7.4,
    changePct: 1.62,
    oiChgPct: 5.9,
    vol: "9.12M",
    vwap: 460.2,
    atr: 8.4,
    conviction: "74%",
    basis: "+0.22%",
    rr: "1:2.2",
    z1: 454.0,
    z2: 478.0,
    r1: 468.0,
    r2: 475.0,
    candles: generateCandles(462.8, true),
  },
  {
    sym: "NTPC.NS",
    name: "NTPC Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 72,
    price: 378.4,
    change: 5.4,
    changePct: 1.44,
    oiChgPct: 5.3,
    vol: "7.84M",
    vwap: 376.1,
    atr: 6.8,
    conviction: "72%",
    basis: "+0.20%",
    rr: "1:2.1",
    z1: 371.0,
    z2: 390.0,
    r1: 384.0,
    r2: 388.0,
    candles: generateCandles(378.4, true),
  },
  {
    sym: "DIXON.NS",
    name: "Dixon Technologies",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 70,
    price: 13850.0,
    change: 378.0,
    changePct: 2.8,
    oiChgPct: 7.6,
    vol: "0.92M",
    vwap: 13740.0,
    atr: 260.0,
    conviction: "70%",
    basis: "+0.34%",
    rr: "1:2.7",
    z1: 13500.0,
    z2: 14300.0,
    r1: 14050.0,
    r2: 14250.0,
    candles: generateCandles(13850.0, true),
  },
  {
    sym: "POLYCAB.NS",
    name: "Polycab India Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 68,
    price: 6840.0,
    change: 128.0,
    changePct: 1.9,
    oiChgPct: 6.1,
    vol: "1.14M",
    vwap: 6802.0,
    atr: 110.0,
    conviction: "68%",
    basis: "+0.28%",
    rr: "1:2.3",
    z1: 6710.0,
    z2: 7050.0,
    r1: 6940.0,
    r2: 7020.0,
    candles: generateCandles(6840.0, true),
  },
  {
    sym: "BDL.NS",
    name: "Bharat Dynamics Ltd",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 66,
    price: 1140.2,
    change: 38.0,
    changePct: 3.45,
    oiChgPct: 9.8,
    vol: "2.21M",
    vwap: 1132.0,
    atr: 28.5,
    conviction: "66%",
    basis: "+0.41%",
    rr: "1:3.0",
    z1: 1110.0,
    z2: 1200.0,
    r1: 1165.0,
    r2: 1195.0,
    candles: generateCandles(1140.2, true),
  },
  {
    sym: "MAZDOCK.NS",
    name: "Mazagon Dock Ship",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 64,
    price: 4180.0,
    change: 118.4,
    changePct: 2.92,
    oiChgPct: 8.4,
    vol: "1.74M",
    vwap: 4145.0,
    atr: 92.0,
    conviction: "64%",
    basis: "+0.37%",
    rr: "1:2.8",
    z1: 4070.0,
    z2: 4360.0,
    r1: 4250.0,
    r2: 4340.0,
    candles: generateCandles(4180.0, true),
  },
  {
    sym: "PFC.NS",
    name: "Power Finance Corp",
    bias: "BULL",
    type: "LONG BUILD-UP",
    score: 62,
    price: 486.2,
    change: 6.3,
    changePct: 1.32,
    oiChgPct: 4.9,
    vol: "6.42M",
    vwap: 483.8,
    atr: 9.5,
    conviction: "62%",
    basis: "+0.18%",
    rr: "1:2.1",
    z1: 478.0,
    z2: 502.0,
    r1: 494.0,
    r2: 499.0,
    candles: generateCandles(486.2, true),
  },

  // 15 SHORT BUILD-UP (BEARISH)
  {
    sym: "TECHM.NS",
    name: "Tech Mahindra Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -89,
    price: 1412.0,
    change: -41.0,
    changePct: -2.82,
    oiChgPct: 12.4,
    vol: "4.12M",
    vwap: 1424.0,
    atr: 31.0,
    conviction: "89%",
    basis: "-0.45%",
    rr: "1:3.2",
    z1: 1435.0,
    z2: 1350.0,
    r1: 1385.0,
    r2: 1360.0,
    rank: 1,
    candles: generateCandles(1412.0, false),
  },
  {
    sym: "INFY.NS",
    name: "Infosys Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -86,
    price: 1551.6,
    change: -34.0,
    changePct: -2.14,
    oiChgPct: 10.8,
    vol: "9.82M",
    vwap: 1562.0,
    atr: 28.5,
    conviction: "86%",
    basis: "-0.38%",
    rr: "1:2.9",
    z1: 1575.0,
    z2: 1500.0,
    r1: 1530.0,
    r2: 1510.0,
    rank: 2,
    candles: generateCandles(1551.6, false),
  },
  {
    sym: "WIPRO.NS",
    name: "Wipro Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -83,
    price: 492.4,
    change: -9.8,
    changePct: -1.95,
    oiChgPct: 9.5,
    vol: "7.21M",
    vwap: 496.0,
    atr: 8.8,
    conviction: "83%",
    basis: "-0.32%",
    rr: "1:2.6",
    z1: 501.0,
    z2: 472.0,
    r1: 485.0,
    r2: 478.0,
    rank: 3,
    candles: generateCandles(492.4, false),
  },
  {
    sym: "TCS.NS",
    name: "Tata Consultancy",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -80,
    price: 3816.2,
    change: -62.8,
    changePct: -1.62,
    oiChgPct: 8.2,
    vol: "3.84M",
    vwap: 3838.0,
    atr: 58.0,
    conviction: "80%",
    basis: "-0.26%",
    rr: "1:2.4",
    z1: 3860.0,
    z2: 3720.0,
    r1: 3780.0,
    r2: 3740.0,
    candles: generateCandles(3816.2, false),
  },
  {
    sym: "TATACONSUM.NS",
    name: "Tata Consumer Prod",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -78,
    price: 1042.0,
    change: -25.8,
    changePct: -2.42,
    oiChgPct: 9.1,
    vol: "2.94M",
    vwap: 1051.0,
    atr: 21.0,
    conviction: "78%",
    basis: "-0.36%",
    rr: "1:2.8",
    z1: 1058.0,
    z2: 998.0,
    r1: 1022.0,
    r2: 1005.0,
    candles: generateCandles(1042.0, false),
  },
  {
    sym: "DABUR.NS",
    name: "Dabur India Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -75,
    price: 528.0,
    change: -9.8,
    changePct: -1.82,
    oiChgPct: 7.6,
    vol: "3.42M",
    vwap: 532.5,
    atr: 9.2,
    conviction: "75%",
    basis: "-0.28%",
    rr: "1:2.3",
    z1: 536.0,
    z2: 508.0,
    r1: 520.0,
    r2: 512.0,
    candles: generateCandles(528.0, false),
  },
  {
    sym: "HINDUNILVR.NS",
    name: "Hindustan Unilever",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -73,
    price: 2420.0,
    change: -34.8,
    changePct: -1.42,
    oiChgPct: 6.8,
    vol: "2.14M",
    vwap: 2434.0,
    atr: 36.0,
    conviction: "73%",
    basis: "-0.22%",
    rr: "1:2.1",
    z1: 2445.0,
    z2: 2360.0,
    r1: 2395.0,
    r2: 2375.0,
    candles: generateCandles(2420.0, false),
  },
  {
    sym: "NESTLEIND.NS",
    name: "Nestle India Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -71,
    price: 2280.0,
    change: -35.8,
    changePct: -1.55,
    oiChgPct: 6.2,
    vol: "0.82M",
    vwap: 2294.0,
    atr: 34.0,
    conviction: "71%",
    basis: "-0.24%",
    rr: "1:2.2",
    z1: 2305.0,
    z2: 2215.0,
    r1: 2255.0,
    r2: 2230.0,
    candles: generateCandles(2280.0, false),
  },
  {
    sym: "MARUTI.NS",
    name: "Maruti Suzuki Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -68,
    price: 11320.0,
    change: -198.0,
    changePct: -1.72,
    oiChgPct: 7.1,
    vol: "1.42M",
    vwap: 11390.0,
    atr: 168.0,
    conviction: "68%",
    basis: "-0.31%",
    rr: "1:2.5",
    z1: 11460.0,
    z2: 10980.0,
    r1: 11180.0,
    r2: 11050.0,
    candles: generateCandles(11320.0, false),
  },
  {
    sym: "BAJAJ-AUTO.NS",
    name: "Bajaj Auto Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -66,
    price: 9140.0,
    change: -125.0,
    changePct: -1.35,
    oiChgPct: 5.8,
    vol: "0.94M",
    vwap: 9190.0,
    atr: 135.0,
    conviction: "66%",
    basis: "-0.20%",
    rr: "1:2.0",
    z1: 9240.0,
    z2: 8910.0,
    r1: 9040.0,
    r2: 8960.0,
    candles: generateCandles(9140.0, false),
  },
  {
    sym: "BANDHANBNK.NS",
    name: "Bandhan Bank",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -64,
    price: 168.3,
    change: -4.56,
    changePct: -2.64,
    oiChgPct: 8.9,
    vol: "5.62M",
    vwap: 170.2,
    atr: 3.8,
    conviction: "64%",
    basis: "-0.42%",
    rr: "1:2.8",
    z1: 172.0,
    z2: 158.0,
    r1: 164.0,
    r2: 160.0,
    candles: generateCandles(168.3, false),
  },
  {
    sym: "INDUSINDBK.NS",
    name: "IndusInd Bank",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -62,
    price: 1024.6,
    change: -20.1,
    changePct: -1.92,
    oiChgPct: 6.5,
    vol: "4.21M",
    vwap: 1032.0,
    atr: 19.5,
    conviction: "62%",
    basis: "-0.27%",
    rr: "1:2.3",
    z1: 1040.0,
    z2: 985.0,
    r1: 1008.0,
    r2: 994.0,
    candles: generateCandles(1024.6, false),
  },
  {
    sym: "LTIM.NS",
    name: "LTIMindtree Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -60,
    price: 5620.0,
    change: -129.4,
    changePct: -2.25,
    oiChgPct: 7.3,
    vol: "1.24M",
    vwap: 5670.0,
    atr: 98.0,
    conviction: "60%",
    basis: "-0.34%",
    rr: "1:2.5",
    z1: 5710.0,
    z2: 5410.0,
    r1: 5520.0,
    r2: 5460.0,
    candles: generateCandles(5620.0, false),
  },
  {
    sym: "BERGEPAINT.NS",
    name: "Berger Paints Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -58,
    price: 512.0,
    change: -7.2,
    changePct: -1.4,
    oiChgPct: 5.4,
    vol: "1.82M",
    vwap: 515.5,
    atr: 8.2,
    conviction: "58%",
    basis: "-0.19%",
    rr: "1:2.0",
    z1: 519.0,
    z2: 494.0,
    r1: 504.0,
    r2: 498.0,
    candles: generateCandles(512.0, false),
  },
  {
    sym: "ASIANPAINT.NS",
    name: "Asian Paints Ltd",
    bias: "BEAR",
    type: "SHORT BUILD-UP",
    score: -56,
    price: 2480.0,
    change: -30.0,
    changePct: -1.2,
    oiChgPct: 4.8,
    vol: "1.64M",
    vwap: 2495.0,
    atr: 41.0,
    conviction: "56%",
    basis: "-0.16%",
    rr: "1:1.9",
    z1: 2510.0,
    z2: 2410.0,
    r1: 2450.0,
    r2: 2425.0,
    candles: generateCandles(2480.0, false),
  },
];

// Initial demo entries for window.localStorage ("grandline_pro_journal")
const SEED_JOURNAL_TRADES: TradeJournalEntry[] = [
  {
    id: "JRN-8901",
    date: "2026-11-05 10:14",
    sym: "HAL.NS",
    side: "BUY",
    entry: 4210.0,
    exit: 4420.0,
    target: 4460.0,
    qty: 150,
    setupTag: "Order Block Retest",
    mistakeTag: "None / Followed Zone Plan",
    notes: "Entered on 15m unmitigated demand zone retest with institutional volume expansion. Target hit at R1.",
    rMultiple: 3.4,
    pnl: 31500,
    status: "WIN",
  },
  {
    id: "JRN-8902",
    date: "2026-11-05 11:30",
    sym: "BEL.NS",
    side: "BUY",
    entry: 284.0,
    exit: 298.0,
    target: 305.0,
    qty: 1200,
    setupTag: "VWAP Breakout",
    mistakeTag: "None / Followed Zone Plan",
    notes: "Consolidation break above session VWAP with +11.8% OI addition. Trailed stop successfully.",
    rMultiple: 2.8,
    pnl: 16800,
    status: "WIN",
  },
  {
    id: "JRN-8903",
    date: "2026-11-05 13:05",
    sym: "INFY.NS",
    side: "SELL",
    entry: 1585.0,
    exit: 1540.0,
    target: 1525.0,
    qty: 400,
    setupTag: "Liquidity Sweep",
    mistakeTag: "None / Followed Zone Plan",
    notes: "High of day liquidity pool swept followed by immediate displacement into short build-up.",
    rMultiple: 3.0,
    pnl: 18000,
    status: "WIN",
  },
  {
    id: "JRN-8904",
    date: "2026-11-05 14:12",
    sym: "TECHM.NS",
    side: "SELL",
    entry: 1410.0,
    exit: 1432.0,
    target: 1360.0,
    qty: 300,
    setupTag: "Mean Reversion",
    mistakeTag: "Moved Stop Loss",
    notes: "Discipline breach: moved stop 10 points further back instead of honoring the invalidation level.",
    rMultiple: -1.0,
    pnl: -6600,
    status: "LOSS",
  },
  {
    id: "JRN-8905",
    date: "2026-11-05 14:50",
    sym: "HDFCBANK.NS",
    side: "BUY",
    entry: 1625.0,
    exit: 1665.0,
    target: 1680.0,
    qty: 500,
    setupTag: "Institutional Squeeze",
    mistakeTag: "None / Followed Zone Plan",
    notes: "Short gamma squeeze triggered at 1630 strike call wall. Heavy institutional delivery.",
    rMultiple: 2.7,
    pnl: 20000,
    status: "WIN",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT 1: LIVE 20-LEVEL L2 MARKET DEPTH (DMA FEED)
// ─────────────────────────────────────────────────────────────────────────────
export function MarketDepthWidget({
  symbol,
  ltp,
  exchange = "NSE",
  onSelectPriceLevel,
}: {
  symbol: string;
  ltp: number;
  exchange?: string;
  onSelectPriceLevel?: (price: number, side: "BUY" | "SELL") => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [exchToggle, setExchToggle] = useState<"NSE" | "BSE">(exchange === "BSE" ? "BSE" : "NSE");
  const [tickPulse, setTickPulse] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTickPulse((prev) => (prev + 1) % 1000);
    }, 1200);
    return () => clearInterval(id);
  }, []);

  const tick = ltp > 1000 ? 0.1 : 0.05;
  const levels = expanded ? 20 : 5;
  const seed = symbol.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + (exchToggle === "BSE" ? 19 : 0);

  const rows = useMemo(() => {
    const arr = [];
    for (let i = 0; i < levels; i++) {
      const jitterBid = ((tickPulse * (i + 3) * 17) % 90) - 45;
      const jitterAsk = ((tickPulse * (i + 5) * 23) % 90) - 45;
      const bidPrice = +(ltp - tick * (i + 1)).toFixed(2);
      const offerPrice = +(ltp + tick * i).toFixed(2);
      const baseBidQty = Math.floor(80 + ((seed * (i + 3) * 137) % (i === 4 ? 12400 : 2400)));
      const baseOfferQty = Math.floor(140 + ((seed * (i + 5) * 97) % (i === 2 ? 9800 : 1850)));
      const bidQty = Math.max(12, baseBidQty + jitterBid);
      const offerQty = Math.max(15, baseOfferQty + jitterAsk);
      const bidOrders = Math.max(1, Math.floor(bidQty / 48));
      const offerOrders = Math.max(1, Math.floor(offerQty / 52));
      arr.push({ bidOrders, bidQty, bidPrice, offerPrice, offerQty, offerOrders });
    }
    return arr;
  }, [ltp, tick, levels, seed, tickPulse]);

  const maxRowQty = useMemo(() => Math.max(...rows.flatMap((r) => [r.bidQty, r.offerQty]), 1), [rows]);
  const totalBidQty = useMemo(() => rows.reduce((s, r) => s + r.bidQty, 0) * 14, [rows]);
  const totalOfferQty = useMemo(() => rows.reduce((s, r) => s + r.offerQty, 0) * 11, [rows]);
  const grandTotal = totalBidQty + totalOfferQty || 1;
  const buyPct = +((totalBidQty / grandTotal) * 100).toFixed(2);
  const sellPct = +(100 - buyPct).toFixed(2);
  const spreadPts = rows.length > 0 ? +(rows[0].offerPrice - rows[0].bidPrice).toFixed(2) : tick;

  return (
    <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 14px", fontFamily: FONT_BODY, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: C.white }}>Market Depth (L2 20-Level)</span>
          <span style={{ color: C.proBorder }}>|</span>
          <button
            onClick={() => setExchToggle(exchToggle === "NSE" ? "BSE" : "NSE")}
            style={{
              background: "rgba(16,185,129,0.12)",
              border: `1px solid ${C.green}`,
              color: C.green,
              borderRadius: 3,
              padding: "1px 6px",
              fontSize: 10,
              fontWeight: 700,
              fontFamily: FONT_MONO,
              cursor: "pointer",
            }}
          >
            {exchToggle}
          </button>
        </div>
        <span style={{ fontSize: 10, color: C.textSub, fontFamily: FONT_MONO }}>SPREAD: {spreadPts.toFixed(2)}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.textSub, fontWeight: 600, marginBottom: 3, fontFamily: FONT_MONO }}>
        <span>BUY PRESSURE: {buyPct}%</span>
        <span>SELL PRESSURE: {sellPct}%</span>
      </div>
      <div style={{ height: 5, width: "100%", background: C.red, borderRadius: 3, overflow: "hidden", display: "flex", marginBottom: 10 }}>
        <div style={{ width: `${buyPct}%`, background: C.green, height: "100%", transition: "width 0.35s ease" }} />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          borderTop: `1px solid ${C.proBorder}`,
          borderBottom: `1px solid ${C.proBorder}`,
          maxHeight: expanded ? 320 : "none",
          overflowY: expanded ? "auto" : "visible",
        }}
      >
        <div style={{ borderRight: `1px solid ${C.proBorder}`, paddingRight: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.proBorder}`, fontSize: 9.5, color: C.textSub, fontWeight: 700, fontFamily: FONT_MONO }}>
            <span>QTY (ORD)</span>
            <span>BID</span>
          </div>
          {rows.map((r, idx) => {
            const barWidth = Math.min(100, Math.round((r.bidQty / maxRowQty) * 100));
            return (
              <div
                key={idx}
                onClick={() => onSelectPriceLevel && onSelectPriceLevel(r.bidPrice, "BUY")}
                title="Click to populate Limit Buy Price"
                style={{
                  position: "relative",
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "4px 3px",
                  fontSize: 11,
                  fontFamily: FONT_MONO,
                  cursor: "pointer",
                }}
              >
                <div style={{ position: "absolute", right: 0, top: 1, bottom: 1, width: `${barWidth}%`, background: "rgba(16, 185, 129, 0.12)", pointerEvents: "none" }} />
                <span style={{ color: C.white, position: "relative", zIndex: 1 }}>
                  {r.bidQty.toLocaleString("en-IN")} <span style={{ color: C.textMuted, fontSize: 9 }}>({r.bidOrders})</span>
                </span>
                <span style={{ color: C.green, fontWeight: 700, position: "relative", zIndex: 1 }}>{r.bidPrice.toFixed(2)}</span>
              </div>
            );
          })}
        </div>

        <div style={{ paddingLeft: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.proBorder}`, fontSize: 9.5, color: C.textSub, fontWeight: 700, fontFamily: FONT_MONO }}>
            <span>OFFER</span>
            <span>QTY (ORD)</span>
          </div>
          {rows.map((r, idx) => {
            const barWidth = Math.min(100, Math.round((r.offerQty / maxRowQty) * 100));
            return (
              <div
                key={idx}
                onClick={() => onSelectPriceLevel && onSelectPriceLevel(r.offerPrice, "SELL")}
                title="Click to populate Limit Sell Price"
                style={{
                  position: "relative",
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "4px 3px",
                  fontSize: 11,
                  fontFamily: FONT_MONO,
                  cursor: "pointer",
                }}
              >
                <div style={{ position: "absolute", left: 0, top: 1, bottom: 1, width: `${barWidth}%`, background: "rgba(239, 68, 68, 0.12)", pointerEvents: "none" }} />
                <span style={{ color: C.red, fontWeight: 700, position: "relative", zIndex: 1 }}>{r.offerPrice.toFixed(2)}</span>
                <span style={{ color: C.white, position: "relative", zIndex: 1 }}>
                  {r.offerQty.toLocaleString("en-IN")} <span style={{ color: C.textMuted, fontSize: 9 }}>({r.offerOrders})</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.proBorder}`, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700 }}>
        <span style={{ color: C.green }}>{totalBidQty.toLocaleString("en-IN")}</span>
        <span style={{ fontSize: 9.5, color: C.textSub }}>TOTAL DEPTH VOLUME</span>
        <span style={{ color: C.red }}>{totalOfferQty.toLocaleString("en-IN")}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 7, fontSize: 10.5, fontFamily: FONT_MONO }}>
        <span style={{ color: C.textMuted }}>
          FEED: <strong style={{ color: C.green }}>GRANDLINE L2 DMA</strong>
        </span>
        <button
          onClick={() => setExpanded(!expanded)}
          style={{ background: "transparent", border: "none", color: C.proBlueLight, textDecoration: "underline", fontSize: 10.5, cursor: "pointer", padding: 0, fontFamily: FONT_MONO }}
        >
          {expanded ? "SHOW 5 LEVELS" : "VIEW 20 DEPTH LEVELS"}
        </button>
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
  const filtered = regionFilter === "ALL" ? news : news.filter((n) => n.region === regionFilter);
  const items = filtered.length > 0 ? filtered : news;

  return (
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
        <div className="pro-news-marquee" style={{ display: "inline-flex", gap: 40, paddingLeft: 14 }}>
          {items.concat(items).map((item, idx) => (
            <a
              key={`${item.id}-${idx}`}
              href={item.link}
              target="_blank"
              rel="noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none", fontSize: 11, color: C.text }}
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
                {item.region === "INDIA" ? "IND" : "USA"}
              </span>
              <span style={{ color: C.white, fontWeight: 500 }}>{item.title}</span>
              <span style={{ color: C.textMuted, fontSize: 9.5 }}>({item.publisher} · {item.time})</span>
            </a>
          ))}
        </div>
      </div>
      <style>{`
        .pro-news-marquee { animation: proNewsScroll 85s linear infinite; }
        .pro-news-marquee:hover { animation-play-state: paused; }
        @keyframes proNewsScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F1: MARKET PULSE & SECTOR MONEY FLOW
// ─────────────────────────────────────────────────────────────────────────────
export function MarketPulseAndSectorView({
  onSelectXRay,
  onSelectDepth,
}: {
  onSelectXRay: (sym: string) => void;
  onSelectDepth: (sym: string) => void;
}) {
  const [activeSectorId, setActiveSectorId] = useState<string>("BANKING");
  const [viewMode, setViewMode] = useState<"SANKEY" | "DRILLDOWN">("SANKEY");
  const selectedSector = NSE_SECTORS_DATA.find((s) => s.id === activeSectorId) || NSE_SECTORS_DATA[0];

  // NIFTY 50 and India VIX Range Math
  const spotNifty = 22706.65;
  const vix = 12.84;
  // Formula: Expected Weekly Move = Spot * (VIX / sqrt(52)) / 100
  const weeklyPct = vix / Math.sqrt(52); // ~1.78%
  const expectedPoints = (spotNifty * weeklyPct) / 100; // ~404.30 pts
  const lowerBand = spotNifty - expectedPoints;
  const upperBand = spotNifty + expectedPoints;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Top Telemetry Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr 1fr", gap: 10 }}>
        {/* 1. Market Mood Gauge */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, letterSpacing: "0.05em" }}>MARKET MOOD GAUGE</span>
            <span style={{ background: "rgba(16,185,129,0.15)", border: `1px solid ${C.green}`, color: C.green, padding: "2px 7px", borderRadius: 3, fontSize: 10, fontWeight: 800 }}>
              RISK-ON · 70
            </span>
          </div>

          {/* Semicircular / Segmented Bar Indicator */}
          <div style={{ height: 8, width: "100%", background: "#05070B", borderRadius: 4, overflow: "hidden", display: "flex", gap: 2, marginBottom: 8 }}>
            <div style={{ flex: 1, background: "#EF4444", opacity: 0.3 }} title="0-20 Extreme Risk-Off" />
            <div style={{ flex: 1, background: "#F59E0B", opacity: 0.4 }} title="20-40 Risk-Off" />
            <div style={{ flex: 1, background: "#94A3B8", opacity: 0.4 }} title="40-60 Neutral" />
            <div style={{ flex: 1, background: "#10B981", opacity: 1, boxShadow: "0 0 10px #10B981" }} title="60-80 Risk-On" />
            <div style={{ flex: 1, background: "#06B6D4", opacity: 0.3 }} title="80-100 Extreme Risk-On" />
          </div>

          <div style={{ fontSize: 10.5, color: C.textSub, lineHeight: 1.45 }}>
            Automated tape summary: <strong style={{ color: C.white }}>Breadth 359:140</strong>, institutional inflow into <span style={{ color: C.green }}>Banking, NBFC &amp; Defence</span>. Low systemic volatility regime.
          </div>
        </div>

        {/* 2. Index & India VIX Range Card */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, letterSpacing: "0.05em" }}>INDEX &amp; INDIA VIX RANGE</span>
            <span style={{ fontSize: 10, color: C.textMuted }}>30D IMPLIED VOLATILITY FORMULA</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
            <div>
              <span style={{ fontSize: 14, fontWeight: 700, color: C.white }}>NIFTY {spotNifty.toLocaleString("en-IN")}</span>
              <span style={{ fontSize: 11, color: C.green, marginLeft: 6, fontWeight: 600 }}>+148.20 (+0.66%)</span>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: C.textSub }}>INDIA VIX: </span>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.green }}>{vix.toFixed(2)}</span>
              <span style={{ fontSize: 10, color: C.green, marginLeft: 4 }}>-4.61%</span>
            </div>
          </div>

          {/* Expected Weekly Trading Band Calculation */}
          <div style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: "6px 10px", fontSize: 10.5, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: C.textSub }}>EXPECTED WEEKLY BAND (±{expectedPoints.toFixed(0)} PTS):</span>
            <span style={{ color: C.white, fontWeight: 700 }}>
              <span style={{ color: C.red }}>{lowerBand.toFixed(1)}</span> — <span style={{ color: C.green }}>{upperBand.toFixed(1)}</span>
            </span>
          </div>
        </div>

        {/* 3. Cash & F&O Breadth Bar */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, letterSpacing: "0.05em" }}>CASH &amp; F&amp;O BREADTH</span>
            <span style={{ fontSize: 10.5, color: C.white, fontWeight: 700 }}>359 ADV : 140 DEC</span>
          </div>

          <div style={{ height: 6, width: "100%", background: C.red, borderRadius: 3, overflow: "hidden", display: "flex", marginBottom: 8 }}>
            <div style={{ width: "71.9%", background: C.green, height: "100%" }} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 10, background: "#05070B", padding: "6px 8px", borderRadius: 4, border: `1px solid ${C.proBorder}` }}>
            <div>
              <span style={{ color: C.textMuted }}>FII NET CASH:</span> <span style={{ color: C.green, fontWeight: 700 }}>+2,480.5 Cr</span>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ color: C.textMuted }}>DII NET CASH:</span> <span style={{ color: C.green, fontWeight: 700 }}>+1,630.2 Cr</span>
            </div>
          </div>
        </div>
      </div>

      {/* View Switcher: SANKEY MONEY FLOW vs SECTOR VELOCITY */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "6px 12px" }}>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={() => setViewMode("SANKEY")}
            style={{
              background: viewMode === "SANKEY" ? C.proBlue : "#05070B",
              border: `1px solid ${viewMode === "SANKEY" ? C.proBlueLight : C.proBorder}`,
              color: viewMode === "SANKEY" ? C.white : C.textSub,
              padding: "4px 12px",
              borderRadius: 4,
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            SANKEY MONEY FLOW (FLOW TO STOCKS)
          </button>
          <button
            onClick={() => setViewMode("DRILLDOWN")}
            style={{
              background: viewMode === "DRILLDOWN" ? C.proBlue : "#05070B",
              border: `1px solid ${viewMode === "DRILLDOWN" ? C.proBlueLight : C.proBorder}`,
              color: viewMode === "DRILLDOWN" ? C.white : C.textSub,
              padding: "4px 12px",
              borderRadius: 4,
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            SECTOR VELOCITY &amp; CONSTITUENTS
          </button>
        </div>
        <span style={{ fontSize: 9.5, color: C.textMuted, fontFamily: FONT_MONO }}>
          {viewMode === "SANKEY" ? "23-SECTOR DUAL BARS -> FLOW COLLECTORS -> STOCKS" : "8-SECTOR DRILL-DOWN TABLE"}
        </span>
      </div>

      {viewMode === "SANKEY" ? (
        <MoneyFlowSankeyGraph onOpenStockInTerminal={(sym) => onSelectXRay(sym)} />
      ) : (
        /* Interactive Hierarchical Drill-Down (Market -> Sector -> Stock) */
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 10 }}>
          {/* Left: 8 NSE Sectors Money-Flow Velocity Bars */}
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>NSE SECTOR MONEY FLOW</span>
              <span style={{ fontSize: 9.5, color: C.textMuted }}>CLICK TO DRILL-DOWN</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {NSE_SECTORS_DATA.map((sec) => {
                const isSelected = sec.id === activeSectorId;
                const isPositive = sec.flowCr >= 0;
                const barWidth = Math.min(100, Math.round((Math.abs(sec.flowCr) / 1600) * 100));
                return (
                  <div
                    key={sec.id}
                    onClick={() => setActiveSectorId(sec.id)}
                    style={{
                      background: isSelected ? C.proBlueGlow : "#05070B",
                      border: `1px solid ${isSelected ? C.proBlueLight : C.proBorder}`,
                      borderRadius: 4,
                      padding: "8px 10px",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span style={{ color: isSelected ? C.white : C.text, fontWeight: 700, fontSize: 11.5 }}>{sec.name}</span>
                      <span style={{ color: isPositive ? C.green : C.red, fontWeight: 700, fontSize: 11 }}>
                        {isPositive ? "+" : ""}{sec.flowCr.toFixed(1)} Cr ({isPositive ? "+" : ""}{sec.changePct.toFixed(2)}%)
                      </span>
                    </div>

                    <div style={{ height: 4, width: "100%", background: "#151F30", borderRadius: 2, overflow: "hidden", position: "relative" }}>
                      <div style={{ width: `${barWidth}%`, height: "100%", background: isPositive ? C.green : C.red, borderRadius: 2 }} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 9.5, color: C.textMuted }}>
                      <span>BREADTH: {sec.breadth}</span>
                      <span>{sec.constituents.length} F&amp;O STOCKS</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Adjacent F&O Constituent Table */}
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
              <div>
                <span style={{ fontSize: 14, fontWeight: 700, color: C.white, marginRight: 8 }}>{selectedSector.name}</span>
                <span style={{ fontSize: 11, color: selectedSector.flowCr >= 0 ? C.green : C.red, fontWeight: 600 }}>
                  {selectedSector.flowCr >= 0 ? "+" : ""}{selectedSector.flowCr.toFixed(1)} Cr Inflow
                </span>
              </div>
              <span style={{ fontSize: 10, color: C.textSub }}>F&amp;O CONSTITUENT ORDER FLOW AUDIT</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1.3fr 1fr 1.4fr", padding: "6px 10px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, fontSize: 10, color: C.textSub, fontWeight: 700, marginBottom: 6 }}>
              <span>SYMBOL / NAME</span>
              <span style={{ textAlign: "right" }}>LTP (INR)</span>
              <span style={{ textAlign: "right" }}>1D CHG %</span>
              <span style={{ textAlign: "center" }}>OI BUILD-UP</span>
              <span style={{ textAlign: "right" }}>DELIVERY %</span>
              <span style={{ textAlign: "center" }}>DESK ROUTE</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {selectedSector.constituents.map((stock) => {
                const isBull = stock.oiType.includes("LONG") || stock.oiType === "SHORT COVERING";
                return (
                  <div
                    key={stock.sym}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.6fr 1fr 1fr 1.3fr 1fr 1.4fr",
                      alignItems: "center",
                      padding: "8px 10px",
                      background: "#05070B",
                      border: `1px solid ${C.proBorder}`,
                      borderRadius: 4,
                      fontSize: 11,
                    }}
                  >
                    <div>
                      <div style={{ color: C.white, fontWeight: 700 }}>{stock.sym}</div>
                      <div style={{ fontSize: 9.5, color: C.textMuted }}>{stock.name}</div>
                    </div>
                    <div style={{ textAlign: "right", color: C.white, fontWeight: 600 }}>{stock.price.toFixed(2)}</div>
                    <div style={{ textAlign: "right", color: stock.changePct >= 0 ? C.green : C.red, fontWeight: 700 }}>
                      {stock.changePct >= 0 ? "+" : ""}{stock.changePct.toFixed(2)}%
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <span
                        style={{
                          background: isBull ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)",
                          color: isBull ? C.green : C.red,
                          border: `1px solid ${isBull ? C.green : C.red}`,
                          padding: "2px 6px",
                          borderRadius: 3,
                          fontSize: 9,
                          fontWeight: 700,
                        }}
                      >
                        {stock.oiType}
                      </span>
                    </div>
                    <div style={{ textAlign: "right", color: C.white }}>{stock.deliveryPct.toFixed(1)}%</div>
                    <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                      <button
                        onClick={() => onSelectXRay(stock.sym)}
                        style={{
                          background: "rgba(96,165,250,0.14)",
                          border: `1px solid ${C.proBlueLight}`,
                          color: C.proBlueLight,
                          borderRadius: 3,
                          padding: "2px 6px",
                          fontSize: 9.5,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        X-RAY
                      </button>
                      <button
                        onClick={() => onSelectDepth(stock.sym)}
                        style={{
                          background: "rgba(16,185,129,0.14)",
                          border: `1px solid ${C.green}`,
                          color: C.green,
                          borderRadius: 3,
                          padding: "2px 6px",
                          fontSize: 9.5,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        L2 DEPTH
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSPACE F2: 3-COLUMN ANIMATED F&O ORDER FLOW & RELATIVE STRENGTH X-RAY
// ─────────────────────────────────────────────────────────────────────────────
export function FOOrderFlowXRayView({
  activeHoverSym,
  setActiveHoverSym,
  pinnedSym,
  setPinnedSym,
  onExecuteOrder,
}: {
  activeHoverSym: string | null;
  setActiveHoverSym: (s: string | null) => void;
  pinnedSym: string | null;
  setPinnedSym: (s: string | null) => void;
  onExecuteOrder: (payload: ExecuteOrderPayload) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeSym = pinnedSym || activeHoverSym;
  const activeStock = useMemo(() => FO_30_STOCKS.find((s) => s.sym === activeSym), [activeSym]);

  // Separate the 30 stocks into 15 Long Build-Up and 15 Short Build-Up
  const longBuildUp = useMemo(() => FO_30_STOCKS.filter((s) => s.type === "LONG BUILD-UP"), []);
  const shortBuildUp = useMemo(() => FO_30_STOCKS.filter((s) => s.type === "SHORT BUILD-UP"), []);

  // Top 6 High-Conviction Shortlist (3 Bull + 3 Bear)
  const top3Bull = useMemo(() => longBuildUp.slice(0, 3), [longBuildUp]);
  const top3Bear = useMemo(() => shortBuildUp.slice(0, 3), [shortBuildUp]);

  // Cubic Bezier connectors dynamically computed based on relative coordinates
  const bezierConnectors = useMemo(() => {
    if (!activeStock) return null;
    const isBull = activeStock.bias === "BULL";

    // Curve left origin -> endpoint coordinates
    const leftX1 = 30;
    const leftY1 = 200; // Center origin
    const leftX2 = 360;
    // Map score (-100 to +100) to left spaghetti y height (30 to 370)
    const leftY2 = 200 - (activeStock.score / 100) * 160;

    // Center card coordinate
    const centerIdx = isBull ? longBuildUp.findIndex((s) => s.sym === activeStock.sym) : shortBuildUp.findIndex((s) => s.sym === activeStock.sym);
    const gridRow = Math.floor(centerIdx / 3);
    const gridCol = centerIdx % 3;
    const centerX = 400 + gridCol * 115 + 55;
    const centerY = isBull ? 50 + gridRow * 42 + 20 : 250 + gridRow * 42 + 20;

    // Right shortlist coordinate (if in top 3)
    let rightX: number | null = null;
    let rightY: number | null = null;
    if (activeStock.rank && activeStock.rank <= 3) {
      rightX = 800;
      rightY = isBull ? 60 + (activeStock.rank - 1) * 85 : 290 + (activeStock.rank - 1) * 85;
    }

    return {
      isBull,
      pathLeftToCenter: `M ${leftX2} ${leftY2} C ${(leftX2 + centerX) / 2} ${leftY2}, ${(leftX2 + centerX) / 2} ${centerY}, ${centerX} ${centerY}`,
      pathCenterToRight: rightX !== null && rightY !== null ? `M ${centerX} ${centerY} C ${(centerX + rightX) / 2} ${centerY}, ${(centerX + rightX) / 2} ${rightY}, ${rightX} ${rightY}` : null,
    };
  }, [activeStock, longBuildUp, shortBuildUp]);

  return (
    <div ref={containerRef} style={{ position: "relative", minHeight: 650, userSelect: "none" }}>
      {/* Absolute SVG Bezier Connector Layer */}
      <svg
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 15,
        }}
      >
        <defs>
          <filter id="glow-emerald" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glow-crimson" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {bezierConnectors && (
          <>
            <path
              d={bezierConnectors.pathLeftToCenter}
              fill="none"
              stroke={bezierConnectors.isBull ? C.green : C.red}
              strokeWidth="2.4"
              filter={bezierConnectors.isBull ? "url(#glow-emerald)" : "url(#glow-crimson)"}
              opacity={1}
            />
            {bezierConnectors.pathCenterToRight && (
              <path
                d={bezierConnectors.pathCenterToRight}
                fill="none"
                stroke={bezierConnectors.isBull ? C.green : C.red}
                strokeWidth="2.4"
                strokeDasharray="4 3"
                filter={bezierConnectors.isBull ? "url(#glow-emerald)" : "url(#glow-crimson)"}
                opacity={0.9}
              />
            )}
          </>
        )}
      </svg>

      {/* 3-Column Interactive Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "36% 34% 30%", gap: 10 }}>
        {/* ─── LEFT COLUMN (36%): RELATIVE STRENGTH SPAGHETTI PLOT ─── */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>RELATIVE STRENGTH SPAGHETTI VS NIFTY</span>
            <span style={{ fontSize: 9.5, color: C.textMuted }}>HOVER CURVE TO SNAP</span>
          </div>

          {/* Miniature Volume / Momentum Histogram Bar */}
          <div style={{ display: "flex", gap: 2, height: 16, alignItems: "flex-end", marginBottom: 8, background: "#05070B", padding: "2px 4px", borderRadius: 3 }}>
            {FO_30_STOCKS.map((s, i) => (
              <div
                key={s.sym}
                style={{
                  flex: 1,
                  height: `${Math.min(100, Math.max(15, Math.abs(s.score)))}%`,
                  background: s.bias === "BULL" ? C.green : C.red,
                  opacity: activeSym && activeSym !== s.sym ? 0.2 : 0.85,
                }}
              />
            ))}
          </div>

          {/* SVG Multi-Line Spaghetti Chart */}
          <div style={{ position: "relative", height: 440, background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, overflow: "hidden" }}>
            <svg width="100%" height="100%" viewBox="0 0 380 440">
              {/* Zero Horizontal Axis */}
              <line x1="0" y1="220" x2="380" y2="220" stroke="#151F30" strokeWidth="1.2" strokeDasharray="3 3" />
              <text x="8" y="215" fill={C.textMuted} fontSize="9" fontFamily={FONT_MONO}>
                0.0% RELATIVE BENCHMARK (NIFTY 50)
              </text>
              <text x="8" y="25" fill={C.green} fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                +OUTPERFORMERS (EMERALD)
              </text>
              <text x="8" y="430" fill={C.red} fontSize="9" fontFamily={FONT_MONO} fontWeight="bold">
                -UNDERPERFORMERS (CRIMSON)
              </text>

              {/* 30 Radiating Spaghetti Curves */}
              {FO_30_STOCKS.map((stock) => {
                const isSelected = activeSym === stock.sym;
                const isDimmed = activeSym && activeSym !== stock.sym;
                const endY = 220 - (stock.score / 100) * 190;
                const cp1X = 130;
                const cp1Y = 220 + (stock.score > 0 ? -15 : 15);
                const cp2X = 250;
                const cp2Y = endY;
                const pathD = `M 15 220 C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, 340 ${endY}`;
                const strokeColor = stock.bias === "BULL" ? C.green : C.red;

                return (
                  <g
                    key={stock.sym}
                    onMouseEnter={() => setActiveHoverSym(stock.sym)}
                    onMouseLeave={() => setActiveHoverSym(null)}
                    onClick={() => setPinnedSym(pinnedSym === stock.sym ? null : stock.sym)}
                    style={{ cursor: "pointer" }}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 3.2 : 1.4}
                      opacity={isDimmed ? 0.15 : isSelected ? 1 : 0.65}
                      style={{ transition: "opacity 160ms ease-out, stroke-width 160ms ease-out" }}
                    />
                    <circle
                      cx="340"
                      cy={endY}
                      r={isSelected ? 4.5 : 2.5}
                      fill={strokeColor}
                      opacity={isDimmed ? 0.15 : 1}
                    />
                    <text
                      x="346"
                      y={endY + 3}
                      fill={isSelected ? C.white : strokeColor}
                      fontSize={isSelected ? "9.5" : "7.5"}
                      fontFamily={FONT_MONO}
                      fontWeight={isSelected ? "bold" : "normal"}
                      opacity={isDimmed ? 0.15 : 1}
                    >
                      {stock.sym.replace(".NS", "")}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* ─── CENTER COLUMN (34%): 30-STOCK BUILD-UP MATRIX ─── */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Top 3x5 Grid: 15 LONG BUILD-UP */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: C.green }}>LONG BUILD-UP MATRIX (15 BULLS)</span>
              <span style={{ fontSize: 9, color: C.textMuted }}>PRICE UP + OI UP</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5 }}>
              {longBuildUp.map((s) => {
                const isSelected = activeSym === s.sym;
                const isDimmed = activeSym && activeSym !== s.sym;
                return (
                  <div
                    key={s.sym}
                    onMouseEnter={() => setActiveHoverSym(s.sym)}
                    onMouseLeave={() => setActiveHoverSym(null)}
                    onClick={() => setPinnedSym(pinnedSym === s.sym ? null : s.sym)}
                    style={{
                      background: isSelected ? "rgba(16,185,129,0.18)" : "#05070B",
                      border: `1px solid ${isSelected ? C.green : C.proBorder}`,
                      boxShadow: isSelected ? "0 0 16px rgba(16,185,129,0.45)" : "none",
                      opacity: isDimmed ? 0.15 : 1,
                      borderRadius: 4,
                      padding: "5px 6px",
                      cursor: "pointer",
                      transition: "opacity 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: C.white }}>{s.sym.replace(".NS", "")}</span>
                      <span style={{ fontSize: 9, color: C.green, fontWeight: 700 }}>+{s.score}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: C.textSub, marginTop: 2 }}>
                      <span>{s.price.toFixed(0)}</span>
                      <span style={{ color: C.green }}>+{s.changePct.toFixed(1)}%</span>
                    </div>
                    <div style={{ height: 2, background: C.green, width: `${(s.score / 100) * 100}%`, marginTop: 3, borderRadius: 1 }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom 3x5 Grid: 15 SHORT BUILD-UP */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: C.red }}>SHORT BUILD-UP MATRIX (15 BEARS)</span>
              <span style={{ fontSize: 9, color: C.textMuted }}>PRICE DOWN + OI UP</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5 }}>
              {shortBuildUp.map((s) => {
                const isSelected = activeSym === s.sym;
                const isDimmed = activeSym && activeSym !== s.sym;
                return (
                  <div
                    key={s.sym}
                    onMouseEnter={() => setActiveHoverSym(s.sym)}
                    onMouseLeave={() => setActiveHoverSym(null)}
                    onClick={() => setPinnedSym(pinnedSym === s.sym ? null : s.sym)}
                    style={{
                      background: isSelected ? "rgba(239,68,68,0.18)" : "#05070B",
                      border: `1px solid ${isSelected ? C.red : C.proBorder}`,
                      boxShadow: isSelected ? "0 0 16px rgba(239,68,68,0.45)" : "none",
                      opacity: isDimmed ? 0.15 : 1,
                      borderRadius: 4,
                      padding: "5px 6px",
                      cursor: "pointer",
                      transition: "opacity 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: C.white }}>{s.sym.replace(".NS", "")}</span>
                      <span style={{ fontSize: 9, color: C.red, fontWeight: 700 }}>{s.score}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: C.textSub, marginTop: 2 }}>
                      <span>{s.price.toFixed(0)}</span>
                      <span style={{ color: C.red }}>{s.changePct.toFixed(1)}%</span>
                    </div>
                    <div style={{ height: 2, background: C.red, width: `${(Math.abs(s.score) / 100) * 100}%`, marginTop: 3, borderRadius: 1 }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ─── RIGHT COLUMN (30%): TOP 6 HIGH-CONVICTION SHORTLIST ─── */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>TOP 6 SHORTLIST</span>
            <span style={{ fontSize: 9.5, color: C.textMuted }}>HIGH CONVICTION</span>
          </div>

          {/* 3 Bull Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: C.green }}>TOP 3 BULL CONVICTION</span>
            {top3Bull.map((s, idx) => {
              const isSelected = activeSym === s.sym;
              const isDimmed = activeSym && activeSym !== s.sym;
              return (
                <div
                  key={s.sym}
                  onMouseEnter={() => setActiveHoverSym(s.sym)}
                  onMouseLeave={() => setActiveHoverSym(null)}
                  onClick={() => setPinnedSym(pinnedSym === s.sym ? null : s.sym)}
                  style={{
                    background: isSelected ? "rgba(16,185,129,0.15)" : "#05070B",
                    border: `1px solid ${isSelected ? C.green : C.proBorder}`,
                    boxShadow: isSelected ? "0 0 16px rgba(16,185,129,0.45)" : "none",
                    opacity: isDimmed ? 0.15 : 1,
                    borderRadius: 4,
                    padding: "8px 10px",
                    cursor: "pointer",
                    transition: "opacity 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ background: "rgba(16,185,129,0.2)", color: C.green, padding: "1px 5px", borderRadius: 2, fontSize: 9, fontWeight: 800 }}>#{idx + 1}</span>
                      <span style={{ fontWeight: 700, color: C.white, fontSize: 11.5 }}>{s.sym}</span>
                    </div>
                    <span style={{ color: C.green, fontWeight: 700, fontSize: 11 }}>SCORE +{s.score}</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4, marginTop: 6, fontSize: 9, color: C.textSub, background: "#090D14", padding: "4px 6px", borderRadius: 3 }}>
                    <div>
                      <span style={{ color: C.textMuted }}>ZONE: </span>{s.z1}
                    </div>
                    <div>
                      <span style={{ color: C.textMuted }}>R1: </span>{s.r1}
                    </div>
                    <div>
                      <span style={{ color: C.textMuted }}>R2: </span>{s.r2}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ color: C.textMuted }}>R:R: </span><strong style={{ color: C.green }}>{s.rr}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3 Bear Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: C.red }}>TOP 3 BEAR CONVICTION</span>
            {top3Bear.map((s, idx) => {
              const isSelected = activeSym === s.sym;
              const isDimmed = activeSym && activeSym !== s.sym;
              return (
                <div
                  key={s.sym}
                  onMouseEnter={() => setActiveHoverSym(s.sym)}
                  onMouseLeave={() => setActiveHoverSym(null)}
                  onClick={() => setPinnedSym(pinnedSym === s.sym ? null : s.sym)}
                  style={{
                    background: isSelected ? "rgba(239,68,68,0.15)" : "#05070B",
                    border: `1px solid ${isSelected ? C.red : C.proBorder}`,
                    boxShadow: isSelected ? "0 0 16px rgba(239,68,68,0.45)" : "none",
                    opacity: isDimmed ? 0.15 : 1,
                    borderRadius: 4,
                    padding: "8px 10px",
                    cursor: "pointer",
                    transition: "opacity 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ background: "rgba(239,68,68,0.2)", color: C.red, padding: "1px 5px", borderRadius: 2, fontSize: 9, fontWeight: 800 }}>#{idx + 1}</span>
                      <span style={{ fontWeight: 700, color: C.white, fontSize: 11.5 }}>{s.sym}</span>
                    </div>
                    <span style={{ color: C.red, fontWeight: 700, fontSize: 11 }}>SCORE {s.score}</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4, marginTop: 6, fontSize: 9, color: C.textSub, background: "#090D14", padding: "4px 6px", borderRadius: 3 }}>
                    <div>
                      <span style={{ color: C.textMuted }}>ZONE: </span>{s.z1}
                    </div>
                    <div>
                      <span style={{ color: C.textMuted }}>R1: </span>{s.r1}
                    </div>
                    <div>
                      <span style={{ color: C.textMuted }}>R2: </span>{s.r2}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ color: C.textMuted }}>R:R: </span><strong style={{ color: C.red }}>{s.rr}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── FLOATING GLASSMORHPIC HUD POPOVER CARD ─── */}
      {activeStock && (
        <div
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            width: 440,
            background: "rgba(9, 13, 20, 0.95)",
            backdropFilter: "blur(14px)",
            border: `1px solid ${activeStock.bias === "BULL" ? C.green : C.red}`,
            borderRadius: 8,
            padding: 14,
            boxShadow: `0 16px 40px rgba(0,0,0,0.8), 0 0 24px ${activeStock.bias === "BULL" ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)"}`,
            zIndex: 40,
            transform: "scale(1)",
            transition: "transform 150ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: C.white }}>{activeStock.sym}</span>
              <span
                style={{
                  background: activeStock.bias === "BULL" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                  color: activeStock.bias === "BULL" ? C.green : C.red,
                  border: `1px solid ${activeStock.bias === "BULL" ? C.green : C.red}`,
                  padding: "1px 6px",
                  borderRadius: 3,
                  fontSize: 9.5,
                  fontWeight: 800,
                }}
              >
                {activeStock.type}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                onClick={() => setPinnedSym(pinnedSym === activeStock.sym ? null : activeStock.sym)}
                title={pinnedSym === activeStock.sym ? "Unpin HUD" : "Pin HUD"}
                style={{
                  background: pinnedSym === activeStock.sym ? C.proBlueLight : "#151F30",
                  color: pinnedSym === activeStock.sym ? "#05070B" : C.textSub,
                  border: "none",
                  borderRadius: 3,
                  padding: "4px 8px",
                  fontSize: 9.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <PinIcon size={10} color={pinnedSym === activeStock.sym ? "#05070B" : C.textSub} />
                <span>{pinnedSym === activeStock.sym ? "PINNED" : "PIN"}</span>
              </button>
              <button
                onClick={() => {
                  setActiveHoverSym(null);
                  setPinnedSym(null);
                }}
                style={{ background: "transparent", border: "none", color: C.textSub, cursor: "pointer", padding: 2 }}
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>

          {/* 2x4 Telemetry Grid: CONV, STR, VWAP, VOL, ATR, OI CHG, BASIS, R:R */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 10 }}>
            {[
              { l: "CONV", v: activeStock.conviction, c: C.white },
              { l: "STR", v: `${activeStock.score > 0 ? "+" : ""}${activeStock.score}`, c: activeStock.bias === "BULL" ? C.green : C.red },
              { l: "VWAP", v: activeStock.vwap.toFixed(1), c: C.white },
              { l: "VOL", v: activeStock.vol, c: C.proBlueLight },
              { l: "ATR", v: activeStock.atr.toFixed(1), c: C.textSub },
              { l: "OI CHG", v: `+${activeStock.oiChgPct}%`, c: C.green },
              { l: "BASIS", v: activeStock.basis, c: activeStock.basis.startsWith("+") ? C.green : C.red },
              { l: "R:R", v: activeStock.rr, c: activeStock.bias === "BULL" ? C.green : C.red },
            ].map((k) => (
              <div key={k.l} style={{ background: "#05070B", padding: "5px 6px", borderRadius: 3, border: `1px solid ${C.proBorder}` }}>
                <div style={{ fontSize: 8.5, color: C.textMuted }}>{k.l}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: k.c }}>{k.v}</div>
              </div>
            ))}
          </div>

          {/* Interactive Candlestick Chart with Shaded Z1/Z2 & Dashed R1/R2 Target Lines */}
          <div style={{ height: 160, background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, position: "relative", marginBottom: 10, overflow: "hidden" }}>
            <svg width="100%" height="100%" viewBox="0 0 410 160">
              {/* Shaded Z1 Demand / Supply Zone */}
              <rect x="0" y="105" width="410" height="24" fill={activeStock.bias === "BULL" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)"} stroke={activeStock.bias === "BULL" ? C.green : C.red} strokeWidth="0.8" strokeDasharray="2 2" />
              <text x="8" y="121" fill={activeStock.bias === "BULL" ? C.green : C.red} fontSize="8.5" fontFamily={FONT_MONO} fontWeight="bold">
                Z1 {activeStock.bias === "BULL" ? "DEMAND ZONE" : "SUPPLY ZONE"} ({activeStock.z1})
              </text>

              {/* Target Lines R1 and R2 */}
              <line x1="0" y1="45" x2="410" y2="45" stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 3" />
              <text x="320" y="41" fill="#F59E0B" fontSize="8" fontFamily={FONT_MONO}>
                R1: {activeStock.r1}
              </text>

              <line x1="0" y1="20" x2="410" y2="20" stroke="#60A5FA" strokeWidth="1" strokeDasharray="3 3" />
              <text x="320" y="16" fill="#60A5FA" fontSize="8" fontFamily={FONT_MONO}>
                R2: {activeStock.r2}
              </text>

              {/* 20 SVG Realistic Candles */}
              {activeStock.candles.map((cd, i) => {
                const candleWidth = 12;
                const gap = 19;
                const x = 16 + i * gap;
                const isGreen = cd.c >= cd.o;
                const maxP = Math.max(...activeStock.candles.map((c) => c.h));
                const minP = Math.min(...activeStock.candles.map((c) => c.l));
                const range = maxP - minP || 1;
                const scaleY = (p: number) => 145 - ((p - minP) / range) * 125;

                const topY = Math.min(scaleY(cd.o), scaleY(cd.c));
                const bodyH = Math.max(2, Math.abs(scaleY(cd.o) - scaleY(cd.c)));

                return (
                  <g key={i}>
                    {/* Wick */}
                    <line x1={x + candleWidth / 2} y1={scaleY(cd.h)} x2={x + candleWidth / 2} y2={scaleY(cd.l)} stroke={isGreen ? C.green : C.red} strokeWidth="1.2" />
                    {/* Body */}
                    <rect x={x} y={topY} width={candleWidth} height={bodyH} fill={isGreen ? C.green : C.red} stroke={isGreen ? C.green : C.red} strokeWidth="0.8" rx="1" />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Direct "ROUTE LIMIT ORDER AT Z1" Button */}
          <button
            onClick={() => {
              onExecuteOrder({
                sym: activeStock.sym,
                side: activeStock.bias === "BULL" ? "BUY" : "SELL",
                qty: 100,
                price: activeStock.z1,
                type: "LIMIT_Z1",
                assetType: "STOCK",
              });
            }}
            style={{
              width: "100%",
              background: activeStock.bias === "BULL" ? C.green : C.red,
              color: "#05070B",
              border: "none",
              borderRadius: 4,
              padding: "9px",
              fontWeight: 800,
              fontSize: 11.5,
              cursor: "pointer",
              fontFamily: FONT_MONO,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <CrosshairIcon size={14} color="#05070B" />
            <span>
              ROUTE LIMIT {activeStock.bias === "BULL" ? "BUY" : "SELL"} @ Z1 ({activeStock.z1})
            </span>
          </button>
        </div>
      )}
    </div>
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

  const basePrice = Number(activeAsset.price) || 22706.65;
  const execPrice = customPrice ?? basePrice;

  // 11 Strikes around ATM
  const strikeStep = basePrice > 10000 ? 100 : basePrice > 1000 ? 20 : 5;
  const atmStrike = Math.round(basePrice / strikeStep) * strikeStep;
  const strikes = useMemo(() => {
    const list = [];
    for (let i = -5; i <= 5; i++) {
      const strike = atmStrike + i * strikeStep;
      // Synthesize realistic options open interest & Greeks
      const isAtm = i === 0;
      const callOi = Math.round(18000 + Math.abs(i - 2) * 8500 + (i === 2 ? 65000 : 0)); // Call Wall at +2
      const putOi = Math.round(22000 + Math.abs(i + 2) * 9200 + (i === -2 ? 74000 : 0)); // Put Wall at -2
      const deltaCall = +(0.5 - i * 0.08).toFixed(2);
      const deltaPut = +(-0.5 - i * 0.08).toFixed(2);
      const gamma = +(0.035 - Math.abs(i) * 0.005).toFixed(3);
      const theta = +(-18.5 + Math.abs(i) * 1.5).toFixed(1);
      const vega = +(12.4 - Math.abs(i) * 0.8).toFixed(1);
      list.push({ strike, callOi, putOi, isAtm, deltaCall, deltaPut, gamma, theta, vega });
    }
    return list;
  }, [atmStrike, strikeStep]);

  const maxOi = Math.max(...strikes.flatMap((s) => [s.callOi, s.putOi]));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 10 }}>
      {/* Left Column: KPI Strip, Strike Wall Chart & Greeks Table */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Quick F&O Symbol Selector */}
        <div style={{ display: "flex", gap: 5, overflowX: "auto", background: C.proPanel, border: `1px solid ${C.proBorder}`, padding: 6, borderRadius: 6 }}>
          {["NIFTY 50", "BANKNIFTY", "RELIANCE.NS", "HDFCBANK.NS", "HAL.NS", "BEL.NS", "SBIN.NS", "INFY.NS", "TCS.NS"].map((sym) => (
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

        {/* Summary KPI Strip: PCR, Max Pain, ATM IV, Net OI Flow Bias */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
            <div style={{ fontSize: 9.5, color: C.textMuted }}>PUT-CALL RATIO (PCR)</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.green }}>1.18</div>
            <div style={{ fontSize: 9, color: C.textSub }}>BULLISH SUPPORT SOLIDIFICATION</div>
          </div>
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
            <div style={{ fontSize: 9.5, color: C.textMuted }}>MAX PAIN STRIKE</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.white }}>{atmStrike - strikeStep}</div>
            <div style={{ fontSize: 9, color: C.textSub }}>INSTITUTIONAL PIN TARGET</div>
          </div>
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
            <div style={{ fontSize: 9.5, color: C.textMuted }}>ATM IMPLIED VOLATILITY</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.proBlueLight }}>13.2%</div>
            <div style={{ fontSize: 9, color: C.textSub }}>IV RANK: 28% (CALM REGIME)</div>
          </div>
          <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "8px 12px" }}>
            <div style={{ fontSize: 9.5, color: C.textMuted }}>NET OI FLOW BIAS</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.green }}>+3.42M PUT</div>
            <div style={{ fontSize: 9, color: C.textSub }}>PUT WRITERS DEFENDING DIPS</div>
          </div>
        </div>

        {/* Visual Bar Chart: Put Wall (Support) vs Call Wall (Resistance) */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight }}>CALL WALL (RESISTANCE) VS PUT WALL (SUPPORT)</span>
            <div style={{ display: "flex", gap: 12, fontSize: 10 }}>
              <span style={{ color: C.green, fontWeight: 700 }}>■ PUT OI (SUPPORT)</span>
              <span style={{ color: C.red, fontWeight: 700 }}>■ CALL OI (RESISTANCE)</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {strikes.map((s) => {
              const putWidth = Math.round((s.putOi / maxOi) * 100);
              const callWidth = Math.round((s.callOi / maxOi) * 100);
              return (
                <div key={s.strike} style={{ display: "grid", gridTemplateColumns: "1fr 90px 1fr", alignItems: "center", gap: 8, fontSize: 10, padding: "2px 0" }}>
                  {/* Put OI Bar (Leftward) */}
                  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6 }}>
                    <span style={{ color: C.textSub, fontSize: 9.5 }}>{s.putOi.toLocaleString("en-IN")}</span>
                    <div style={{ height: 12, width: `${putWidth}%`, maxWidth: "80%", background: C.green, borderRadius: 2 }} />
                  </div>

                  {/* Strike Badge */}
                  <div style={{ textAlign: "center", background: s.isAtm ? C.proBlue : "#05070B", color: s.isAtm ? C.white : C.text, border: `1px solid ${s.isAtm ? C.proBlueLight : C.proBorder}`, borderRadius: 3, padding: "2px 4px", fontWeight: 700, fontSize: 10.5 }}>
                    {s.strike} {s.isAtm ? "ATM" : ""}
                  </div>

                  {/* Call OI Bar (Rightward) */}
                  <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", gap: 6 }}>
                    <div style={{ height: 12, width: `${callWidth}%`, maxWidth: "80%", background: C.red, borderRadius: 2 }} />
                    <span style={{ color: C.textSub, fontSize: 9.5 }}>{s.callOi.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full Greeks Table */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>OPTIONS GREEKS MATRIX ({selectedSym})</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1.2fr 1fr 1fr 1fr", padding: "4px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 3, fontSize: 9.5, color: C.textSub, fontWeight: 700, marginBottom: 4 }}>
            <span>CALL DELTA</span>
            <span>GAMMA</span>
            <span>THETA</span>
            <span style={{ textAlign: "center" }}>STRIKE</span>
            <span style={{ textAlign: "right" }}>VEGA</span>
            <span style={{ textAlign: "right" }}>PUT DELTA</span>
            <span style={{ textAlign: "right" }}>NET BIAS</span>
          </div>
          {strikes.slice(2, 9).map((s) => (
            <div key={s.strike} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1.2fr 1fr 1fr 1fr", padding: "4px 8px", fontSize: 10.5, borderBottom: `1px solid ${C.proBorder}` }}>
              <span style={{ color: C.green }}>{s.deltaCall}</span>
              <span>{s.gamma}</span>
              <span style={{ color: C.red }}>{s.theta}</span>
              <span style={{ textAlign: "center", fontWeight: 700, color: s.isAtm ? C.proBlueLight : C.white }}>{s.strike}</span>
              <span style={{ textAlign: "right" }}>{s.vega}</span>
              <span style={{ textAlign: "right", color: C.red }}>{s.deltaPut}</span>
              <span style={{ textAlign: "right", color: s.putOi > s.callOi ? C.green : C.red, fontWeight: 700 }}>
                {s.putOi > s.callOi ? "PUT DEF" : "CALL RES"}
              </span>
            </div>
          ))}
        </div>

        {/* Embedded Interactive Chart */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>ORDER BLOCK &amp; LIQUIDITY POOL CHART ({selectedSym})</div>
          <InteractiveStockChart symbol={selectedSym} currentPrice={basePrice} range="1d" isPro={true} height={200} onExecuteOrder={onExecuteOrder} />
        </div>
      </div>

      {/* Right Column: 20-Level L2 Depth & Algo Execution Router */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <MarketDepthWidget
          symbol={selectedSym}
          ltp={basePrice}
          exchange="NSE"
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
export function FORadarAndScreenerView({
  onSelectXRay,
  onExecuteOrder,
}: {
  onSelectXRay: (sym: string) => void;
  onExecuteOrder: (payload: ExecuteOrderPayload) => void;
}) {
  const [filterRegime, setFilterRegime] = useState<string>("ALL");
  const [filterBasis, setFilterBasis] = useState<string>("ALL");
  const [filterIVP, setFilterIVP] = useState<string>("ALL");
  const [filterVolRegime, setFilterVolRegime] = useState<string>("ALL");

  const [radarPrints, setRadarPrints] = useState<{ id: string; time: string; sym: string; event: string; detail: string; bias: "BULL" | "BEAR" }[]>([
    { id: "R-101", time: "15:18:24", sym: "HAL.NS", event: "VOL SPIKE 3.8x", detail: "450K shares crossed at VWAP 4,284", bias: "BULL" },
    { id: "R-102", time: "15:16:10", sym: "BEL.NS", event: "ORB BREAKOUT", detail: "Clean breakout above 15m session high", bias: "BULL" },
    { id: "R-103", time: "15:14:48", sym: "TECHM.NS", event: "BLOCK SELL", detail: "280K shares dumped into bids", bias: "BEAR" },
    { id: "R-104", time: "15:11:02", sym: "HDFCBANK.NS", event: "CALL SQUEEZE", detail: "+180K Call short covering at 1640 strike", bias: "BULL" },
    { id: "R-105", time: "15:08:35", sym: "INFY.NS", event: "OI ACCELERATION", detail: "+1.2M Put buying / long unwinding", bias: "BEAR" },
  ]);

  // Micro-tick simulation for intraday radar
  useEffect(() => {
    const timer = setInterval(() => {
      const candidates = [
        { sym: "HAL.NS", event: "INSTITUTIONAL BLOCK", detail: "120K shares filled @ 4,310", bias: "BULL" as const },
        { sym: "SBIN.NS", event: "VOL SPIKE 2.6x", detail: "Aggressive market buy sweep", bias: "BULL" as const },
        { sym: "WIPRO.NS", event: "SUPPORT BREAK", detail: "Broke below session low 491.50", bias: "BEAR" as const },
        { sym: "TRENT.NS", event: "ORB HIGH EXPANSION", detail: "New all-time high volume tick", bias: "BULL" as const },
      ];
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const now = new Date();
      const timeStr = now.toTimeString().split(" ")[0];
      setRadarPrints((prev) => [{ id: `R-${Date.now()}`, time: timeStr, ...pick }, ...prev.slice(0, 7)]);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const filteredStocks = useMemo(() => {
    return FO_30_STOCKS.filter((s) => {
      if (filterRegime !== "ALL" && s.type !== filterRegime) return false;
      if (filterBasis === "PREMIUM" && !s.basis.startsWith("+")) return false;
      if (filterBasis === "DISCOUNT" && !s.basis.startsWith("-")) return false;
      if (filterIVP === "HIGH" && Math.abs(s.score) < 80) return false;
      if (filterIVP === "LOW" && Math.abs(s.score) >= 80) return false;
      if (filterVolRegime === "CALM" && s.atr > 50) return false;
      if (filterVolRegime === "VOLATILE" && s.atr <= 50) return false;
      return true;
    });
  }, [filterRegime, filterBasis, filterIVP, filterVolRegime]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 10 }}>
      {/* Left Column: Multi-Factor Screener */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${C.proBorder}` }}>
          <div>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.white, marginRight: 8 }}>F&amp;O BASIS, IV &amp; REGIME SCREENER</span>
            <span style={{ fontSize: 11, color: C.proBlueLight }}>{filteredStocks.length} MATCHES</span>
          </div>
          <span style={{ fontSize: 9.5, color: C.textMuted }}>REAL-TIME MULTI-FACTOR ENGINE</span>
        </div>

        {/* 4 Filter Rows */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 12 }}>
          {/* 1. Regime */}
          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>OI BUILD-UP REGIME</div>
            <select
              value={filterRegime}
              onChange={(e) => setFilterRegime(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL REGIMES</option>
              <option value="LONG BUILD-UP">LONG BUILD-UP</option>
              <option value="SHORT BUILD-UP">SHORT BUILD-UP</option>
            </select>
          </div>

          {/* 2. Basis Spread */}
          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>FUTURES BASIS SPREAD</div>
            <select
              value={filterBasis}
              onChange={(e) => setFilterBasis(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL BASIS</option>
              <option value="PREMIUM">PREMIUM (&gt; +0.2%)</option>
              <option value="DISCOUNT">DISCOUNT (&lt; 0%)</option>
            </select>
          </div>

          {/* 3. IV Percentile */}
          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>IV PERCENTILE / RSI</div>
            <select
              value={filterIVP}
              onChange={(e) => setFilterIVP(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL VOLATILITY</option>
              <option value="HIGH">HIGH IVP (&gt; 70%)</option>
              <option value="LOW">LOW IVP (&lt; 30%)</option>
            </select>
          </div>

          {/* 4. Regime */}
          <div>
            <div style={{ fontSize: 9, color: C.textMuted, marginBottom: 3 }}>VOLATILITY REGIME</div>
            <select
              value={filterVolRegime}
              onChange={(e) => setFilterVolRegime(e.target.value)}
              style={{ width: "100%", background: "#05070B", border: `1px solid ${C.proBorder}`, color: C.white, borderRadius: 3, padding: "4px", fontSize: 10, fontFamily: FONT_MONO }}
            >
              <option value="ALL">ALL REGIMES</option>
              <option value="CALM">CALM (COMPRESSION)</option>
              <option value="VOLATILE">VOLATILE (EXPANSION)</option>
            </select>
          </div>
        </div>

        {/* Screener Table */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr 1.2fr 1fr 1.2fr", padding: "6px 8px", background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, fontSize: 9.5, color: C.textSub, fontWeight: 700, marginBottom: 6 }}>
          <span>SYMBOL</span>
          <span style={{ textAlign: "right" }}>SPOT</span>
          <span style={{ textAlign: "right" }}>1D CHG %</span>
          <span style={{ textAlign: "right" }}>BASIS</span>
          <span style={{ textAlign: "center" }}>REGIME</span>
          <span style={{ textAlign: "right" }}>ATR</span>
          <span style={{ textAlign: "center" }}>ACTION</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 440, overflowY: "auto" }}>
          {filteredStocks.map((s) => (
            <div
              key={s.sym}
              style={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr 1fr 1fr 1.2fr 1fr 1.2fr",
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
                <span style={{ fontSize: 9, color: C.textMuted, marginLeft: 4 }}>{s.vol}</span>
              </div>
              <div style={{ textAlign: "right", color: C.white }}>{s.price.toFixed(1)}</div>
              <div style={{ textAlign: "right", color: s.changePct >= 0 ? C.green : C.red, fontWeight: 700 }}>
                {s.changePct >= 0 ? "+" : ""}{s.changePct.toFixed(2)}%
              </div>
              <div style={{ textAlign: "right", color: s.basis.startsWith("+") ? C.green : C.red }}>{s.basis}</div>
              <div style={{ textAlign: "center" }}>
                <span style={{ fontSize: 8.5, padding: "2px 5px", borderRadius: 2, background: s.bias === "BULL" ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)", color: s.bias === "BULL" ? C.green : C.red, border: `1px solid ${s.bias === "BULL" ? C.green : C.red}` }}>
                  {s.type}
                </span>
              </div>
              <div style={{ textAlign: "right", color: C.textSub }}>{s.atr.toFixed(1)}</div>
              <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                <button
                  onClick={() => onSelectXRay(s.sym)}
                  style={{ background: C.proBlueMid, color: C.white, border: "none", borderRadius: 3, padding: "2px 6px", fontSize: 9, fontWeight: 700, cursor: "pointer" }}
                >
                  X-RAY
                </button>
                <button
                  onClick={() => onExecuteOrder({ sym: s.sym, side: s.bias === "BULL" ? "BUY" : "SELL", qty: 50, price: s.price, type: "MARKET", assetType: "STOCK" })}
                  style={{ background: s.bias === "BULL" ? C.green : C.red, color: "#05070B", border: "none", borderRadius: 3, padding: "2px 6px", fontSize: 9, fontWeight: 800, cursor: "pointer" }}
                >
                  {s.bias === "BULL" ? "BUY" : "SELL"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: Live Intraday Radar */}
      <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.proBorder}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: C.white }}>INTRADAY RADAR</span>
          </div>
          <span style={{ fontSize: 9, color: C.textMuted }}>REAL-TIME NSE SPIKES</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {radarPrints.map((p) => (
            <div
              key={p.id}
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
                    background: p.bias === "BULL" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                    color: p.bias === "BULL" ? C.green : C.red,
                    fontSize: 8.5,
                    fontWeight: 800,
                    padding: "1px 5px",
                    borderRadius: 2,
                  }}
                >
                  {p.event}
                </span>
              </div>
              <div style={{ fontSize: 10, color: C.textSub }}>{p.detail}</div>
              <div style={{ fontSize: 8.5, color: C.textMuted, marginTop: 4, textAlign: "right" }}>{p.time}</div>
            </div>
          ))}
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
    { id: "AGT-01", name: "Equity Fundamental DCF", worktree: "wt/fundamental-dcf", status: "COMPLETED", log: "Fair value +8.8% above spot. Order backlog 3.2x FY26E revenue; ROE 24.6%." },
    { id: "AGT-02", name: "Options & Vol Surface", worktree: "wt/vol-surface-greeks", status: "COMPLETED", log: "Call IV 20.1% vs Put IV 22.3%. 25-Delta skew favors bull call spread." },
    { id: "AGT-03", name: "Macro & FX Correlation", worktree: "wt/macro-fx-yields", status: "COMPLETED", log: "USD/INR stable; 10Y yield 6.78%. FII net cash buyers +3,420 Cr." },
    { id: "AGT-04", name: "StatArb Pair Cointegration", worktree: "wt/statarb-pairs", status: "COMPLETED", log: "Sector pair Z-score at -1.84 (mean-reverting). Historical Sharpe 1.92." },
    { id: "AGT-05", name: "VectorBT Factor Backtest", worktree: "wt/vector-backtest", status: "COMPLETED", log: "5Y walk-forward VWAP breakout: Win Rate 64.2%, Max DD -6.8%, CAGR +28.4%." },
    { id: "AGT-06", name: "Tail-Risk & VaR Sentinel", worktree: "wt/risk-var-stress", status: "COMPLETED", log: "99% 1D VaR at 1.14% (within 2.0% institutional limit)." },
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

      {/* Fincept MCP Protocol Bus */}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 10 }}>
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>FINCEPT MCP BUS ENDPOINTS</div>
          {["mcp.yahoo_l2_quote", "mcp.nse_option_chain", "mcp.backtest_vector", "mcp.portfolio_var_monte_carlo", "mcp.fii_dii_block_tape", "mcp.maritime_ais_chokepoint"].map((t) => (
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
          <div style={{ fontSize: 11, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>JSON-RPC 2.0 PROTOCOL PAYLOAD | {selectedMcp}</div>
          <pre style={{ background: "#05070B", border: `1px solid ${C.proBorder}`, borderRadius: 4, padding: 12, color: C.green, fontSize: 11, margin: 0 }}>
            {JSON.stringify({ jsonrpc: "2.0", tool: selectedMcp, symbol: selectedSym, ltp: activeAsset.price, status: "200_OK", pcr_oi: 1.28, var_99: "1.14%" }, null, 2)}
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

  // Load from browser localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = window.localStorage.getItem("grandline_pro_journal");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setJournal(parsed);
            return;
          }
        }
      } catch {}
      // Fallback seed
      setJournal(SEED_JOURNAL_TRADES);
      window.localStorage.setItem("grandline_pro_journal", JSON.stringify(SEED_JOURNAL_TRADES));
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
      id: `JRN-${Math.floor(1000 + Math.random() * 9000)}`,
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
  onExecuteOrder,
}: {
  prices: any[];
  watchlist: any[];
  setWatchlist: React.Dispatch<React.SetStateAction<any[]>>;
  selectedSym: string;
  setSelectedSym: (sym: string) => void;
  activeAsset: any;
  onExecuteOrder: (order: ExecuteOrderPayload) => void;
}) {
  const [chartRange, setChartRange] = useState("1d");
  const [orderSide, setOrderSide] = useState<"BUY" | "SELL">("BUY");
  const [algoType, setAlgoType] = useState("VWAP");
  const [qty, setQty] = useState("250");
  const [limitOverride, setLimitOverride] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  const baseP = Number(activeAsset?.price) || 842.35;
  const effectiveExecPrice = Number(limitOverride) > 0 ? Number(limitOverride) : baseP;

  const obSetup = useMemo(() => {
    const p = baseP > 0 ? baseP : 1000;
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
            const price = Number(live?.price || w.base || 100);
            const pct = Number(live?.pct || 0);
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
                  <div style={{ fontSize: 9.5, color: C.textMuted }}>{w.cat || "EQUITY"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.text, fontWeight: 600 }}>
                    ₹{price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: 10, color: pct >= 0 ? C.green : C.red }}>
                    {pct >= 0 ? "+" : ""}{pct}%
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
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: C.white }}>{activeAsset?.sym}</span>
              <Tag color={C.proBlueLight}>DMA MARKET DEPTH &amp; ORDERBLOCK FEED</Tag>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.white }}>
                ₹{Number(activeAsset?.price || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </span>
              <span style={{ fontSize: 11, color: (activeAsset?.pct || 0) >= 0 ? C.green : C.red, marginLeft: 8, fontWeight: 600 }}>
                {(activeAsset?.pct || 0) >= 0 ? "+" : ""}{activeAsset?.pct || 0}%
              </span>
            </div>
          </div>

          {/* COMPACT ORDER BLOCK TELEMETRY BAR ABOVE CHART */}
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
              <span style={{ color: C.textMuted }}>RESISTANCE: </span>
              <strong style={{ color: C.red }}>₹{obSetup.resistance.toFixed(2)}</strong>
            </div>
            <div>
              <span style={{ color: C.textMuted }}>ORDER BLOCK: </span>
              <strong style={{ color: C.green }}>
                ₹{obSetup.obLow.toFixed(2)}–{obSetup.obHigh.toFixed(2)}
              </strong>
            </div>
            <div>
              <span style={{ color: C.textMuted }}>SUPPORT: </span>
              <strong style={{ color: C.proBlueLight }}>₹{obSetup.support.toFixed(2)}</strong>
            </div>
            <div>
              <span style={{ color: C.textMuted }}>LIQUIDITY TRAP: </span>
              <strong style={{ color: C.amber }}>₹{obSetup.liquidityTrap.toFixed(2)}</strong>
            </div>
          </div>

          {/* TIMEFRAME BUTTONS */}
          <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
            {[
              { l: "1D", r: "1d" },
              { l: "5D", r: "5d" },
              { l: "1M", r: "1mo" },
              { l: "6M", r: "6mo" },
              { l: "1Y", r: "1y" },
            ].map((tf) => (
              <button
                key={tf.r}
                onClick={() => setChartRange(tf.r)}
                style={{
                  background: chartRange === tf.r ? C.proBlue : "transparent",
                  color: chartRange === tf.r ? C.white : C.textSub,
                  border: `1px solid ${chartRange === tf.r ? C.proBlueLight : C.proBorder}`,
                  borderRadius: 3,
                  padding: "3px 9px",
                  fontSize: 10,
                  cursor: "pointer",
                  fontFamily: FONT_MONO,
                  fontWeight: 700,
                }}
              >
                {tf.l}
              </button>
            ))}
          </div>

          {/* CANDLESTICK / PRICE CHART */}
          <InteractiveStockChart
            symbol={activeAsset?.sym || "NIFTY"}
            currentPrice={activeAsset?.price || 1000}
            range={chartRange}
            isPro={true}
            height={240}
            onExecuteOrder={onExecuteOrder}
          />
        </div>

        {/* OPTIONS CHAIN & GREEKS MATRIX */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: C.proBlueLight }}>
              OPTIONS CHAIN &amp; GREEKS MATRIX ({activeAsset?.sym})
            </span>
            <span style={{ fontSize: 9.5, color: C.textMuted }}>ATM ±2 STRIKES</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1.5fr 1fr 1fr",
              fontSize: 10,
              color: C.textSub,
              borderBottom: `1px solid ${C.proBorder}`,
              paddingBottom: 4,
              marginBottom: 4,
              fontWeight: 700,
            }}
          >
            <span>CALL IV</span>
            <span>DELTA</span>
            <span style={{ textAlign: "center" }}>STRIKE</span>
            <span style={{ textAlign: "right" }}>GAMMA</span>
            <span style={{ textAlign: "right" }}>PUT IV</span>
          </div>
          {[-2, -1, 0, 1, 2].map((offset) => {
            const strike = Math.round(baseP * (1 + offset * 0.01));
            const isAtm = offset === 0;
            return (
              <div
                key={offset}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1.5fr 1fr 1fr",
                  fontSize: 11,
                  padding: "5px 4px",
                  background: isAtm ? C.proBlueGlow : "transparent",
                  borderBottom: `1px solid rgba(21,31,48,0.5)`,
                }}
              >
                <span style={{ color: C.green, fontWeight: 600 }}>{(20.5 - offset * 0.6).toFixed(1)}%</span>
                <span style={{ color: C.textSub }}>{(0.5 - offset * 0.12).toFixed(2)}</span>
                <span style={{ textAlign: "center", fontWeight: 700, color: isAtm ? C.proBlueLight : C.white }}>
                  {strike} {isAtm ? "ATM" : ""}
                </span>
                <span style={{ textAlign: "right", color: C.textSub }}>0.04</span>
                <span style={{ textAlign: "right", color: C.red, fontWeight: 600 }}>{(22.1 + offset * 0.5).toFixed(1)}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: 20-LEVEL L2 DEPTH + ALGO ROUTER */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <MarketDepthWidget
          symbol={activeAsset?.sym || "NIFTY"}
          ltp={baseP}
          exchange="NSE"
          onSelectPriceLevel={(clickedPrice, suggestedSide) => {
            setLimitOverride(String(clickedPrice));
            setOrderSide(suggestedSide);
          }}
        />

        {/* ALGO & DMA EXECUTION ROUTER */}
        <div style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.proBlueLight, marginBottom: 8 }}>
            ALGO &amp; DMA EXECUTION ROUTER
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

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.textSub, marginBottom: 8, padding: "4px 0", borderTop: `1px solid ${C.proBorder}` }}>
            <span>EST. ORDER VALUE:</span>
            <strong style={{ color: C.white }}>
              ₹{(Math.max(1, Number(qty) || 1) * effectiveExecPrice).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </strong>
          </div>

          <button
            onClick={() => {
              onExecuteOrder({
                sym: activeAsset?.sym || "NIFTY",
                side: orderSide,
                qty: Math.max(1, Number(qty) || 1),
                price: effectiveExecPrice,
                type: `ALGO_${algoType}`,
                assetType: "STOCK",
              });
              setToast(`ROUTED [${algoType}]: ${orderSide} ${qty} ${activeAsset?.sym} @ ₹${effectiveExecPrice.toFixed(2)}`);
              setTimeout(() => setToast(null), 3500);
            }}
            style={{
              width: "100%",
              background: orderSide === "BUY" ? C.green : C.red,
              color: "#05070B",
              border: "none",
              padding: "9px",
              borderRadius: 4,
              fontWeight: 800,
              fontSize: 11.5,
              cursor: "pointer",
              fontFamily: FONT_MONO,
            }}
          >
            TRANSMIT {algoType} {orderSide} @ ₹{effectiveExecPrice.toFixed(2)}
          </button>

          {toast && (
            <div
              style={{
                marginTop: 8,
                padding: "7px",
                background: "rgba(16,185,129,0.12)",
                border: `1px solid ${C.green}`,
                borderRadius: 4,
                color: C.green,
                fontSize: 10.5,
              }}
            >
              {toast}
            </div>
          )}
        </div>
      </div>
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
  selectedSym,
  setSelectedSym,
  onExecuteOrder,
  onDowngrade,
}: any) {
  const [workspace, setWorkspace] = useState<ProWorkspace>("L2_DESK");
  const [cmdInput, setCmdInput] = useState("");
  const [newsRegionFilter, setNewsRegionFilter] = useState<"ALL" | "INDIA" | "US">("ALL");

  // Shared state for Workspace F3 X-Ray
  const [activeHoverSym, setActiveHoverSym] = useState<string | null>(null);
  const [pinnedSym, setPinnedSym] = useState<string | null>(null);

  const activeAsset = useMemo(() => {
    return prices.find((p: any) => p.sym === selectedSym) || prices[0] || { sym: selectedSym, price: 22706.65, change: 0, pct: 0, cat: "EQUITY" };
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
      <form onSubmit={handleCommand} style={{ background: C.proPanel, border: `1px solid ${C.proBorder}`, borderRadius: 6, padding: "5px 10px", display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ background: C.proBlue, color: C.white, fontWeight: 700, fontSize: 9.5, padding: "2px 6px", borderRadius: 3 }}>CMD</span>
        <input
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          placeholder="Type symbol (e.g. RELIANCE.NS, HAL.NS) or F1-F6 + Enter..."
          style={{ flex: 1, background: "transparent", border: "none", color: C.proBlueLight, fontSize: 11.5, fontFamily: FONT_MONO, outline: "none" }}
        />
        <button type="button" onClick={onDowngrade} style={{ background: "transparent", border: `1px solid ${C.proBorder}`, color: C.textSub, padding: "3px 8px", borderRadius: 3, fontSize: 9.5, cursor: "pointer", fontFamily: FONT_MONO }}>
          STANDARD VIEW
        </button>
      </form>

      {/* Active Workspace View Rendering */}
      {workspace === "L2_DESK" && (
        <L2MarketDepthTerminalView
          prices={prices}
          watchlist={watchlist}
          setWatchlist={setWatchlist}
          selectedSym={selectedSym}
          setSelectedSym={setSelectedSym}
          activeAsset={activeAsset}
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
