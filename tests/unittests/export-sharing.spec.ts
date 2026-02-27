/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import {
	createChartState,
	exportChartState,
	importChartState,
	validateChartState,
} from '../../plugin-examples/src/plugins/export-sharing/chart-exporter';

describe('Chart State Export/Import', () => {
	it('should create a valid chart state', () => {
		const state = createChartState({
			chartOptions: { width: 800, height: 600 },
			series: [{ type: 'candlestick', options: {}, data: [] }],
		});
		expect(state.version).to.equal(1);
		expect(state.timestamp).to.be.a('number');
		expect(state.series.length).to.equal(1);
		expect(state.drawings).to.deep.equal([]);
		expect(state.indicators).to.deep.equal([]);
	});

	it('should create state with all fields', () => {
		const state = createChartState({
			chartOptions: { background: '#000' },
			series: [
				{ type: 'line', options: { color: 'blue' }, data: [{ time: 1, value: 100 }] },
			],
			drawings: [{ id: 'draw1', type: 'trendline' }],
			indicators: [{ id: 'sma', params: { length: 20 } }],
			visibleRange: { from: 1000, to: 2000 },
		});
		expect(state.chartOptions.background).to.equal('#000');
		expect(state.series[0].data.length).to.equal(1);
		expect(state.drawings.length).to.equal(1);
		expect(state.indicators.length).to.equal(1);
		expect(state.timeScale.visibleRange?.from).to.equal(1000);
	});

	it('should export to JSON string', () => {
		const state = createChartState({ series: [] });
		const json = exportChartState(state);
		expect(json).to.be.a('string');
		const parsed = JSON.parse(json);
		expect(parsed.version).to.equal(1);
	});

	it('should import from JSON string', () => {
		const state = createChartState({
			series: [{ type: 'line', options: {}, data: [{ time: 1, value: 50 }] }],
			indicators: [{ id: 'ema', params: { length: 10 } }],
		});
		const json = exportChartState(state);
		const imported = importChartState(json);
		expect(imported.version).to.equal(1);
		expect(imported.series.length).to.equal(1);
		expect(imported.indicators.length).to.equal(1);
		expect(imported.indicators[0].id).to.equal('ema');
	});

	it('should throw on invalid version', () => {
		const json = JSON.stringify({ version: 999 });
		expect(() => importChartState(json)).to.throw('Unsupported chart state version');
	});

	it('should round-trip all data types', () => {
		const original = createChartState({
			chartOptions: { width: 1200 },
			series: [
				{
					type: 'candlestick',
					options: { upColor: '#26a69a' },
					data: [
						{ time: 1000, open: 100, high: 110, low: 90, close: 105 },
						{ time: 1060, open: 105, high: 115, low: 95, close: 110 },
					],
				},
			],
			drawings: [
				{ id: 'd1', type: 'horizontal-line', points: [{ time: 1000, price: 100 }] },
			],
			indicators: [
				{ id: 'bollinger', params: { length: 20, stdDev: 2 } },
			],
			visibleRange: { from: 900, to: 1200 },
		});

		const json = exportChartState(original);
		const restored = importChartState(json);

		expect(restored.chartOptions.width).to.equal(1200);
		expect(restored.series[0].type).to.equal('candlestick');
		expect(restored.series[0].data.length).to.equal(2);
		expect(restored.drawings.length).to.equal(1);
		expect(restored.indicators[0].params.length).to.equal(20);
		expect(restored.timeScale.visibleRange?.from).to.equal(900);
	});
});

describe('validateChartState', () => {
	it('should validate a valid state', () => {
		const state = createChartState({ series: [] });
		expect(validateChartState(state)).to.equal(true);
	});

	it('should reject null', () => {
		expect(validateChartState(null)).to.equal(false);
	});

	it('should reject non-object', () => {
		expect(validateChartState('string')).to.equal(false);
	});

	it('should reject missing version', () => {
		expect(validateChartState({ timestamp: 1, series: [], drawings: [], indicators: [] })).to.equal(false);
	});

	it('should reject missing arrays', () => {
		expect(validateChartState({ version: 1, timestamp: 1 })).to.equal(false);
	});
});
