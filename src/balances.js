'use strict';

/**
 * Balance fetchers — read-only, public RPCs only.
 *
 * - Uses global fetch with AbortController (~10 s timeout per attempt).
 * - Falls back through the chain's RPC URL list.
 * - NEVER throws uncaught: every failure is returned as { error: string }.
 * - NEVER asks for, accepts, stores, or logs a seed phrase or private key.
 *   Only public addresses are sent to public RPC endpoints.
 */

const { getChain } = require('./chains');
const { validateAddress } = require('./validate');
const { formatBalance } = require('./format');

const DEFAULT_TIMEOUT_MS = 10_000;

function errorResult(chain, address, message, extra = {}) {
  return { chain, address, error: message, ...extra };
}

/** fetch with a timeout; rejects on timeout / network error / non-2xx. */
async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await globalThis.fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const res = await fetchWithTimeout(url, options, timeoutMs);
  return res.json();
}

/** Generic JSON-RPC POST; throws if the endpoint returns an RPC error. */
async function jsonRpc(url, method, params, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const body = await fetchJson(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    },
    timeoutMs,
  );
  if (body && body.error) {
    throw new Error(`RPC error from ${url}: ${body.error.message || JSON.stringify(body.error)}`);
  }
  if (!body || !('result' in body)) throw new Error(`Malformed JSON-RPC response from ${url}`);
  return body.result;
}

function hexToBigInt(hex) {
  if (typeof hex !== 'string') throw new Error(`Expected hex string, got ${typeof hex}`);
  return BigInt(hex);
}

/** Try each RPC URL in order until one succeeds; return last error if all fail. */
async function tryRpcUrls(rpcUrls, attempt) {
  let lastError = null;
  for (const url of rpcUrls) {
    try {
      return await attempt(url);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('All RPC endpoints failed');
}

// ---- Per-family fetchers (each returns { raw, decimals, symbol, ... } or throws) ----

async function fetchEvmBalance(chain, address, token, timeoutMs) {
  const decimalsDefault = chain.nativeDecimals ?? 18;
  if (!token) {
    const hex = await tryRpcUrls(chain.rpcUrls, (url) =>
      jsonRpc(url, 'eth_getBalance', [address, 'latest'], timeoutMs),
    );
    const raw = hexToBigInt(hex);
    return {
      raw: raw.toString(),
      decimals: decimalsDefault,
      symbol: chain.nativeSymbol,
      formatted: formatBalance(raw, decimalsDefault, chain.nativeSymbol),
      asset: 'native',
    };
  }
  // ERC-20: balanceOf(address) + decimals()
  const tokenCheck = validateAddress('evm', token);
  if (!tokenCheck.valid) throw new Error(`Invalid token address: ${tokenCheck.reason}`);
  const stripped = address.slice(2).toLowerCase();
  const data = `0x70a08231${stripped.padStart(64, '0')}`;
  const balanceHex = await tryRpcUrls(chain.rpcUrls, (url) =>
    jsonRpc(url, 'eth_call', [{ to: token, data }, 'latest'], timeoutMs),
  );
  const raw = hexToBigInt(balanceHex);
  let decimals = decimalsDefault;
  try {
    const decHex = await tryRpcUrls(chain.rpcUrls, (url) =>
      jsonRpc(url, 'eth_call', [{ to: token, data: '0x313ce567' }, 'latest'], timeoutMs),
    );
    decimals = Number(hexToBigInt(decHex));
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) decimals = decimalsDefault;
  } catch {
    decimals = decimalsDefault; // decimals() unavailable — fall back to 18
  }
  return {
    raw: raw.toString(),
    decimals,
    symbol: 'TOKEN',
    formatted: formatBalance(raw, decimals, 'TOKEN'),
    asset: 'token',
    token,
  };
}

async function fetchSolanaBalance(chain, address, timeoutMs) {
  const value = await tryRpcUrls(chain.rpcUrls, (url) =>
    jsonRpc(url, 'getBalance', [address], timeoutMs),
  );
  const lamports = value && typeof value.value === 'number' ? value.value : value;
  const raw = BigInt(lamports);
  return {
    raw: raw.toString(),
    decimals: 9,
    symbol: 'SOL',
    formatted: formatBalance(raw, 9, 'SOL'),
    asset: 'native',
  };
}

async function fetchSuiBalance(chain, address, timeoutMs) {
  const result = await tryRpcUrls(chain.rpcUrls, (url) =>
    jsonRpc(url, 'suix_getBalance', [{ owner: address, coinType: '0x2::sui::SUI' }], timeoutMs),
  );
  const raw = BigInt(result.totalBalance ?? '0');
  return {
    raw: raw.toString(),
    decimals: 9,
    symbol: 'SUI',
    formatted: formatBalance(raw, 9, 'SUI'),
    asset: 'native',
  };
}

async function fetchTronBalance(chain, address, timeoutMs) {
  const account = await tryRpcUrls(chain.rpcUrls, async (url) =>
    fetchJson(
      `${url.replace(/\/$/, '')}/wallet/getaccount`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, visible: true }),
      },
      timeoutMs,
    ),
  );
  // Unfunded / unknown accounts return {} (or an error object) — balance is 0.
  const raw = BigInt(account && typeof account.balance === 'number' ? account.balance : 0);
  return {
    raw: raw.toString(),
    decimals: 6,
    symbol: 'TRX',
    formatted: formatBalance(raw, 6, 'TRX'),
    asset: 'native',
  };
}

