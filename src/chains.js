'use strict';

/**
 * Chain registry — testnet-first.
 *
 * Every entry: name, family, native symbol, RPC URLs, explorer URL,
 * testnet flag. Mainnet entries exist in the registry so the UI can
 * list them, but they are DISABLED unless config.mainnetEnabled === true
 * (see src/config.js). Default mode is testnet.
 *
 * No private data, no user addresses, no keys anywhere in this file.
 * RPC URLs are public endpoints only.
 */

const CHAINS = {
  // ---- EVM testnets ----
  'ethereum-sepolia': {
    id: 'ethereum-sepolia',
    name: 'Ethereum Sepolia',
    family: 'evm',
    chainId: 11155111,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: [
      'https://ethereum-sepolia-rpc.publicnode.com',
      'https://rpc.sepolia.org',
    ],
    explorer: 'https://sepolia.etherscan.io',
    testnet: true,
  },
  'base-sepolia': {
    id: 'base-sepolia',
    name: 'Base Sepolia',
    family: 'evm',
    chainId: 84532,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: [
      'https://sepolia.base.org',
      'https://base-sepolia-rpc.publicnode.com',
    ],
    explorer: 'https://sepolia.basescan.org',
    testnet: true,
  },
  'arbitrum-sepolia': {
    id: 'arbitrum-sepolia',
    name: 'Arbitrum Sepolia',
    family: 'evm',
    chainId: 421614,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: [
      'https://sepolia-rollup.arbitrum.io/rpc',
      'https://arbitrum-sepolia-rpc.publicnode.com',
    ],
    explorer: 'https://sepolia.arbiscan.io',
    testnet: true,
  },
  'optimism-sepolia': {
    id: 'optimism-sepolia',
    name: 'Optimism Sepolia',
    family: 'evm',
    chainId: 11155420,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: [
      'https://sepolia.optimism.io',
      'https://optimism-sepolia-rpc.publicnode.com',
    ],
    explorer: 'https://sepolia-optimistic.etherscan.io',
    testnet: true,
  },

  // ---- Non-EVM testnets ----
  'solana-devnet': {
    id: 'solana-devnet',
    name: 'Solana Devnet',
    family: 'solana',
    nativeSymbol: 'SOL',
    nativeDecimals: 9,
    rpcUrls: ['https://api.devnet.solana.com'],
    explorer: 'https://explorer.solana.com/?cluster=devnet',
    testnet: true,
  },
  'sui-testnet': {
    id: 'sui-testnet',
    name: 'Sui Testnet',
    family: 'sui',
    nativeSymbol: 'SUI',
    nativeDecimals: 9,
    rpcUrls: ['https://fullnode.testnet.sui.io:443'],
    explorer: 'https://suiscan.xyz/testnet',
    testnet: true,
  },
  'tron-nile': {
    id: 'tron-nile',
    name: 'TRON Nile Testnet',
    family: 'tron',
    nativeSymbol: 'TRX',
    nativeDecimals: 6,
    rpcUrls: ['https://nile.trongrid.io'],
    explorer: 'https://nile.tronscan.org',
    testnet: true,
  },
  'tron-shasta': {
    id: 'tron-shasta',
    name: 'TRON Shasta Testnet',
    family: 'tron',
    nativeSymbol: 'TRX',
    nativeDecimals: 6,
    rpcUrls: ['https://shasta.trongrid.io'],
    explorer: 'https://shasta.tronscan.org',
    testnet: true,
  },
  'ton-testnet': {
    id: 'ton-testnet',
    name: 'TON Testnet',
    family: 'ton',
    nativeSymbol: 'TON',
    nativeDecimals: 9,
    rpcUrls: ['https://testnet.toncenter.com/api/v2'],
    explorer: 'https://testnet.tonscan.org',
    testnet: true,
  },
  'near-testnet': {
    id: 'near-testnet',
    name: 'NEAR Testnet',
    family: 'near',
    nativeSymbol: 'NEAR',
    nativeDecimals: 24,
    rpcUrls: ['https://rpc.testnet.near.org'],
    explorer: 'https://testnet.nearblocks.io',
    testnet: true,
  },

  // ---- Mainnets (registry only — disabled unless mainnet is enabled) ----
  'ethereum': {
    id: 'ethereum',
    name: 'Ethereum Mainnet',
    family: 'evm',
    chainId: 1,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: ['https://ethereum-rpc.publicnode.com', 'https://eth.llamarpc.com'],
    explorer: 'https://etherscan.io',
    testnet: false,
  },
  'base': {
    id: 'base',
    name: 'Base Mainnet',
    family: 'evm',
    chainId: 8453,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'],
    explorer: 'https://basescan.org',
    testnet: false,
  },
  'arbitrum': {
    id: 'arbitrum',
    name: 'Arbitrum One',
    family: 'evm',
    chainId: 42161,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: ['https://arb1.arbitrum.io/rpc', 'https://arbitrum-rpc.publicnode.com'],
    explorer: 'https://arbiscan.io',
    testnet: false,
  },
  'optimism': {
    id: 'optimism',
    name: 'Optimism Mainnet',
    family: 'evm',
    chainId: 10,
    nativeSymbol: 'ETH',
    nativeDecimals: 18,
    rpcUrls: ['https://mainnet.optimism.io', 'https://optimism-rpc.publicnode.com'],
    explorer: 'https://optimistic.etherscan.io',
    testnet: false,
  },
  'solana': {
    id: 'solana',
    name: 'Solana Mainnet',
    family: 'solana',
    nativeSymbol: 'SOL',
    nativeDecimals: 9,
    rpcUrls: ['https://api.mainnet-beta.solana.com'],
    explorer: 'https://explorer.solana.com',
    testnet: false,
  },
  'sui': {
    id: 'sui',
    name: 'Sui Mainnet',
    family: 'sui',
    nativeSymbol: 'SUI',
    nativeDecimals: 9,
    rpcUrls: ['https://fullnode.mainnet.sui.io:443'],
    explorer: 'https://suiscan.xyz/mainnet',
    testnet: false,
  },
  'tron': {
    id: 'tron',
    name: 'TRON Mainnet',
    family: 'tron',
    nativeSymbol: 'TRX',
    nativeDecimals: 6,
    rpcUrls: ['https://api.trongrid.io'],
    explorer: 'https://tronscan.org',
    testnet: false,
  },
  'ton': {
    id: 'ton',
    name: 'TON Mainnet',
    family: 'ton',
    nativeSymbol: 'TON',
    nativeDecimals: 9,
    rpcUrls: ['https://toncenter.com/api/v2'],
    explorer: 'https://tonscan.org',
    testnet: false,
  },
  'near': {
    id: 'near',
    name: 'NEAR Mainnet',
    family: 'near',
    nativeSymbol: 'NEAR',
    nativeDecimals: 24,
    rpcUrls: ['https://rpc.mainnet.near.org'],
    explorer: 'https://nearblocks.io',
    testnet: false,
  },
};

function getChain(id) {
  if (typeof id !== 'string') return undefined;
  return CHAINS[id];
}

function listChains() {
  return Object.values(CHAINS);
}

function listTestnetChains() {
  return listChains().filter((c) => c.testnet === true);
}

function listMainnetChains() {
  return listChains().filter((c) => c.testnet === false);
}

module.exports = { CHAINS, getChain, listChains, listTestnetChains, listMainnetChains };
