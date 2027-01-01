import "./ticket";
import "./dispatch";
import { mentorPuzzles } from "./mentor-puzzles";
import { resetProgress, canSave, expressGoal, readMark, record } from "./passport";

const book = document.querySelector<HTMLDialogElement>("#passport")!;
const card = document.querySelector<HTMLDialogElement>("#postcard")!;
const pins = [...document.querySelectorAll<HTMLButtonElement>("[data-pin]")];
const marks = [...book.querySelectorAll<HTMLElement>("[data-mark]")];
const routes = [...book.querySelectorAll<HTMLAnchorElement>("[data-route]")];
const tabs = [...book.querySelectorAll<HTMLButtonElement>(".tabs button")];
const pages = book.querySelectorAll("section");
const text = (selector:string,value:string) => book.querySelector(selector)!.textContent=value;
if (!readMark("number")) record("number",String(Math.floor(100000+Math.random()*900000)));
const visit = document.querySelector<HTMLElement>("[data-visit]")?.dataset.visit;
if (visit) record("visit-"+visit);

const fleet = [...book.querySelectorAll<HTMLButtonElement>("[data-train]")];
const scrollTrain = document.querySelector<HTMLImageElement>(".scroll-track img");
const mapTrains = document.querySelectorAll<SVGImageElement>("[data-rail-train] image");

function updateDepot(count: number) {
	const expressWon = Number(readMark("best-express")) >= expressGoal;
	const available = fleet.filter(train => train.dataset.train==="aurora" ? expressWon : count >= Number(train.dataset.need));
	// Preserve the original gold upgrade until the traveller makes a selection.
	const saved = readMark("train");
	const selected = available.find(train => train.dataset.train === saved)
		?? available.find(train => train.dataset.train === "gold") ?? fleet[0];
	text("[data-fleet]", "Открыто " + available.length + " из " + fleet.length);
	for (const train of fleet) {
		const active = train === selected;
		train.disabled = !available.includes(train);
		train.setAttribute("aria-pressed", String(active));
		train.querySelector(".train-state")!.textContent = active ? "На линии" :
			!train.disabled ? "Выбрать" : train.dataset.train==="aurora" ?
			expressGoal+" очков в «Экспрессе»" : "Нужно " + train.dataset.need + " печатей";
	}
	const src = selected.querySelector("img")!.getAttribute("src")!;
	if (scrollTrain && scrollTrain.getAttribute("src") !== src) scrollTrain.src = src;
	for (const train of mapTrains) {
		if (train.getAttribute("href") !== src) train.setAttribute("href",src);
	}
}
for (const train of fleet) {
	train.onclick = () => record("train",train.dataset.train!);
}

