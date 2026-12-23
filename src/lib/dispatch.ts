import { expressGoal, readMark, record } from "./passport";

const game = document.querySelector<HTMLDialogElement>("#dispatch")!;
const openGame = document.querySelector<HTMLButtonElement>('[aria-controls="dispatch"]')!;
const run = game.querySelector<HTMLButtonElement>(".run")!;
const message = game.querySelector<HTMLElement>(".message")!;
const engine = game.querySelector<SVGImageElement>(".engine")!;
const switches = [...game.querySelectorAll<HTMLButtonElement>(".lever")];
const stations = [...game.querySelectorAll<SVGGElement>(".station")];
const names = stations.map(stop => stop.querySelector("text")!.textContent!);
const lines = [...game.querySelectorAll<SVGPathElement>(".guide")];
const lengths = lines.map(path => path.getTotalLength());
const modes = [...game.querySelectorAll<HTMLButtonElement>(".modes button")];
const results = game.querySelector<HTMLElement>(".results")!;
let express = false;
let rounds = 8, streak = 0, points = 0, upcoming = -1;
const bestKey = () => express ? "best-express" : "best-dispatch";
const right = [false,false,true];
let phase: "ready"|"moving"|"paused"|"arrival"|"done" = "ready";
let score = 0, round = 0, target = 0, segment = 0, distance = 0;
let frame = 0, last = 0, next = 0;

