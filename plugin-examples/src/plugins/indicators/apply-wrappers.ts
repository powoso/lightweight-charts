import {
	ISeriesApi,
	SeriesType,
	ISeriesPrimitive,
	SeriesAttachedParameter,
	SeriesOptionsMap,
	Time,
	IChartApi,
	LineSeries,
	HistogramSeries,
} from 'lightweight-charts';
import { calculateSMA, SMAOptions } from './sma';
import { calculateEMA, EMAOptions } from './ema';
import { calculateRSI, RSIOptions } from './rsi';
import { calculateMACD, MACDOptions } from './macd';
import { calculateBollingerBands, BollingerBandsOptions } from './bollinger-bands';
import { calculateVWAP, VWAPOptions } from './vwap';
import { calculateStochastic, StochasticOptions } from './stochastic';
import { calculateATR, ATROptions } from './atr';

function createSingleSeriesPrimitive<TOptions>(
	calcFn: (data: Record<string, unknown>[], opts: TOptions) => { time: number; value?: number }[],
	options: TOptions
): { primitive: ISeriesPrimitive; indicatorSeries: () => ISeriesApi<'Line'>; applyOptions: (opts: Partial<TOptions>) => void } {
	let baseSeries: ISeriesApi<SeriesType> | null = null;
	let indicatorSeries: ISeriesApi<'Line'> | null = null;
	let chart: IChartApi | null = null;
	let currentOptions = options;

	const updateData = (): void => {
		if (!indicatorSeries || !baseSeries) { return; }
		const data = baseSeries.data() as Record<string, unknown>[];
		const result = calcFn(data, currentOptions);
		indicatorSeries.setData(result as any[]);
	};

	const primitive: ISeriesPrimitive = {
		attached(param: SeriesAttachedParameter<Time, keyof SeriesOptionsMap>): void {
			chart = param.chart;
			baseSeries = param.series;
			indicatorSeries = chart.addSeries(LineSeries);
			baseSeries.subscribeDataChanged(updateData);
			updateData();
		},
		detached(): void {
			if (baseSeries) { baseSeries.unsubscribeDataChanged(updateData); }
			if (indicatorSeries) { chart?.removeSeries(indicatorSeries); }
			indicatorSeries = null;
		},
	};

	return {
		primitive,
		indicatorSeries: () => {
			if (!indicatorSeries) { throw new Error('Indicator not yet attached'); }
			return indicatorSeries;
		},
		applyOptions: (opts: Partial<TOptions>) => {
			currentOptions = { ...currentOptions, ...opts };
			updateData();
		},
	};
}

export function applySMA<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: SMAOptions
): ISeriesApi<'Line'> {
	const { primitive, indicatorSeries } = createSingleSeriesPrimitive(calculateSMA, options);
	series.attachPrimitive(primitive);
	return indicatorSeries();
}

export function applyEMA<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: EMAOptions
): ISeriesApi<'Line'> {
	const { primitive, indicatorSeries } = createSingleSeriesPrimitive(calculateEMA, options);
	series.attachPrimitive(primitive);
	return indicatorSeries();
}

export function applyRSI<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: RSIOptions
): ISeriesApi<'Line'> {
	const { primitive, indicatorSeries } = createSingleSeriesPrimitive(calculateRSI, options);
	series.attachPrimitive(primitive);
	return indicatorSeries();
}

export function applyVWAP<T extends SeriesType>(
	series: ISeriesApi<T>,
	options?: VWAPOptions
): ISeriesApi<'Line'> {
	const { primitive, indicatorSeries } = createSingleSeriesPrimitive(calculateVWAP, options ?? {});
	series.attachPrimitive(primitive);
	return indicatorSeries();
}

export function applyATR<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: ATROptions
): ISeriesApi<'Line'> {
	const { primitive, indicatorSeries } = createSingleSeriesPrimitive(calculateATR, options);
	series.attachPrimitive(primitive);
	return indicatorSeries();
}

export interface MACDSeriesSet {
	macdSeries: ISeriesApi<'Line'>;
	signalSeries: ISeriesApi<'Line'>;
	histogramSeries: ISeriesApi<'Histogram'>;
}

