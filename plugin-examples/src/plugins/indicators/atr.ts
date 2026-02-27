import { IndicatorDataPoint } from './types';
import { extractTimes, trueRange } from './helpers';

export interface ATROptions {
	length: number;
}

export function calculateATR(
	data: Record<string, unknown>[],
	options: ATROptions
): IndicatorDataPoint[] {
	const times = extractTimes(data);

	const highs: (number | undefined)[] = data.map(d => d['high'] as number | undefined);
	const lows: (number | undefined)[] = data.map(d => d['low'] as number | undefined);
	const closes: (number | undefined)[] = data.map(d => d['close'] as number | undefined);

	const tr = trueRange(highs, lows, closes);

	const atr: (number | undefined)[] = [];
	let currentATR: number | undefined = undefined;
	let count = 0;
	let sum = 0;

	for (let i = 0; i < tr.length; ++i) {
		const v = tr[i];
		if (typeof v !== 'number' || isNaN(v)) {
			atr.push(undefined);
			continue;
		}

		count++;
		if (count <= options.length) {
			sum += v;
			if (count === options.length) {
				currentATR = sum / options.length;
				atr.push(currentATR);
			} else {
				atr.push(undefined);
			}
		} else {
			currentATR = (currentATR! * (options.length - 1) + v) / options.length;
			atr.push(currentATR);
		}
	}

	return times.map((time, i) =>
		typeof atr[i] === 'number'
			? { time, value: atr[i] as number }
			: { time }
	);
}
