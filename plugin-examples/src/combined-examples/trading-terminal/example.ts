import {
	createChart,
	CandlestickSeries,
	LineSeries,
	HistogramSeries,
	CrosshairMode,
	ColorType,
	Time,
	IChartApi,
	ISeriesApi,
} from 'lightweight-charts';

import { generateCandleData, GeneratedCandle } from '../../plugins/performance/data-generator';
import { calculateSMA } from '../../plugins/indicators/sma';
import { calculateEMA } from '../../plugins/indicators/ema';
import { calculateRSI } from '../../plugins/indicators/rsi';
import { calculateMACD, MACDResult } from '../../plugins/indicators/macd';
import { calculateBollingerBands, BollingerBandsResult } from '../../plugins/indicators/bollinger-bands';
import { calculateVWAP } from '../../plugins/indicators/vwap';
import { DrawingManager } from '../../plugins/drawing-tools/drawing-manager';
import { DrawingToolType, DrawingPoint } from '../../plugins/drawing-tools/types';
import {
	createChartState,
	exportChartState,
	importChartState,
} from '../../plugins/export-sharing/chart-exporter';

// ── Configuration ─────────────────────────────────────────────
const TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D', '1W'];
const DATA_COUNTS: Record<string, number> = {
	'1m': 1440,
	'5m': 2016,
	'15m': 2688,
	'1H': 720,
	'4H': 540,
	'1D': 365,
	'1W': 260,
};
const INTERVALS: Record<string, number> = {
	'1m': 60,
	'5m': 300,
	'15m': 900,
	'1H': 3600,
	'4H': 14400,
	'1D': 86400,
	'1W': 604800,
};
const INDICATOR_COLORS: Record<string, string> = {
	sma: '#FF9800',
	ema: '#2196F3',
	vwap: '#E040FB',
	'bollinger-upper': '#9C27B0',
	'bollinger-middle': '#BA68C8',
	'bollinger-lower': '#9C27B0',
};
const DRAWING_TOOLS: { id: DrawingToolType; label: string; icon: string }[] = [
	{ id: 'trendline', label: 'Trend Line', icon: '/' },
	{ id: 'horizontal-line', label: 'H-Line', icon: '—' },
	{ id: 'fibonacci', label: 'Fib', icon: 'F' },
	{ id: 'rectangle', label: 'Rect', icon: '□' },
	{ id: 'text', label: 'Text', icon: 'T' },
];

// ── State ─────────────────────────────────────────────────────
let isDark = true;
let activeTimeframe = '1D';
let candleData: GeneratedCandle[] = [];
let chart: IChartApi<Time>;
let mainSeries: ISeriesApi<'Candlestick'>;
let volumeSeries: ISeriesApi<'Histogram'>;
const activeIndicators = new Map<string, { series: ISeriesApi<any>[]; paneIndex?: number }>();
const drawingManager = new DrawingManager({
	onUpdate: () => refreshDrawingsList(),
	onDelete: () => refreshDrawingsList(),
	onSelect: () => refreshDrawingsList(),
	onDeselect: () => refreshDrawingsList(),
});

let activeDrawingTool: DrawingToolType | null = null;
let drawingClickCount = 0;
let drawingFirstPoint: DrawingPoint | null = null;
let simulationTimer: ReturnType<typeof setInterval> | null = null;

// ── Chart Setup ───────────────────────────────────────────────
function getChartOptions(): any {
	return {
		layout: {
			background: {
				type: ColorType.Solid,
				color: isDark ? '#131722' : '#ffffff',
			},
			textColor: isDark ? '#d1d4dc' : '#131722',
			fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
		},
		grid: {
			vertLines: { color: isDark ? '#1e222d' : '#f0f3fa' },
			horzLines: { color: isDark ? '#1e222d' : '#f0f3fa' },
		},
		crosshair: {
			mode: CrosshairMode.Normal,
		},
		rightPriceScale: {
			borderColor: isDark ? '#2a2e39' : '#e0e3eb',
		},
		timeScale: {
			borderColor: isDark ? '#2a2e39' : '#e0e3eb',
			timeVisible: activeTimeframe === '1m' || activeTimeframe === '5m' || activeTimeframe === '15m' || activeTimeframe === '1H' || activeTimeframe === '4H',
		},
	};
}

