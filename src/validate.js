'use strict';

/**
 * Address validation per chain family.
 * Returns { valid: boolean, reason: string }.
 * Never throws for bad input — returns { valid: false, reason } instead.
 * Pure functions, no network, no keys.
 */

const { getChain } = require('./chains');

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]+$/;

function result(valid, reason) {
  return { valid, reason: valid ? 'OK' : reason };
}

function isEvmAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return result(false, 'EVM address must be 0x followed by 40 hex characters');
  }
  return result(true, 'OK');
}

function isSolanaAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  if (address.length < 32 || address.length > 44) {
    return result(false, 'Solana address must be 32–44 base58 characters');
  }
  if (!BASE58_RE.test(address)) {
    return result(false, 'Solana address must be base58 (no 0, O, I, l)');
  }
  return result(true, 'OK');
}

function isSuiAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  if (!/^0x[0-9a-fA-F]{64}$/.test(address)) {
    return result(false, 'Sui address must be 0x followed by 64 hex characters');
  }
  return result(true, 'OK');
}

function isTronAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  if (address.length !== 34) {
    return result(false, 'TRON address must be 34 characters long');
  }
  if (!address.startsWith('T')) {
    return result(false, "TRON address must start with 'T'");
  }
  if (!BASE58_RE.test(address)) {
    return result(false, 'TRON address must be base58check (no 0, O, I, l)');
  }
  return result(true, 'OK');
}

function isTonAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  // Raw form: 0:<64 hex>
  if (/^0:[0-9a-fA-F]{64}$/.test(address)) return result(true, 'OK');
  // User-friendly form: 48 chars base64url, EQ or UQ prefix
  if (address.length !== 48) {
    return result(false, 'TON address must be 48-char base64url (EQ/UQ…) or raw 0:<64 hex>');
  }
  if (!/^(EQ|UQ)[A-Za-z0-9_-]{46}$/.test(address)) {
    return result(false, 'TON user-friendly address must start with EQ or UQ and be 48 base64url characters');
  }
  return result(true, 'OK');
}

function isNearAddress(address) {
  if (typeof address !== 'string') return result(false, 'Address must be a string');
  // Implicit account: 64 hex chars
  if (/^[0-9a-fA-F]{64}$/.test(address)) return result(true, 'OK');
  // Named account: 2–64 chars per segment, lowercase alphanumerics, _ - .
  // e.g. alice.testnet, my-account.testnet, sub.alice.testnet
  if (!/^[a-z0-9_-]{2,64}(\.[a-z0-9_-]{2,64})*$/.test(address)) {
    return result(
      false,
      'NEAR account must be a named account (e.g. alice.testnet) or a 64-hex implicit account',
    );
  }
  return result(true, 'OK');
}

const VALIDATORS = {
  evm: isEvmAddress,
  solana: isSolanaAddress,
  sui: isSuiAddress,
  tron: isTronAddress,
  ton: isTonAddress,
  near: isNearAddress,
};

/**
 * Validate an address for a given chain id (e.g. 'ethereum-sepolia',
 * 'solana-devnet') or a family name (e.g. 'evm', 'solana').
 */
function validateAddress(chain, address) {
  if (typeof chain !== 'string' || chain.length === 0) {
    return { valid: false, reason: 'Unknown chain: chain id is required' };
  }
  // Family name passed directly?
  if (VALIDATORS[chain]) return VALIDATORS[chain](address);
  const entry = getChain(chain);
  if (!entry) return { valid: false, reason: `Unknown chain: ${chain}` };
  const fn = VALIDATORS[entry.family];
  if (!fn) return { valid: false, reason: `No validator for chain family: ${entry.family}` };
  return fn(address);
}

module.exports = {
  validateAddress,
  isEvmAddress,
  isSolanaAddress,
  isSuiAddress,
  isTronAddress,
  isTonAddress,
  isNearAddress,
};
