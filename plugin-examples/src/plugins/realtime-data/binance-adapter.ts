import {
	DataFeedAdapter,
	DataFeedCallbacks,
	ConnectionStatus,
	Timeframe,
	CandleData,
	OrderBookSnapshot,
} from './types';
import { ReconnectHandler } from './reconnect-handler';

const BINANCE_WS_URL = 'wss://stream.binance.com:9443/ws';

const TIMEFRAME_MAP: Record<Timeframe, string> = {
	'1m': '1m',
	'5m': '5m',
	'15m': '15m',
	'1h': '1h',
	'4h': '4h',
	'1d': '1d',
	'1w': '1w',
};

export class BinanceAdapter implements DataFeedAdapter {
	public readonly name = 'binance';
	private _ws: WebSocket | null = null;
	private _status: ConnectionStatus = 'disconnected';
	private _callbacks: DataFeedCallbacks = {};
	private _symbol: string = '';
	private _timeframe: Timeframe = '1m';
	private _reconnectHandler: ReconnectHandler;

	constructor() {
		this._reconnectHandler = new ReconnectHandler(
			() => this._doConnect(),
			(status: ConnectionStatus) => this._setStatus(status)
		);
	}

	public connect(symbol: string, timeframe: Timeframe, callbacks: DataFeedCallbacks): void {
		this._symbol = symbol.toLowerCase().replace('/', '');
		this._timeframe = timeframe;
		this._callbacks = callbacks;
		this._doConnect();
	}

	public disconnect(): void {
		this._reconnectHandler.dispose();
		if (this._ws) {
			this._ws.close();
			this._ws = null;
		}
		this._setStatus('disconnected');
	}

	public status(): ConnectionStatus {
		return this._status;
	}

	private _doConnect(): void {
		this._setStatus('connecting');

		const interval = TIMEFRAME_MAP[this._timeframe];
		const candleStream = `${this._symbol}@kline_${interval}`;
		const depthStream = `${this._symbol}@depth20@100ms`;
		const url = `${BINANCE_WS_URL}/${candleStream}/${depthStream}`;

		try {
			this._ws = new WebSocket(url);
		} catch (err) {
			this._setStatus('error');
			this._callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
			return;
		}

		this._ws.onopen = () => {
			this._setStatus('connected');
			this._reconnectHandler.reset();
		};

		this._ws.onmessage = (event: MessageEvent) => {
			try {
				const data = JSON.parse(String(event.data));
				if (data.e === 'kline') {
					this._handleKline(data);
				} else if (data.lastUpdateId) {
					this._handleDepth(data);
				}
			} catch (err) {
				this._callbacks.onError?.(err instanceof Error ? err : new Error('Parse error'));
			}
		};

		this._ws.onclose = () => {
			if (this._status !== 'disconnected') {
				this._reconnectHandler.scheduleReconnect();
			}
		};

		this._ws.onerror = () => {
			this._callbacks.onError?.(new Error('Binance WebSocket error'));
		};
	}

	private _handleKline(data: Record<string, unknown>): void {
		const k = data.k as Record<string, unknown>;
		if (!k) { return; }
		const candle: CandleData = {
			time: Math.floor((k.t as number) / 1000),
			open: parseFloat(k.o as string),
			high: parseFloat(k.h as string),
			low: parseFloat(k.l as string),
			close: parseFloat(k.c as string),
			volume: parseFloat(k.v as string),
		};
		this._callbacks.onCandle?.(candle);
	}

	private _handleDepth(data: Record<string, unknown>): void {
		const bids = (data.bids as string[][]) ?? [];
		const asks = (data.asks as string[][]) ?? [];
		const book: OrderBookSnapshot = {
			bids: bids.map(([price, qty]: string[]) => ({
				price: parseFloat(price),
				quantity: parseFloat(qty),
			})),
			asks: asks.map(([price, qty]: string[]) => ({
				price: parseFloat(price),
				quantity: parseFloat(qty),
			})),
			timestamp: Date.now(),
		};
		this._callbacks.onOrderBook?.(book);
	}

	private _setStatus(status: ConnectionStatus): void {
		this._status = status;
		this._callbacks.onStatusChange?.(status);
	}
}