function initChart(): void {
	const container = document.getElementById('main-chart')!;
	chart = createChart(container, getChartOptions());

	mainSeries = chart.addSeries(CandlestickSeries, {
		upColor: '#26a69a',
		downColor: '#ef5350',
		borderVisible: false,
		wickUpColor: '#26a69a',
		wickDownColor: '#ef5350',
	});

	volumeSeries = chart.addSeries(HistogramSeries, {
		priceFormat: { type: 'volume' },
		priceScaleId: 'volume',
	});

	chart.priceScale('volume').applyOptions({
		scaleMargins: { top: 0.8, bottom: 0 },
	});

	// Crosshair move handler for OHLCV header
	chart.subscribeCrosshairMove((param) => {
		if (!param.time || !param.seriesData) { return; }
		const data = param.seriesData.get(mainSeries) as any;
		if (!data) { return; }
		updateOHLCVHeader(data);
	});

	// Click handler for drawing tools
	chart.subscribeClick((param) => {
		if (!activeDrawingTool || !param.time || !param.point) { return; }
		const price = mainSeries.coordinateToPrice(param.point.y);
		if (price === null) { return; }
		const point: DrawingPoint = { time: param.time as number, price };

		if (activeDrawingTool === 'horizontal-line') {
			drawingManager.addHorizontalLine(price, param.time as number);
			clearDrawingMode();
		} else if (activeDrawingTool === 'text') {
			const text = prompt('Enter text:') || 'Label';
			drawingManager.addTextAnnotation(point, text);
			clearDrawingMode();
		} else {
			if (drawingClickCount === 0) {
				drawingFirstPoint = point;
				drawingClickCount = 1;
			} else {
				if (drawingFirstPoint) {
					switch (activeDrawingTool) {
						case 'trendline':
							drawingManager.addTrendline(drawingFirstPoint, point);
							break;
						case 'fibonacci':
							drawingManager.addFibonacci(drawingFirstPoint, point);
							break;
						case 'rectangle':
							drawingManager.addRectangle(drawingFirstPoint, point);
							break;
					}
				}
				clearDrawingMode();
			}
		}
	});

	loadData(activeTimeframe);
}

function clearDrawingMode(): void {
	drawingClickCount = 0;
	drawingFirstPoint = null;
	// Keep tool active for repeated drawings - user deselects manually
}

// ── Data Loading ──────────────────────────────────────────────
function loadData(timeframe: string): void {
	const start = performance.now();
	const count = DATA_COUNTS[timeframe] || 365;
	const interval = INTERVALS[timeframe] || 86400;

	candleData = generateCandleData(count, {
		startPrice: 42000 + Math.random() * 5000,
		volatility: 0.015,
		interval,
	});

	mainSeries.setData(
		candleData.map(d => ({
			time: d.time as Time,
			open: d.open,
			high: d.high,
			low: d.low,
			close: d.close,
		}))
	);

	volumeSeries.setData(
		candleData.map(d => ({
			time: d.time as Time,
			value: d.volume,
			color: d.close >= d.open
				? 'rgba(38, 166, 154, 0.3)'
				: 'rgba(239, 83, 80, 0.3)',
		}))
	);

	chart.timeScale().fitContent();

	const loadTime = (performance.now() - start).toFixed(1);
	updateInfoPanel(timeframe, count, loadTime);
	updateLastPrice();
	reapplyIndicators();
	startSimulation();
}

function updateLastPrice(): void {
	if (candleData.length === 0) { return; }
	const last = candleData[candleData.length - 1];
	const first = candleData[0];
	const priceEl = document.getElementById('current-price')!;
	const changeEl = document.getElementById('price-change')!;

	priceEl.textContent = last.close.toFixed(2);
	priceEl.style.color = last.close >= last.open
		? 'var(--green)' : 'var(--red)';

	const change = last.close - first.open;
	const changePct = (change / first.open) * 100;
	const sign = change >= 0 ? '+' : '';
	changeEl.textContent = `${sign}${change.toFixed(2)} (${sign}${changePct.toFixed(2)}%)`;
	changeEl.className = `symbol-change ${change >= 0 ? 'positive' : 'negative'}`;

	updateOHLCVHeader(last);
}

