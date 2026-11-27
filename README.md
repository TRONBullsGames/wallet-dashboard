# Multi-chain Wallet Dashboard — Project 1

Read-only, testnet-first wallet balance dashboard. Pure Node.js (v24),
**zero npm dependencies** — global `fetch`, Node `http`, `node:test`.

## What it is

Paste a **public address**, pick a chain, see its native balance (and, on
EVM chains, an ERC-20 token balance). Nothing is deployed, signed, or
moved. No funds, no mainnet signing, ever, in this build.

Supported chains (testnet by default):

| Chain | Family | Native |
|---|---|---|
| Ethereum Sepolia (11155111) | EVM | ETH |
| Base Sepolia (84532) | EVM | ETH |
| Arbitrum Sepolia (421614) | EVM | ETH |
| Optimism Sepolia (11155420) | EVM | ETH |
| Solana Devnet | Solana | SOL |
| Sui Testnet | Sui | SUI |
| TRON Nile / Shasta | TRON | TRX |
| TON Testnet | TON | TON |
| NEAR Testnet | NEAR | NEAR |

Mainnet entries exist in the registry (`src/chains.js`) but are **disabled**
unless explicitly enabled in code (see below).

## Testnet-first rules (hard rules)

- **Default mode is testnet.** The UI defaults to testnet and shows a
  visible **TESTNET** banner. Switching to mainnet in the UI is refused
  unless the server was explicitly configured for it.
- `src/config.js`: `setMode('mainnet')` **throws** unless
  `config.mainnetEnabled === true` (default `false`). Enabling it logs a
  warning. `getChains(mode)` applies the same gate.
- **Read-only by default.** Balances use public addresses + public RPCs
  only. The code **never** asks for, accepts, stores, or logs a seed
  phrase or private key. There is no wallet connection that exposes keys;
  the dashboard is address-paste only.
- **No private data hardcoded.** No real user addresses anywhere in the
  code or tests — only placeholder example addresses. Address fields are
  empty inputs with placeholder examples.
- **No real funds, no mainnet signing.**

## Layout

```
src/chains.js    chain registry (testnet + disabled mainnet entries)
src/validate.js  address validation per chain -> { valid, reason }
src/format.js    smallest-unit -> human-readable (wei, lamports, MIST,
                 sun, nanoTON, yoctoNEAR) via BigInt, exact
src/balances.js  balance fetchers, 10 s timeout, RPC fallback,
                 graceful { error } results, never throws uncaught
src/config.js    mode handling (testnet default, mainnet gated)
src/server.js    localhost-only HTTP server (127.0.0.1, PORT, default 8787)
src/cli.js       node src/cli.js <chain> <address> [token]
test/*.test.js   node:test + node:assert, offline (fetch is mocked)
```

## How to run tests

```bash
node --test
```

Tests are **offline**: every live call is mocked (`global.fetch` is
replaced per test). They cover network switching, address validation for
every chain (valid + invalid), balance formatting for all units
including zero / large / rounding edge cases, and RPC failure handling
(rejected fetch, HTTP 500, JSON-RPC error object, timeout) — all
asserting graceful `{ error }` results with no throws.

## How to start the server

```bash
PORT=8787 node src/server.js
# then open http://127.0.0.1:8787
```

- `GET /` — single-file dashboard HTML (address input, chain picker,
  testnet/mainnet toggle defaulting to testnet with TESTNET banner,
  balance display, optional token input).
- `GET /api/chains?mode=testnet` — chain list for a mode.
- `GET /api/balance?chain=<id>&address=<addr>&token=<optional>` —
  proxies to `src/balances.js`. The server proxy exists because
  browser-direct RPC calls to some of these endpoints are CORS-blocked
  (see Known gaps).

The server binds **127.0.0.1 only** — it is not reachable from the
network.

## How to use the CLI

```bash
node src/cli.js ethereum-sepolia 0x742d35Cc6634C0532925a3b844Bc454e4438f44e
node src/cli.js ethereum-sepolia 0x742d35Cc6634C0532925a3b844Bc454e4438f44e 0x0000000000000000000000000000000000000001
node src/cli.js solana-devnet 11111111111111111111111111111111
```

Prints the balance as JSON. Exits non-zero on an invalid address/chain
or on an RPC failure.

## Known gaps

- **CORS:** browser-direct RPC calls may be blocked by some public
  endpoints (notably some EVM public RPCs and Trongrid) because they do
  not send `Access-Control-Allow-Origin` for browser origins. That is
  why the dashboard calls `/api/balance` on the local server instead of
  hitting RPCs directly from the page.
- **TRON address validation** checks format (34 chars, starts with `T`,
  base58) but does **not** verify the base58check checksum. A
  format-valid but checksum-wrong address will fail at the RPC instead.
- **TON:** the public testnet Toncenter endpoint is unauthenticated and
  rate-limited; heavy use may need an API key (not implemented — no key
  handling in this build by design).
- **ERC-20 decimals:** if a token contract does not implement
  `decimals()`, the balance falls back to 18 decimals and is labelled
  `TOKEN` (the token symbol is not resolved on-chain).
- **NEAR:** named-account validation is syntactic; existence is only
  confirmed by the RPC `view_account` call.
- **No live RPC check was run as part of this build** — see the build
  report. Live checks need network access to the public RPCs and may
  time out in sandboxed environments; that is reported, not faked.
- **No faucet funding, no testnet deploy** — those need the user's
  explicit approval (see below).

## What still needs the user

- **Parameter confirmation:** confirm the chain list / defaults above
  are the ones wanted (e.g. keep both TRON Nile and Shasta, or drop one).
- **Faucet funding:** testnet balances are 0 until the (burner) testnet
  addresses are funded from faucets — no faucet claims were made here.
- **Testnet deploy approval:** none needed — this project is code only,
  nothing is deployed. Any future deploy needs a separate go-ahead.
