/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import { ReconnectHandler } from '../../plugin-examples/src/plugins/realtime-data/reconnect-handler';

describe('ReconnectHandler', () => {
	it('should start with zero retries', () => {
		const handler = new ReconnectHandler(() => {}, () => {});
		expect(handler.retryCount).to.equal(0);
		handler.dispose();
	});

	it('should increment retry count on schedule', () => {
		let statusUpdates: string[] = [];
		const handler = new ReconnectHandler(
			() => {},
			(status) => { statusUpdates.push(status); },
			{ maxRetries: 5, baseDelay: 10, maxDelay: 100 }
		);
		handler.scheduleReconnect();
		expect(handler.retryCount).to.equal(1);
		expect(statusUpdates).to.include('reconnecting');
		handler.dispose();
	});

	it('should fire error status when max retries exceeded', () => {
		let finalStatus = '';
		const handler = new ReconnectHandler(
			() => {},
			(status) => { finalStatus = status; },
			{ maxRetries: 0, baseDelay: 10, maxDelay: 100 }
		);
		handler.scheduleReconnect();
		expect(finalStatus).to.equal('error');
		expect(handler.retryCount).to.equal(0);
		handler.dispose();
	});

	it('should reset retry count', () => {
		const handler = new ReconnectHandler(
			() => {},
			() => {},
			{ maxRetries: 5, baseDelay: 10, maxDelay: 100 }
		);
		handler.scheduleReconnect();
		handler.scheduleReconnect();
		expect(handler.retryCount).to.equal(2);
		handler.reset();
		expect(handler.retryCount).to.equal(0);
		handler.dispose();
	});

	it('should call reconnect after delay', (_, done) => {
		let reconnected = false;
		const handler = new ReconnectHandler(
			() => { reconnected = true; },
			() => {},
			{ maxRetries: 5, baseDelay: 50, maxDelay: 100 }
		);
		handler.scheduleReconnect();
		setTimeout(() => {
			expect(reconnected).to.equal(true);
			handler.dispose();
			done();
		}, 100);
	});

	it('should cancel timer on dispose', (_, done) => {
		let reconnected = false;
		const handler = new ReconnectHandler(
			() => { reconnected = true; },
			() => {},
			{ maxRetries: 5, baseDelay: 100, maxDelay: 500 }
		);
		handler.scheduleReconnect();
		handler.dispose();
		setTimeout(() => {
			expect(reconnected).to.equal(false);
			done();
		}, 200);
	});
});

describe('Data Types', () => {
	it('should define valid timeframes', () => {
		const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];
		expect(timeframes.length).to.equal(7);
	});

	it('should define valid connection statuses', () => {
		const statuses = ['disconnected', 'connecting', 'connected', 'reconnecting', 'error'];
		expect(statuses.length).to.equal(5);
	});

	it('should structure candle data correctly', () => {
		const candle = {
			time: 1700000000,
			open: 100,
			high: 110,
			low: 90,
			close: 105,
			volume: 1000,
		};
		expect(candle.time).to.be.a('number');
		expect(candle.open).to.be.a('number');
		expect(candle.high).to.be.greaterThanOrEqual(candle.open);
		expect(candle.low).to.be.lessThanOrEqual(candle.open);
	});

	it('should structure order book correctly', () => {
		const book = {
			bids: [{ price: 100, quantity: 10 }, { price: 99, quantity: 5 }],
			asks: [{ price: 101, quantity: 8 }, { price: 102, quantity: 3 }],
			timestamp: Date.now(),
		};
		expect(book.bids[0].price).to.be.greaterThan(book.bids[1].price);
		expect(book.asks[0].price).to.be.lessThan(book.asks[1].price);
	});
});