function updateOHLCVHeader(d: any): void {
	const setEl = (id: string, val: string) => {
		const el = document.getElementById(id);
		if (el) { el.textContent = val; }
	};
	setEl('hdr-open', (d.open ?? 0).toFixed(2));
	setEl('hdr-high', (d.high ?? 0).toFixed(2));
	setEl('hdr-low', (d.low ?? 0).toFixed(2));
	setEl('hdr-close', (d.close ?? 0).toFixed(2));
	const vol = d.volume ?? 0;
	setEl('hdr-vol', formatVolume(vol));
}

function formatVolume(v: number): string {
	if (v >= 1e9) { return (v / 1e9).toFixed(2) + 'B'; }
	if (v >= 1e6) { return (v / 1e6).toFixed(2) + 'M'; }
	if (v >= 1e3) { return (v / 1e3).toFixed(1) + 'K'; }
	return v.toFixed(0);
}

// ── Real-time Simulation ──────────────────────────────────────
function startSimulation(): void {
	if (simulationTimer) { clearInterval(simulationTimer); }

	simulationTimer = setInterval(() => {
		if (candleData.length === 0) { return; }
		const last = { ...candleData[candleData.length - 1] };
		const change = (Math.random() - 0.5) * 0.003 * last.close;
		last.close = Math.round((last.close + change) * 100) / 100;
		last.high = Math.max(last.high, last.close);
		last.low = Math.min(last.low, last.close);
		last.volume += Math.floor(Math.random() * 5000);
		candleData[candleData.length - 1] = last;

		mainSeries.update({
			time: last.time as Time,
			open: last.open,
			high: last.high,
			low: last.low,
			close: last.close,
		});
		volumeSeries.update({
			time: last.time as Time,
			value: last.volume,
			color: last.close >= last.open
				? 'rgba(38, 166, 154, 0.3)'
				: 'rgba(239, 83, 80, 0.3)',
		});

		updateLastPrice();
		updateOrderBook(last.close);
	}, 1000);
}

// ── Indicators ────────────────────────────────────────────────
type IndicatorId = 'sma' | 'ema' | 'rsi' | 'macd' | 'bollinger' | 'vwap';

const INDICATOR_LABELS: Record<IndicatorId, string> = {
	sma: 'SMA (20)',
	ema: 'EMA (20)',
	rsi: 'RSI (14)',
	macd: 'MACD (12,26,9)',
	bollinger: 'Bollinger (20,2)',
	vwap: 'VWAP',
};

function toggleIndicator(id: IndicatorId): void {
	if (activeIndicators.has(id)) {
		removeIndicator(id);
	} else {
		addIndicator(id);
	}
	refreshIndicatorDropdown();
	refreshInfoIndicators();
}

