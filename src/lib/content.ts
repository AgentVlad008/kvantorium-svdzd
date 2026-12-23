// Чтение коллекций в нужном порядке — одно место для всех страниц.
import { getCollection, type CollectionEntry } from "astro:content";

export type Quantum = CollectionEntry<"quantums">;
export type News = CollectionEntry<"news">;
export type Mentor = CollectionEntry<"mentors">;

/** Квантумы по полю order */
export async function getQuantums() {
	const items = await getCollection("quantums");
	return items.sort((a, b) => a.data.order - b.data.order);
}

/** Astro только предупреждает о ссылке на несуществующий квантум,
 *  а мы останавливаем сборку — чтобы опечатка не попала на сайт. */
async function checkQuantum(collection: string, entryId: string, quantumId: string | undefined) {
	if (!quantumId) return;
	const quantums = await getCollection("quantums");
	if (!quantums.some((q) => q.id === quantumId)) {
		throw new Error(
			`src/content/${collection}/${entryId}.md: квантума «${quantumId}» нет. ` +
				`Возможные: ${quantums.map((q) => q.id).join(", ")}`,
		);
	}
}

/** Новости без черновиков, свежие сверху */
export async function getNews() {
	const items = await getCollection("news", ({ data }) => !data.draft);
	for (const item of items) await checkQuantum("news", item.id, item.data.quantum?.id);
	return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Наставники по полю order */
export async function getMentors() {
	const items = await getCollection("mentors");
	for (const item of items) await checkQuantum("mentors", item.id, item.data.quantum?.id);
	return items.sort((a, b) => a.data.order - b.data.order);
}

/** Названия квантумов по id: "it" → "IT" (для меток на карточках) */
export async function getQuantumTitles() {
	const items = await getCollection("quantums");
	return new Map(items.map((q) => [q.id, q.data.title]));
}

/** 15 октября 2026 г. */
export function formatDate(date: Date) {
	return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}
