import { IndicatorDataPoint } from './types';
import { extractValues, extractTimes } from './helpers';

export interface RSIOptions {
	length: number;
	source?: string;
}

export function calculateRSI(
	data: Record<string, unknown>[],
	options: RSIOptions
): IndicatorDataPoint[] {
	const values = extractValues(data, options.source);
	const times = extractTimes(data);
	const rsi = rsiValues(values, options.length);

	return times.map((time, i) =>
		typeof rsi[i] === 'number'
			? { time, value: rsi[i] as number }
			: { time }
	);
}

export function rsiValues(
	values: (number | undefined)[],
	length: number
): (number | undefined)[] {
	const result: (number | undefined)[] = [];
	let avgGain = 0;
	let avgLoss = 0;
	let prevValue: number | undefined = undefined;
	let count = 0;

	for (let i = 0; i < values.length; ++i) {
		const v = values[i];
		if (typeof v !== 'number' || isNaN(v)) {
			result.push(undefined);
			continue;
		}
		if (prevValue === undefined) {
			prevValue = v;
			result.push(undefined);
			continue;
		}

		const change = v - prevValue;
		const gain = change > 0 ? change : 0;
		const loss = change < 0 ? -change : 0;
		prevValue = v;
		count++;

		if (count < length) {
			avgGain += gain;
			avgLoss += loss;
			result.push(undefined);
			continue;
		}

		if (count === length) {
			avgGain = (avgGain + gain) / length;
			avgLoss = (avgLoss + loss) / length;
		} else {
			avgGain = (avgGain * (length - 1) + gain) / length;
			avgLoss = (avgLoss * (length - 1) + loss) / length;
		}

		if (avgLoss === 0) {
			result.push(100);
		} else {
			const rs = avgGain / avgLoss;
			result.push(100 - 100 / (1 + rs));
		}
	}
	return result;
}

