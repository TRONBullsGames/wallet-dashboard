'use strict';

/**
 * Tiny localhost-only HTTP server (Node http, no dependencies).
 *
 * Serves:
 *   GET /                 single-file dashboard HTML
 *   GET /api/chains       list of chains for ?mode=testnet|mainnet
 *   GET /api/balance?chain=<id>&address=<addr>&token=<optional>
 *                         proxies to src/balances.js (avoids browser CORS
 *                         issues with direct RPC calls from the page)
 *
 * Binds 127.0.0.1 only. Port from env PORT, default 8787.
 * Read-only: no keys, no seeds, no signing, no funds.
 */

const http = require('node:http');
const { getChains, getMode, isMainnetEnabled } = require('./config');
const { getBalance } = require('./balances');
const { listTestnetChains } = require('./chains');

const HOST = '127.0.0.1';
const DEFAULT_PORT = 8787;

const DASHBOARD_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Wallet Dashboard — Testnet First</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 640px; margin: 2rem auto; padding: 0 1rem; }
  .banner { background: #fff3cd; border: 2px solid #e6a700; padding: 0.75rem 1rem; font-weight: 700; text-align: center; border-radius: 8px; }
  .banner.mainnet { background: #f8d7da; border-color: #c00; }
  label { display: block; margin: 1rem 0 0.25rem; font-weight: 600; }
  input, select, button { width: 100%; padding: 0.6rem; font-size: 1rem; box-sizing: border-box; }
  button { margin-top: 1rem; cursor: pointer; }
  #result { margin-top: 1rem; padding: 1rem; border: 1px solid #ccc; border-radius: 8px; white-space: pre-wrap; word-break: break-all; }
  .warn { color: #900; font-weight: 600; }
  small { color: #555; }
</style>
</head>
<body>
<div id="banner" class="banner">⚠ TESTNET — read-only balances. No seeds, no private keys, no signing.</div>
<h1>Multi-chain wallet dashboard</h1>
<p><small>Read-only. Paste a <strong>public address</strong> only. This page never asks for a seed phrase or private key — if anything does, stop.</small></p>

<label for="mode">Network mode</label>
<select id="mode">
  <option value="testnet" selected>Testnet (default)</option>
  <option value="mainnet">Mainnet (disabled in this build unless explicitly enabled)</option>
</select>

<label for="chain">Chain</label>
<select id="chain"></select>

<label for="address">Public address</label>
<input id="address" type="text" placeholder="e.g. 0x0000000000000000000000000000000000000000" autocomplete="off" spellcheck="false">

<label for="token">ERC-20 token contract (EVM chains only, optional)</label>
<input id="token" type="text" placeholder="e.g. 0x0000000000000000000000000000000000000000" autocomplete="off" spellcheck="false">

<button id="check">Check balance</button>
<div id="result">Enter an address and press “Check balance”.</div>

<script>
const TESTNET_CHAINS = ${JSON.stringify(listTestnetChains().map((c) => ({ id: c.id, name: c.name })))};
const chainSel = document.getElementById('chain');
const modeSel = document.getElementById('mode');
const banner = document.getElementById('banner');
const result = document.getElementById('result');

function fillChains() {
  chainSel.innerHTML = '';
  for (const c of TESTNET_CHAINS) {
    const o = document.createElement('option');
    o.value = c.id; o.textContent = c.name;
    chainSel.appendChild(o);
  }
}
fillChains();

modeSel.addEventListener('change', () => {
  if (modeSel.value === 'mainnet') {
    banner.textContent = '⚠ MAINNET is disabled in this build unless explicitly enabled on the server. Staying on testnet.';
    banner.classList.add('mainnet');
    modeSel.value = 'testnet';
    setTimeout(() => {
      banner.textContent = '⚠ TESTNET — read-only balances. No seeds, no private keys, no signing.';
      banner.classList.remove('mainnet');
    }, 4000);
  }
});

document.getElementById('check').addEventListener('click', async () => {
  const chain = chainSel.value;
  const address = document.getElementById('address').value.trim();
  const token = document.getElementById('token').value.trim();
  if (!address) { result.textContent = 'Enter a public address first.'; return; }
  result.textContent = 'Checking…';
  try {
    const q = new URLSearchParams({ chain, address });
    if (token) q.set('token', token);
    const res = await fetch('/api/balance?' + q.toString());
    const data = await res.json();
    result.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    result.textContent = 'Request failed: ' + e.message;
  }
});
</script>
</body>
</html>`;

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(DASHBOARD_HTML);
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/chains') {
    try {
      const mode = url.searchParams.get('mode') || getMode();
      const chains = getChains(mode).map((c) => ({
        id: c.id,
        name: c.name,
        family: c.family,
        nativeSymbol: c.nativeSymbol,
        testnet: c.testnet,
        explorer: c.explorer,
      }));
      sendJson(res, 200, { mode, mainnetEnabled: isMainnetEnabled(), chains });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/balance') {
    const chain = url.searchParams.get('chain') || '';
    const address = url.searchParams.get('address') || '';
    const token = url.searchParams.get('token') || undefined;
    if (!chain || !address) {
      sendJson(res, 400, { error: 'Query params chain and address are required' });
      return;
    }
    const out = await getBalance(chain, address, token);
    sendJson(res, out.error ? 502 : 200, out);
    return;
  }
  sendJson(res, 404, { error: 'Not found' });
}

function createServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
      sendJson(res, 500, { error: err && err.message ? err.message : String(err) });
    });
  });
}

function startServer(port = Number(process.env.PORT) || DEFAULT_PORT) {
  const server = createServer();
  server.listen(port, HOST, () => {
    console.log(`[wallet-dashboard] Listening on http://${HOST}:${port} (localhost only, testnet-first)`);
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { createServer, startServer, HOST, DEFAULT_PORT, DASHBOARD_HTML };
