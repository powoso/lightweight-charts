import { IndicatorDataPoint } from './types';
import { extractTimes, simpleMovingAverage } from './helpers';

export interface StochasticOptions {
	kPeriod: number;
	kSmoothing: number;
	dSmoothing: number;
}

export interface StochasticResult {
	k: IndicatorDataPoint[];
	d: IndicatorDataPoint[];
}

export function calculateStochastic(
	data: Record<string, unknown>[],
	options: StochasticOptions
): StochasticResult {
	const times = extractTimes(data);

	const highs: (number | undefined)[] = data.map(d => d['high'] as number | undefined);
	const lows: (number | undefined)[] = data.map(d => d['low'] as number | undefined);
	const closes: (number | undefined)[] = data.map(d => d['close'] as number | undefined);

	const rawK: (number | undefined)[] = [];
	for (let i = 0; i < data.length; ++i) {
		if (i < options.kPeriod - 1) {
			rawK.push(undefined);
			continue;
		}

		let highest: number | undefined = undefined;
		let lowest: number | undefined = undefined;
		let valid = true;

		for (let j = i - options.kPeriod + 1; j <= i; ++j) {
			const h = highs[j];
			const l = lows[j];
			if (typeof h !== 'number' || typeof l !== 'number') {
				valid = false;
				break;
			}
			if (highest === undefined || h > highest) { highest = h; }
			if (lowest === undefined || l < lowest) { lowest = l; }
		}

		const close = closes[i];
		if (!valid || typeof close !== 'number' || highest === undefined || lowest === undefined) {
			rawK.push(undefined);
			continue;
		}

		const range = highest - lowest;
		rawK.push(range === 0 ? 50 : ((close - lowest) / range) * 100);
	}

	const smoothedK = options.kSmoothing > 1
		? simpleMovingAverage(rawK, options.kSmoothing)
		: rawK;

	const dLine = simpleMovingAverage(smoothedK, options.dSmoothing);

	return {
		k: times.map((time, i) =>
			typeof smoothedK[i] === 'number'
				? { time, value: smoothedK[i] as number }
				: { time }
		),
		d: times.map((time, i) =>
			typeof dLine[i] === 'number'
				? { time, value: dLine[i] as number }
				: { time }
		),
	};
}