const initialLabels = [...book.querySelectorAll<HTMLElement>("[data-label], [data-secret-note], [data-team-note], [data-result-name]")].map(el=>[el,el.textContent] as const);
function update() {
	for (const [el,label] of initialLabels) el.textContent=label;
	for (const el of document.querySelectorAll<HTMLElement>("[data-solved]")) {
		if (!readMark("portrait-"+el.dataset.portrait)) el.removeAttribute("data-solved");
	}
	let count=0, visited=0;
	text("[data-reset-status]","");
	for (const pin of pins) pin.classList.toggle("found", !!readMark(pin.dataset.secret!));
	text("[data-serial]",readMark("number")!);
	for (const item of marks) {
		const found = !!readMark(item.dataset.mark!);
		item.classList.toggle("earned",found);
		const hint = item.querySelector<HTMLButtonElement>("[data-hint]");
		if (hint) {
			hint.disabled = found;
			hint.setAttribute("aria-hidden", String(found));
		}
		if (found) {
			count++;
			const label = item.querySelector<HTMLElement>("[data-label]")!;
			label.textContent=label.dataset.label!;
		}
	}
	const quiz = readMark("quiz");
	for (const link of routes) {
		const seen = !!readMark("visit-"+link.dataset.route);
		if (seen) visited++;
		link.classList.toggle("earned",seen);
		link.setAttribute("aria-label",link.textContent + (seen ? ", посещён" : ", ещё не посещён"));
		if (link.dataset.route===quiz) text("[data-result-name]",link.textContent!);
	}
	book.querySelector<HTMLButtonElement>("[data-first]")!.hidden=!!readMark("north");
	const complete = count===marks.length;
	const gold = count>=24;
	const secrets = book.querySelectorAll(".stamps .earned").length;
	const secretTotal = book.querySelectorAll(".stamps [data-mark]").length;
	const teamTotal = marks.length - secretTotal;
	text("[data-found]", secrets + " из " + secretTotal);
	text("[data-team]", (count-secrets) + " из " + teamTotal);
	if (secrets === secretTotal) text("[data-secret-note]", "Все тайники найдены!");
	if (count-secrets === teamTotal) text("[data-team-note]", "Все секреты команды раскрыты!");
	const bar=book.querySelector("progress")!;
	bar.max=marks.length;
	bar.value=count;
	const perfect = Number(readMark("best-express")) >= expressGoal;
	const level = complete ? (perfect ? 4 : 3) : secrets === secretTotal ? 2 : 1;
	book.dataset.tier=String(level);
	const title = document.querySelector("[data-quest-title]");
	const note = document.querySelector("[data-quest-note]");
	if (title && note) {
		title.textContent = level === 4 ? "Квест пройден!" : count ? "Продолжить квест" : "Пройти квест";
		note.textContent = level === 4 ? "Ас СвДЖД · Открыть паспорт" :
			complete ? "Остался «Экспресс» · " + expressGoal + " очков" :
			count ? "Печати в паспорте · " + count + " из " + marks.length : "Найди тайники и собери 27 печатей";
	}
	text("[data-level]", "Уровень "+level+" из 4");
	book.querySelectorAll(".level i").forEach((el,i)=>el.classList.toggle("filled",i<level));
	text("[data-rank]", ["Пассажир","Исследователь","Легенда СвДЖД","Ас СвДЖД"][level-1]);
	text("[data-goal]", [
		"На сайте "+secretTotal+" тайников. Выбери «?» в «Находках» и отыщи деталь по подсказке.",
		"На странице «Наставники» нажимай на фото и решай загадки. Собери все "+teamTotal+" печатей команды.",
		"Набери "+expressGoal+" очков в «Экспрессе» в диспетчерской «Моего депо».",
		"★ Максимальный уровень! Все печати собраны, «Экспресс» пройден без ошибок."
	][level-1]);
	text("[data-total]",count+" из "+marks.length+" печатей");
	updateDepot(count);
	document.documentElement.classList.toggle("kv-master",complete);
	book.querySelector<HTMLElement>(".prize")!.hidden=!gold;
	text(".prize", complete ? "★ Открыты особая обложка и поезд «Легенда СвДЖД»!" : "★ Золотой экспресс открыт! Собери оставшиеся печати для особой обложки.");
	tabs[2].textContent="Маршрут "+visited+"/"+routes.length;
	if (!canSave()) text("[data-storage]","Браузер запретил сохранение. Прогресс доступен до обновления страницы.");
}
for (const opener of document.querySelectorAll<HTMLButtonElement>("[data-passport]")) {
	opener.hidden=false;
	opener.disabled=false;
	opener.onclick=()=>{
		update();
		book.querySelector<HTMLDetailsElement>(".guide")!.open=!book.querySelector("progress")!.value;
		book.showModal();
		book.scrollTop=0;
	};
}
for (const popup of [book,card]) {
	popup.querySelector<HTMLButtonElement>(".shut")!.onclick=()=>popup.close();
	popup.onclick=e=>{if(e.target===popup)popup.close();};
}
tabs.forEach((tab,i)=>tab.onclick=()=>{
	tabs.forEach((t,j)=>t.setAttribute("aria-pressed",String(i===j)));
	pages.forEach((page,j)=>page.hidden=i!==j);
});

