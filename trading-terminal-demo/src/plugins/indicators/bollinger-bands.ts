import { IndicatorDataPoint } from './types';
import {
	extractValues,
	extractTimes,
	simpleMovingAverage,
	standardDeviation,
} from './helpers';

export interface BollingerBandsOptions {
	length: number;
	stdDev: number;
	source?: string;
}

export interface BollingerBandsResult {
	upper: IndicatorDataPoint[];
	middle: IndicatorDataPoint[];
	lower: IndicatorDataPoint[];
}

export function calculateBollingerBands(
	data: Record<string, unknown>[],
	options: BollingerBandsOptions
): BollingerBandsResult {
	const values = extractValues(data, options.source);
	const times = extractTimes(data);
	const sma = simpleMovingAverage(values, options.length);
	const std = standardDeviation(values, options.length, sma);

	const upper: IndicatorDataPoint[] = [];
	const middle: IndicatorDataPoint[] = [];
	const lower: IndicatorDataPoint[] = [];

	for (let i = 0; i < times.length; ++i) {
		const time = times[i];
		const m = sma[i];
		const s = std[i];

		if (typeof m === 'number' && typeof s === 'number') {
			upper.push({ time, value: m + options.stdDev * s });
			middle.push({ time, value: m });
			lower.push({ time, value: m - options.stdDev * s });
		} else {
			upper.push({ time });
			middle.push({ time });
			lower.push({ time });
		}
	}

	return { upper, middle, lower };
}

