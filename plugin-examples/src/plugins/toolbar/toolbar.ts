export type ThemeMode = 'dark' | 'light';

export interface ToolbarIndicatorConfig {
	id: string;
	label: string;
	params?: Record<string, { label: string; value: number; min?: number; max?: number }>;
}

export interface ToolbarCallbacks {
	onIndicatorAdd?: (id: string, params: Record<string, number>) => void;
	onIndicatorRemove?: (id: string) => void;
	onTimeframeChange?: (timeframe: string) => void;
	onThemeChange?: (theme: ThemeMode) => void;
	onDrawingToolSelect?: (tool: string | null) => void;
}

export const DEFAULT_TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D', '1W'];

export const DEFAULT_INDICATORS: ToolbarIndicatorConfig[] = [
	{
		id: 'sma',
		label: 'SMA',
		params: { length: { label: 'Length', value: 20, min: 1, max: 500 } },
	},
	{
		id: 'ema',
		label: 'EMA',
		params: { length: { label: 'Length', value: 20, min: 1, max: 500 } },
	},
	{
		id: 'rsi',
		label: 'RSI',
		params: { length: { label: 'Length', value: 14, min: 1, max: 100 } },
	},
	{
		id: 'macd',
		label: 'MACD',
		params: {
			fastLength: { label: 'Fast', value: 12, min: 1, max: 100 },
			slowLength: { label: 'Slow', value: 26, min: 1, max: 200 },
			signalLength: { label: 'Signal', value: 9, min: 1, max: 100 },
		},
	},
	{
		id: 'bollinger',
		label: 'Bollinger Bands',
		params: {
			length: { label: 'Length', value: 20, min: 1, max: 200 },
			stdDev: { label: 'Std Dev', value: 2, min: 0, max: 5 },
		},
	},
	{
		id: 'vwap',
		label: 'VWAP',
		params: {},
	},
	{
		id: 'stochastic',
		label: 'Stochastic',
		params: {
			kPeriod: { label: '%K', value: 14, min: 1, max: 100 },
			kSmoothing: { label: 'K Smooth', value: 3, min: 1, max: 50 },
			dSmoothing: { label: '%D', value: 3, min: 1, max: 50 },
		},
	},
	{
		id: 'atr',
		label: 'ATR',
		params: { length: { label: 'Length', value: 14, min: 1, max: 100 } },
	},
];

export const DEFAULT_DRAWING_TOOLS = [
	{ id: 'trendline', label: 'Trend Line', icon: '/' },
	{ id: 'horizontal-line', label: 'Horizontal Line', icon: '—' },
	{ id: 'fibonacci', label: 'Fibonacci', icon: 'F' },
	{ id: 'rectangle', label: 'Rectangle', icon: '□' },
	{ id: 'text', label: 'Text', icon: 'T' },
];

export class ToolbarState {
	private _theme: ThemeMode = 'dark';
	private _timeframe: string = '1D';
	private _activeDrawingTool: string | null = null;
	private _activeIndicators: Map<string, Record<string, number>> = new Map();
	private _callbacks: ToolbarCallbacks;

	constructor(callbacks?: ToolbarCallbacks) {
		this._callbacks = callbacks ?? {};
	}

	public get theme(): ThemeMode {
		return this._theme;
	}

	public setTheme(theme: ThemeMode): void {
		this._theme = theme;
		this._callbacks.onThemeChange?.(theme);
	}

	public toggleTheme(): ThemeMode {
		this._theme = this._theme === 'dark' ? 'light' : 'dark';
		this._callbacks.onThemeChange?.(this._theme);
		return this._theme;
	}

	public get timeframe(): string {
		return this._timeframe;
	}

	public setTimeframe(tf: string): void {
		this._timeframe = tf;
		this._callbacks.onTimeframeChange?.(tf);
	}

	public get activeDrawingTool(): string | null {
		return this._activeDrawingTool;
	}

	public setDrawingTool(tool: string | null): void {
		this._activeDrawingTool = tool;
		this._callbacks.onDrawingToolSelect?.(tool);
	}

	public toggleDrawingTool(tool: string): void {
		if (this._activeDrawingTool === tool) {
			this.setDrawingTool(null);
		} else {
			this.setDrawingTool(tool);
		}
	}

	public addIndicator(id: string, params?: Record<string, number>): void {
		const defaults = DEFAULT_INDICATORS.find(i => i.id === id);
		const resolvedParams: Record<string, number> = {};
		if (defaults?.params) {
			for (const [key, config] of Object.entries(defaults.params)) {
				resolvedParams[key] = params?.[key] ?? config.value;
			}
		}
		this._activeIndicators.set(id, resolvedParams);
		this._callbacks.onIndicatorAdd?.(id, resolvedParams);
	}