export function applyMACD<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: MACDOptions
): MACDSeriesSet {
	let baseSeries: ISeriesApi<SeriesType> | null = null;
	let macdSeries: ISeriesApi<'Line'> | null = null;
	let signalSeries: ISeriesApi<'Line'> | null = null;
	let histogramSeries: ISeriesApi<'Histogram'> | null = null;
	let chart: IChartApi | null = null;
	let currentOptions = options;

	const updateData = (): void => {
		if (!macdSeries || !signalSeries || !histogramSeries || !baseSeries) { return; }
		const data = baseSeries.data() as Record<string, unknown>[];
		const result = calculateMACD(data, currentOptions);
		macdSeries.setData(result.macd as any[]);
		signalSeries.setData(result.signal as any[]);
		histogramSeries.setData(result.histogram as any[]);
	};

	const primitive: ISeriesPrimitive = {
		attached(param: SeriesAttachedParameter<Time, keyof SeriesOptionsMap>): void {
			chart = param.chart;
			baseSeries = param.series;
			histogramSeries = chart.addSeries(HistogramSeries);
			macdSeries = chart.addSeries(LineSeries);
			signalSeries = chart.addSeries(LineSeries);
			baseSeries.subscribeDataChanged(updateData);
			updateData();
		},
		detached(): void {
			if (baseSeries) { baseSeries.unsubscribeDataChanged(updateData); }
			if (macdSeries) { chart?.removeSeries(macdSeries); }
			if (signalSeries) { chart?.removeSeries(signalSeries); }
			if (histogramSeries) { chart?.removeSeries(histogramSeries); }
			macdSeries = null;
			signalSeries = null;
			histogramSeries = null;
		},
	};

	series.attachPrimitive(primitive);
	if (!macdSeries || !signalSeries || !histogramSeries) {
		throw new Error('MACD indicator not yet attached');
	}
	return { macdSeries, signalSeries, histogramSeries };
}

export interface BollingerBandsSeriesSet {
	upperSeries: ISeriesApi<'Line'>;
	middleSeries: ISeriesApi<'Line'>;
	lowerSeries: ISeriesApi<'Line'>;
}

export function applyBollingerBands<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: BollingerBandsOptions
): BollingerBandsSeriesSet {
	let baseSeries: ISeriesApi<SeriesType> | null = null;
	let upperSeries: ISeriesApi<'Line'> | null = null;
	let middleSeries: ISeriesApi<'Line'> | null = null;
	let lowerSeries: ISeriesApi<'Line'> | null = null;
	let chart: IChartApi | null = null;
	let currentOptions = options;

	const updateData = (): void => {
		if (!upperSeries || !middleSeries || !lowerSeries || !baseSeries) { return; }
		const data = baseSeries.data() as Record<string, unknown>[];
		const result = calculateBollingerBands(data, currentOptions);
		upperSeries.setData(result.upper as any[]);
		middleSeries.setData(result.middle as any[]);
		lowerSeries.setData(result.lower as any[]);
	};

	const primitive: ISeriesPrimitive = {
		attached(param: SeriesAttachedParameter<Time, keyof SeriesOptionsMap>): void {
			chart = param.chart;
			baseSeries = param.series;
			upperSeries = chart.addSeries(LineSeries);
			middleSeries = chart.addSeries(LineSeries);
			lowerSeries = chart.addSeries(LineSeries);
			baseSeries.subscribeDataChanged(updateData);
			updateData();
		},
		detached(): void {
			if (baseSeries) { baseSeries.unsubscribeDataChanged(updateData); }
			if (upperSeries) { chart?.removeSeries(upperSeries); }
			if (middleSeries) { chart?.removeSeries(middleSeries); }
			if (lowerSeries) { chart?.removeSeries(lowerSeries); }
			upperSeries = null;
			middleSeries = null;
			lowerSeries = null;
		},
	};

	series.attachPrimitive(primitive);
	if (!upperSeries || !middleSeries || !lowerSeries) {
		throw new Error('Bollinger Bands indicator not yet attached');
	}
	return { upperSeries, middleSeries, lowerSeries };
}

export interface StochasticSeriesSet {
	kSeries: ISeriesApi<'Line'>;
	dSeries: ISeriesApi<'Line'>;
}

export function applyStochastic<T extends SeriesType>(
	series: ISeriesApi<T>,
	options: StochasticOptions
): StochasticSeriesSet {
	let baseSeries: ISeriesApi<SeriesType> | null = null;
	let kSeries: ISeriesApi<'Line'> | null = null;
	let dSeries: ISeriesApi<'Line'> | null = null;
	let chart: IChartApi | null = null;
	let currentOptions = options;

	const updateData = (): void => {
		if (!kSeries || !dSeries || !baseSeries) { return; }
		const data = baseSeries.data() as Record<string, unknown>[];
		const result = calculateStochastic(data, currentOptions);
		kSeries.setData(result.k as any[]);
		dSeries.setData(result.d as any[]);
	};

	const primitive: ISeriesPrimitive = {
		attached(param: SeriesAttachedParameter<Time, keyof SeriesOptionsMap>): void {
			chart = param.chart;
			baseSeries = param.series;
			kSeries = chart.addSeries(LineSeries);
			dSeries = chart.addSeries(LineSeries);
			baseSeries.subscribeDataChanged(updateData);
			updateData();
		},
		detached(): void {
			if (baseSeries) { baseSeries.unsubscribeDataChanged(updateData); }
			if (kSeries) { chart?.removeSeries(kSeries); }
			if (dSeries) { chart?.removeSeries(dSeries); }
			kSeries = null;
			dSeries = null;
		},
	};

	series.attachPrimitive(primitive);
	if (!kSeries || !dSeries) {
		throw new Error('Stochastic indicator not yet attached');
	}
	return { kSeries, dSeries };
}
