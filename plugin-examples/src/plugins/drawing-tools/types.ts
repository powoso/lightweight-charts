export interface DrawingPoint {
	time: number;
	price: number;
}

export type DrawingToolType = 'trendline' | 'horizontal-line' | 'fibonacci' | 'rectangle' | 'text';

export interface DrawingOptions {
	color?: string;
	lineWidth?: number;
	lineStyle?: 'solid' | 'dashed' | 'dotted';
	fillColor?: string;
	text?: string;
	fontSize?: number;
	id?: string;
}

export interface DrawingState {
	type: DrawingToolType;
	points: DrawingPoint[];
	options: DrawingOptions;
	id: string;
}

export interface DrawingToolCallbacks {
	onSelect?: (id: string) => void;
	onDeselect?: () => void;
	onDelete?: (id: string) => void;
	onUpdate?: (state: DrawingState) => void;
}

let nextId = 1;
export function generateDrawingId(): string {
	return `drawing_${nextId++}`;
}