const puzzles:Record<string,{question:string;options:string[];correct:number}>={
	north:{question:"Ты смотришь на север. Куда повернёшь, если сделаешь четверть оборота вправо?",options:["Запад","Восток","Юг"],correct:1},
	depot:{question:"На рисунке три вагона. Сколько сцепок нужно, чтобы соединить в один состав семь вагонов?",options:["6","7","8"],correct:0},
	robot:{question:"Робот повторяет команды: два шага вперёд и один назад. На сколько шагов он продвинется за четыре повтора?",options:["8","12","4"],correct:2},
};
const scenes:Record<string,[string,string]>={
	north:["Верный курс","Справа от тебя восток. Компас можно убирать в карман!"],
	depot:["Вагон за вагоном","Между семью вагонами шесть промежутков. Состав готов к отправлению!"],
	robot:["Робот в пути","За каждый повтор робот проходит один шаг. Четыре повтора — четыре шага вперёд."],
	clock:["Время пошло вспять","Секундная стрелка сделала круг назад. Часы в Екатеринбурге по-прежнему идут верно!"],
	year:["Первый рейс","С этой станции в 2018 году началась история нашего Кванториума."],
	eight:["Бесконечный маршрут","Положи восьмёрку на бок, и получится дорога без конечной станции."],
};
const caption=card.querySelector("p")!;
const answers=card.querySelector<HTMLElement>(".puzzle")!;
const feedback=card.querySelector<HTMLElement>(".feedback")!;
book.querySelector<HTMLButtonElement>("[data-first]")!.onclick=()=>book.querySelector<HTMLButtonElement>(".seal")!.click();
const extra=card.querySelector<HTMLDetailsElement>(".more")!;
function prepareCard(title:string, scene?:string) {
	extra.hidden=true;
	extra.open=false;
	card.querySelector("h2")!.textContent=title;
	card.querySelector("svg")!.toggleAttribute("hidden", !scene);
	card.querySelectorAll<SVGGElement>("[data-scene]").forEach(g=>g.style.display=g.dataset.scene===scene?"":"none");
	answers.replaceChildren();
	feedback.textContent="";
}
book.querySelectorAll<HTMLButtonElement>("[data-hint]").forEach((hint,i)=>{
	hint.onclick=()=>{
		prepareCard("Печать № "+String(i+1).padStart(2,"0"));
		caption.textContent=hint.dataset.hint!;
		extra.querySelector("p")!.textContent=hint.dataset.more!;
		extra.hidden=false;
		card.showModal();
	};
});
for (const trigger of document.querySelectorAll<HTMLButtonElement>("[data-secret], [data-portrait]")) {
	const mentor=trigger.dataset.portrait;
	const key=mentor ? "portrait-"+mentor : trigger.dataset.secret!;
	if (mentor) {
		const [question,options,correct,explanation]=mentorPuzzles[mentor];
		puzzles[key]={question,options,correct};
		scenes[key]=[trigger.dataset.surname!,explanation];
	}
	if (trigger.dataset.stop) {
		const stop=JSON.parse(trigger.dataset.stop);
		puzzles[key]={question:stop.question,options:stop.choices,correct:stop.answer};
		scenes[key]=["Флажок "+stop.code,stop.fact];
	}
	trigger.onclick=()=>{
		const isPin=trigger.hasAttribute("data-pin");
		prepareCard(scenes[key][0],mentor ? undefined : isPin?"flag":key);
		if (isPin) card.querySelector("[data-flag]")!.textContent=trigger.querySelector("span")!.textContent;
		const puzzle=puzzles[key];
		function finish() {
			answers.replaceChildren();
			feedback.textContent="";
			caption.textContent=scenes[key][1];
			if (mentor) {
				trigger.setAttribute("data-solved","");
				card.querySelector("h2")!.textContent=readMark(key) ? "Верно! Печать уже есть" : "Верно! Печать получена";
			}
			record(key);
			if (isPin) {
				const total=pins.filter(pin=>readMark(pin.dataset.secret!)).length;
				caption.textContent+=total===pins.length?" Все флажки собраны!":" Найдено "+total+" из "+pins.length+".";
			}
			card.querySelector<HTMLButtonElement>(".shut")!.focus();
		}
		card.showModal();
		if (!puzzle || (!mentor && readMark(key))) return finish();
		caption.textContent=puzzle.question;
		answers.classList.toggle("long",!!mentor || puzzle.options.some(label=>label.length>8));
		const order=puzzle.options.map((_,i)=>i);
		if (mentor) {
			for (let i=order.length-1;i>0;i--) {
				const j=Math.floor(Math.random()*(i+1));
				[order[i],order[j]]=[order[j],order[i]];
			}
		}
		order.forEach(i=>{
			const value=puzzle.options[i];
			const button=document.createElement("button");
			button.type="button";
			button.textContent=value;
			button.onclick=()=>{
				if(i===puzzle.correct) return finish();
				button.disabled=true;
				feedback.textContent="Попробуй ещё раз.";
			};
			answers.append(button);
		});
	};
}
let timer=0;
const notice=document.querySelector<HTMLElement>(".notice")!;
function celebrate() {
	const host = [...document.querySelectorAll("dialog[open]")].find(d=>d.matches(":focus-within")) ?? document.querySelector("dialog[open]") ?? document.body;
	for (let i=0;i<32;i++) {
		const piece=document.createElement("i");
		piece.setAttribute("aria-hidden","true");
		piece.style.cssText=`position:fixed;pointer-events:none;z-index:2000;left:${4+Math.random()*91}vw;top:-16px;width:7px;height:12px;background:${["#e92322","#ffb33b","#158465","#58baff"][i%4]}`;
		host.append(piece);
		const fall=piece.animate([{transform:"translateY(0)"},{transform:"translateY(92vh) rotate(540deg)",opacity:0}],{duration:1200+Math.random()*600,delay:Math.random()*280});
		fall.onfinish=()=>piece.remove();
	}
}
window.addEventListener("kv-stamp",event=>{
	const before=book.dataset.tier;
	update();
	const key=(event as CustomEvent<string>).detail;
	const motion=!matchMedia("(prefers-reduced-motion: reduce)").matches && !document.documentElement.matches(".kv-eco,.kv-still");
	if (motion && before && before!=="4" && book.dataset.tier==="4") celebrate();
	const mark=marks.find(m=>m.dataset.mark===key);
	if (!mark) return;
	if (motion) {
		mark.classList.add("fresh");
		mark.addEventListener("animationend",()=>mark.classList.remove("fresh"),{once:true});
		notice.animate([{scale:"1.25",rotate:"-6deg",opacity:0},{scale:".94",offset:.65},{scale:"1"}],300);
	}
	const popup=card.open ? card : document.querySelector("dialog[open]");
	(popup ?? document.body).append(notice);
	notice.textContent="✓ Новая печать в паспорте";
	clearTimeout(timer);
	timer=window.setTimeout(()=>notice.textContent="",2300);
});
window.addEventListener("pageshow",update);
window.addEventListener("storage",update);
update();

