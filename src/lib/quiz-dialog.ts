import { record } from "./passport";
import { finalists, projects, questions, type Track } from "./quantum-quiz";

type Route = { id: Track; title: string; number: string; icon: string; href: string };
const dialog = document.querySelector<HTMLDialogElement>("#quantum-quiz")!;
const routes: Route[] = JSON.parse(dialog.dataset.routes!);
const route = (id: Track) => routes.find(item => item.id === id)!;
const get = <T extends HTMLElement = HTMLElement>(key: string) => dialog.querySelector<T>(key)!;
const title = get("#quiz-title");
const counter = get("[data-counter]");
const answers = get("[data-answers]");
const result = get("[data-result]");
const pass = get<HTMLImageElement>("[data-pass]");
const save = get<HTMLAnchorElement>("[data-save]");
const back = get<HTMLButtonElement>("[data-back]");
const restart = get("[data-restart]");
const start = document.querySelector<HTMLButtonElement>("[data-start]")!;
const rail = get(".rail");
const choices: number[] = [];
let step = 0;
let pick: Track | undefined;
let version = 0;

function option(label: string, id: Track, selected: boolean, choose: () => void) {
	const button = document.createElement("button");
	button.type = "button";
	const icon = new Image(32,32);
	icon.src = route(id).icon;
	icon.alt = "";
	button.append(icon, label);
	button.setAttribute("aria-pressed", String(selected));
	button.onclick = choose;
	answers.append(button);
}

function render() {
	const current = ++version;
	const question = questions[step];
	const winners = question ? [] : finalists(choices);
	const winner = winners.length === 1 ? winners[0] : pick;
	answers.replaceChildren();
	result.hidden = !winner;
	restart.hidden = !winner;
	back.disabled = !step;
	rail.style.setProperty("--progress", String(step / questions.length));
	rail.querySelectorAll("i").forEach((dot,i) => dot.classList.toggle("done", i <= step));

	if (question) {
		counter.textContent = `Вопрос ${step+1} из ${questions.length}`;
		title.textContent = question.title;
		question.answers.forEach(([label,id], i) => option(label,id,choices[step] === i, () => {
			choices.splice(step, choices.length - step, i);
			step++;
			render();
		}));
	} else if (!winner) {
		counter.textContent = "Финальный выбор";
		title.textContent = "Сразу несколько квантумов подходят! С какого проекта начнёшь?";
		for (const id of winners) option(projects[id],id,false,() => { pick = id; render(); });
	} else {
		const item = route(winner);
		record("quiz",winner);
		counter.textContent = "Твой квантум";
		title.textContent = item.title;
		get<HTMLAnchorElement>("[data-more]").href = item.href;
		pass.alt = `Билет в квантум «${item.title}». Идея проекта — ${projects[winner]}. Билет не заменяет запись.`;
		pass.removeAttribute("src");
		save.hidden = true;
		save.download = `kvantorium-${item.id}.png`;
		void makeTicket(item).then(png => {
			if (current !== version) return;
			pass.src = save.href = png;
			save.hidden = false;
		});
	}
	dialog.scrollTop = 0;
	title.focus({preventScroll:true});
}

start.closest<HTMLElement>(".quiz-intro")!.hidden = false;
start.onclick = () => { dialog.showModal(); render(); };
get("[data-close]").onclick = () => dialog.close();
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
back.onclick = () => {
	if (pick) pick = undefined;
	else step--;
	render();
};
restart.onclick = () => {
	step = 0;
	choices.length = 0;
	pick = undefined;
	render();
};

async function makeTicket(item: Route) {
	const canvas = document.createElement("canvas");
	canvas.width = 1080;
	canvas.height = 840;
	const c = canvas.getContext("2d")!;
	const wordmark = new Image(), icon = new Image(), train = get<HTMLImageElement>(".rail img");
	wordmark.src = dialog.dataset.wordmark!;
	icon.src = item.icon;
	await Promise.allSettled([wordmark.decode(), icon.decode(), train.decode(), document.fonts.ready]);
	const ink = "#231f20", red = "#cf1922", paper = "#fff9eb";
	function text(value: string, x: number, y: number, size: number, color = ink, heading = false) {
		c.fillStyle = color;
		c.font = `700 ${size}px "${heading ? "Unbounded" : "Golos Text"}", sans-serif`;
		c.fillText(value,x,y);
	}
	// Перекрашиваем логотип без SVG-фильтров, в том числе в Safari.
	if (wordmark.naturalWidth) {
		c.drawImage(wordmark,50,42,427,30);
		c.globalCompositeOperation = "source-in";
		c.fillStyle = "#ffffff";
		c.fillRect(0,0,1080,115);
		c.globalCompositeOperation = "destination-over";
	}
	c.fillStyle = red;
	c.fillRect(0,0,1080,115);
	c.globalCompositeOperation = "source-over";
	c.fillStyle = paper;
	c.fillRect(0,115,1080,725);
	c.save();
	c.beginPath();c.rect(0,115,1080,350);c.clip();
	// Горизонтали карты и эмблема направления.
	c.strokeStyle = "#bad1b9";
	c.lineWidth = 2;
	for(let i=0;i<15;i++){
		c.beginPath();
		c.ellipse(979,257,150+i*17,112+i*14,-.83,0,2*Math.PI);
		c.stroke();
	}
	c.fillStyle = "#dfebd4";
	c.beginPath(); c.arc(881,310,128,0,2*Math.PI); c.fill();
	if (icon.naturalWidth) {
		const scale = 146 / Math.max(icon.naturalWidth,icon.naturalHeight);
		const w = icon.naturalWidth*scale, h = icon.naturalHeight*scale;
		c.drawImage(icon,881-w/2,310-h/2,w,h);
	}
	c.restore();
	if (!wordmark.naturalWidth) text("КВАНТОРИУМ",50,72,38,paper,true);
	text("СвДЖД   /   БИЛЕТ № "+item.number,622,72,32,paper);
	text("НАПРАВЛЕНИЕ",50,202,30,red);
	const lines = item.title.split(" ");
	lines.forEach((line,i) => text(line,48,lines.length === 1 ? 359 : 305+i*76,lines.length === 1 ? 80 : 54,ink,true));
	c.fillStyle = ink;
	c.fillRect(50,461,980,4);
	c.fillRect(50,472,980,4);
	for(let x=72;x<1020;x+=24) c.fillRect(x,456,3,25);
	if (train.naturalWidth) c.drawImage(train,830,444,150,49);
	for(const x of [50,1030]){
		c.beginPath(); c.arc(x,468,11,0,Math.PI*2); c.fill();
	}
	text("ИДЕЯ ПЕРВОГО ПРОЕКТА",50,542,30,red);
	const words = projects[item.id].split(" ");
	c.font = '700 41px "Golos Text", sans-serif';
	let line = "", y = 604;
	for(const word of words){
		if (c.measureText(line+" "+word).width>980) {
			text(line,50,y,41); line=""; y+=50;
		}
		line = line ? line+" "+word : word;
	}
	text(line,50,y,41);
	c.strokeStyle = "#b39c86";
	c.setLineDash([15,12]);
	c.beginPath();c.moveTo(0,709);c.lineTo(1080,709);c.stroke();
	text("Екатеринбург  ·  Яламова, 4",50,787,31);
	text("Не заменяет запись",704,787,30,"#68564b");
	return canvas.toDataURL("image/png");
}
