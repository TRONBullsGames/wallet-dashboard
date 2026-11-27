'use strict';

/**
 * CLI: node src/cli.js <chain> <address> [token]
 * Prints the balance as JSON. Exits non-zero on invalid address/chain
 * or on an RPC failure. Read-only; never asks for keys or seeds.
 */

const { getChain } = require('./chains');
const { validateAddress } = require('./validate');
const { getBalance } = require('./balances');

async function main(argv) {
  const [chainId, address, token] = argv;
  if (!chainId || !address) {
    console.error('Usage: node src/cli.js <chain> <address> [token]');
    console.error('Example: node src/cli.js ethereum-sepolia 0x0000000000000000000000000000000000000000');
    return 2;
  }
  const chain = getChain(chainId);
  if (!chain) {
    console.error(JSON.stringify({ chain: chainId, address, error: `Unknown chain: ${chainId}` }));
    return 2;
  }
  const check = validateAddress(chainId, address);
  if (!check.valid) {
    console.error(JSON.stringify({ chain: chainId, address, error: `Invalid address: ${check.reason}` }));
    return 2;
  }
  const out = await getBalance(chainId, address, token);
  console.log(JSON.stringify(out, null, 2));
  return out.error ? 1 : 0;
}

if (require.main === module) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error(JSON.stringify({ error: err && err.message ? err.message : String(err) }));
      process.exit(1);
    });
}

module.exports = { main };