function itinerary() {
	const branch = right[0] ? 2 : 1;
	return [0, branch, 2*branch+1+Number(right[branch])];
}
function route() {
	const path = itinerary();
	lines.forEach((line,i)=>line.parentElement!.classList.toggle("active",path.includes(i)));
	switches.forEach((button,i)=>{
		const passed = segment>0 && (i===0 || (segment>1 && i===path[1]));
		button.disabled = passed || phase==="done" || phase==="arrival" || (segment>0 && i!==path[1]);
		button.classList.toggle("passed",passed);
		button.classList.toggle("right",right[i]);
		button.setAttribute("aria-label", "Стрелка "+(i+1)+", "+(right[i]?"вправо":"влево"));
	});
	const station = names[path[2]-3];
	if (phase==="ready") message.textContent=express
		? "За верный рейс +10 очков. За серию — до +30 за рейс. Ошибка сбрасывает серию."
		: "Направь зелёный путь к красной станции. Нажимай на стрелки или клавиши 1, 2, 3.";
	if (phase==="moving") message.textContent="Путь на «"+station+"». "+(upcoming<0?"Последний рейс!":"Далее — «"+names[upcoming]+"».");
}
function info() {
	game.querySelector(".destination strong")!.textContent=names[target];
	game.querySelector(".score b")!.textContent="Рейс "+(round+1)+" / "+rounds;
	game.querySelector(".score small")!.textContent=(express ? "Очки "+points : "Верно "+score)+" · Рекорд "+(readMark(bestKey()) || "0");
	stations.forEach((station,i)=>station.classList.toggle("target",i===target));
}
function draw() {
	const path = lines[itinerary()[segment]];
	const point = path.getPointAtLength(distance);
	const before = path.getPointAtLength(distance-1);
	const after = path.getPointAtLength(distance+1);
	const angle = Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI;
	engine.setAttribute("transform",`translate(${point.x} ${point.y}) rotate(${angle})`);
}
function prepare() {
	segment=0;
	distance=18;
	// Announce the next station early enough to plan the next switch.
	const pick = (except:number) => (except+1+Math.floor(Math.random()*3))%4;
	target = round===0 ? pick(itinerary()[2]-3) : upcoming;
	upcoming = round+1===rounds ? -1 : pick(target);
	results.children[round].className="current";
	info();
	route();
	draw();
}
function move() {
	phase="moving";
	game.querySelector<HTMLElement>(".modes")!.hidden=true;
	results.hidden=false;
	run.textContent="Пауза";
	last=performance.now();
	route();
	frame=requestAnimationFrame(tick);
}
function arrive() {
	const actual = itinerary()[2]-3;
	const ok = actual===target;
	if (ok) score++;
	streak=ok ? streak+1 : 0;
	const bonus=Math.min(3,streak)*10;
	points+=bonus;
	const dot=results.children[round];
	dot.className=ok?"hit":"miss";
	dot.textContent=ok?"✓":"×";
	const finished = round+1===rounds;
	phase=finished?"done":"arrival";
	const best = Number(readMark(bestKey()))||0;
	const total=express?points:score;
	if (finished && total>best) record(bestKey(),String(total));
	info();
	route();
	const result = ok ? "Верно! Станция «"+names[actual]+"»." : "Прибыли на «"+names[actual]+"» вместо «"+names[target]+"».";
	if (finished) {
		message.textContent="Верно "+score+" из "+rounds+(express?" · "+points+" очков":"")+". "+
			(score===rounds?"Идеальная смена!":total>best?"Новый рекорд!":result);
		if (express && points>=expressGoal && best<expressGoal) {
			message.textContent=points+" очков! В депо открыт поезд «Полярное сияние».";
		}
		run.textContent="Ещё смена";
		return;
	}
	message.textContent=express && ok ? "Серия "+streak+" · +"+bonus+" очков!" : result;
	run.textContent="Следующий рейс";
	next=window.setTimeout(advance,express ? 1150 : 1600);
}
function advance() {
	clearTimeout(next);
	round++;
	prepare();
	move();
}
function tick(now:number) {
	if (phase!=="moving") return;
	const elapsed=Math.min(100,now-last);
	if (elapsed<30 && document.documentElement.classList.contains("kv-eco")) {
		frame=requestAnimationFrame(tick);
		return;
	}
	last=now;
	distance+=elapsed*(express ? 57+round*3 : 38+round*4)/1000;
	const length=lengths[itinerary()[segment]] - (segment===2 ? 19 : 0);
	if (distance>=length) {
		if (segment===2) {
			distance=length;
			draw();
			arrive();
			return;
		}
		distance-=length;
		segment++;
		route();
	}
	draw();
	frame=requestAnimationFrame(tick);
}
function pause() {
	cancelAnimationFrame(frame);
	phase="paused";
	run.textContent="Продолжить";
	message.textContent="Пауза. Пока поезд стоит, можно перевести стрелки.";
}
function reset() {
	round=score=streak=points=0;
	game.classList.toggle("express",express);
	rounds=express?12:8;
	modes.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===Number(express))));
	game.querySelector<HTMLElement>(".modes")!.hidden=false;
	results.hidden=true;
	results.replaceChildren(...Array.from({length:rounds},()=>document.createElement("span")));
	phase="ready";
	run.textContent="Начать смену";
	prepare();
}
modes.forEach((button,i)=>button.onclick=()=>{
	if (express===Boolean(i)) return;
	express=Boolean(i);
	reset();
});
switches.forEach((button,i)=>button.onclick=()=>{
	right[i]=!right[i];
	route();
});
run.onclick=()=>{
	if (phase==="moving") pause();
	else if (phase==="arrival") advance();
	else if (phase==="done") reset();
	else move();
};
game.addEventListener("keydown",event=>{
	if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
	if (/^[123]$/.test(event.key)) switches[Number(event.key)-1].click();
});
openGame.onclick=()=>{
	const train = document.querySelector<HTMLImageElement>('.fleet [aria-pressed="true"] img')!;
	engine.querySelector("image")!.setAttribute("href",train.src);
	game.showModal();
	reset();
};
game.querySelector<HTMLButtonElement>(".exit")!.onclick=()=>game.close();
game.onclose=()=>{
	clearTimeout(next);
	cancelAnimationFrame(frame);
	phase="ready";
};
document.addEventListener("visibilitychange",()=>{
	if (document.hidden && phase==="moving") pause();
	if (document.hidden && phase==="arrival") clearTimeout(next);
});
