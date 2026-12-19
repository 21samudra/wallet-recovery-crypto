export type BnbChainId = 'bsc' | 'bsc-testnet' | 'opbnb';

export interface BnbChainConfig {
  id: BnbChainId;
  name: string;
  shortName: string;
  chainId: number;
  symbol: string;
  rpcUrl: string;
  fallbackRpcUrl: string;
  explorerUrl: string;
}

export const BNB_CHAINS: Record<BnbChainId, BnbChainConfig> = {
  bsc: {
    id: 'bsc',
    name: 'BNB Smart Chain',
    shortName: 'BSC Mainnet',
    chainId: 56,
    symbol: 'BNB',
    rpcUrl: 'https://bsc-rpc.publicnode.com',
    fallbackRpcUrl: 'https://bsc-dataseed.binance.org',
    explorerUrl: 'https://bscscan.com',
  },
  'bsc-testnet': {
    id: 'bsc-testnet',
    name: 'BSC Testnet',
    shortName: 'BSC Testnet',
    chainId: 97,
    symbol: 'tBNB',
    rpcUrl: 'https://data-seed-prebsc-1-s1.binance.org:8545',
    fallbackRpcUrl: 'https://bsc-testnet-rpc.publicnode.com',
    explorerUrl: 'https://testnet.bscscan.com',
  },
  opbnb: {
    id: 'opbnb',
    name: 'opBNB Mainnet',
    shortName: 'opBNB',
    chainId: 204,
    symbol: 'BNB',
    rpcUrl: 'https://opbnb-mainnet-rpc.bnbchain.org',
    fallbackRpcUrl: 'https://opbnb-rpc.publicnode.com',
    explorerUrl: 'https://opbnbscan.com',
  },
};

export type WalletInputKind =
  | 'empty'
  | 'valid_address'
  | 'seed_phrase_blocked'
  | 'private_key_blocked'
  | 'invalid_format';

export interface WalletInputCheck {
  kind: WalletInputKind;
  sanitized: string;
  message?: string;
}

export function isValidEvmAddress(addr: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(addr.trim());
}

/**
 * Strictly accepts ONLY a public 0x EVM address. Actively detects and rejects
 * multi-word seed phrases and 64-hex-character private keys before any lookup.
 */
export function classifyWalletInput(raw: string): WalletInputCheck {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'empty', sanitized: '' };
  }

  // Block multi-word seed phrases
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    return {
      kind: 'seed_phrase_blocked',
      sanitized: trimmed,
      message:
        'Security block: Never enter a seed phrase here. Revoke & Escape Radar only accepts a public 0x wallet address.',
    };
  }

  // Block raw or 0x-prefixed 64-hex private keys (32 bytes)
  if (/^(0x)?[a-fA-F0-9]{64}$/.test(trimmed)) {
    return {
      kind: 'private_key_blocked',
      sanitized: trimmed,
      message:
        'Security block: That looks like a private key (64 hex characters). Clear this field immediately and paste only a 42-character public 0x address.',
    };
  }

  if (isValidEvmAddress(trimmed)) {
    return { kind: 'valid_address', sanitized: trimmed };
  }

  return {
    kind: 'invalid_format',
    sanitized: trimmed,
    message: 'Enter a valid 42-character public EVM address starting with 0x.',
  };
}

export interface BnbBalanceResult {
  status: 'ok' | 'error' | 'offline';
  formatted: string;
  numeric: number | null;
  source: 'proxy' | 'rpc' | 'none';
}

function formatWeiToBnb(hexWei: string, symbol: string): { formatted: string; numeric: number } | null {
  if (!hexWei || !hexWei.startsWith('0x')) return null;
  try {
    const wei = BigInt(hexWei);
    const whole = wei / 1000000000000000000n;
    const rem = wei % 1000000000000000000n;
    const numeric = Number(whole) + Number(rem) / 1e18;
    const display = numeric === 0 ? '0.0000' : numeric < 0.0001 ? '<0.0001' : numeric.toFixed(4);
    return { formatted: `${display} ${symbol}`, numeric };
  } catch {
    return null;
  }
}

async function queryEvmRpcBalance(url: string, addr: string, symbol: string): Promise<BnbBalanceResult | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getBalance',
        params: [addr, 'latest'],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string };
    const parsed = data.result ? formatWeiToBnb(data.result, symbol) : null;
    if (!parsed) return null;
    return {
      status: 'ok',
      formatted: parsed.formatted,
      numeric: parsed.numeric,
      source: 'rpc',
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchBnbBalance(chain: BnbChainId, rawAddress: string): Promise<BnbBalanceResult> {
  const check = classifyWalletInput(rawAddress);
  if (check.kind !== 'valid_address') {
    return { status: 'error', formatted: 'Invalid 0x address', numeric: null, source: 'none' };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline', formatted: 'Offline', numeric: null, source: 'none' };
  }

  const config = BNB_CHAINS[chain];

  // Try Express / Netlify Function proxy first
  try {
    const res = await fetch(
      `/api/balance?coin=BNB&chain=${encodeURIComponent(chain)}&address=${encodeURIComponent(check.sanitized)}`
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { balance?: string };
      if (data.balance && data.balance !== 'ERROR' && data.balance !== 'NOT FOUND' && data.balance !== 'EMPTY') {
        const numeric = Number.parseFloat(data.balance.replace(/[^0-9.]/g, ''));
        return {
          status: 'ok',
          formatted: data.balance,
          numeric: Number.isFinite(numeric) ? numeric : null,
          source: 'proxy',
        };
      }
    }
  } catch {
    // Fall back to direct public BNB Chain RPC
  }

  const primary = await queryEvmRpcBalance(config.rpcUrl, check.sanitized, config.symbol);
  if (primary) return primary;

  const fallback = await queryEvmRpcBalance(config.fallbackRpcUrl, check.sanitized, config.symbol);
  if (fallback) return fallback;

  return { status: 'error', formatted: 'RPC unavailable', numeric: null, source: 'none' };
}
