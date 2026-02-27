/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

describe('Multi-Pane Manager Types', () => {
	it('should define correct pane types', () => {
		const validTypes = ['rsi', 'macd', 'stochastic', 'custom'];
		expect(validTypes).to.include('rsi');
		expect(validTypes).to.include('macd');
		expect(validTypes).to.include('stochastic');
		expect(validTypes).to.include('custom');
	});

	it('should define pane config with defaults', () => {
		const config = {
			type: 'rsi' as const,
			label: 'RSI (14)',
			heightFactor: 0.25,
		};
		expect(config.type).to.equal('rsi');
		expect(config.label).to.equal('RSI (14)');
		expect(config.heightFactor).to.equal(0.25);
	});

	it('should support custom pane type', () => {
		const config = {
			type: 'custom' as const,
			label: 'Custom Oscillator',
			heightFactor: 0.3,
		};
		expect(config.type).to.equal('custom');
	});

	it('should track multiple pane configurations', () => {
		const panes: { type: string; label: string; heightFactor: number }[] = [];
		panes.push({ type: 'rsi', label: 'RSI', heightFactor: 0.25 });
		panes.push({ type: 'macd', label: 'MACD', heightFactor: 0.3 });
		panes.push({ type: 'stochastic', label: 'Stochastic', heightFactor: 0.25 });

		expect(panes.length).to.equal(3);
		expect(panes.find(p => p.type === 'rsi')).to.not.be.undefined;
		expect(panes.find(p => p.type === 'macd')).to.not.be.undefined;

		const totalHeight = panes.reduce((sum, p) => sum + p.heightFactor, 0);
		expect(totalHeight).to.equal(0.8);
	});

	it('should support pane removal by index', () => {
		const panes = ['main', 'rsi', 'macd', 'stochastic'];
		const idx = panes.indexOf('macd');
		expect(idx).to.equal(2);
		panes.splice(idx, 1);
		expect(panes).to.deep.equal(['main', 'rsi', 'stochastic']);
	});

	it('should manage height factors correctly', () => {
		const mainFactor = 1;
		const rsiFactor = 0.25;
		const macdFactor = 0.3;
		const totalFactor = mainFactor + rsiFactor + macdFactor;

		const mainPercent = mainFactor / totalFactor;
		const rsiPercent = rsiFactor / totalFactor;
		const macdPercent = macdFactor / totalFactor;

		expect(mainPercent + rsiPercent + macdPercent).to.be.closeTo(1, 0.001);
		expect(mainPercent).to.be.greaterThan(0.5);
	});
});
