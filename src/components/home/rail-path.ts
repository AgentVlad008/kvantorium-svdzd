type Point = { x: number; y: number };
type RouteEntry = Point & { joinBelow: number };
export type RailObstacle = { left: number; right: number; top: number; bottom: number };

// Find a continuous route near the original curve. Start turning well before
// the text, and favor staying in the same lane through short gaps.
export function routeAroundText(
	start: Point,
	end: Point,
	preferredX: (y: number) => number,
	obstacles: RailObstacle[],
	width: number,
	entry?: RouteEntry,
) {
	const spacing = 8;
	const turnApproach = width < 768 ? 32 : 46;
	const rows = Math.ceil((end.y - start.y) / 14);
	const minX = Math.min(start.x, end.x, -32);
	const columns = Math.ceil((Math.max(start.x, end.x, width + 32) - minX) / spacing) + 1;
	const steps = new Int16Array(rows * columns);
	const initialColumn = Math.round((start.x - minX) / spacing);
	let previous = new Float64Array(columns).fill(Infinity);
	let next = new Float64Array(columns);
	previous[initialColumn] = 0;

	for (let row = 1; row <= rows; row++) {
		const y = start.y + (end.y - start.y) * row / rows;
		const desired = preferredX(y);
		const blocked = obstacles.filter(({ top, bottom }) => top - turnApproach <= y && y <= bottom + turnApproach);
		for (let column = 0; column < columns; column++) {
			const x = minX + column * spacing;
			if (blocked.some(({ left, right }) => left <= x && x <= right)) {
				next[column] = Infinity;
				continue;
			}

			let best = Infinity;
			let bestColumn = column;
			for (let from = Math.max(0, column - 4); from <= Math.min(columns - 1, column + 4); from++) {
				const travel = previous[from] + 60 * (from - column) ** 2;
				if (travel < best) {
					best = travel;
					bestColumn = from;
				}
			}
			next[column] = best + Math.abs(x - desired) * (row === rows ? 100 : 1);
			steps[(row - 1) * columns + column] = bestColumn;
		}
		[previous, next] = [next, previous];
	}

	let column = previous.reduce((best, cost, index) => cost < previous[best] ? index : best, 0);
	if (!Number.isFinite(previous[column])) return null;
	let points = new Array<Point>(rows + 1);
	for (let row = rows; row > 0; row--) {
		points[row] = {
			x: minX + column * spacing,
			y: start.y + (end.y - start.y) * row / rows,
		};
		column = steps[(row - 1) * columns + column];
	}
	points[0] = start;

	// Average over several rows so neighboring bends read as one curve.
	for (let pass = 0; pass < 10; pass++) {
		points = points.map((point, index) => {
			const before = points[index - 1];
			const after = points[index + 1];
			return before && after ? { x: (before.x + 2 * point.x + after.x) / 4, y: point.y } : point;
		});
	}

	let d = `M ${start.x} ${start.y}`;
	// Keep short sections for distance queries: SVG otherwise scans the whole route per sample.
	const sections: string[] = [];
	let section = d;
	let joined = !entry;
	for (let row = 1; row < rows; row++) {
		const point = points[row];
		const after = points[row + 1];
		const x = (point.x + after.x) / 2;
		const y = (point.y + after.y) / 2;
		if (joined) {
			const command = ` Q ${point.x} ${point.y.toFixed(2)} ${x} ${y.toFixed(2)}`;
			d += command;
			section += command;
			if (row % 12 === 0) {
				sections.push(section);
				section = `M ${x} ${y.toFixed(2)}`;
			}
		} else if (entry && y >= entry.joinBelow) {
			// Match the direction of the existing curve where the entrance joins it.
			const height = y - entry.y;
			const tangent = (after.x - x) / (after.y - y);
			const approach = height * 0.42;
			if (width < 768 && x > width - 60) {
				d = `M ${entry.x} ${entry.y} C ${x} ${entry.y + height * .25} ${x - tangent * approach} ${y - approach} ${x} ${y}`;
				section = d;
				joined = true;
				continue;
			}
			const turnX = Math.min(entry.x, Math.max(x + 36, Math.min(width - 36, x + height * 2.4)));
			const firstControlX = turnX - Math.max(12, (turnX - x) * 0.46);
			d = `M ${entry.x} ${entry.y} L ${turnX} ${entry.y} C ${firstControlX} ${entry.y}`
				+ ` ${x - tangent * approach} ${y - approach} ${x} ${y.toFixed(2)}`;
			section = d;
			joined = true;
		}
	}
	const last = points[rows];
	if (!joined) return null;
	const tail = ` L ${last.x} ${last.y}`;
	sections.push(section + tail);
	return { d: d + tail, sections };
}
