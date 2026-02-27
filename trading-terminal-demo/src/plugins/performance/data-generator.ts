export interface GeneratedCandle {
	time: number;
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
}

export function generateCandleData(
	count: number,
	options?: {
		startTime?: number;
		interval?: number;
		startPrice?: number;
		volatility?: number;
	}
): GeneratedCandle[] {
	const startTime = options?.startTime ?? 1577836800; // 2020-01-01
	const interval = options?.interval ?? 86400; // daily
	const startPrice = options?.startPrice ?? 100;
	const volatility = options?.volatility ?? 0.02;

	const data: GeneratedCandle[] = [];
	let price = startPrice;

	for (let i = 0; i < count; ++i) {
		const change = (Math.random() - 0.5) * 2 * volatility * price;
		const open = price;
		const close = price + change;
		const high = Math.max(open, close) + Math.random() * volatility * price * 0.5;
		const low = Math.min(open, close) - Math.random() * volatility * price * 0.5;
		const volume = Math.floor(Math.random() * 1000000) + 100000;

		data.push({
			time: startTime + i * interval,
			open: Math.round(open * 100) / 100,
			high: Math.round(high * 100) / 100,
			low: Math.round(low * 100) / 100,
			close: Math.round(close * 100) / 100,
			volume,
		});

		price = close;
	}

	return data;
}

export function generateLineData(
	count: number,
	options?: {
		startTime?: number;
		interval?: number;
		startValue?: number;
		volatility?: number;
	}
): { time: number; value: number }[] {
	const startTime = options?.startTime ?? 1577836800;
	const interval = options?.interval ?? 86400;
	const startValue = options?.startValue ?? 100;
	const volatility = options?.volatility ?? 0.02;

	const data: { time: number; value: number }[] = [];
	let value = startValue;

	for (let i = 0; i < count; ++i) {
		value += (Math.random() - 0.5) * 2 * volatility * value;
		data.push({
			time: startTime + i * interval,
			value: Math.round(value * 100) / 100,
		});
	}

	return data;
}
