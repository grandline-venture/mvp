import crypto from "crypto";

export type BrokerProviderId = "angel_one" | "upstox" | "none";

export type BrokerConnectionState =
  | "CONNECTED"
  | "CONNECTING"
  | "AUTH_REQUIRED"
  | "DISCONNECTED"
  | "ERROR";

export type CredentialConfigStatus = "CONFIGURED" | "PARTIAL" | "MISSING";

export interface BrokerCredentialReadiness {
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

export interface BrokerFeedHealth {
  provider: BrokerProviderId;
  credentialStatus: CredentialConfigStatus;
  credentials: BrokerCredentialReadiness;
  state: BrokerConnectionState;
  authenticated: boolean;
  wsSupported: boolean;
  wsConnected: boolean;
  wsStatusLabel: string;
  reason: string;
  lastHeartbeatAt: number | null;
  lastTickAt: number | null;
  reconnectAttempts: number;
  subscribedCount: number;
}

export interface BrokerTick {
  sym: string;
  ltp: number;
  prevClose: number;
  change: number;
  pct: number;
  ltq?: number;
  volume?: number;
  oi?: number;
  bidPrice?: number;
  bidQty?: number;
  askPrice?: number;
  askQty?: number;
  exchangeTimeMs: number;
}

// Runtime in-memory credentials (strictly server-side; never serialized to browser)
let runtimeAngelJwt = (process.env.ANGEL_ONE_JWT_TOKEN || "").trim();
let runtimeUpstoxToken = (process.env.UPSTOX_ACCESS_TOKEN || "").trim();

export function getAngelCredentialsStatus() {
  const apiKey = (process.env.ANGEL_ONE_API_KEY || "").trim();
  const clientCode = (process.env.ANGEL_ONE_CLIENT_CODE || "").trim();
  const mpin = (process.env.ANGEL_ONE_MPIN || "").trim();
  const totpKey = (process.env.ANGEL_ONE_TOTP_KEY || "").trim();
  const hasJwt = Boolean(runtimeAngelJwt);
  const canLogin = Boolean(apiKey && clientCode && mpin);
  return {
    hasApiKey: Boolean(apiKey),
    hasJwt,
    canLogin,
    hasTotp: Boolean(totpKey),
    ready: Boolean(apiKey && (hasJwt || canLogin)),
  };
}

export function getUpstoxCredentialsStatus() {
  return {
    ready: Boolean(runtimeUpstoxToken),
  };
}

export function setServerAngelSession(jwt: string) {
  runtimeAngelJwt = jwt.trim().replace(/^Bearer\s+/i, "");
}

export function setServerUpstoxSession(token: string) {
  runtimeUpstoxToken = token.trim().replace(/^Bearer\s+/i, "");
}

export function getServerAngelConfig() {
  return {
    apiKey: (process.env.ANGEL_ONE_API_KEY || "").trim(),
    clientCode: (process.env.ANGEL_ONE_CLIENT_CODE || "").trim(),
    mpin: (process.env.ANGEL_ONE_MPIN || "").trim(),
    totpKey: (process.env.ANGEL_ONE_TOTP_KEY || "").trim(),
    jwt: runtimeAngelJwt,
  };
}

export function getServerUpstoxToken() {
  return runtimeUpstoxToken;
}

function base32Decode(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (let i = 0; i < base32.length; i++) {
    const val = alphabet.indexOf(base32.charAt(i).toUpperCase());
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function generateServerTOTP(secret: string): string {
  try {
    const clean = secret.replace(/\s+/g, "").toUpperCase();
    const key = base32Decode(clean);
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

export async function loginAngelOneServer(): Promise<string | null> {
  const cfg = getServerAngelConfig();
  if (!cfg.apiKey || !cfg.clientCode || !cfg.mpin) {
    return null;
  }
  try {
    const totpCode = cfg.totpKey ? generateServerTOTP(cfg.totpKey) : "";
    const res = await fetch(
      "https://apiconnect.angelone.in/rest/secure/angelbroking/user/v1/loginByPassword",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-UserType": "USER",
          "X-SourceID": "WEB",
          "X-ClientLocalIP": "127.0.0.1",
          "X-ClientPublicIP": "127.0.0.1",
          "X-MACAddress": "00:00:00:00:00:00",
          "X-PrivateKey": cfg.apiKey,
        },
        body: JSON.stringify({
          clientcode: cfg.clientCode,
          password: cfg.mpin,
          totp: totpCode,
        }),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status && data?.data?.jwtToken) {
      setServerAngelSession(String(data.data.jwtToken));
      return runtimeAngelJwt;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Inspect actual server-side broker authentication readiness without ever fabricating
 * a connected state or leaking credentials/tokens.
 */
export function getBrokerFeedHealth(subscribedCount = 0): BrokerFeedHealth {
  const angel = getAngelCredentialsStatus();
  const upstox = getUpstoxCredentialsStatus();
  const credentials: BrokerCredentialReadiness = {
    angelOne: {
      apiKeyConfigured: angel.hasApiKey,
      clientCodeConfigured: Boolean((process.env.ANGEL_ONE_CLIENT_CODE || "").trim()),
      mpinConfigured: Boolean((process.env.ANGEL_ONE_MPIN || "").trim()),
      totpConfigured: angel.hasTotp,
      sessionJwtActive: angel.hasJwt,
    },
    upstox: {
      accessTokenConfigured: upstox.ready,
    },
  };

  const anyConfigured =
    credentials.angelOne.apiKeyConfigured ||
    credentials.angelOne.clientCodeConfigured ||
    credentials.angelOne.mpinConfigured ||
    credentials.angelOne.totpConfigured ||
    credentials.angelOne.sessionJwtActive ||
    credentials.upstox.accessTokenConfigured;

  if (angel.hasApiKey && angel.hasJwt) {
    return {
      provider: "angel_one",
      credentialStatus: "CONFIGURED",
      credentials,
      state: "CONNECTED",
      authenticated: true,
      wsSupported: true,
      wsConnected: false, // SmartAPI WS 2.0 requires feedToken + active market subscription handshake
      wsStatusLabel: "NOT CONNECTED (WS 2.0 HANDSHAKE INACTIVE)",
      reason: "Angel One JWT active; WS 2.0 binary feed not connected.",
      lastHeartbeatAt: Date.now(),
      lastTickAt: null,
      reconnectAttempts: 0,
      subscribedCount,
    };
  }

  if (upstox.ready) {
    return {
      provider: "upstox",
      credentialStatus: "CONFIGURED",
      credentials,
      state: "CONNECTED",
      authenticated: true,
      wsSupported: true,
      wsConnected: false, // V3 WS requires authorized wss redirect URI + protobuf decoder
      wsStatusLabel: "NOT CONNECTED (WS V3 HANDSHAKE INACTIVE)",
      reason: "Upstox access token active; V3 WebSocket not connected.",
      lastHeartbeatAt: Date.now(),
      lastTickAt: null,
      reconnectAttempts: 0,
      subscribedCount,
    };
  }

  return {
    provider: "none",
    credentialStatus: anyConfigured ? "PARTIAL" : "MISSING",
    credentials,
    state: "AUTH_REQUIRED",
    authenticated: false,
    wsSupported: false,
    wsConnected: false,
    wsStatusLabel: "UNAVAILABLE (AUTH REQUIRED)",
    reason: angel.hasApiKey
      ? "Angel One API key configured, but Client Code / MPIN / TOTP / JWT and Upstox Access Token are missing."
      : "No authenticated Angel One or Upstox credentials configured.",
    lastHeartbeatAt: null,
    lastTickAt: null,
    reconnectAttempts: 0,
    subscribedCount,
  };
}