book.querySelector<HTMLButtonElement>(".reset-progress")!.onclick=()=>{
	if (!window.confirm("Сбросить прогресс в этом браузере? Исчезнут печати, маршруты, результат теста, открытые поезда и рекорды. Номер паспорта и настройки останутся. Отменить сброс нельзя.")) return;
	clearProof();
	const ok=resetProgress();
	update();
	notice.textContent="";
	text("[data-reset-status]",ok?"Прогресс сброшен.":"Браузер не разрешил удалить данные.");
};
const save = book.querySelector<HTMLButtonElement>(".save-passport")!;
save.onclick = async () => {
	save.disabled = true;
	text("[data-save-error]", "");
	try {
		const { downloadPassport } = await import("./passport-png");
		await document.fonts.ready;
		update();
		const {identity}=await import("./passport-proof");
		const proof=await identity(readMark("number")!).catch(()=>null);
		if (!proof) text("[data-save-error]","Копия без кода не подходит для конкурса. Разреши хранение данных и повтори скачивание.");
		downloadPassport(book,proof?.code ?? "Без проверки");
	} catch {
		text("[data-save-error]", "Не удалось создать паспорт с кодом. Разреши хранение данных и открой сайт в обычной вкладке.");
	} finally {
		save.disabled = false;
	}
};

const proofPanel=book.querySelector("details.proof")!;
const numberField=proofPanel.querySelector("input")!;
const output=proofPanel.querySelector("textarea")!;
const proofStatus=proofPanel.querySelector<HTMLElement>("[role=status]")!;
function clearProof() {
	output.value="";
	proofStatus.textContent="";
	proofPanel.querySelector("div")!.hidden=true;
}
numberField.oninput=clearProof;
proofPanel.querySelector<HTMLButtonElement>(".sign")!.onclick=async()=>{
	clearProof();
	const ticket=numberField.value;
	if (!/^\d{8}$/.test(ticket)) {proofStatus.textContent="Введи 8 цифр от организатора.";return;}
	try {
		const {identity}=await import("./passport-proof");
		const proof=await identity(readMark("number")!);
		const response=await proof.answer(ticket);
		if (ticket!==numberField.value || book.dataset.tier!=="4") return;
		output.value=response;
		proofPanel.querySelector("div")!.hidden=false;
		proofStatus.textContent="Сверь код с картинкой — "+proof.code+". Отправь ответ организатору.";
	} catch {proofStatus.textContent="Не удалось создать ответ. Проверь доступ к данным браузера.";}
};
proofPanel.querySelector<HTMLButtonElement>(".copy")!.onclick=async()=>{
	try {
		await navigator.clipboard.writeText(output.value);
		proofStatus.textContent="Ответ скопирован.";
	} catch {
		output.select();
		proofStatus.textContent="Скопируй выделенный ответ вручную.";
	}
};
