export interface IndicatorDataPoint {
	time: number;
	value?: number;
	color?: string;
}

export interface IndicatorMultiResult {
	[key: string]: IndicatorDataPoint[];
}
