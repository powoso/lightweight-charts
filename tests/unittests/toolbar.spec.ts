/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import {
	ToolbarState,
	DEFAULT_TIMEFRAMES,
	DEFAULT_INDICATORS,
	DEFAULT_DRAWING_TOOLS,
	buildToolbarHTML,
	getToolbarCSS,
	formatCrosshairTooltip,
} from '../../plugin-examples/src/plugins/toolbar/toolbar';

describe('ToolbarState', () => {
	it('should default to dark theme', () => {
		const state = new ToolbarState();
		expect(state.theme).to.equal('dark');
	});

	it('should toggle theme', () => {
		const state = new ToolbarState();
		const result = state.toggleTheme();
		expect(result).to.equal('light');
		expect(state.theme).to.equal('light');
		state.toggleTheme();
		expect(state.theme).to.equal('dark');
	});

	it('should fire theme change callback', () => {
		let calledWith: string | null = null;
		const state = new ToolbarState({
			onThemeChange: (theme) => { calledWith = theme; },
		});
		state.setTheme('light');
		expect(calledWith).to.equal('light');
	});

	it('should default timeframe to 1D', () => {
		const state = new ToolbarState();
		expect(state.timeframe).to.equal('1D');
	});

	it('should change timeframe with callback', () => {
		let calledWith: string | null = null;
		const state = new ToolbarState({
			onTimeframeChange: (tf) => { calledWith = tf; },
		});
		state.setTimeframe('5m');
		expect(state.timeframe).to.equal('5m');
		expect(calledWith).to.equal('5m');
	});

	it('should manage drawing tools', () => {
		const state = new ToolbarState();
		expect(state.activeDrawingTool).to.equal(null);
		state.setDrawingTool('trendline');
		expect(state.activeDrawingTool).to.equal('trendline');
		state.setDrawingTool(null);
		expect(state.activeDrawingTool).to.equal(null);
	});

	it('should toggle drawing tools', () => {
		const state = new ToolbarState();
		state.toggleDrawingTool('rectangle');
		expect(state.activeDrawingTool).to.equal('rectangle');
		state.toggleDrawingTool('rectangle');
		expect(state.activeDrawingTool).to.equal(null);
	});

	it('should add indicators with default params', () => {
		const state = new ToolbarState();
		state.addIndicator('sma');
		expect(state.hasIndicator('sma')).to.equal(true);
		const params = state.getIndicatorParams('sma');
		expect(params?.length).to.equal(20);
	});

	it('should add indicators with custom params', () => {
		const state = new ToolbarState();
		state.addIndicator('sma', { length: 50 });
		const params = state.getIndicatorParams('sma');
		expect(params?.length).to.equal(50);
	});

	it('should remove indicators', () => {
		const state = new ToolbarState();
		state.addIndicator('rsi');
		state.addIndicator('macd');
		expect(state.activeIndicatorCount).to.equal(2);
		state.removeIndicator('rsi');
		expect(state.activeIndicatorCount).to.equal(1);
		expect(state.hasIndicator('rsi')).to.equal(false);
	});

	it('should list active indicators', () => {
		const state = new ToolbarState();
		state.addIndicator('sma');
		state.addIndicator('ema');
		expect(state.activeIndicators).to.deep.equal(['sma', 'ema']);
	});

	it('should fire indicator callbacks', () => {
		let addedId: string | null = null;
		let removedId: string | null = null;
		const state = new ToolbarState({
			onIndicatorAdd: (id) => { addedId = id; },
			onIndicatorRemove: (id) => { removedId = id; },
		});
		state.addIndicator('rsi');
		expect(addedId).to.equal('rsi');
		state.removeIndicator('rsi');
		expect(removedId).to.equal('rsi');
	});
});

describe('Default Configs', () => {
	it('should have 7 timeframes', () => {
		expect(DEFAULT_TIMEFRAMES.length).to.equal(7);
		expect(DEFAULT_TIMEFRAMES).to.include('1m');
		expect(DEFAULT_TIMEFRAMES).to.include('1D');
	});

	it('should have 8 indicators', () => {
		expect(DEFAULT_INDICATORS.length).to.equal(8);
		const ids = DEFAULT_INDICATORS.map(i => i.id);
		expect(ids).to.include('sma');
		expect(ids).to.include('macd');
		expect(ids).to.include('bollinger');
	});

	it('should have 5 drawing tools', () => {
		expect(DEFAULT_DRAWING_TOOLS.length).to.equal(5);
	});
});

describe('buildToolbarHTML', () => {
	it('should return HTML string with container id', () => {
		const html = buildToolbarHTML('my-toolbar');
		expect(html).to.include('id="my-toolbar"');
		expect(html).to.include('lwc-toolbar');
		expect(html).to.include('lwc-timeframes');
		expect(html).to.include('lwc-theme-toggle');
	});
});

describe('getToolbarCSS', () => {
	it('should return dark theme CSS', () => {
		const css = getToolbarCSS('dark');
		expect(css).to.include('#1e222d');
		expect(css).to.include('.lwc-toolbar');
	});

	it('should return light theme CSS', () => {
		const css = getToolbarCSS('light');
		expect(css).to.include('#ffffff');
	});
});

describe('formatCrosshairTooltip', () => {
	it('should format OHLCV data', () => {
		const tooltip = formatCrosshairTooltip({
			time: '2024-01-15 14:30',
			open: 100.50,
			high: 102.30,
			low: 99.80,
			close: 101.75,
			volume: 1500000,
			change: 1.25,
			changePercent: 1.24,
		});
		expect(tooltip).to.include('O: 100.50');
		expect(tooltip).to.include('H: 102.30');
		expect(tooltip).to.include('V: 1.50M');
		expect(tooltip).to.include('+1.25');
	});

	it('should format negative change', () => {
		const tooltip = formatCrosshairTooltip({
			time: '2024-01-15',
			open: 100,
			high: 100,
			low: 95,
			close: 96,
			volume: 500,
			change: -4,
			changePercent: -4,
		});
		expect(tooltip).to.include('-4.00');
	});

	it('should format large volumes', () => {
		const tooltip = formatCrosshairTooltip({
			time: '', open: 0, high: 0, low: 0, close: 0,
			volume: 2500000000,
			change: 0, changePercent: 0,
		});
		expect(tooltip).to.include('2.50B');
	});
});
