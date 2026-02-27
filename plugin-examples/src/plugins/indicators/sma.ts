import { IndicatorDataPoint } from './types';
import { extractValues, extractTimes, simpleMovingAverage } from './helpers';

export interface SMAOptions {
	length: number;
	source?: string;
}

export function calculateSMA(
	data: Record<string, unknown>[],
	options: SMAOptions
): IndicatorDataPoint[] {
	const values = extractValues(data, options.source);
	const times = extractTimes(data);
	const sma = simpleMovingAverage(values, options.length);

	return times.map((time, i) =>
		typeof sma[i] === 'number'
			? { time, value: sma[i] as number }
			: { time }
	);
}

