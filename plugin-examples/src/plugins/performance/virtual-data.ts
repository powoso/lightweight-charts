export interface VirtualDataWindow<T> {
	data: T[];
	startIndex: number;
	endIndex: number;
	totalCount: number;
}

export class VirtualDataManager<T extends { time: number }> {
	private _fullData: T[] = [];
	private _windowSize: number;
	private _currentStart: number = 0;

	constructor(windowSize: number = 5000) {
		this._windowSize = windowSize;
	}

	public setData(data: T[]): void {
		this._fullData = data;
		this._currentStart = Math.max(0, data.length - this._windowSize);
	}

	public getWindow(): VirtualDataWindow<T> {
		const end = Math.min(this._currentStart + this._windowSize, this._fullData.length);
		return {
			data: this._fullData.slice(this._currentStart, end),
			startIndex: this._currentStart,
			endIndex: end,
			totalCount: this._fullData.length,
		};
	}

	public scrollTo(index: number): VirtualDataWindow<T> {
		this._currentStart = Math.max(0, Math.min(index, this._fullData.length - this._windowSize));
		return this.getWindow();
	}

	public scrollBy(delta: number): VirtualDataWindow<T> {
		return this.scrollTo(this._currentStart + delta);
	}

	public scrollToEnd(): VirtualDataWindow<T> {
		return this.scrollTo(this._fullData.length - this._windowSize);
	}

	public scrollToStart(): VirtualDataWindow<T> {
		return this.scrollTo(0);
	}

	public get windowSize(): number {
		return this._windowSize;
	}

	public setWindowSize(size: number): void {
		this._windowSize = size;
	}

	public get totalCount(): number {
		return this._fullData.length;
	}

	public get currentStart(): number {
		return this._currentStart;
	}

	public get isAtStart(): boolean {
		return this._currentStart === 0;
	}

	public get isAtEnd(): boolean {
		return this._currentStart + this._windowSize >= this._fullData.length;
	}

	public appendData(items: T[]): void {
		const wasAtEnd = this.isAtEnd;
		this._fullData.push(...items);
		if (wasAtEnd) {
			this.scrollToEnd();
		}
	}

	public prependData(items: T[]): void {
		this._fullData.unshift(...items);
		this._currentStart += items.length;
	}
}
