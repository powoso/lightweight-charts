/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import {
	benchmark,
	formatBenchmarkResult,
	compareBenchmarks,
} from '../../plugin-examples/src/plugins/performance/benchmark';
import {
	generateCandleData,
	generateLineData,
} from '../../plugin-examples/src/plugins/performance/data-generator';
import {
	VirtualDataManager,
} from '../../plugin-examples/src/plugins/performance/virtual-data';
import { calculateSMA } from '../../plugin-examples/src/plugins/indicators/sma';
import { calculateRSI } from '../../plugin-examples/src/plugins/indicators/rsi';
import { calculateMACD } from '../../plugin-examples/src/plugins/indicators/macd';

describe('Benchmark', () => {
	it('should benchmark a function', () => {
		const result = benchmark('noop', () => {}, 50);
		expect(result.name).to.equal('noop');
		expect(result.iterations).to.equal(50);
		expect(result.avgMs).to.be.a('number');
		expect(result.opsPerSecond).to.be.greaterThan(0);
	});

	it('should format benchmark results', () => {
		const result = benchmark('test', () => { Math.sqrt(42); }, 10);
		const formatted = formatBenchmarkResult(result);
		expect(formatted).to.include('[test]');
		expect(formatted).to.include('Avg:');
		expect(formatted).to.include('Ops/sec:');
	});

	it('should compare benchmarks', () => {
		const slow = benchmark('slow', () => {
			const arr = Array.from({ length: 1000 }, (_, i) => i);
			arr.reduce((a, b) => a + b, 0);
		}, 20);
		const fast = benchmark('fast', () => {
			let sum = 0;
			for (let i = 0; i < 1000; ++i) { sum += i; }
		}, 20);
		const comparison = compareBenchmarks(slow, fast);
		expect(comparison).to.include('Comparison:');
		expect(comparison).to.include('Speedup:');
	});
});

describe('Data Generator', () => {
	it('should generate candle data', () => {
		const data = generateCandleData(100);
		expect(data.length).to.equal(100);
		expect(data[0].time).to.be.a('number');
		expect(data[0].open).to.be.a('number');
		expect(data[0].high).to.be.greaterThanOrEqual(Math.min(data[0].open, data[0].close));
		expect(data[0].low).to.be.lessThanOrEqual(Math.max(data[0].open, data[0].close));
	});

	it('should generate 100k candles', () => {
		const data = generateCandleData(100000);
		expect(data.length).to.equal(100000);
		// Verify time ordering
		for (let i = 1; i < 100; ++i) {
			expect(data[i].time).to.be.greaterThan(data[i - 1].time);
		}
	});

	it('should generate line data', () => {
		const data = generateLineData(50);
		expect(data.length).to.equal(50);
		expect(data[0].time).to.be.a('number');
		expect(data[0].value).to.be.a('number');
	});

	it('should respect custom options', () => {
		const data = generateCandleData(10, {
			startTime: 1000,
			interval: 60,
			startPrice: 50000,
			volatility: 0.01,
		});
		expect(data[0].time).to.equal(1000);
		expect(data[1].time).to.equal(1060);
		expect(data[0].open).to.be.closeTo(50000, 1000);
	});
});

describe('VirtualDataManager', () => {
	it('should manage a data window', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		const data = generateLineData(1000);
		mgr.setData(data);
		expect(mgr.totalCount).to.equal(1000);
		const window = mgr.getWindow();
		expect(window.data.length).to.equal(100);
		expect(window.totalCount).to.equal(1000);
	});

	it('should scroll to start', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		mgr.setData(generateLineData(500));
		mgr.scrollToStart();
		expect(mgr.currentStart).to.equal(0);
		expect(mgr.isAtStart).to.equal(true);
	});

	it('should scroll to end', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		mgr.setData(generateLineData(500));
		mgr.scrollToEnd();
		expect(mgr.isAtEnd).to.equal(true);
		const window = mgr.getWindow();
		expect(window.endIndex).to.equal(500);
	});

	it('should scroll by delta', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		mgr.setData(generateLineData(500));
		mgr.scrollToStart();
		mgr.scrollBy(50);
		expect(mgr.currentStart).to.equal(50);
	});

	it('should clamp scroll position', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		mgr.setData(generateLineData(500));
		mgr.scrollTo(-100);
		expect(mgr.currentStart).to.equal(0);
		mgr.scrollTo(10000);
		expect(mgr.isAtEnd).to.equal(true);
	});

	it('should append data and auto-scroll', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		const data = generateLineData(200);
		mgr.setData(data);
		mgr.scrollToEnd();
		expect(mgr.isAtEnd).to.equal(true);
		const newData = generateLineData(10, { startTime: 999999 });
		mgr.appendData(newData);
		expect(mgr.totalCount).to.equal(210);
		expect(mgr.isAtEnd).to.equal(true);
	});

	it('should prepend data and maintain position', () => {
		const mgr = new VirtualDataManager<{ time: number; value: number }>(100);
		mgr.setData(generateLineData(200));
		mgr.scrollTo(50);
		const before = mgr.currentStart;
		mgr.prependData(generateLineData(20, { startTime: 0, interval: 1 }));
		expect(mgr.currentStart).to.equal(before + 20);
		expect(mgr.totalCount).to.equal(220);
	});
});

describe('Indicator Performance with Large Datasets', () => {
	it('should calculate SMA on 100k data points efficiently', () => {
		const data = generateLineData(100000) as Record<string, unknown>[];
		const result = benchmark('SMA-100k', () => {
			calculateSMA(data, { length: 20 });
		}, 10);
		expect(result.avgMs).to.be.lessThan(500);
		console.log(formatBenchmarkResult(result));
	});

	it('should calculate RSI on 100k data points efficiently', () => {
		const data = generateLineData(100000) as Record<string, unknown>[];
		const result = benchmark('RSI-100k', () => {
			calculateRSI(data, { length: 14 });
		}, 10);
		expect(result.avgMs).to.be.lessThan(500);
		console.log(formatBenchmarkResult(result));
	});

	it('should calculate MACD on 100k data points efficiently', () => {
		const data = generateLineData(100000) as Record<string, unknown>[];
		const result = benchmark('MACD-100k', () => {
			calculateMACD(data, { fastLength: 12, slowLength: 26, signalLength: 9 });
		}, 10);
		expect(result.avgMs).to.be.lessThan(500);
		console.log(formatBenchmarkResult(result));
	});
});
