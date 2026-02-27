/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import {
	simpleMovingAverage,
	exponentialMovingAverage,
	standardDeviation,
	trueRange,
	extractValues,
	determineSource,
} from '../../plugin-examples/src/plugins/indicators/helpers';
import { calculateSMA } from '../../plugin-examples/src/plugins/indicators/sma';
import { calculateEMA } from '../../plugin-examples/src/plugins/indicators/ema';
import { calculateRSI } from '../../plugin-examples/src/plugins/indicators/rsi';
import { calculateMACD } from '../../plugin-examples/src/plugins/indicators/macd';
import { calculateBollingerBands } from '../../plugin-examples/src/plugins/indicators/bollinger-bands';
import { calculateVWAP } from '../../plugin-examples/src/plugins/indicators/vwap';
import { calculateStochastic } from '../../plugin-examples/src/plugins/indicators/stochastic';
import { calculateATR } from '../../plugin-examples/src/plugins/indicators/atr';

function lineData(values: number[]): Record<string, unknown>[] {
	return values.map((value, i) => ({ time: 1000 + i * 60, value }));
}

function ohlcvData(
	bars: { o: number; h: number; l: number; c: number; v?: number }[]
): Record<string, unknown>[] {
	return bars.map((b, i) => ({
		time: 1000 + i * 60,
		open: b.o,
		high: b.h,
		low: b.l,
		close: b.c,
		volume: b.v ?? 100,
	}));
}

function definedValues(data: { value?: number; time: number }[]): number[] {
	return data
		.filter(d => typeof d.value === 'number')
		.map(d => d.value as number);
}

function roundArr(arr: number[], decimals: number = 4): number[] {
	const factor = Math.pow(10, decimals);
	return arr.map(v => Math.round(v * factor) / factor);
}

describe('Indicator Helpers', () => {
	describe('simpleMovingAverage', () => {
		it('should compute SMA correctly', () => {
			const result = simpleMovingAverage([1, 2, 3, 4, 5], 3);
			expect(result).to.deep.equal([undefined, undefined, 2, 3, 4]);
		});

		it('should handle undefined values', () => {
			const result = simpleMovingAverage([1, undefined, 3, 4, 5], 2);
			expect(result[0]).to.equal(undefined);
			expect(result[1]).to.equal(undefined);
			// After undefined, window restarts: [3] not enough, then [3,4]=3.5
			expect(result[3]).to.equal(3.5);
			expect(result[4]).to.equal(4.5);
		});

		it('should return all undefined for length > data', () => {
			const result = simpleMovingAverage([1, 2], 5);
			expect(result).to.deep.equal([undefined, undefined]);
		});
	});

	describe('exponentialMovingAverage', () => {
		it('should compute EMA correctly', () => {
			const result = exponentialMovingAverage([10, 11, 12, 13, 14], 3);
			expect(result[0]).to.equal(undefined);
			expect(result[1]).to.equal(undefined);
			expect(typeof result[2]).to.equal('number');
			expect(typeof result[4]).to.equal('number');
		});

		it('should handle undefined values', () => {
			const result = exponentialMovingAverage([undefined, 10, 11], 2);
			expect(result[0]).to.equal(undefined);
			expect(typeof result[2]).to.equal('number');
		});
	});

	describe('standardDeviation', () => {
		it('should compute std dev correctly', () => {
			const values = [2, 4, 4, 4, 5, 5, 7, 9];
			const result = standardDeviation(values, 8);
			const lastVal = result[7];
			expect(typeof lastVal).to.equal('number');
			expect(Math.abs(lastVal as number - 2)).to.be.lessThan(0.01);
		});
	});

	describe('trueRange', () => {
		it('should compute true range correctly', () => {
			const highs = [10, 12, 11];
			const lows = [8, 9, 10];
			const closes = [9, 11, 10.5];
			const tr = trueRange(highs, lows, closes);
			expect(tr[0]).to.equal(2);
			expect(tr[1]).to.equal(3);
			expect(tr[2]).to.equal(1);
		});
	});

	describe('extractValues', () => {
		it('should extract value field by default', () => {
			const data = [
				{ time: 1, value: 10 },
				{ time: 2, value: 20 },
			];
			expect(extractValues(data, undefined)).to.deep.equal([10, 20]);
		});

		it('should extract close field from OHLC', () => {
			const data = [
				{ time: 1, open: 1, high: 2, low: 0, close: 1.5 },
			];
			expect(extractValues(data, undefined)).to.deep.equal([1.5]);
		});

		it('should use specified source', () => {
			const data = [
				{ time: 1, open: 1, high: 2, low: 0, close: 1.5 },
			];
			expect(extractValues(data, 'high')).to.deep.equal([2]);
		});
	});

	describe('determineSource', () => {
		it('should return close for OHLC data', () => {
			const data = [{ time: 1, open: 1, high: 2, low: 0, close: 1.5 }];
			expect(determineSource(data)).to.equal('close');
		});

		it('should return value for line data', () => {
			const data = [{ time: 1, value: 10 }];
			expect(determineSource(data)).to.equal('value');
		});

		it('should return null for whitespace', () => {
			const data = [{ time: 1 }];
			expect(determineSource(data)).to.equal(null);
		});
	});
});

