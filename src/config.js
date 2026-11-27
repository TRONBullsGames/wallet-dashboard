'use strict';

/**
 * Mode handling — testnet-first.
 *
 * Default mode is 'testnet'. Mainnet is DISABLED by default
 * (config.mainnetEnabled === false). setMode('mainnet') throws unless
 * mainnet has been explicitly enabled, and logs a warning when it is
 * allowed through. Nothing here touches keys, signing, or funds.
 */

const { listTestnetChains, listMainnetChains } = require('./chains');

const config = {
  mode: 'testnet',
  mainnetEnabled: false,
};

function resetConfig() {
  config.mode = 'testnet';
  config.mainnetEnabled = false;
}

function getMode() {
  return config.mode;
}

function isMainnetEnabled() {
  return config.mainnetEnabled === true;
}

function enableMainnet(enabled = true) {
  config.mainnetEnabled = enabled === true;
  if (config.mainnetEnabled) {
    console.warn(
      '[wallet-dashboard] WARNING: mainnet mode has been explicitly enabled. ' +
        'This build is testnet-first; mainnet balances are read-only, ' +
        'no signing is performed.',
    );
  }
  return config.mainnetEnabled;
}

function setMode(mode) {
  if (mode !== 'testnet' && mode !== 'mainnet') {
    throw new Error(`Invalid mode: ${mode} (expected 'testnet' or 'mainnet')`);
  }
  if (mode === 'mainnet' && !isMainnetEnabled()) {
    throw new Error(
      'Mainnet mode is disabled. Enable it explicitly with enableMainnet(true) first. ' +
        'Default mode is testnet.',
    );
  }
  if (mode === 'mainnet') {
    console.warn(
      '[wallet-dashboard] WARNING: switching to MAINNET mode. ' +
        'Read-only balances only — no signing, no funds moved.',
    );
  }
  config.mode = mode;
  return config.mode;
}

/**
 * Chains available for a mode. Defaults to the current mode.
 * Throws if mainnet is requested while disabled.
 */
function getChains(mode = config.mode) {
  if (mode === 'mainnet' && !isMainnetEnabled()) {
    throw new Error(
      'Mainnet mode is disabled. Enable it explicitly with enableMainnet(true) first.',
    );
  }
  if (mode === 'testnet') return listTestnetChains();
  if (mode === 'mainnet') return listMainnetChains();
  throw new Error(`Invalid mode: ${mode} (expected 'testnet' or 'mainnet')`);
}

module.exports = {
  config,
  resetConfig,
  getMode,
  isMainnetEnabled,
  enableMainnet,
  setMode,
  getChains,
};
