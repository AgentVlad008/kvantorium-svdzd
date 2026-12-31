import { record } from "./passport";
const ticket = document.querySelector<HTMLDialogElement>("#route-ticket")!;
const trigger = document.querySelector<HTMLButtonElement>("[data-ticket]")!;
const routes: {title:string;task:string;icon:string;number:string;href:string}[] = JSON.parse(ticket.dataset.routes!);
let deck: typeof routes = [];
let last = "";
const barcode = ticket.querySelector<HTMLButtonElement>(".barcode")!;
const stamp = ticket.querySelector<HTMLElement>(".stub span")!;
barcode.addEventListener("click", () => {
	record("check");
	stamp.textContent = "Проверено";
	stamp.classList.add("stamped");
});
function draw() {
	stamp.textContent = "КВ · 2018";
	stamp.classList.remove("stamped");
	if (!deck.length) {
		deck = [...routes];
		for (let i = deck.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i+1));
			[deck[i],deck[j]] = [deck[j],deck[i]];
		}
		if (deck.at(-1)?.number === last) deck.reverse();
	}
	const route = deck.pop()!;
	last = route.number;
	ticket.querySelector("#ticket-title")!.textContent = route.title;
	ticket.querySelector("[data-task]")!.textContent = route.task;
	ticket.querySelector("[data-number]")!.textContent = "Путь " + route.number;
	ticket.querySelector<HTMLImageElement>("[data-icon]")!.src = route.icon;
	ticket.querySelector<HTMLAnchorElement>("[data-open]")!.href = route.href;
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
		ticket.querySelector(".paper")!.animate([{transform:"translateY(-10px)",opacity:.4},{transform:"none",opacity:1}],{duration:240,easing:"ease-out"});
	}
}
if (routes.length) {
	trigger.disabled = false;
	trigger.addEventListener("click",()=>{ticket.showModal();draw();record("ticket")});
	ticket.querySelector("[data-next]")!.addEventListener("click",draw);
	ticket.addEventListener("click",event=>{if(event.target===ticket) ticket.close()});
}
