/* eslint-disable @typescript-eslint/no-floating-promises */
import { expect } from 'chai';
import { describe, it } from 'node:test';

import { DrawingManager } from '../../plugin-examples/src/plugins/drawing-tools/drawing-manager';
import { FIBONACCI_LEVELS } from '../../plugin-examples/src/plugins/drawing-tools/renderers';

describe('DrawingManager', () => {
	it('should add a trendline', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTrendline(
			{ time: 1000, price: 100 },
			{ time: 2000, price: 150 }
		);
		expect(drawing.type).to.equal('trendline');
		expect(drawing.points.length).to.equal(2);
		expect(drawing.points[0].price).to.equal(100);
		expect(drawing.points[1].price).to.equal(150);
		expect(drawing.id).to.be.a('string');
	});

	it('should add a horizontal line', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addHorizontalLine(100, 1000);
		expect(drawing.type).to.equal('horizontal-line');
		expect(drawing.points.length).to.equal(1);
		expect(drawing.points[0].price).to.equal(100);
	});

	it('should add a fibonacci retracement', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addFibonacci(
			{ time: 1000, price: 100 },
			{ time: 2000, price: 200 }
		);
		expect(drawing.type).to.equal('fibonacci');
		expect(drawing.points.length).to.equal(2);
	});

	it('should add a rectangle', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addRectangle(
			{ time: 1000, price: 100 },
			{ time: 2000, price: 200 }
		);
		expect(drawing.type).to.equal('rectangle');
		expect(drawing.options.fillColor).to.be.a('string');
	});

	it('should add a text annotation', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTextAnnotation(
			{ time: 1000, price: 100 },
			'Hello World'
		);
		expect(drawing.type).to.equal('text');
		expect(drawing.options.text).to.equal('Hello World');
	});

	it('should count drawings', () => {
		const mgr = new DrawingManager();
		expect(mgr.count).to.equal(0);
		mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		expect(mgr.count).to.equal(1);
		mgr.addHorizontalLine(100, 1000);
		expect(mgr.count).to.equal(2);
	});

	it('should get all drawings', () => {
		const mgr = new DrawingManager();
		mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr.addHorizontalLine(100, 1000);
		const all = mgr.getAllDrawings();
		expect(all.length).to.equal(2);
	});

	it('should get drawings by type', () => {
		const mgr = new DrawingManager();
		mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr.addHorizontalLine(100, 1000);
		mgr.addTrendline({ time: 3000, price: 200 }, { time: 4000, price: 250 });
		expect(mgr.getDrawingsByType('trendline').length).to.equal(2);
		expect(mgr.getDrawingsByType('horizontal-line').length).to.equal(1);
	});

	it('should delete a drawing', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		expect(mgr.count).to.equal(1);
		const result = mgr.deleteDrawing(drawing.id);
		expect(result).to.equal(true);
		expect(mgr.count).to.equal(0);
	});

	it('should return false when deleting nonexistent drawing', () => {
		const mgr = new DrawingManager();
		const result = mgr.deleteDrawing('nonexistent');
		expect(result).to.equal(false);
	});

	it('should select and deselect drawings', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		expect(mgr.selectedId()).to.equal(null);
		mgr.selectDrawing(drawing.id);
		expect(mgr.selectedId()).to.equal(drawing.id);
		expect(mgr.selectedDrawing()?.id).to.equal(drawing.id);
		mgr.deselectAll();
		expect(mgr.selectedId()).to.equal(null);
	});

	it('should update drawing points', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr.updateDrawing(drawing.id, {
			points: [{ time: 1500, price: 120 }, { time: 2500, price: 180 }],
		});
		const updated = mgr.getDrawing(drawing.id);
		expect(updated?.points[0].time).to.equal(1500);
		expect(updated?.points[1].price).to.equal(180);
	});

	it('should move a drawing', () => {
		const mgr = new DrawingManager();
		const drawing = mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr.moveDrawing(drawing.id, 500, 10);
		const moved = mgr.getDrawing(drawing.id);
		expect(moved?.points[0].time).to.equal(1500);
		expect(moved?.points[0].price).to.equal(110);
		expect(moved?.points[1].time).to.equal(2500);
		expect(moved?.points[1].price).to.equal(160);
	});

	it('should export to JSON and import back', () => {
		const mgr1 = new DrawingManager();
		mgr1.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr1.addHorizontalLine(200, 1000);
		mgr1.addTextAnnotation({ time: 3000, price: 300 }, 'Test');

		const json = mgr1.exportToJSON();
		expect(json).to.be.a('string');

		const parsed = JSON.parse(json);
		expect(parsed.length).to.equal(3);

		const mgr2 = new DrawingManager();
		const imported = mgr2.importFromJSON(json);
		expect(imported.length).to.equal(3);
		expect(mgr2.count).to.equal(3);
		expect(mgr2.getDrawingsByType('trendline').length).to.equal(1);
		expect(mgr2.getDrawingsByType('text').length).to.equal(1);
	});

	it('should find drawings near a point', () => {
		const mgr = new DrawingManager();
		mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 200 });
		mgr.addHorizontalLine(300, 3000);

		const near1 = mgr.findDrawingNearPoint({ time: 1000, price: 100 }, 100, 5);
		expect(near1).to.not.be.undefined;
		expect(near1?.type).to.equal('trendline');

		const nearLine = mgr.findDrawingNearPoint({ time: 5000, price: 301 }, 100, 5);
		expect(nearLine).to.not.be.undefined;
		expect(nearLine?.type).to.equal('horizontal-line');

		const farAway = mgr.findDrawingNearPoint({ time: 9999, price: 9999 }, 100, 5);
		expect(farAway).to.be.undefined;
	});

	it('should clear all drawings', () => {
		const mgr = new DrawingManager();
		mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		mgr.addHorizontalLine(200, 1000);
		expect(mgr.count).to.equal(2);
		mgr.clear();
		expect(mgr.count).to.equal(0);
	});

	it('should fire callbacks on events', () => {
		let selectedId: string | null = null;
		let deletedId: string | null = null;
		let updated = false;

		const mgr = new DrawingManager({
			onSelect: (id: string) => { selectedId = id; },
			onDeselect: () => { selectedId = null; },
			onDelete: (id: string) => { deletedId = id; },
			onUpdate: () => { updated = true; },
		});

		const drawing = mgr.addTrendline({ time: 1000, price: 100 }, { time: 2000, price: 150 });
		expect(updated).to.equal(true);

		mgr.selectDrawing(drawing.id);
		expect(selectedId).to.equal(drawing.id);

		mgr.deselectAll();
		expect(selectedId).to.equal(null);

		mgr.deleteDrawing(drawing.id);
		expect(deletedId).to.equal(drawing.id);
	});
});

describe('Fibonacci Levels', () => {
	it('should have correct standard levels', () => {
		expect(FIBONACCI_LEVELS).to.include(0);
		expect(FIBONACCI_LEVELS).to.include(0.236);
		expect(FIBONACCI_LEVELS).to.include(0.382);
		expect(FIBONACCI_LEVELS).to.include(0.5);
		expect(FIBONACCI_LEVELS).to.include(0.618);
		expect(FIBONACCI_LEVELS).to.include(0.786);
		expect(FIBONACCI_LEVELS).to.include(1);
	});

	it('should have 7 levels', () => {
		expect(FIBONACCI_LEVELS.length).to.equal(7);
	});
});
