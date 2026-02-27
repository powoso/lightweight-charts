export interface IndicatorDataPoint {
	time: number;
	value?: number;
	color?: string;
}

export function extractValues(
	data: Record<string, unknown>[],
	source?: string
): (number | undefined)[] {
	const key = source ?? determineSource(data);
	if (!key) {
		return data.map(() => undefined);
	}
	return data.map(d => d[key] as number | undefined);
}

export function extractTimes(data: Record<string, unknown>[]): number[] {
	return data.map(d => d['time'] as number);
}

export function determineSource(data: Record<string, unknown>[]): string | null {
	for (const point of data) {
		if (typeof point['close'] === 'number') {
			return 'close';
		}
		if (typeof point['value'] === 'number') {
			return 'value';
		}
	}
	return null;
}

export function simpleMovingAverage(
	values: (number | undefined)[],
	length: number
): (number | undefined)[] {
	const result: (number | undefined)[] = [];
	let sum = 0;
	const window: number[] = [];
	for (let i = 0; i < values.length; ++i) {
		const v = values[i];
		if (typeof v !== 'number' || isNaN(v)) {
			result.push(undefined);
			continue;
		}
		window.push(v);
		sum += v;
		if (window.length > length) {
			sum -= window.shift()!;
		}
		result.push(window.length === length ? sum / length : undefined);
	}
	return result;
}

export function exponentialMovingAverage(
	values: (number | undefined)[],
	length: number
): (number | undefined)[] {
	const result: (number | undefined)[] = [];
	let ema: number | undefined = undefined;
	const k = 2 / (length + 1);
	let count = 0;
	for (let i = 0; i < values.length; ++i) {
		const v = values[i];
		if (typeof v !== 'number' || isNaN(v)) {
			result.push(undefined);
			continue;
		}
		if (ema === undefined) {
			ema = v;
		} else {
			ema = v * k + ema * (1 - k);
		}
		count++;
		result.push(count >= length ? ema : undefined);
	}
	return result;
}

export function standardDeviation(
	values: (number | undefined)[],
	length: number,
	means?: (number | undefined)[]
): (number | undefined)[] {
	const result: (number | undefined)[] = [];
	for (let i = 0; i < values.length; ++i) {
		if (i < length - 1) {
			result.push(undefined);
			continue;
		}
		let sum = 0;
		let count = 0;
		for (let j = i - length + 1; j <= i; ++j) {
			const v = values[j];
			if (typeof v !== 'number') {
				break;
			}
			count++;
			sum += v;
		}
		if (count < length) {
			result.push(undefined);
			continue;
		}
		const mean = means && typeof means[i] === 'number' ? means[i]! : sum / length;
		let variance = 0;
		for (let j = i - length + 1; j <= i; ++j) {
			const v = values[j] as number;
			variance += (v - mean) * (v - mean);
		}
		result.push(Math.sqrt(variance / length));
	}
	return result;
}

export function trueRange(
	high: (number | undefined)[],
	low: (number | undefined)[],
	close: (number | undefined)[]
): (number | undefined)[] {
	const result: (number | undefined)[] = [];
	for (let i = 0; i < high.length; ++i) {
		const h = high[i];
		const l = low[i];
		const c = i > 0 ? close[i - 1] : undefined;
		if (typeof h !== 'number' || typeof l !== 'number') {
			result.push(undefined);
			continue;
		}
		if (i === 0 || typeof c !== 'number') {
			result.push(h - l);
		} else {
			result.push(Math.max(h - l, Math.abs(h - c), Math.abs(l - c)));
		}
	}
	return result;
}
