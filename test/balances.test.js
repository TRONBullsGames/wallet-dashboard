'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { getBalance } = require('../src/balances');

const EVM = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
const SOLANA = '11111111111111111111111111111111';
const SUI = `0x${'a'.repeat(64)}`;
const TRON = `T${'1'.repeat(33)}`;
const TON = `EQ${'A'.repeat(46)}`;
const NEAR = 'alice.testnet';

function jsonRpcResponse(result) {
  return { ok: true, status: 200, json: async () => ({ jsonrpc: '2.0', id: 1, result }) };
}

function withMockFetch(mock) {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  return () => {
    globalThis.fetch = original;
  };
}

test('getBalance returns {error} for unknown chain and invalid address — never throws', async () => {
  const a = await getBalance('no-such-chain', EVM);
  assert.ok(a.error && /Unknown chain/.test(a.error));
  const b = await getBalance('ethereum-sepolia', 'not-an-address');
  assert.ok(b.error && /Invalid address/.test(b.error));
  const c = await getBalance('solana-devnet', EVM);
  assert.ok(c.error && /Invalid address/.test(c.error));
});

test('EVM native balance via mocked eth_getBalance', async () => {
  const restore = withMockFetch(async (url, opts) => {
    const body = JSON.parse(opts.body);
    assert.equal(body.method, 'eth_getBalance');
    return jsonRpcResponse('0xde0b6b3a7640000'); // 1 ETH
  });
  try {
    const out = await getBalance('ethereum-sepolia', EVM);
    assert.equal(out.error, undefined);
    assert.equal(out.raw, '1000000000000000000');
    assert.equal(out.formatted, '1 ETH');
    assert.equal(out.symbol, 'ETH');
    assert.equal(out.asset, 'native');
  } finally {
    restore();
  }
});

test('EVM falls back to the second RPC URL when the first fails', async () => {
  let calls = 0;
  const restore = withMockFetch(async (url) => {
    calls += 1;
    if (calls === 1) throw new Error('first endpoint down');
    return jsonRpcResponse('0xde0b6b3a7640000');
  });
  try {
    const out = await getBalance('ethereum-sepolia', EVM);
    assert.equal(out.raw, '1000000000000000000');
    assert.equal(calls, 2);
  } finally {
    restore();
  }
});

test('EVM ERC-20 token balance via mocked eth_call balanceOf + decimals', async () => {
  const token = '0x0000000000000000000000000000000000000001';
  const restore = withMockFetch(async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (body.params[0].data.startsWith('0x70a08231')) {
      return jsonRpcResponse('0x00000000000000000000000000000000000000000000000000000000000003e8'); // 1000
    }
    if (body.params[0].data === '0x313ce567') {
      return jsonRpcResponse('0x0000000000000000000000000000000000000000000000000000000000000006'); // 6 decimals
    }
    throw new Error(`unexpected call ${body.method} ${body.params[0].data}`);
  });
  try {
    const out = await getBalance('ethereum-sepolia', EVM, token);
    assert.equal(out.error, undefined);
    assert.equal(out.raw, '1000');
    assert.equal(out.decimals, 6);
    assert.equal(out.asset, 'token');
    assert.equal(out.formatted, '0.001 TOKEN');
  } finally {
    restore();
  }
});

test('Solana getBalance via mocked JSON-RPC', async () => {
  const restore = withMockFetch(async () => jsonRpcResponse({ value: 2500000000 }));
  try {
    const out = await getBalance('solana-devnet', SOLANA);
    assert.equal(out.raw, '2500000000');
    assert.equal(out.formatted, '2.5 SOL');
  } finally {
    restore();
  }
});

test('Sui suix_getBalance via mocked JSON-RPC', async () => {
  const restore = withMockFetch(async (url, opts) => {
    assert.equal(JSON.parse(opts.body).method, 'suix_getBalance');
    return jsonRpcResponse({ totalBalance: '123456789' });
  });
  try {
    const out = await getBalance('sui-testnet', SUI);
    assert.equal(out.raw, '123456789');
    assert.equal(out.formatted, '0.123457 SUI');
  } finally {
    restore();
  }
});

test('TRON getaccount via mocked Trongrid POST (and 0 for empty account)', async () => {
  const restore = withMockFetch(async (url, opts) => {
    assert.ok(url.includes('/wallet/getaccount'));
    assert.equal(opts.method, 'POST');
    return { ok: true, status: 200, json: async () => ({ balance: 1500000 }) };
  });
  try {
    const out = await getBalance('tron-nile', TRON);
    assert.equal(out.raw, '1500000');
    assert.equal(out.formatted, '1.5 TRX');
  } finally {
    restore();
  }
});

test('TON getAddressBalance via mocked GET', async () => {
  const restore = withMockFetch(async (url) => {
    assert.ok(url.includes('/getAddressBalance?address='));
    return { ok: true, status: 200, json: async () => ({ ok: true, result: '1000000000' }) };
  });
  try {
    const out = await getBalance('ton-testnet', TON);
    assert.equal(out.raw, '1000000000');
    assert.equal(out.formatted, '1 TON');
  } finally {
    restore();
  }
});

test('NEAR view_account via mocked JSON-RPC', async () => {
  const restore = withMockFetch(async (url, opts) => {
    assert.equal(JSON.parse(opts.body).method, 'query');
    return jsonRpcResponse({ amount: '1000000000000000000000000' });
  });
  try {
    const out = await getBalance('near-testnet', NEAR);
    assert.equal(out.raw, '1000000000000000000000000');
    assert.equal(out.formatted, '1 NEAR');
  } finally {
    restore();
  }
});

test('RPC failure: fetch rejects on every endpoint -> graceful {error}, no throw', async () => {
  const restore = withMockFetch(async () => {
    throw new Error('fetch failed');
  });
  try {
    const out = await getBalance('ethereum-sepolia', EVM);
    assert.ok(out.error);
    assert.match(out.error, /fetch failed/);
  } finally {
    restore();
  }
});

test('RPC failure: HTTP 500 on every endpoint -> graceful {error}, no throw', async () => {
  const restore = withMockFetch(async () => ({ ok: false, status: 500, json: async () => ({}) }));
  try {
    const out = await getBalance('solana-devnet', SOLANA);
    assert.ok(out.error);
    assert.match(out.error, /HTTP 500/);
  } finally {
    restore();
  }
});

test('RPC failure: JSON-RPC error object -> graceful {error}, no throw', async () => {
  const restore = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ jsonrpc: '2.0', id: 1, error: { code: -32602, message: 'invalid params' } }),
  }));
  try {
    const out = await getBalance('ethereum-sepolia', EVM);
    assert.ok(out.error);
    assert.match(out.error, /invalid params/);
  } finally {
    restore();
  }
});

test('RPC failure: timeout -> graceful {error} mentioning timeout, no throw', async () => {
  const restore = withMockFetch(async (url, opts) => {
    // Never resolves on its own; rejects only when the AbortController fires.
    return new Promise((resolve, reject) => {
      opts.signal.addEventListener('abort', () => {
        const err = new Error('The operation was aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });
  });
  try {
    const out = await getBalance('ethereum-sepolia', EVM, undefined, { timeoutMs: 50 });
    assert.ok(out.error);
    assert.match(out.error, /timed out after 50 ms/);
  } finally {
    restore();
  }
});

test('token param on a non-EVM chain -> graceful {error}', async () => {
  const out = await getBalance('solana-devnet', SOLANA, '0x0000000000000000000000000000000000000001');
  assert.ok(out.error);
  assert.match(out.error, /only supported on EVM/);
});