describe('SMA Indicator', () => {
	it('should calculate SMA from line data', () => {
		const data = lineData([10, 20, 30, 40, 50]);
		const result = calculateSMA(data, { length: 3 });
		const vals = definedValues(result);
		expect(roundArr(vals)).to.deep.equal([20, 30, 40]);
	});

	it('should calculate SMA from OHLC data using close', () => {
		const data = ohlcvData([
			{ o: 1, h: 12, l: 8, c: 10 },
			{ o: 1, h: 22, l: 18, c: 20 },
			{ o: 1, h: 32, l: 28, c: 30 },
		]);
		const result = calculateSMA(data, { length: 2 });
		const vals = definedValues(result);
		expect(roundArr(vals)).to.deep.equal([15, 25]);
	});

	it('should use custom source field', () => {
		const data = ohlcvData([
			{ o: 1, h: 10, l: 8, c: 9 },
			{ o: 1, h: 20, l: 18, c: 19 },
			{ o: 1, h: 30, l: 28, c: 29 },
		]);
		const result = calculateSMA(data, { length: 2, source: 'high' });
		const vals = definedValues(result);
		expect(roundArr(vals)).to.deep.equal([15, 25]);
	});
});

describe('EMA Indicator', () => {
	it('should calculate EMA from line data', () => {
		const data = lineData([10, 20, 30, 40, 50]);
		const result = calculateEMA(data, { length: 3 });
		const vals = definedValues(result);
		expect(vals.length).to.equal(3);
		expect(vals[vals.length - 1]).to.be.greaterThan(35);
	});

	it('should weight recent values more heavily', () => {
		const data = lineData([10, 10, 10, 10, 100]);
		const emaResult = calculateEMA(data, { length: 3 });
		const smaResult = calculateSMA(data, { length: 3 });
		const emaVals = definedValues(emaResult);
		const smaVals = definedValues(smaResult);
		const lastEma = emaVals[emaVals.length - 1];
		const lastSma = smaVals[smaVals.length - 1];
		expect(lastEma).to.be.greaterThan(lastSma);
	});
});

