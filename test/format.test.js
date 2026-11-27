'use strict';

const test = require('node:test');
const assert = require('node:assert');
const {
  formatUnits,
  formatBalance,
  weiToEth,
  lamportsToSol,
  mistToSui,
  sunToTrx,
  nanoTonToTon,
  yoctoToNear,
  formatEth,
  formatSol,
  formatSui,
  formatTrx,
  formatTon,
  formatNear,
} = require('../src/format');

test('wei -> ETH', () => {
  assert.equal(weiToEth('0'), '0');
  assert.equal(weiToEth('1'), '0.000000000000000001');
  assert.equal(weiToEth('1000000000000000000'), '1');
  assert.equal(weiToEth('1500000000000000000'), '1.5');
  assert.equal(weiToEth('1000000000000000000000'), '1000');
  assert.equal(weiToEth(0n), '0');
  assert.equal(weiToEth('0xde0b6b3a7640000'), '1'); // hex input
});

test('lamports -> SOL, MIST -> SUI, sun -> TRX, nanoTON -> TON', () => {
  assert.equal(lamportsToSol('1000000000'), '1');
  assert.equal(lamportsToSol('2500000000'), '2.5');
  assert.equal(lamportsToSol('0'), '0');
  assert.equal(mistToSui('1000000000'), '1');
  assert.equal(mistToSui('123456789'), '0.123456789');
  assert.equal(sunToTrx('1000000'), '1');
  assert.equal(sunToTrx('1500000'), '1.5');
  assert.equal(nanoTonToTon('1000000000'), '1');
  assert.equal(nanoTonToTon('1'), '0.000000001');
});

test('yoctoNEAR -> NEAR (24 decimals)', () => {
  assert.equal(yoctoToNear('0'), '0');
  assert.equal(yoctoToNear('1000000000000000000000000'), '1');
  assert.equal(yoctoToNear('1500000000000000000000000'), '1.5');
  assert.equal(yoctoToNear('1'), '0.000000000000000000000001');
});

test('large values stay exact (BigInt, no float loss)', () => {
  assert.equal(weiToEth('123456789012345678901234567890'), '123456789012.34567890123456789');
  assert.equal(formatUnits('1000000000000000000000000000000', 18), '1000000000000');
});

test('formatBalance: symbol, rounding to 6 decimals, thousands separators', () => {
  assert.equal(formatEth('1500000000000000000'), '1.5 ETH');
  assert.equal(formatEth('0'), '0 ETH');
  assert.equal(formatSol('2500000000'), '2.5 SOL');
  assert.equal(formatSui('1000000000'), '1 SUI');
  assert.equal(formatTrx('1500000'), '1.5 TRX');
  assert.equal(formatTon('1000000000'), '1 TON');
  assert.equal(formatNear('1000000000000000000000000'), '1 NEAR');
  // 1.123456789 ETH rounds to 6 decimals
  assert.equal(formatEth('1123456789000000000'), '1.123457 ETH');
  // Large integer part gets separators
  assert.equal(formatEth('1234567000000000000000000'), '1,234,567 ETH');
  // Zero max decimals rounds the whole part
  assert.equal(formatBalance('1500000000000000000', 18, 'ETH', { maximumFractionDigits: 0 }), '2 ETH');
});

test('formatUnits rejects bad input', () => {
  assert.throws(() => formatUnits('abc', 18), TypeError);
  assert.throws(() => formatUnits('-1', 18), RangeError);
  assert.throws(() => formatUnits('1', -1), TypeError);
  assert.throws(() => formatUnits('1.5', 18), TypeError);
  assert.throws(() => formatUnits(null, 18), TypeError);
});
