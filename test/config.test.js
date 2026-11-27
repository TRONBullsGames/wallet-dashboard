'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { config, resetConfig, getMode, setMode, enableMainnet, isMainnetEnabled, getChains } = require('../src/config');

test.beforeEach(() => resetConfig());
test.afterEach(() => resetConfig());

test('default mode is testnet and mainnet is disabled', () => {
  assert.equal(getMode(), 'testnet');
  assert.equal(config.mode, 'testnet');
  assert.equal(config.mainnetEnabled, false);
  assert.equal(isMainnetEnabled(), false);
});

test('getChains() defaults to testnet chains only', () => {
  const chains = getChains();
  assert.ok(chains.length > 0);
  assert.ok(chains.every((c) => c.testnet === true));
  assert.ok(chains.some((c) => c.id === 'ethereum-sepolia'));
  assert.ok(chains.some((c) => c.id === 'solana-devnet'));
  assert.ok(!chains.some((c) => c.id === 'ethereum'));
});

test('setMode("mainnet") is refused while mainnet is disabled', () => {
  assert.throws(() => setMode('mainnet'), /Mainnet mode is disabled/);
  assert.equal(getMode(), 'testnet');
});

test('getChains("mainnet") is refused while mainnet is disabled', () => {
  assert.throws(() => getChains('mainnet'), /Mainnet mode is disabled/);
});

test('setMode("testnet") always works', () => {
  assert.equal(setMode('testnet'), 'testnet');
});

test('setMode rejects invalid modes', () => {
  assert.throws(() => setMode('main'), /Invalid mode/);
  assert.throws(() => setMode(''), /Invalid mode/);
});

test('mainnet is allowed only after explicit enableMainnet(true)', () => {
  enableMainnet(true);
  assert.equal(isMainnetEnabled(), true);
  assert.equal(setMode('mainnet'), 'mainnet');
  const chains = getChains();
  assert.ok(chains.length > 0);
  assert.ok(chains.every((c) => c.testnet === false));
  assert.ok(chains.some((c) => c.id === 'ethereum'));
});

test('enableMainnet(false) re-disables mainnet', () => {
  enableMainnet(true);
  enableMainnet(false);
  assert.equal(isMainnetEnabled(), false);
  assert.throws(() => setMode('mainnet'), /Mainnet mode is disabled/);
});
