import { DrawingState, DrawingPoint } from './types';

export const FIBONACCI_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export interface ScreenPoint {
	x: number;
	y: number;
}

export interface DrawingRenderData {
	state: DrawingState;
	screenPoints: ScreenPoint[];
	canvasWidth: number;
	canvasHeight: number;
}

export function renderDrawing(
	ctx: CanvasRenderingContext2D,
	data: DrawingRenderData,
	pixelRatio: number,
	isSelected: boolean
): void {
	const { state, screenPoints, canvasWidth } = data;
	const opts = state.options;
	const color = opts.color ?? '#2196F3';
	const lineWidth = (opts.lineWidth ?? 1) * pixelRatio;

	ctx.save();

	if (isSelected) {
		ctx.shadowColor = color;
		ctx.shadowBlur = 4 * pixelRatio;
	}

	ctx.strokeStyle = color;
	ctx.lineWidth = lineWidth;
	applyLineStyle(ctx, opts.lineStyle, pixelRatio);

	switch (state.type) {
		case 'trendline':
			renderTrendline(ctx, screenPoints, pixelRatio);
			break;
		case 'horizontal-line':
			renderHorizontalLine(ctx, screenPoints, canvasWidth, pixelRatio);
			break;
		case 'fibonacci':
			renderFibonacci(ctx, screenPoints, canvasWidth, color, pixelRatio);
			break;
		case 'rectangle':
			renderRectangle(ctx, screenPoints, opts.fillColor, pixelRatio);
			break;
		case 'text':
			renderText(ctx, screenPoints, opts.text ?? '', opts.fontSize ?? 14, color, pixelRatio);
			break;
	}

	if (isSelected) {
		for (const sp of screenPoints) {
			renderHandle(ctx, sp, pixelRatio, color);
		}
	}

	ctx.restore();
}

function applyLineStyle(ctx: CanvasRenderingContext2D, style: string | undefined, pixelRatio: number): void {
	switch (style) {
		case 'dashed':
			ctx.setLineDash([6 * pixelRatio, 4 * pixelRatio]);
			break;
		case 'dotted':
			ctx.setLineDash([2 * pixelRatio, 2 * pixelRatio]);
			break;
		default:
			ctx.setLineDash([]);
	}
}

function renderTrendline(ctx: CanvasRenderingContext2D, points: ScreenPoint[], pixelRatio: number): void {
	if (points.length < 2) { return; }
	const p1 = points[0];
	const p2 = points[1];
	ctx.beginPath();
	ctx.moveTo(Math.round(p1.x * pixelRatio), Math.round(p1.y * pixelRatio));
	ctx.lineTo(Math.round(p2.x * pixelRatio), Math.round(p2.y * pixelRatio));
	ctx.stroke();
}

function renderHorizontalLine(
	ctx: CanvasRenderingContext2D,
	points: ScreenPoint[],
	canvasWidth: number,
	pixelRatio: number
): void {
	if (points.length < 1) { return; }
	const y = Math.round(points[0].y * pixelRatio);
	ctx.beginPath();
	ctx.moveTo(0, y);
	ctx.lineTo(Math.round(canvasWidth * pixelRatio), y);
	ctx.stroke();
}

function renderFibonacci(
	ctx: CanvasRenderingContext2D,
	points: ScreenPoint[],
	canvasWidth: number,
	color: string,
	pixelRatio: number
): void {
	if (points.length < 2) { return; }
	const p1 = points[0];
	const p2 = points[1];
	const priceRange = p2.y - p1.y;

	for (const level of FIBONACCI_LEVELS) {
		const y = Math.round((p1.y + priceRange * level) * pixelRatio);
		const alpha = level === 0 || level === 1 ? 0.6 : 0.3;

		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.moveTo(0, y);
		ctx.lineTo(Math.round(canvasWidth * pixelRatio), y);
		ctx.stroke();

		ctx.globalAlpha = 1;
		ctx.font = `${Math.round(11 * pixelRatio)}px sans-serif`;
		ctx.fillStyle = color;
		ctx.fillText(
			`${(level * 100).toFixed(1)}%`,
			Math.round(4 * pixelRatio),
			y - Math.round(3 * pixelRatio)
		);
	}
	ctx.globalAlpha = 1;
}

function renderRectangle(
	ctx: CanvasRenderingContext2D,
	points: ScreenPoint[],
	fillColor: string | undefined,
	pixelRatio: number
): void {
	if (points.length < 2) { return; }
	const x1 = Math.round(Math.min(points[0].x, points[1].x) * pixelRatio);
	const y1 = Math.round(Math.min(points[0].y, points[1].y) * pixelRatio);
	const x2 = Math.round(Math.max(points[0].x, points[1].x) * pixelRatio);
	const y2 = Math.round(Math.max(points[0].y, points[1].y) * pixelRatio);
	const w = x2 - x1;
	const h = y2 - y1;

	if (fillColor) {
		ctx.fillStyle = fillColor;
		ctx.fillRect(x1, y1, w, h);
	}
	ctx.strokeRect(x1, y1, w, h);
}

function renderText(
	ctx: CanvasRenderingContext2D,
	points: ScreenPoint[],
	text: string,
	fontSize: number,
	color: string,
	pixelRatio: number
): void {
	if (points.length < 1 || !text) { return; }
	ctx.font = `${Math.round(fontSize * pixelRatio)}px sans-serif`;
	ctx.fillStyle = color;
	ctx.textBaseline = 'top';
	ctx.fillText(
		text,
		Math.round(points[0].x * pixelRatio),
		Math.round(points[0].y * pixelRatio)
	);
}

function renderHandle(
	ctx: CanvasRenderingContext2D,
	point: ScreenPoint,
	pixelRatio: number,
	color: string
): void {
	const radius = 4 * pixelRatio;
	ctx.beginPath();
	ctx.arc(
		Math.round(point.x * pixelRatio),
		Math.round(point.y * pixelRatio),
		radius,
		0,
		Math.PI * 2
	);
	ctx.fillStyle = '#ffffff';
	ctx.fill();
	ctx.strokeStyle = color;
	ctx.lineWidth = 2 * pixelRatio;
	ctx.setLineDash([]);
	ctx.stroke();
}
