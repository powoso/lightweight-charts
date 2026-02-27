import {
	DrawingState,
	DrawingToolType,
	DrawingOptions,
	DrawingPoint,
	DrawingToolCallbacks,
	generateDrawingId,
} from './types';

export class DrawingManager {
	private _drawings: Map<string, DrawingState> = new Map();
	private _selectedId: string | null = null;
	private _callbacks: DrawingToolCallbacks;

	constructor(callbacks?: DrawingToolCallbacks) {
		this._callbacks = callbacks ?? {};
	}

	public addDrawing(
		type: DrawingToolType,
		points: DrawingPoint[],
		options?: DrawingOptions
	): DrawingState {
		const id = options?.id ?? generateDrawingId();
		const state: DrawingState = {
			type,
			points: [...points],
			options: { ...options, id },
			id,
		};
		this._drawings.set(id, state);
		this._callbacks.onUpdate?.(state);
		return state;
	}

	public addTrendline(p1: DrawingPoint, p2: DrawingPoint, options?: DrawingOptions): DrawingState {
		return this.addDrawing('trendline', [p1, p2], {
			color: '#2196F3',
			lineWidth: 2,
			lineStyle: 'solid',
			...options,
		});
	}

	public addHorizontalLine(price: number, time: number, options?: DrawingOptions): DrawingState {
		return this.addDrawing('horizontal-line', [{ time, price }], {
			color: '#FF9800',
			lineWidth: 1,
			lineStyle: 'dashed',
			...options,
		});
	}

	public addFibonacci(p1: DrawingPoint, p2: DrawingPoint, options?: DrawingOptions): DrawingState {
		return this.addDrawing('fibonacci', [p1, p2], {
			color: '#9C27B0',
			lineWidth: 1,
			lineStyle: 'dashed',
			fillColor: 'rgba(156, 39, 176, 0.05)',
			...options,
		});
	}

	public addRectangle(p1: DrawingPoint, p2: DrawingPoint, options?: DrawingOptions): DrawingState {
		return this.addDrawing('rectangle', [p1, p2], {
			color: '#4CAF50',
			lineWidth: 1,
			lineStyle: 'solid',
			fillColor: 'rgba(76, 175, 80, 0.1)',
			...options,
		});
	}

	public addTextAnnotation(point: DrawingPoint, text: string, options?: DrawingOptions): DrawingState {
		return this.addDrawing('text', [point], {
			color: '#333333',
			text,
			fontSize: 14,
			...options,
		});
	}

	public getDrawing(id: string): DrawingState | undefined {
		return this._drawings.get(id);
	}

	public getAllDrawings(): DrawingState[] {
		return Array.from(this._drawings.values());
	}

	public getDrawingsByType(type: DrawingToolType): DrawingState[] {
		return this.getAllDrawings().filter(d => d.type === type);
	}

	public updateDrawing(id: string, updates: Partial<DrawingState>): DrawingState | undefined {
		const drawing = this._drawings.get(id);
		if (!drawing) { return undefined; }

		if (updates.points) {
			drawing.points = [...updates.points];
		}
		if (updates.options) {
			drawing.options = { ...drawing.options, ...updates.options };
		}
		this._callbacks.onUpdate?.(drawing);
		return drawing;
	}

	public moveDrawing(id: string, deltaTime: number, deltaPrice: number): DrawingState | undefined {
		const drawing = this._drawings.get(id);
		if (!drawing) { return undefined; }

		drawing.points = drawing.points.map(p => ({
			time: p.time + deltaTime,
			price: p.price + deltaPrice,
		}));
		this._callbacks.onUpdate?.(drawing);
		return drawing;
	}

	public deleteDrawing(id: string): boolean {
		const existed = this._drawings.delete(id);
		if (existed) {
			if (this._selectedId === id) {
				this._selectedId = null;
				this._callbacks.onDeselect?.();
			}
			this._callbacks.onDelete?.(id);
		}
		return existed;
	}

	public selectDrawing(id: string): void {
		const drawing = this._drawings.get(id);
		if (!drawing) { return; }
		this._selectedId = id;
		this._callbacks.onSelect?.(id);
	}

	public deselectAll(): void {
		this._selectedId = null;
		this._callbacks.onDeselect?.();
	}

	public selectedId(): string | null {
		return this._selectedId;
	}

	public selectedDrawing(): DrawingState | undefined {
		if (!this._selectedId) { return undefined; }
		return this._drawings.get(this._selectedId);
	}

	public clear(): void {
		const ids = Array.from(this._drawings.keys());
		for (const id of ids) {
			this.deleteDrawing(id);
		}
	}

	public exportToJSON(): string {
		return JSON.stringify(this.getAllDrawings());
	}

	public importFromJSON(json: string): DrawingState[] {
		const states: DrawingState[] = JSON.parse(json);
		const imported: DrawingState[] = [];
		for (const state of states) {
			const drawing = this.addDrawing(state.type, state.points, state.options);
			imported.push(drawing);
		}
		return imported;
	}

	public findDrawingNearPoint(
		point: DrawingPoint,
		timeThreshold: number,
		priceThreshold: number
	): DrawingState | undefined {
		for (const drawing of this._drawings.values()) {
			for (const dp of drawing.points) {
				const timeDist = Math.abs(dp.time - point.time);
				const priceDist = Math.abs(dp.price - point.price);
				if (timeDist <= timeThreshold && priceDist <= priceThreshold) {
					return drawing;
				}
			}

			if (drawing.type === 'horizontal-line' && drawing.points.length > 0) {
				const priceDist = Math.abs(drawing.points[0].price - point.price);
				if (priceDist <= priceThreshold) {
					return drawing;
				}
			}

			if (drawing.type === 'trendline' && drawing.points.length === 2) {
				const p1 = drawing.points[0];
				const p2 = drawing.points[1];
				const dist = pointToLineDistance(point, p1, p2);
				if (dist !== null && dist <= priceThreshold) {
					return drawing;
				}
			}
		}
		return undefined;
	}

	public get count(): number {
		return this._drawings.size;
	}
}

function pointToLineDistance(
	point: DrawingPoint,
	lineP1: DrawingPoint,
	lineP2: DrawingPoint
): number | null {
	const timeDiff = lineP2.time - lineP1.time;
	if (timeDiff === 0) { return Math.abs(point.price - lineP1.price); }

	const t = (point.time - lineP1.time) / timeDiff;
	if (t < -0.1 || t > 1.1) { return null; }

	const interpolatedPrice = lineP1.price + t * (lineP2.price - lineP1.price);
	return Math.abs(point.price - interpolatedPrice);
}