function addIndicator(id: IndicatorId): void {
	const data = candleData as unknown as Record<string, unknown>[];
	const renderStart = performance.now();

	switch (id) {
		case 'sma': {
			const result = calculateSMA(data, { length: 20, source: 'close' });
			const series = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS.sma,
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			series.setData(
				result.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}))
			);
			activeIndicators.set(id, { series: [series] });
			break;
		}
		case 'ema': {
			const result = calculateEMA(data, { length: 20, source: 'close' });
			const series = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS.ema,
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			series.setData(
				result.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}))
			);
			activeIndicators.set(id, { series: [series] });
			break;
		}
		case 'vwap': {
			const result = calculateVWAP(data);
			const series = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS.vwap,
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			series.setData(
				result.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}))
			);
			activeIndicators.set(id, { series: [series] });
			break;
		}
		case 'bollinger': {
			const result: BollingerBandsResult = calculateBollingerBands(data, { length: 20, stdDev: 2, source: 'close' });
			const upper = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS['bollinger-upper'],
				lineWidth: 1,
				lineStyle: 2,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const middle = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS['bollinger-middle'],
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const lower = chart.addSeries(LineSeries, {
				color: INDICATOR_COLORS['bollinger-lower'],
				lineWidth: 1,
				lineStyle: 2,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const filterMap = (arr: any[]) =>
				arr.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}));
			upper.setData(filterMap(result.upper));
			middle.setData(filterMap(result.middle));
			lower.setData(filterMap(result.lower));
			activeIndicators.set(id, { series: [upper, middle, lower] });
			break;
		}
		case 'rsi': {
			const result = calculateRSI(data, { length: 14, source: 'close' });
			const pane = chart.addPane();
			pane.setStretchFactor(0.2);
			const series = pane.addSeries(LineSeries, {
				color: '#7B1FA2',
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: true,
			});
			series.setData(
				result.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}))
			);
			// Add overbought/oversold reference lines
			const ob = pane.addSeries(LineSeries, {
				color: 'rgba(239, 83, 80, 0.3)',
				lineWidth: 1,
				lineStyle: 2,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const os = pane.addSeries(LineSeries, {
				color: 'rgba(38, 166, 154, 0.3)',
				lineWidth: 1,
				lineStyle: 2,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const refData = result
				.filter(d => d.value !== undefined)
				.map(d => d.time as Time);
			ob.setData(refData.map(t => ({ time: t, value: 70 })));
			os.setData(refData.map(t => ({ time: t, value: 30 })));

			const paneIdx = pane.paneIndex();
			activeIndicators.set(id, { series: [series, ob, os], paneIndex: paneIdx });
			break;
		}
		case 'macd': {
			const result: MACDResult = calculateMACD(data, {
				fastLength: 12,
				slowLength: 26,
				signalLength: 9,
				source: 'close',
			});
			const pane = chart.addPane();
			pane.setStretchFactor(0.2);
			const macdLine = pane.addSeries(LineSeries, {
				color: '#2196F3',
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const signalLine = pane.addSeries(LineSeries, {
				color: '#FF9800',
				lineWidth: 1,
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const histogram = pane.addSeries(HistogramSeries, {
				priceLineVisible: false,
				lastValueVisible: false,
			});
			const filterMap = (arr: any[]) =>
				arr.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
				}));
			const filterMapHist = (arr: any[]) =>
				arr.filter(d => d.value !== undefined).map(d => ({
					time: d.time as Time,
					value: d.value!,
					color: d.color,
				}));
			macdLine.setData(filterMap(result.macd));
			signalLine.setData(filterMap(result.signal));
			histogram.setData(filterMapHist(result.histogram));

			const paneIdx = pane.paneIndex();
			activeIndicators.set(id, { series: [macdLine, signalLine, histogram], paneIndex: paneIdx });
			break;
		}
	}

	const renderTime = (performance.now() - renderStart).toFixed(1);
	const renderEl = document.getElementById('info-render');
	if (renderEl) { renderEl.textContent = renderTime + 'ms'; }
}

function removeIndicator(id: IndicatorId): void {
	const info = activeIndicators.get(id);
	if (!info) { return; }

	for (const s of info.series) {
		chart.removeSeries(s);
	}

	if (info.paneIndex !== undefined) {
		// Remove the pane (find it by index)
		try {
			chart.removePane(info.paneIndex);
		} catch {
			// Pane may have already shifted
		}
	}

	activeIndicators.delete(id);
}

function reapplyIndicators(): void {
	const currentIds = Array.from(activeIndicators.keys()) as IndicatorId[];
	for (const id of currentIds) {
		removeIndicator(id);
	}
	for (const id of currentIds) {
		addIndicator(id);
	}
}

// ── Order Book (Simulated) ────────────────────────────────────
function updateOrderBook(midPrice: number): void {
	const asksContainer = document.getElementById('asks-container')!;
	const bidsContainer = document.getElementById('bids-container')!;
	const spreadEl = document.getElementById('ob-spread')!;

	const levels = 10;
	const asks: { price: number; size: number }[] = [];
	const bids: { price: number; size: number }[] = [];

	for (let i = 0; i < levels; i++) {
		asks.push({
			price: midPrice + (i + 1) * 0.5 * (1 + Math.random() * 0.3),
			size: Math.round(Math.random() * 50000) / 100,
		});
		bids.push({
			price: midPrice - (i + 1) * 0.5 * (1 + Math.random() * 0.3),
			size: Math.round(Math.random() * 50000) / 100,
		});
	}

	const maxSize = Math.max(
		...asks.map(a => a.size),
		...bids.map(b => b.size)
	);

	let askHtml = '';
	let cumAsk = 0;
	for (let i = asks.length - 1; i >= 0; i--) {
		cumAsk += asks[i].size;
		const pct = (asks[i].size / maxSize) * 100;
		askHtml += `<div class="ob-row ask">
			<span class="price">${asks[i].price.toFixed(2)}</span>
			<span>${asks[i].size.toFixed(2)}</span>
			<span class="size">${cumAsk.toFixed(2)}</span>
			<div class="depth-bar" style="width:${pct}%"></div>
		</div>`;
	}

	let bidHtml = '';
	let cumBid = 0;
	for (const b of bids) {
		cumBid += b.size;
		const pct = (b.size / maxSize) * 100;
		bidHtml += `<div class="ob-row bid">
			<span class="price">${b.price.toFixed(2)}</span>
			<span>${b.size.toFixed(2)}</span>
			<span class="size">${cumBid.toFixed(2)}</span>
			<div class="depth-bar" style="width:${pct}%"></div>
		</div>`;
	}

	asksContainer.innerHTML = askHtml;
	bidsContainer.innerHTML = bidHtml;

	const spread = asks[0].price - bids[0].price;
	spreadEl.textContent = `Spread: ${spread.toFixed(2)} (${((spread / midPrice) * 100).toFixed(3)}%)`;
}

// ── UI Setup ──────────────────────────────────────────────────

// Timeframe buttons
function buildTimeframeButtons(): void {
	const group = document.getElementById('tf-group')!;
	group.innerHTML = '';
	for (const tf of TIMEFRAMES) {
		const btn = document.createElement('button');
		btn.className = `tb-btn${tf === activeTimeframe ? ' active' : ''}`;
		btn.textContent = tf;
		btn.addEventListener('click', () => {
			activeTimeframe = tf;
			loadData(tf);
			buildTimeframeButtons();
			chart.applyOptions(getChartOptions());
			document.getElementById('info-tf')!.textContent = tf;
		});
		group.appendChild(btn);
	}
}

// Indicator dropdown
function buildIndicatorDropdown(): void {
	const dropdown = document.getElementById('indicator-dropdown')!;
	dropdown.innerHTML = '';
	for (const [id, label] of Object.entries(INDICATOR_LABELS)) {
		const item = document.createElement('div');
		item.className = `dropdown-item${activeIndicators.has(id) ? ' checked' : ''}`;
		item.innerHTML = `<span>${label}</span><span class="check">&#10003;</span>`;
		item.addEventListener('click', (e) => {
			e.stopPropagation();
			toggleIndicator(id as IndicatorId);
		});
		dropdown.appendChild(item);
	}
}

function refreshIndicatorDropdown(): void {
	const items = document.querySelectorAll('#indicator-dropdown .dropdown-item');
	const ids = Object.keys(INDICATOR_LABELS);
	items.forEach((item, i) => {
		item.className = `dropdown-item${activeIndicators.has(ids[i]) ? ' checked' : ''}`;
	});
}

function refreshInfoIndicators(): void {
	const container = document.getElementById('info-indicators')!;
	const ids = Array.from(activeIndicators.keys());
	if (ids.length === 0) {
		container.innerHTML = '<div class="empty-state">None</div>';
		return;
	}
	container.innerHTML = ids
		.map(id => `<div class="info-row"><span class="info-label">${INDICATOR_LABELS[id as IndicatorId] || id}</span><span class="info-value" style="color:${INDICATOR_COLORS[id] || 'var(--accent)'}">Active</span></div>`)
		.join('');
}

// Drawing tools
function buildDrawingTools(): void {
	const group = document.getElementById('drawing-group')!;
	group.innerHTML = '';
	for (const tool of DRAWING_TOOLS) {
		const btn = document.createElement('button');
		btn.className = `tb-btn icon${activeDrawingTool === tool.id ? ' active' : ''}`;
		btn.title = tool.label;
		btn.textContent = tool.icon;
		btn.addEventListener('click', () => {
			if (activeDrawingTool === tool.id) {
				activeDrawingTool = null;
			} else {
				activeDrawingTool = tool.id;
			}
			drawingClickCount = 0;
			drawingFirstPoint = null;
			buildDrawingTools();
		});
		group.appendChild(btn);
	}
}

// Drawings list sidebar
function refreshDrawingsList(): void {
	const container = document.getElementById('drawings-list')!;
	const drawings = drawingManager.getAllDrawings();
	if (drawings.length === 0) {
		container.innerHTML = '<div class="empty-state">No drawings yet. Use the drawing tools above.</div>';
		return;
	}
	container.innerHTML = drawings
		.map(d => {
			const selected = drawingManager.selectedId() === d.id ? ' selected' : '';
			return `<div class="drawing-item${selected}" data-id="${d.id}">
				<div>
					<div>${d.type}</div>
					<div class="drawing-type">${d.points.map(p => p.price.toFixed(2)).join(' → ')}</div>
				</div>
				<button class="drawing-delete" data-delete="${d.id}">&times;</button>
			</div>`;
		})
		.join('');

	container.querySelectorAll('.drawing-item').forEach(el => {
		el.addEventListener('click', (e) => {
			const target = e.target as HTMLElement;
			if (target.hasAttribute('data-delete')) { return; }
			const id = (el as HTMLElement).dataset.id!;
			if (drawingManager.selectedId() === id) {
				drawingManager.deselectAll();
			} else {
				drawingManager.selectDrawing(id);
			}
		});
	});

	container.querySelectorAll('.drawing-delete').forEach(el => {
		el.addEventListener('click', (e) => {
			e.stopPropagation();
			const id = (el as HTMLElement).dataset.delete!;
			drawingManager.deleteDrawing(id);
		});
	});
}

// ── Theme ─────────────────────────────────────────────────────
function applyTheme(): void {
	document.body.classList.toggle('light-theme', !isDark);
	chart.applyOptions(getChartOptions());
	document.getElementById('info-theme')!.textContent = isDark ? 'Dark' : 'Light';
}

// ── Export/Import ─────────────────────────────────────────────
function handleExportScreenshot(): void {
	const canvas = document.querySelector('#main-chart canvas') as HTMLCanvasElement;
	if (!canvas) { return; }
	const dataUrl = canvas.toDataURL('image/png');
	const link = document.createElement('a');
	link.href = dataUrl;
	link.download = `chart-${Date.now()}.png`;
	link.click();
}

function handleExportJSON(): void {
	const state = createChartState({
		chartOptions: getChartOptions(),
		series: [{
			type: 'candlestick',
			options: {},
			data: candleData as any[],
		}],
		drawings: drawingManager.getAllDrawings(),
		indicators: Array.from(activeIndicators.keys()).map(id => ({
			id,
			params: {},
		})),
	});
	const json = exportChartState(state);
	const blob = new Blob([json], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = `chart-state-${Date.now()}.json`;
	link.click();
	URL.revokeObjectURL(url);
}

function handleImportJSON(): void {
	const input = document.getElementById('import-file-input') as HTMLInputElement;
	input.click();
}

// ── Info Panel ────────────────────────────────────────────────
function updateInfoPanel(tf: string, points: number, loadTime: string): void {
	document.getElementById('info-tf')!.textContent = tf;
	document.getElementById('info-points')!.textContent = points.toString();
	document.getElementById('info-dataload')!.textContent = loadTime + 'ms';
	document.getElementById('data-points-status')!.textContent = points + ' bars';
}

// ── Sidebar Tab Switching ─────────────────────────────────────
function setupSidebarTabs(): void {
	const tabs = document.querySelectorAll('.sidebar-tab');
	tabs.forEach(tab => {
		tab.addEventListener('click', () => {
			tabs.forEach(t => t.classList.remove('active'));
			tab.classList.add('active');
			const panelId = (tab as HTMLElement).dataset.panel!;
			document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.remove('active'));
			document.getElementById(`panel-${panelId}`)!.classList.add('active');
		});
	});
}

// ── Dropdown Toggle ───────────────────────────────────────────
function setupDropdowns(): void {
	const btn = document.getElementById('btn-indicators')!;
	const dropdown = document.getElementById('indicator-dropdown')!;

	btn.addEventListener('click', (e) => {
		e.stopPropagation();
		dropdown.classList.toggle('open');
	});

	document.addEventListener('click', () => {
		dropdown.classList.remove('open');
	});

	dropdown.addEventListener('click', (e) => {
		e.stopPropagation();
	});
}

// ── Main Init ─────────────────────────────────────────────────
function init(): void {
	initChart();
	buildTimeframeButtons();
	buildIndicatorDropdown();
	buildDrawingTools();
	setupSidebarTabs();
	setupDropdowns();

	// Theme toggle
	document.getElementById('btn-theme')!.addEventListener('click', () => {
		isDark = !isDark;
		applyTheme();
	});

	// Clear drawings
	document.getElementById('btn-clear-drawings')!.addEventListener('click', () => {
		drawingManager.clear();
	});

	// Export modal
	document.getElementById('btn-export')!.addEventListener('click', () => {
		document.getElementById('export-modal')!.classList.add('open');
	});
	document.getElementById('export-modal-close')!.addEventListener('click', () => {
		document.getElementById('export-modal')!.classList.remove('open');
	});
	document.getElementById('export-modal')!.addEventListener('click', (e) => {
		if (e.target === document.getElementById('export-modal')) {
			document.getElementById('export-modal')!.classList.remove('open');
		}
	});

	document.getElementById('export-screenshot')!.addEventListener('click', () => {
		handleExportScreenshot();
		document.getElementById('export-modal')!.classList.remove('open');
	});
	document.getElementById('export-json')!.addEventListener('click', () => {
		handleExportJSON();
		document.getElementById('export-modal')!.classList.remove('open');
	});
	document.getElementById('import-json')!.addEventListener('click', () => {
		handleImportJSON();
	});

	const importInput = document.getElementById('import-file-input') as HTMLInputElement;
	importInput.addEventListener('change', () => {
		const file = importInput.files?.[0];
		if (!file) { return; }
		const reader = new FileReader();
		reader.onload = () => {
			try {
				const state = importChartState(reader.result as string);
				// Restore data if present
				if (state.series.length > 0 && state.series[0].data.length > 0) {
					candleData = state.series[0].data as unknown as GeneratedCandle[];
					mainSeries.setData(
						candleData.map(d => ({
							time: d.time as Time,
							open: d.open,
							high: d.high,
							low: d.low,
							close: d.close,
						}))
					);
					chart.timeScale().fitContent();
				}
				// Restore indicators
				if (state.indicators) {
					for (const ind of state.indicators) {
						if (!activeIndicators.has(ind.id)) {
							addIndicator(ind.id as IndicatorId);
						}
					}
					refreshIndicatorDropdown();
					refreshInfoIndicators();
				}
				alert('Chart state imported successfully!');
			} catch (err) {
				alert('Error importing state: ' + (err as Error).message);
			}
			importInput.value = '';
		};
		reader.readAsText(file);
		document.getElementById('export-modal')!.classList.remove('open');
	});

	// Initial order book
	if (candleData.length > 0) {
		updateOrderBook(candleData[candleData.length - 1].close);
	}

	// Add default SMA to show the indicator system in action
	addIndicator('sma');
	refreshIndicatorDropdown();
	refreshInfoIndicators();

	// Resize handler
	const ro = new ResizeObserver(() => {
		const container = document.getElementById('main-chart')!;
		chart.resize(container.clientWidth, container.clientHeight);
	});
	ro.observe(document.getElementById('main-chart')!);
}

init();
