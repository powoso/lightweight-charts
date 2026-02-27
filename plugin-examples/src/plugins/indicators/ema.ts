import { IndicatorDataPoint } from './types';
import { extractValues, extractTimes, exponentialMovingAverage } from './helpers';

export interface EMAOptions {
	length: number;
	source?: string;
}

export function calculateEMA(
	data: Record<string, unknown>[],
	options: EMAOptions
): IndicatorDataPoint[] {
	const values = extractValues(data, options.source);
	const times = extractTimes(data);
	const ema = exponentialMovingAverage(values, options.length);

	return times.map((time, i) =>
		typeof ema[i] === 'number'
			? { time, value: ema[i] as number }
			: { time }
	);
}

