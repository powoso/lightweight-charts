export interface BenchmarkResult {
	name: string;
	iterations: number;
	totalMs: number;
	avgMs: number;
	minMs: number;
	maxMs: number;
	opsPerSecond: number;
}

export function benchmark(
	name: string,
	fn: () => void,
	iterations: number = 100
): BenchmarkResult {
	const times: number[] = [];

	// Warmup
	for (let i = 0; i < Math.min(10, iterations); ++i) {
		fn();
	}

	for (let i = 0; i < iterations; ++i) {
		const start = performance.now();
		fn();
		const end = performance.now();
		times.push(end - start);
	}

	const totalMs = times.reduce((a, b) => a + b, 0);
	const avgMs = totalMs / iterations;
	const minMs = Math.min(...times);
	const maxMs = Math.max(...times);
	const opsPerSecond = 1000 / avgMs;

	return {
		name,
		iterations,
		totalMs: Math.round(totalMs * 100) / 100,
		avgMs: Math.round(avgMs * 100) / 100,
		minMs: Math.round(minMs * 100) / 100,
		maxMs: Math.round(maxMs * 100) / 100,
		opsPerSecond: Math.round(opsPerSecond),
	};
}

export function formatBenchmarkResult(result: BenchmarkResult): string {
	return [
		`[${result.name}]`,
		`  Iterations: ${result.iterations}`,
		`  Total: ${result.totalMs}ms`,
		`  Avg: ${result.avgMs}ms`,
		`  Min: ${result.minMs}ms`,
		`  Max: ${result.maxMs}ms`,
		`  Ops/sec: ${result.opsPerSecond}`,
	].join('\n');
}

export function compareBenchmarks(before: BenchmarkResult, after: BenchmarkResult): string {
	const speedup = before.avgMs / after.avgMs;
	const percentChange = ((before.avgMs - after.avgMs) / before.avgMs) * 100;
	const sign = percentChange > 0 ? '+' : '';

	return [
		`Comparison: ${before.name} vs ${after.name}`,
		`  Before: ${before.avgMs}ms avg`,
		`  After: ${after.avgMs}ms avg`,
		`  Speedup: ${speedup.toFixed(2)}x`,
		`  Change: ${sign}${percentChange.toFixed(1)}% faster`,
	].join('\n');
}
