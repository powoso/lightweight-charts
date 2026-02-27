export interface CandleData {
	time: number;
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
}

export interface OrderBookEntry {
	price: number;
	quantity: number;
}

export interface OrderBookSnapshot {
	bids: OrderBookEntry[];
	asks: OrderBookEntry[];
	timestamp: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

export interface DataFeedCallbacks {
	onCandle?: (candle: CandleData) => void;
	onOrderBook?: (book: OrderBookSnapshot) => void;
	onStatusChange?: (status: ConnectionStatus) => void;
	onError?: (error: Error) => void;
}

export interface DataFeedAdapter {
	readonly name: string;
	connect(symbol: string, timeframe: Timeframe, callbacks: DataFeedCallbacks): void;
	disconnect(): void;
	status(): ConnectionStatus;
}
