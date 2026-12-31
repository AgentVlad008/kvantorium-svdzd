const loop = document.querySelector<SVGEllipseElement>('#hero-route');
if (loop) runTrain(loop);

function runTrain(path: SVGEllipseElement) {
	const scene = path.ownerSVGElement!;
	const train = scene.querySelector<SVGGElement>('[data-orbit-train]')!;
	const length = path.getTotalLength();
	const motion = matchMedia('(prefers-reduced-motion: reduce)');
	const film = document.querySelector<HTMLDialogElement>('#film');
	let visible = false, frame = 0, last = 0, distance = length * .42;

	// Use a chord between wheelsets so the body follows bends without jitter.
	function place() {
		const a = path.getPointAtLength((distance + length - 12) % length);
		const b = path.getPointAtLength((distance + 12) % length);
		const angle = Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
		train.setAttribute('transform',`translate(${(a.x+b.x)/2} ${(a.y+b.y)/2}) rotate(${angle})`);
	}
	function draw(t:number) {
		frame = requestAnimationFrame(draw);
		const dt = last ? t-last : 0;
		if (last && dt < 32) return;
		last = t;
		distance = (distance + length*Math.min(dt,65)/18000)%length;
		place();
	}
	function update() {
		cancelAnimationFrame(frame);
		last = 0;
		if (!visible || document.hidden || film?.open || motion.matches ||
			document.documentElement.matches('.kv-eco,.kv-still,.kv-plain,.kv-contrast')) return;
		frame = requestAnimationFrame(draw);
	}
	place();
	new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; update()}).observe(scene);
	motion.addEventListener('change',update);
	document.addEventListener('visibilitychange',update);
	new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
	if (film) new MutationObserver(update).observe(film,{attributes:true,attributeFilter:['open']});
}
