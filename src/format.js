'use strict';

/**
 * Balance formatting — smallest-unit integers to human-readable strings.
 * All inputs are BigInt-compatible (string | number | bigint) and are
 * handled with BigInt, so large values stay exact. No floats for the
 * conversion itself; rounding only happens at display time.
 */

// Parse a raw smallest-unit value to BigInt; throws TypeError on bad input.
function toBigInt(value) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) throw new TypeError('Balance value must be an integer');
    return BigInt(value);
  }
  if (typeof value === 'string') {
    const s = value.trim();
    if (s.startsWith('0x') || s.startsWith('0X')) return BigInt(s);
    if (!/^-?\d+$/.test(s)) throw new TypeError(`Invalid integer balance: ${value}`);
    return BigInt(s);
  }
  throw new TypeError(`Invalid balance type: ${typeof value}`);
}

/**
 * Exact conversion: raw smallest units -> decimal string, no symbol,
 * no rounding, trailing zeros trimmed. e.g. formatUnits('1500000000000000000', 18) === '1.5'
 */
function formatUnits(value, decimals) {
  if (!Number.isInteger(decimals) || decimals < 0) {
    throw new TypeError('decimals must be a non-negative integer');
  }
  const raw = toBigInt(value);
  if (raw < 0n) throw new RangeError('Balance cannot be negative');
  if (raw === 0n) return '0';
  const divisor = 10n ** BigInt(decimals);
  const whole = raw / divisor;
  const frac = raw % divisor;
  if (frac === 0n) return whole.toString();
  const fracStr = frac.toString().padStart(decimals, '0').replace(/0+$/, '');
  return `${whole.toString()}.${fracStr}`;
}

function addThousandsSeparators(intPart) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Display formatting: exact value rounded/truncated to at most
 * `maximumFractionDigits` (default 6) decimal places, thousands
 * separators on the integer part, optional symbol appended.
 * e.g. formatBalance('1500000000000000000', 18, 'ETH') === '1.5 ETH'
 * e.g. formatBalance('1234567', 6, 'TRX') === '1.234567 TRX'
 */
function formatBalance(value, decimals, symbol = '', options = {}) {
  const maximumFractionDigits =
    options.maximumFractionDigits === undefined ? 6 : options.maximumFractionDigits;
  if (!Number.isInteger(maximumFractionDigits) || maximumFractionDigits < 0) {
    throw new TypeError('maximumFractionDigits must be a non-negative integer');
  }
  const exact = formatUnits(value, decimals);
  const [whole, frac = ''] = exact.split('.');
  let displayFrac = frac;
  if (frac.length > maximumFractionDigits) {
    // Round half-up on the digit just past the cutoff.
    const keep = frac.slice(0, maximumFractionDigits);
    const nextDigit = Number(frac[maximumFractionDigits] || '0');
    if (maximumFractionDigits === 0) {
      const roundedWhole = nextDigit >= 5 ? (BigInt(whole) + 1n).toString() : whole;
      const out = addThousandsSeparators(roundedWhole);
      return symbol ? `${out} ${symbol}` : out;
    }
    if (nextDigit >= 5) {
      const rounded = (BigInt(keep || '0') + 1n).toString().padStart(maximumFractionDigits, '0');
      if (rounded.length > maximumFractionDigits) {
        // Carry into the whole part, e.g. 1.9999999 -> 2
        const out = addThousandsSeparators((BigInt(whole) + 1n).toString());
        return symbol ? `${out} ${symbol}` : out;
      }
      displayFrac = rounded.replace(/0+$/, '');
    } else {
      displayFrac = keep.replace(/0+$/, '');
    }
  } else {
    displayFrac = frac.replace(/0+$/, '');
  }
  const outWhole = addThousandsSeparators(whole);
  const out = displayFrac ? `${outWhole}.${displayFrac}` : outWhole;
  return symbol ? `${out} ${symbol}` : out;
}

// Per-chain conveniences (exact strings, no symbol).
const weiToEth = (v) => formatUnits(v, 18);
const lamportsToSol = (v) => formatUnits(v, 9);
const mistToSui = (v) => formatUnits(v, 9);
const sunToTrx = (v) => formatUnits(v, 6);
const nanoTonToTon = (v) => formatUnits(v, 9);
const yoctoToNear = (v) => formatUnits(v, 24);

// Per-chain display strings (with symbol, max 6 decimals by default).
const formatEth = (v, opts) => formatBalance(v, 18, 'ETH', opts);
const formatSol = (v, opts) => formatBalance(v, 9, 'SOL', opts);
const formatSui = (v, opts) => formatBalance(v, 9, 'SUI', opts);
const formatTrx = (v, opts) => formatBalance(v, 6, 'TRX', opts);
const formatTon = (v, opts) => formatBalance(v, 9, 'TON', opts);
const formatNear = (v, opts) => formatBalance(v, 24, 'NEAR', opts);

module.exports = {
  toBigInt,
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
};
