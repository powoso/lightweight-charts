import { IndicatorDataPoint } from './types';
import { extractValues, extractTimes, exponentialMovingAverage } from './helpers';

export interface MACDOptions {
	fastLength: number;
	slowLength: number;
	signalLength: number;
	source?: string;
}

export interface MACDResult {
	macd: IndicatorDataPoint[];
	signal: IndicatorDataPoint[];
	histogram: IndicatorDataPoint[];
}

export function calculateMACD(
	data: Record<string, unknown>[],
	options: MACDOptions
): MACDResult {
	const values = extractValues(data, options.source);
	const times = extractTimes(data);

	const fastEMA = exponentialMovingAverage(values, options.fastLength);
	const slowEMA = exponentialMovingAverage(values, options.slowLength);

	const macdLine: (number | undefined)[] = fastEMA.map((fast, i) => {
		const slow = slowEMA[i];
		return typeof fast === 'number' && typeof slow === 'number'
			? fast - slow
			: undefined;
	});

	const signalLine = exponentialMovingAverage(macdLine, options.signalLength);

	const histogramValues: (number | undefined)[] = macdLine.map((m, i) => {
		const s = signalLine[i];
		return typeof m === 'number' && typeof s === 'number' ? m - s : undefined;
	});

	return {
		macd: times.map((time, i) =>
			typeof macdLine[i] === 'number'
				? { time, value: macdLine[i] as number }
				: { time }
		),
		signal: times.map((time, i) =>
			typeof signalLine[i] === 'number'
				? { time, value: signalLine[i] as number }
				: { time }
		),
		histogram: times.map((time, i) => {
			const v = histogramValues[i];
			if (typeof v !== 'number') { return { time }; }
			return {
				time,
				value: v,
				color: v >= 0 ? 'rgba(38, 166, 154, 0.6)' : 'rgba(239, 83, 80, 0.6)',
			};
		}),
	};
}

