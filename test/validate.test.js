'use strict';

const test = require('node:test');
const assert = require('node:assert');
const {
  validateAddress,
  isEvmAddress,
  isSolanaAddress,
  isSuiAddress,
  isTronAddress,
  isTonAddress,
  isNearAddress,
} = require('../src/validate');

// Example placeholder addresses only — no real user addresses.
const EVM = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
const SOLANA = '11111111111111111111111111111111'; // 32 base58 chars
const SUI = `0x${'a'.repeat(64)}`;
const TRON = `T${'1'.repeat(33)}`; // 34 chars, starts with T
const TON_FRIENDLY = `EQ${'A'.repeat(46)}`; // 48 chars
const TON_RAW = `0:${'a'.repeat(64)}`;
const NEAR_NAMED = 'alice.testnet';
const NEAR_IMPLICIT = 'a'.repeat(64);

test('EVM: valid and invalid', () => {
  assert.equal(isEvmAddress(EVM).valid, true);
  assert.equal(isEvmAddress('0x0000000000000000000000000000000000000000').valid, true);
  assert.equal(isEvmAddress('0x1234').valid, false);
  assert.equal(isEvmAddress('742d35Cc6634C0532925a3b844Bc454e4438f44e').valid, false); // no 0x
  assert.equal(isEvmAddress('0xZZZZ35Cc6634C0532925a3b844Bc454e4438f44e').valid, false);
  assert.equal(isEvmAddress('').valid, false);
  assert.equal(isEvmAddress(null).valid, false);
  assert.equal(isEvmAddress(123).valid, false);
});

test('Solana: valid and invalid', () => {
  assert.equal(isSolanaAddress(SOLANA).valid, true);
  assert.equal(isSolanaAddress('DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK').valid, true);
  assert.equal(isSolanaAddress('short').valid, false);
  assert.equal(isSolanaAddress('0'.repeat(32)).valid, false); // 0 not in base58
  assert.equal(isSolanaAddress('O'.repeat(32)).valid, false);
  assert.equal(isSolanaAddress('l'.repeat(32)).valid, false);
  assert.equal(isSolanaAddress('a'.repeat(45)).valid, false); // too long
});

test('Sui: valid and invalid', () => {
  assert.equal(isSuiAddress(SUI).valid, true);
  assert.equal(isSuiAddress(`0x${'0'.repeat(64)}`).valid, true);
  assert.equal(isSuiAddress(EVM).valid, false); // 40 hex, not 64
  assert.equal(isSuiAddress('a'.repeat(64)).valid, false); // no 0x
  assert.equal(isSuiAddress(`0x${'g'.repeat(64)}`).valid, false);
});

test('TRON: valid and invalid', () => {
  assert.equal(isTronAddress(TRON).valid, true);
  assert.equal(isTronAddress('T'.repeat(34)).valid, true);
  assert.equal(isTronAddress('A'.repeat(34)).valid, false); // must start with T
  assert.equal(isTronAddress('T'.repeat(33)).valid, false); // too short
  assert.equal(isTronAddress('T'.repeat(35)).valid, false); // too long
  assert.equal(isTronAddress(`T${'0'.repeat(33)}`).valid, false); // 0 not base58
});

test('TON: valid friendly, raw, and invalid', () => {
  assert.equal(isTonAddress(TON_FRIENDLY).valid, true);
  assert.equal(isTonAddress(`UQ${'B'.repeat(46)}`).valid, true);
  assert.equal(isTonAddress(TON_RAW).valid, true);
  assert.equal(isTonAddress('EQshort').valid, false);
  assert.equal(isTonAddress(`AQ${'A'.repeat(46)}`).valid, false); // must be EQ/UQ
  assert.equal(isTonAddress(`1:${'a'.repeat(64)}`).valid, false); // raw must be 0:
  assert.equal(isTonAddress(`0:${'a'.repeat(63)}`).valid, false);
});

test('NEAR: valid named, implicit, and invalid', () => {
  assert.equal(isNearAddress(NEAR_NAMED).valid, true);
  assert.equal(isNearAddress('my-account.testnet').valid, true);
  assert.equal(isNearAddress(NEAR_IMPLICIT).valid, true);
  assert.equal(isNearAddress('Alice.testnet').valid, false); // uppercase not allowed
  assert.equal(isNearAddress('a.testnet').valid, false); // segment too short
  assert.equal(isNearAddress('alice.near').valid, true); // named form is generic
  assert.equal(isNearAddress('not an account!').valid, false);
  assert.equal(isNearAddress('').valid, false);
});

test('validateAddress routes by chain id', () => {
  assert.equal(validateAddress('ethereum-sepolia', EVM).valid, true);
  assert.equal(validateAddress('base-sepolia', EVM).valid, true);
  assert.equal(validateAddress('arbitrum-sepolia', EVM).valid, true);
  assert.equal(validateAddress('optimism-sepolia', EVM).valid, true);
  assert.equal(validateAddress('solana-devnet', SOLANA).valid, true);
  assert.equal(validateAddress('sui-testnet', SUI).valid, true);
  assert.equal(validateAddress('tron-nile', TRON).valid, true);
  assert.equal(validateAddress('tron-shasta', TRON).valid, true);
  assert.equal(validateAddress('ton-testnet', TON_FRIENDLY).valid, true);
  assert.equal(validateAddress('ton-testnet', TON_RAW).valid, true);
  assert.equal(validateAddress('near-testnet', NEAR_NAMED).valid, true);
  // Cross-chain mismatch is rejected
  assert.equal(validateAddress('ethereum-sepolia', SOLANA).valid, false);
  assert.equal(validateAddress('solana-devnet', EVM).valid, false);
  assert.equal(validateAddress('sui-testnet', EVM).valid, false);
});

test('validateAddress rejects unknown chains and returns a reason', () => {
  const out = validateAddress('no-such-chain', EVM);
  assert.equal(out.valid, false);
  assert.match(out.reason, /Unknown chain/);
  const bad = validateAddress('ethereum-sepolia', 'nope');
  assert.equal(bad.valid, false);
  assert.ok(typeof bad.reason === 'string' && bad.reason.length > 0);
});