async function fetchTonBalance(chain, address, timeoutMs) {
  const data = await tryRpcUrls(chain.rpcUrls, async (url) =>
    fetchJson(
      `${url.replace(/\/$/, '')}/getAddressBalance?address=${encodeURIComponent(address)}`,
      {},
      timeoutMs,
    ),
  );
  if (!data || data.ok !== true) {
    throw new Error(`TON API error: ${data && data.error ? data.error : 'unexpected response'}`);
  }
  const raw = BigInt(data.result ?? '0');
  return {
    raw: raw.toString(),
    decimals: 9,
    symbol: 'TON',
    formatted: formatBalance(raw, 9, 'TON'),
    asset: 'native',
  };
}

async function fetchNearBalance(chain, address, timeoutMs) {
  const result = await tryRpcUrls(chain.rpcUrls, (url) =>
    jsonRpc(
      url,
      'query',
      { request_type: 'view_account', account_id: address, finality: 'final' },
      timeoutMs,
    ),
  );
  const raw = BigInt(result.amount ?? '0');
  return {
    raw: raw.toString(),
    decimals: 24,
    symbol: 'NEAR',
    formatted: formatBalance(raw, 24, 'NEAR'),
    asset: 'native',
  };
}

const FETCHERS = {
  evm: fetchEvmBalance,
  solana: fetchSolanaBalance,
  sui: fetchSuiBalance,
  tron: fetchTronBalance,
  ton: fetchTonBalance,
  near: fetchNearBalance,
};

/**
 * getBalance(chainId, address, token?)
 * token is only used for EVM chains (ERC-20 contract address).
 * Returns { chain, address, raw, decimals, symbol, formatted, asset, ... }
 * or { chain, address, error } — never throws.
 */
async function getBalance(chainId, address, token, options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  try {
    const chain = getChain(chainId);
    if (!chain) return errorResult(chainId, address, `Unknown chain: ${chainId}`);
    const check = validateAddress(chainId, address);
    if (!check.valid) return errorResult(chainId, address, `Invalid address: ${check.reason}`);
    if (token && chain.family !== 'evm') {
      return errorResult(chainId, address, 'Token balances are only supported on EVM chains');
    }
    const fetcher = FETCHERS[chain.family];
    if (!fetcher) return errorResult(chainId, address, `No balance fetcher for family: ${chain.family}`);
    const out = await fetcher(chain, address, token, timeoutMs);
    return { chain: chainId, address, ...out };
  } catch (err) {
    const message =
      err && err.name === 'AbortError'
        ? `Request timed out after ${timeoutMs} ms`
        : err && err.message
          ? err.message
          : String(err);
    return errorResult(chainId, address, message);
  }
}

module.exports = {
  getBalance,
  fetchWithTimeout,
  fetchJson,
  jsonRpc,
  DEFAULT_TIMEOUT_MS,
};