	public removeIndicator(id: string): void {
		this._activeIndicators.delete(id);
		this._callbacks.onIndicatorRemove?.(id);
	}

	public hasIndicator(id: string): boolean {
		return this._activeIndicators.has(id);
	}

	public getIndicatorParams(id: string): Record<string, number> | undefined {
		return this._activeIndicators.get(id);
	}

	public get activeIndicators(): string[] {
		return Array.from(this._activeIndicators.keys());
	}

	public get activeIndicatorCount(): number {
		return this._activeIndicators.size;
	}
}

export function buildToolbarHTML(containerId: string): string {
	return `
<div id="${containerId}" class="lwc-toolbar">
	<div class="lwc-toolbar-group lwc-timeframes"></div>
	<div class="lwc-toolbar-separator"></div>
	<div class="lwc-toolbar-group lwc-indicators">
		<button class="lwc-toolbar-btn lwc-indicator-toggle">Indicators</button>
		<div class="lwc-indicator-dropdown lwc-hidden"></div>
	</div>
	<div class="lwc-toolbar-separator"></div>
	<div class="lwc-toolbar-group lwc-drawings"></div>
	<div class="lwc-toolbar-separator"></div>
	<div class="lwc-toolbar-group lwc-settings">
		<button class="lwc-toolbar-btn lwc-theme-toggle" title="Toggle theme">◑</button>
	</div>
</div>`;
}

export function getToolbarCSS(theme: ThemeMode): string {
	const isDark = theme === 'dark';
	const bg = isDark ? '#1e222d' : '#ffffff';
	const text = isDark ? '#d1d4dc' : '#131722';
	const border = isDark ? '#2a2e39' : '#e0e3eb';
	const hover = isDark ? '#2a2e39' : '#f0f3fa';
	const active = isDark ? '#2962ff' : '#2962ff';

	return `
.lwc-toolbar {
	display: flex;
	align-items: center;
	padding: 4px 8px;
	background: ${bg};
	border-bottom: 1px solid ${border};
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	font-size: 12px;
	color: ${text};
	gap: 4px;
	user-select: none;
}
.lwc-toolbar-group {
	display: flex;
	align-items: center;
	gap: 2px;
}
.lwc-toolbar-separator {
	width: 1px;
	height: 20px;
	background: ${border};
	margin: 0 4px;
}
.lwc-toolbar-btn {
	padding: 4px 8px;
	border: none;
	border-radius: 4px;
	background: transparent;
	color: ${text};
	cursor: pointer;
	font-size: 12px;
	line-height: 1;
	white-space: nowrap;
}
.lwc-toolbar-btn:hover {
	background: ${hover};
}
.lwc-toolbar-btn.active {
	background: ${active};
	color: #ffffff;
}
.lwc-indicator-dropdown {
	position: absolute;
	top: 100%;
	left: 0;
	background: ${bg};
	border: 1px solid ${border};
	border-radius: 4px;
	padding: 4px;
	z-index: 1000;
	min-width: 200px;
	box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}
.lwc-hidden {
	display: none;
}
.lwc-crosshair-tooltip {
	position: absolute;
	pointer-events: none;
	padding: 8px 12px;
	background: ${bg};
	border: 1px solid ${border};
	border-radius: 4px;
	font-family: monospace;
	font-size: 11px;
	color: ${text};
	white-space: nowrap;
	z-index: 100;
	box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
`;
}

export interface CrosshairTooltipData {
	time: string;
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
	change: number;
	changePercent: number;
}

export function formatCrosshairTooltip(data: CrosshairTooltipData): string {
	const sign = data.change >= 0 ? '+' : '';
	return [
		`Time: ${data.time}`,
		`O: ${data.open.toFixed(2)}`,
		`H: ${data.high.toFixed(2)}`,
		`L: ${data.low.toFixed(2)}`,
		`C: ${data.close.toFixed(2)}`,
		`V: ${formatVolume(data.volume)}`,
		`${sign}${data.change.toFixed(2)} (${sign}${data.changePercent.toFixed(2)}%)`,
	].join('\n');
}

function formatVolume(vol: number): string {
	if (vol >= 1e9) { return (vol / 1e9).toFixed(2) + 'B'; }
	if (vol >= 1e6) { return (vol / 1e6).toFixed(2) + 'M'; }
	if (vol >= 1e3) { return (vol / 1e3).toFixed(2) + 'K'; }
	return vol.toFixed(0);
}
