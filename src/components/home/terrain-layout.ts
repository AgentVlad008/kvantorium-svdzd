import type { RailObstacle } from "./rail-path";
type Point = { x: number; y: number };

// Use the final tracks, including the turnout. Sampling is only needed on layout changes.
export function positionIslands(main: HTMLElement, rail: SVGSVGElement, routes: { samples: Point[] }[], bare: RailObstacle[]) {
	const terrain = main.querySelector<HTMLElement>(".terrain");
	if (!terrain) return;
	const width = terrain.clientWidth;
	const home = terrain.classList.contains("terrain--home");
	const normalMinimum = home ? Math.min(115, width * .23) : 38;
	const offset = terrain.getBoundingClientRect().top - main.getBoundingClientRect().top;
	const tracks = routes.flatMap(route => route.samples);
	for (const path of rail.querySelectorAll<SVGPathElement>("[data-rail-crossing=switch] path:first-child")) {
		const length = path.getTotalLength();
		for (let d = 0; d < length; d += 10) tracks.push(path.getPointAtLength(d));
	}

	const sections = main.querySelectorAll(":scope > section");
	const boundaries = home ? [1,2,4].map(i => sections[i]?.getBoundingClientRect().top - main.getBoundingClientRect().top) : [];
	const islands = Array.from(terrain.querySelectorAll<SVGSVGElement>("svg[viewBox]"), (el, index) => {
		const style = getComputedStyle(el);
		const stop = home ? [2,5,9].indexOf(index) : -1;
		const y = boundaries[stop] ?? parseFloat(style.top) + offset;
		const x = stop < 0 ? parseFloat(style.left) : width * [.43,.63,.78][stop];
		return { el, stop, x, y, left: parseFloat(style.left), top: parseFloat(style.top) + offset, size: parseFloat(style.width) };
	}).sort((a,b) => b.stop - a.stop);
	const markers: Point[] = [];
	const placed: (Point & { radius: number })[] = [];
	for (const { el, x, y, size, stop, left, top } of islands) {
		// All shores fit inside a circle of half the viewBox width, even after rotation.
		const minimum = stop >= 0 ? 48 : normalMinimum;
		const limit = size / 2;
		const shift = stop >= 0 ? 36 : Math.min(home ? 220 : 160, limit);
		const nearby = tracks.filter(p => Math.abs(p.y - y) < limit + shift + 32);
		const boxes = bare.filter(b => b.bottom >= y - limit - shift - 16 && b.top <= y + limit + shift + 16);
		let best = { x, y, radius: 0, score: -Infinity };
		for (const dy of [0, -shift / 2, shift / 2, -shift, shift]) {
			const cy = y + dy;
			if (cy < offset || cy > main.clientHeight) continue;
			for (let delta = 0; delta <= width * .44; delta += 12) {
				const cost = home ? delta * .22 + Math.abs(dy) * .25 : delta * .32 + Math.abs(dy) * .38;
				if (limit - cost <= best.score) break;
				for (const cx of [x - delta, x + delta]) {
					if (cx < 0 || cx > width || (stop >= 0 && (cx < 54 || cx > width - 54))) continue;
					let radius = limit;
					for (const b of boxes) {
						const dx = Math.max(b.left - cx, 0, cx - b.right);
						const gap = Math.max(b.top - cy, 0, cy - b.bottom);
						radius = Math.min(radius, Math.hypot(dx, gap) - 14);
					}
					if (radius < minimum || radius - cost <= best.score) continue;
					for (const p of placed) radius = Math.min(radius, Math.hypot(cx - p.x, cy - p.y) - p.radius - 6);
					for (const p of nearby) {
						if (radius < minimum || radius - cost <= best.score) break;
						radius = Math.min(radius, Math.hypot(cx - p.x, cy - p.y) - 30);
					}
					if (radius >= minimum && radius - cost > best.score) best = { x: cx, y: cy, radius, score: radius - cost };
				}
			}
		}
		if (best.radius) {
			placed.push(best);
			if (stop >= 0) markers[stop] = best;
		}
		el.style.translate = `calc(-50% + ${best.x - left}px) calc(-50% + ${best.y - top}px)`;
		el.style.scale = String(best.radius / limit);
	}
	// По одному флажку в каждом промежутке. Сначала ищем место на рельефе.
	const origin = main.getBoundingClientRect();
	const avoid = [...main.querySelectorAll(".card, .mentor-card, .about__art, .contacts__map, .btn, .step__number")].map(el=>el.getBoundingClientRect());
	main.querySelectorAll<HTMLButtonElement>("[data-pin]").forEach((pin,i)=>{
		const section = main.querySelectorAll(":scope > section")[[1,2,4][i]];
		if (!section) return;
		const boundary = section.getBoundingClientRect().top - origin.top;
		let score = Infinity;
		let location: Point | undefined;
		for (const dy of [0,-24,24,-48,48,-72,72]) {
			const y = boundary + dy;
			for (let x=42;x<=width-42;x+=18) {
				if (bare.some(b=>x>b.left-42 && x<b.right+42 && y>b.top-32 && y<b.bottom+32)) continue;
				if (avoid.some(b=>x>b.left-42 && x<b.right+42 && y+origin.top>b.top-32 && y+origin.top<b.bottom+32)) continue;
				const cost = markers[i] ? Math.hypot(x - markers[i].x - 6, y - markers[i].y + 9) : Math.min(...placed.map(p=>Math.hypot(x-p.x,y-p.y)-p.radius*.35), width) + Math.abs(dy)*.3;
				if (cost>=score || tracks.some(p=>Math.abs(p.y-y)<36 && Math.abs(p.x-x)<52)) continue;
				location={x,y}; score=cost;
			}
		}
		pin.hidden=!location;
		if (location) {pin.style.left=location.x+"px";pin.style.top=location.y+"px";}
	});
	terrain.dataset.ready = "true";
}
