import { IndicatorDataPoint } from './types';
import { extractTimes } from './helpers';

export interface VWAPOptions {
	resetPeriod?: number;
}

export function calculateVWAP(
	data: Record<string, unknown>[],
	options?: VWAPOptions
): IndicatorDataPoint[] {
	const times = extractTimes(data);
	const resetPeriod = options?.resetPeriod ?? 0;

	let cumulativeTPV = 0;
	let cumulativeVolume = 0;
	let periodStart = 0;

	const result: IndicatorDataPoint[] = [];

	for (let i = 0; i < data.length; ++i) {
		const d = data[i];
		const high = d['high'] as number | undefined;
		const low = d['low'] as number | undefined;
		const close = d['close'] as number | undefined;
		const volume = d['volume'] as number | undefined;
		const time = times[i];

		if (
			typeof high !== 'number' ||
			typeof low !== 'number' ||
			typeof close !== 'number' ||
			typeof volume !== 'number'
		) {
			result.push({ time });
			continue;
		}

		if (resetPeriod > 0 && (i === 0 || time - periodStart >= resetPeriod)) {
			cumulativeTPV = 0;
			cumulativeVolume = 0;
			periodStart = time;
		}

		const typicalPrice = (high + low + close) / 3;
		cumulativeTPV += typicalPrice * volume;
		cumulativeVolume += volume;

		if (cumulativeVolume === 0) {
			result.push({ time });
		} else {
			result.push({ time, value: cumulativeTPV / cumulativeVolume });
		}
	}

	return result;
}

