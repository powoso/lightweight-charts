import {
	IChartApi,
	ISeriesApi,
	IPaneApi,
	SeriesType,
	Time,
	LineSeries,
	HistogramSeries,
	CandlestickSeries,
} from 'lightweight-charts';

export type IndicatorPaneType = 'rsi' | 'macd' | 'stochastic' | 'custom';

export interface PaneConfig {
	type: IndicatorPaneType;
	label: string;
	heightFactor?: number;
}

export interface ManagedPane {
	pane: IPaneApi<Time>;
	type: IndicatorPaneType;
	label: string;
	series: ISeriesApi<SeriesType>[];
}

export interface MultiPaneManagerOptions {
	mainPaneHeightFactor?: number;
}

export class MultiPaneManager {
	private _chart: IChartApi<Time>;
	private _managedPanes: ManagedPane[] = [];
	private _options: MultiPaneManagerOptions;

	constructor(chart: IChartApi<Time>, options?: MultiPaneManagerOptions) {
		this._chart = chart;
		this._options = options ?? {};
	}

	public mainPane(): IPaneApi<Time> {
		return this._chart.panes()[0];
	}

	public panes(): ManagedPane[] {
		return [...this._managedPanes];
	}

	public addIndicatorPane(config: PaneConfig): ManagedPane {
		const pane = this._chart.addPane();
		const heightFactor = config.heightFactor ?? 0.3;
		pane.setStretchFactor(heightFactor);

		if (this._options.mainPaneHeightFactor) {
			this.mainPane().setStretchFactor(this._options.mainPaneHeightFactor);
		}

		const managed: ManagedPane = {
			pane,
			type: config.type,
			label: config.label,
			series: [],
		};
		this._managedPanes.push(managed);
		return managed;
	}

	public addRSIPane(label?: string): ManagedPane {
		return this.addIndicatorPane({
			type: 'rsi',
			label: label ?? 'RSI',
			heightFactor: 0.25,
		});
	}

	public addMACDPane(label?: string): ManagedPane {
		return this.addIndicatorPane({
			type: 'macd',
			label: label ?? 'MACD',
			heightFactor: 0.3,
		});
	}

	public addStochasticPane(label?: string): ManagedPane {
		return this.addIndicatorPane({
			type: 'stochastic',
			label: label ?? 'Stochastic',
			heightFactor: 0.25,
		});
	}

	public removePane(managed: ManagedPane): void {
		const idx = this._managedPanes.indexOf(managed);
		if (idx === -1) { return; }

		for (const series of managed.series) {
			this._chart.removeSeries(series);
		}

		const paneIndex = managed.pane.paneIndex();
		this._chart.removePane(paneIndex);
		this._managedPanes.splice(idx, 1);
	}

	public addLineSeriesToPane(
		managed: ManagedPane,
		options?: Record<string, unknown>
	): ISeriesApi<'Line'> {
		const series = managed.pane.addSeries(LineSeries, options);
		managed.series.push(series);
		return series;
	}

	public addHistogramSeriesToPane(
		managed: ManagedPane,
		options?: Record<string, unknown>
	): ISeriesApi<'Histogram'> {
		const series = managed.pane.addSeries(HistogramSeries, options);
		managed.series.push(series);
		return series;
	}

	public getPaneByType(type: IndicatorPaneType): ManagedPane | undefined {
		return this._managedPanes.find(p => p.type === type);
	}

	public getPaneByLabel(label: string): ManagedPane | undefined {
		return this._managedPanes.find(p => p.label === label);
	}

	public setMainPaneHeight(factor: number): void {
		this.mainPane().setStretchFactor(factor);
	}

	public setPaneHeight(managed: ManagedPane, factor: number): void {
		managed.pane.setStretchFactor(factor);
	}

	public dispose(): void {
		while (this._managedPanes.length > 0) {
			this.removePane(this._managedPanes[this._managedPanes.length - 1]);
		}
	}
}
