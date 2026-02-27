import {
	DataFeedAdapter,
	DataFeedCallbacks,
	ConnectionStatus,
	Timeframe,
	CandleData,
	OrderBookSnapshot,
} from './types';
import { ReconnectHandler } from './reconnect-handler';

const COINBASE_WS_URL = 'wss://ws-feed.exchange.coinbase.com';

const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
	'1m': 60,
	'5m': 300,
	'15m': 900,
	'1h': 3600,
	'4h': 14400,
	'1d': 86400,
	'1w': 604800,
};

export class CoinbaseAdapter implements DataFeedAdapter {
	public readonly name = 'coinbase';
	private _ws: WebSocket | null = null;
	private _status: ConnectionStatus = 'disconnected';
	private _callbacks: DataFeedCallbacks = {};
	private _symbol: string = '';
	private _timeframe: Timeframe = '1m';
	private _reconnectHandler: ReconnectHandler;
	private _currentCandle: CandleData | null = null;
	private _candlePeriod: number = 60;

	constructor() {
		this._reconnectHandler = new ReconnectHandler(
			() => this._doConnect(),
			(status: ConnectionStatus) => this._setStatus(status)
		);
	}

	public connect(symbol: string, timeframe: Timeframe, callbacks: DataFeedCallbacks): void {
		this._symbol = symbol.toUpperCase().replace('/', '-');
		this._timeframe = timeframe;
		this._callbacks = callbacks;
		this._candlePeriod = TIMEFRAME_SECONDS[timeframe];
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

		try {
			this._ws = new WebSocket(COINBASE_WS_URL);
		} catch (err) {
			this._setStatus('error');
			this._callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
			return;
		}

		this._ws.onopen = () => {
			this._setStatus('connected');
			this._reconnectHandler.reset();
			this._subscribe();
		};

		this._ws.onmessage = (event: MessageEvent) => {
			try {
				const data = JSON.parse(String(event.data));
				if (data.type === 'match' || data.type === 'last_match') {
					this._handleMatch(data);
				} else if (data.type === 'snapshot' || data.type === 'l2update') {
					this._handleOrderBook(data);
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
			this._callbacks.onError?.(new Error('Coinbase WebSocket error'));
		};
	}

	private _subscribe(): void {
		if (!this._ws) { return; }
		const msg = {
			type: 'subscribe',
			product_ids: [this._symbol],
			channels: ['matches', 'level2_batch'],
		};
		this._ws.send(JSON.stringify(msg));
	}

	private _handleMatch(data: Record<string, unknown>): void {
		const price = parseFloat(data.price as string);
		const size = parseFloat(data.size as string);
		const tradeTime = new Date(data.time as string).getTime() / 1000;
		const candleTime = Math.floor(tradeTime / this._candlePeriod) * this._candlePeriod;

		if (!this._currentCandle || this._currentCandle.time !== candleTime) {
			this._currentCandle = {
				time: candleTime,
				open: price,
				high: price,
				low: price,
				close: price,
				volume: size,
			};
		} else {
			this._currentCandle.high = Math.max(this._currentCandle.high, price);
			this._currentCandle.low = Math.min(this._currentCandle.low, price);
			this._currentCandle.close = price;
			this._currentCandle.volume += size;
		}

		this._callbacks.onCandle?.({ ...this._currentCandle });
	}

	private _handleOrderBook(data: Record<string, unknown>): void {
		if (data.type === 'snapshot') {
			const bids = (data.bids as string[][]) ?? [];
			const asks = (data.asks as string[][]) ?? [];
			const book: OrderBookSnapshot = {
				bids: bids.slice(0, 20).map(([price, qty]: string[]) => ({
					price: parseFloat(price),
					quantity: parseFloat(qty),
				})),
				asks: asks.slice(0, 20).map(([price, qty]: string[]) => ({
					price: parseFloat(price),
					quantity: parseFloat(qty),
				})),
				timestamp: Date.now(),
			};
			this._callbacks.onOrderBook?.(book);
		}
	}

	private _setStatus(status: ConnectionStatus): void {
		this._status = status;
		this._callbacks.onStatusChange?.(status);
	}
}
