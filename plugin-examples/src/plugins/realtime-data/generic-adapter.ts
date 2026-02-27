import {
	DataFeedAdapter,
	DataFeedCallbacks,
	ConnectionStatus,
	Timeframe,
	CandleData,
	OrderBookSnapshot,
} from './types';
import { ReconnectHandler } from './reconnect-handler';

export interface GenericAdapterConfig {
	name: string;
	url: string | ((symbol: string, timeframe: Timeframe) => string);
	subscribeMessage?: (symbol: string, timeframe: Timeframe) => unknown;
	parseCandle?: (data: unknown) => CandleData | null;
	parseOrderBook?: (data: unknown) => OrderBookSnapshot | null;
}

export class GenericAdapter implements DataFeedAdapter {
	public readonly name: string;
	private _config: GenericAdapterConfig;
	private _ws: WebSocket | null = null;
	private _status: ConnectionStatus = 'disconnected';
	private _callbacks: DataFeedCallbacks = {};
	private _symbol: string = '';
	private _timeframe: Timeframe = '1m';
	private _reconnectHandler: ReconnectHandler;

	constructor(config: GenericAdapterConfig) {
		this._config = config;
		this.name = config.name;
		this._reconnectHandler = new ReconnectHandler(
			() => this._doConnect(),
			(status: ConnectionStatus) => this._setStatus(status)
		);
	}

	public connect(symbol: string, timeframe: Timeframe, callbacks: DataFeedCallbacks): void {
		this._symbol = symbol;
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

		const url = typeof this._config.url === 'function'
			? this._config.url(this._symbol, this._timeframe)
			: this._config.url;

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
			if (this._config.subscribeMessage && this._ws) {
				const msg = this._config.subscribeMessage(this._symbol, this._timeframe);
				this._ws.send(JSON.stringify(msg));
			}
		};

		this._ws.onmessage = (event: MessageEvent) => {
			try {
				const data = JSON.parse(String(event.data));
				if (this._config.parseCandle) {
					const candle = this._config.parseCandle(data);
					if (candle) {
						this._callbacks.onCandle?.(candle);
					}
				}
				if (this._config.parseOrderBook) {
					const book = this._config.parseOrderBook(data);
					if (book) {
						this._callbacks.onOrderBook?.(book);
					}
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
			this._callbacks.onError?.(new Error(`${this.name} WebSocket error`));
		};
	}

	private _setStatus(status: ConnectionStatus): void {
		this._status = status;
		this._callbacks.onStatusChange?.(status);
	}
}
