const BNB_RPC_CONFIG: Record<string, { urls: string[]; symbol: string }> = {
  bsc: {
    urls: ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org'],
    symbol: 'BNB',
  },
  'bsc-testnet': {
    urls: ['https://data-seed-prebsc-1-s1.binance.org:8545', 'https://bsc-testnet-rpc.publicnode.com'],
    symbol: 'tBNB',
  },
  opbnb: {
    urls: ['https://opbnb-mainnet-rpc.bnbchain.org', 'https://opbnb-rpc.publicnode.com'],
    symbol: 'BNB',
  },
};

function isValidAddressFormat(coin: string, addr: string): boolean {
  if (!addr || addr.length > 128) return false;
  if (coin === 'ETH' || coin === 'BNB') return /^0x[a-fA-F0-9]{40}$/.test(addr);
  if (coin === 'BTC') return /^[a-zA-Z0-9]{25,90}$/.test(addr);
  if (coin === 'SOL') return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr);
  return false;
}

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function lookupBnbBalance(addr: string, chain: string): Promise<string> {
  const config = BNB_RPC_CONFIG[chain] || BNB_RPC_CONFIG.bsc;
  for (const rpcUrl of config.urls) {
    try {
      const rpc = await fetchWithTimeout(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getBalance',
          params: [addr, 'latest'],
        }),
      });
      if (!rpc.ok) continue;
      const data = (await rpc.json()) as { result?: string };
      if (typeof data.result === 'string' && data.result.startsWith('0x')) {
        const wei = BigInt(data.result);
        const whole = wei / 1000000000000000000n;
        const rem = wei % 1000000000000000000n;
        const value = Number(whole) + Number(rem) / 1e18;
        const display = value === 0 ? '0.0000' : value < 0.0001 ? '<0.0001' : value.toFixed(4);
        return `${display} ${config.symbol}`;
      }
    } catch {
      // Try next RPC
    }
  }
  return 'NOT FOUND';
}

async function lookupSolBalance(addr: string): Promise<string> {
  const r = await fetchWithTimeout('https://api.mainnet-beta.solana.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getBalance',
      params: [addr],
    }),
  });
  const d = (await r.json()) as { result?: { value?: number } };
  if (d.result && typeof d.result.value === 'number') {
    return `${(d.result.value / 1e9).toFixed(4)} SOL`;
  }
  return 'NOT FOUND';
}

async function lookupBtcBalance(addr: string): Promise<string> {
  try {
    const r = await fetchWithTimeout(
      `https://blockchain.info/q/addressbalance/${encodeURIComponent(addr)}`
    );
    if (r.ok) {
      const text = (await r.text()).trim();
      const satoshis = Number(text);
      if (text !== '' && Number.isFinite(satoshis)) {
        return `${(satoshis / 1e8).toFixed(4)} BTC`;
      }
    }
  } catch {
    // Fallback to Blockstream API
  }

  const fallback = await fetchWithTimeout(
    `https://blockstream.info/api/address/${encodeURIComponent(addr)}`
  );
  if (!fallback.ok) return 'NOT FOUND';
  const data = (await fallback.json()) as {
    chain_stats?: { funded_txo_sum?: number; spent_txo_sum?: number };
  };
  if (
    data.chain_stats &&
    typeof data.chain_stats.funded_txo_sum === 'number' &&
    typeof data.chain_stats.spent_txo_sum === 'number'
  ) {
    const sats = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum;
    return `${(sats / 1e8).toFixed(4)} BTC`;
  }
  return 'NOT FOUND';
}

async function lookupEthBalance(addr: string): Promise<string> {
  try {
    const r = await fetchWithTimeout(
      `https://api.blockcypher.com/v1/eth/main/addrs/${encodeURIComponent(addr)}/balance`
    );
    if (r.ok) {
      const d = (await r.json()) as { balance?: number };
      if (typeof d.balance === 'number') {
        return `${(d.balance / 1e18).toFixed(4)} ETH`;
      }
    }
  } catch {
    // Fallback to public Ethereum JSON-RPC
  }

  const rpc = await fetchWithTimeout('https://ethereum-rpc.publicnode.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_getBalance',
      params: [addr, 'latest'],
    }),
  });
  if (!rpc.ok) return 'NOT FOUND';
  const data = (await rpc.json()) as { result?: string };
  if (typeof data.result === 'string' && data.result.startsWith('0x')) {
    const wei = BigInt(data.result);
    const whole = wei / 1000000000000000000n;
    const rem = wei % 1000000000000000000n;
    const frac = Number(rem) / 1e18;
    return `${(Number(whole) + frac).toFixed(4)} ETH`;
  }
  return 'NOT FOUND';
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const coin = (url.searchParams.get('coin') || '').toUpperCase();
  const chain = (url.searchParams.get('chain') || 'bsc').toLowerCase();
  const addr = (url.searchParams.get('address') || '').trim();

  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  if (!addr) {
    return new Response(JSON.stringify({ balance: 'EMPTY' }), { status: 200, headers });
  }

  if (coin !== 'BTC' && coin !== 'ETH' && coin !== 'SOL' && coin !== 'BNB') {
    return new Response(JSON.stringify({ balance: 'ERROR' }), { status: 400, headers });
  }

  if (!isValidAddressFormat(coin, addr)) {
    return new Response(JSON.stringify({ balance: 'NOT FOUND' }), { status: 200, headers });
  }

  try {
    let balance = 'NOT FOUND';
    if (coin === 'BNB') {
      balance = await lookupBnbBalance(addr, chain);
    } else if (coin === 'SOL') {
      balance = await lookupSolBalance(addr);
    } else if (coin === 'BTC') {
      balance = await lookupBtcBalance(addr);
    } else if (coin === 'ETH') {
      balance = await lookupEthBalance(addr);
    }
    return new Response(JSON.stringify({ balance }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ balance: 'ERROR' }), { status: 200, headers });
  }
}