describe('RSI Indicator', () => {
	it('should calculate RSI within 0-100 range', () => {
		const data = lineData([44, 44.34, 44.09, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84,
			46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64]);
		const result = calculateRSI(data, { length: 14 });
		const vals = definedValues(result);
		expect(vals.length).to.be.greaterThan(0);
		for (const v of vals) {
			expect(v).to.be.at.least(0);
			expect(v).to.be.at.most(100);
		}
	});

	it('should return 100 for only upward movement', () => {
		const data = lineData([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		const result = calculateRSI(data, { length: 5 });
		const vals = definedValues(result);
		for (const v of vals) {
			expect(v).to.equal(100);
		}
	});
});

describe('MACD Indicator', () => {
	it('should produce macd, signal, and histogram', () => {
		const prices = Array.from({ length: 40 }, (_, i) => 100 + Math.sin(i * 0.3) * 10);
		const data = lineData(prices);
		const result = calculateMACD(data, {
			fastLength: 12,
			slowLength: 26,
			signalLength: 9,
		});
		expect(result.macd.length).to.equal(40);
		expect(result.signal.length).to.equal(40);
		expect(result.histogram.length).to.equal(40);

		const macdVals = definedValues(result.macd);
		const signalVals = definedValues(result.signal);
		expect(macdVals.length).to.be.greaterThan(0);
		expect(signalVals.length).to.be.greaterThan(0);
	});

	it('should have histogram = macd - signal', () => {
		const prices = Array.from({ length: 40 }, (_, i) => 50 + i * 0.5);
		const data = lineData(prices);
		const result = calculateMACD(data, {
			fastLength: 5,
			slowLength: 10,
			signalLength: 3,
		});

		for (let i = 0; i < result.histogram.length; ++i) {
			const h = result.histogram[i];
			const m = result.macd[i];
			const s = result.signal[i];
			if (typeof h.value === 'number' && typeof m.value === 'number' && typeof s.value === 'number') {
				expect(Math.abs(h.value - (m.value - s.value))).to.be.lessThan(0.0001);
			}
		}
	});
});

describe('Bollinger Bands Indicator', () => {
	it('should produce upper, middle, and lower bands', () => {
		const data = lineData([20, 21, 22, 21, 20, 22, 23, 24, 23, 22]);
		const result = calculateBollingerBands(data, { length: 5, stdDev: 2 });
		const upperVals = definedValues(result.upper);
		const middleVals = definedValues(result.middle);
		const lowerVals = definedValues(result.lower);
		expect(upperVals.length).to.equal(middleVals.length);
		expect(middleVals.length).to.equal(lowerVals.length);
		expect(upperVals.length).to.be.greaterThan(0);
	});

	it('should have upper > middle > lower', () => {
		const data = lineData([10, 12, 11, 13, 14, 12, 15, 16, 14, 13]);
		const result = calculateBollingerBands(data, { length: 5, stdDev: 2 });
		for (let i = 0; i < result.upper.length; ++i) {
			const u = result.upper[i];
			const m = result.middle[i];
			const l = result.lower[i];
			if (typeof u.value === 'number' && typeof m.value === 'number' && typeof l.value === 'number') {
				expect(u.value).to.be.greaterThan(m.value);
				expect(m.value).to.be.greaterThan(l.value);
			}
		}
	});

	it('middle band should equal SMA', () => {
		const data = lineData([10, 20, 30, 40, 50]);
		const bbResult = calculateBollingerBands(data, { length: 3, stdDev: 2 });
		const smaResult = calculateSMA(data, { length: 3 });
		const bbMiddle = definedValues(bbResult.middle);
		const smaVals = definedValues(smaResult);
		expect(roundArr(bbMiddle)).to.deep.equal(roundArr(smaVals));
	});
});

describe('VWAP Indicator', () => {
	it('should calculate cumulative VWAP', () => {
		const data = ohlcvData([
			{ o: 10, h: 12, l: 9, c: 11, v: 100 },
			{ o: 11, h: 13, l: 10, c: 12, v: 150 },
			{ o: 12, h: 14, l: 11, c: 13, v: 200 },
		]);
		const result = calculateVWAP(data);
		const vals = definedValues(result);
		expect(vals.length).to.equal(3);

		const tp0 = (12 + 9 + 11) / 3;
		expect(Math.abs(vals[0] - tp0)).to.be.lessThan(0.01);
	});

	it('should ignore data without OHLCV fields', () => {
		const data = lineData([10, 20, 30]);
		const result = calculateVWAP(data);
		const vals = definedValues(result);
		expect(vals.length).to.equal(0);
	});
});

describe('Stochastic Oscillator', () => {
	it('should calculate %K and %D', () => {
		const data = ohlcvData([
			{ o: 10, h: 15, l: 8, c: 12 },
			{ o: 12, h: 16, l: 9, c: 14 },
			{ o: 14, h: 18, l: 10, c: 16 },
			{ o: 16, h: 20, l: 12, c: 18 },
			{ o: 18, h: 22, l: 14, c: 20 },
			{ o: 20, h: 24, l: 16, c: 22 },
			{ o: 22, h: 26, l: 18, c: 24 },
		]);
		const result = calculateStochastic(data, {
			kPeriod: 5,
			kSmoothing: 1,
			dSmoothing: 3,
		});
		const kVals = definedValues(result.k);
		const dVals = definedValues(result.d);
		expect(kVals.length).to.be.greaterThan(0);
		expect(dVals.length).to.be.greaterThan(0);
		for (const v of kVals) {
			expect(v).to.be.at.least(0);
			expect(v).to.be.at.most(100);
		}
	});

	it('should return 50 when range is zero', () => {
		const data = ohlcvData([
			{ o: 10, h: 10, l: 10, c: 10 },
			{ o: 10, h: 10, l: 10, c: 10 },
			{ o: 10, h: 10, l: 10, c: 10 },
		]);
		const result = calculateStochastic(data, {
			kPeriod: 3,
			kSmoothing: 1,
			dSmoothing: 1,
		});
		const kVals = definedValues(result.k);
		expect(kVals[0]).to.equal(50);
	});
});

describe('ATR Indicator', () => {
	it('should calculate ATR', () => {
		const data = ohlcvData([
			{ o: 10, h: 12, l: 9, c: 11 },
			{ o: 11, h: 13, l: 10, c: 12 },
			{ o: 12, h: 14, l: 11, c: 13 },
			{ o: 13, h: 15, l: 12, c: 14 },
			{ o: 14, h: 16, l: 13, c: 15 },
		]);
		const result = calculateATR(data, { length: 3 });
		const vals = definedValues(result);
		expect(vals.length).to.be.greaterThan(0);
		for (const v of vals) {
			expect(v).to.be.greaterThan(0);
		}
	});

	it('should produce first value at position length-1', () => {
		const data = ohlcvData([
			{ o: 10, h: 15, l: 8, c: 12 },
			{ o: 12, h: 18, l: 9, c: 14 },
			{ o: 14, h: 20, l: 10, c: 16 },
			{ o: 16, h: 22, l: 12, c: 18 },
		]);
		const result = calculateATR(data, { length: 3 });
		expect(result[0].value).to.equal(undefined);
		expect(result[1].value).to.equal(undefined);
		expect(typeof result[2].value).to.equal('number');
	});
});
