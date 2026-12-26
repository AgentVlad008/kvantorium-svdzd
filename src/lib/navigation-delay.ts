import { url } from "./url";

const base = url("/");
let pending: number | undefined;
let loading = "";
let green: number | undefined;
let unlock: number | undefined;

const signal = document.getElementById("route-light")!;
function cancelPending() {
	delete signal.dataset.state;
	window.clearTimeout(green);
	window.clearTimeout(pending);
	pending = undefined;
}

// Восстановленная кнопкой «Назад» страница не должна продолжать старый переход.
window.addEventListener("pagehide", () => {
	cancelPending();
	window.clearTimeout(unlock);
	loading = "";
});

document.addEventListener("click", (event) => {
	if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
	if (!(event.target instanceof Element)) return;
	const link = event.target.closest<HTMLAnchorElement>("a[href]");
	if (!link && !event.target.closest("button, input, label, summary")) return;
	cancelPending();
	if (!link || event.defaultPrevented || link.hasAttribute("download") ||
		(link.target && link.target !== "_self") || link.origin !== location.origin ||
		!link.pathname.startsWith(base) || !link.pathname.endsWith("/")) return;

	// Якоря обрабатывает браузер. Повторный выбор текущего раздела возвращает к началу.
	if (link.pathname === location.pathname && link.search === location.search) {
		if (!link.hash && !link.href.endsWith("#")) {
			event.preventDefault();
			if (location.hash) history.replaceState(history.state, "", link.href);
			window.scrollTo(0, 0);
		}
		return;
	}

	event.preventDefault();
	const href = link.href;
	if (loading === href) return;
	signal.dataset.state = "stop";
	green = window.setTimeout(() => { signal.dataset.state = "go"; }, 140);
	pending = window.setTimeout(() => {
		loading = href;
		// Разрешаем повторную попытку, если загрузка была остановлена.
		window.clearTimeout(unlock);
		unlock = window.setTimeout(() => { loading = ""; delete signal.dataset.state; }, 5000);
		location.assign(href);
	}, 220);
});
