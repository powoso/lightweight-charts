export interface ChartStateData {
	version: number;
	timestamp: number;
	chartOptions: Record<string, unknown>;
	series: SeriesStateData[];
	drawings: unknown[];
	indicators: IndicatorStateData[];
	timeScale: TimeScaleStateData;
}

export interface SeriesStateData {
	type: string;
	options: Record<string, unknown>;
	data: Record<string, unknown>[];
}

export interface IndicatorStateData {
	id: string;
	params: Record<string, number>;
}

export interface TimeScaleStateData {
	visibleRange: { from: number; to: number } | null;
}

const STATE_VERSION = 1;

export function createChartState(
	options: {
		chartOptions?: Record<string, unknown>;
		series?: SeriesStateData[];
		drawings?: unknown[];
		indicators?: IndicatorStateData[];
		visibleRange?: { from: number; to: number } | null;
	}
): ChartStateData {
	return {
		version: STATE_VERSION,
		timestamp: Date.now(),
		chartOptions: options.chartOptions ?? {},
		series: options.series ?? [],
		drawings: options.drawings ?? [],
		indicators: options.indicators ?? [],
		timeScale: {
			visibleRange: options.visibleRange ?? null,
		},
	};
}

export function exportChartState(state: ChartStateData): string {
	return JSON.stringify(state, null, 2);
}

export function importChartState(json: string): ChartStateData {
	const parsed = JSON.parse(json);
	if (!parsed.version || parsed.version > STATE_VERSION) {
		throw new Error(`Unsupported chart state version: ${parsed.version}`);
	}
	return parsed as ChartStateData;
}

export function validateChartState(state: unknown): state is ChartStateData {
	if (typeof state !== 'object' || state === null) { return false; }
	const s = state as Record<string, unknown>;
	return (
		typeof s.version === 'number' &&
		typeof s.timestamp === 'number' &&
		Array.isArray(s.series) &&
		Array.isArray(s.drawings) &&
		Array.isArray(s.indicators)
	);
}

export function screenshotCanvas(canvas: HTMLCanvasElement): string {
	return canvas.toDataURL('image/png');
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) {
					resolve(blob);
				} else {
					reject(new Error('Failed to create blob from canvas'));
				}
			},
			'image/png'
		);
	});
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<void> {
	const blob = await canvasToBlob(canvas);
	const item = new ClipboardItem({ 'image/png': blob });
	await navigator.clipboard.write([item]);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
	const link = document.createElement('a');
	link.href = dataUrl;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
}

export function downloadJSON(json: string, filename: string): void {
	const blob = new Blob([json], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	downloadDataUrl(url, filename);
	URL.revokeObjectURL(url);
}
