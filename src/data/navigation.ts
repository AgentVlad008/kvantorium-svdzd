// Пункты меню — одно место для шапки и подвала.

import { url } from "../lib/url";

export interface NavItem {
	label: string;
	href: string;
}

export const mainNav: NavItem[] = [
	{ label: "Квантумы", href: url("/kvantumy/") },
	{ label: "Расписание", href: url("/raspisanie/") },
	{ label: "Новости", href: url("/novosti/") },
	{ label: "Наставники", href: url("/nastavniki/") },
	{ label: "О нас", href: url("/o-nas/") },
	{ label: "Контакты", href: url("/kontakty/") },
];

// Куда ведёт кнопка «Записаться». Способ записи пока уточняется,
// поэтому ведём на блок «Как попасть в Кванториум» на главной (шаг 5).
export const enrollHref = url("/#kak-popast");

// Служебные ссылки подвала на опубликованные страницы.
export const footerLinks: NavItem[] = [
	{ label: "Документы", href: url("/dokumenty/") },
	{ label: "Сведения об образовательной организации", href: "https://dzdekb.rzd.ru/svedeniya-o-dzhd" },
];

export function isActive(currentPath: string, href: string) {
	return currentPath === href || currentPath.startsWith(href);
}
