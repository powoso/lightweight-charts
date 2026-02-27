import { ConnectionStatus } from './types';

export interface ReconnectOptions {
	maxRetries: number;
	baseDelay: number;
	maxDelay: number;
}

const DEFAULT_OPTIONS: ReconnectOptions = {
	maxRetries: 10,
	baseDelay: 1000,
	maxDelay: 30000,
};

export class ReconnectHandler {
	private _retryCount: number = 0;
	private _timer: ReturnType<typeof setTimeout> | null = null;
	private _options: ReconnectOptions;
	private _onReconnect: () => void;
	private _onStatusChange: (status: ConnectionStatus) => void;

	constructor(
		onReconnect: () => void,
		onStatusChange: (status: ConnectionStatus) => void,
		options?: Partial<ReconnectOptions>
	) {
		this._onReconnect = onReconnect;
		this._onStatusChange = onStatusChange;
		this._options = { ...DEFAULT_OPTIONS, ...options };
	}

	public scheduleReconnect(): void {
		if (this._retryCount >= this._options.maxRetries) {
			this._onStatusChange('error');
			return;
		}

		this._onStatusChange('reconnecting');
		const delay = Math.min(
			this._options.baseDelay * Math.pow(2, this._retryCount),
			this._options.maxDelay
		);
		this._retryCount++;

		this._timer = setTimeout(() => {
			this._onReconnect();
		}, delay);
	}

	public reset(): void {
		this._retryCount = 0;
		if (this._timer) {
			clearTimeout(this._timer);
			this._timer = null;
		}
	}

	public get retryCount(): number {
		return this._retryCount;
	}

	public dispose(): void {
		this.reset();
	}
}
