// Content Collections: квантумы, новости, наставники.
// Каждая запись — Markdown-файл в src/content/<коллекция>/.
// Схема проверяет шапку файла: если ошибка (нет даты, неизвестный квантум) —
// сборка остановится и подскажет, в каком файле.
import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { iconNames } from "./lib/icon-names";

const quantums = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/quantums" }),
	schema: z.object({
		title: z.string(),
		order: z.number(), // порядок в списке
		description: z.string(), // 1–2 строки для карточки
		icon: z.enum(iconNames), // имя файла из assets/illustrations/icons без .svg
		// Для страницы «Расписание». Пока не заполнено — на сайте «Уточняется».
		age: z.string().optional(), // «10–17 лет»
		schedule: z
			.array(
				z.object({
					days: z.string(), // «Пн, Ср»
					time: z.string(), // «16:00–17:30»
				}),
			)
			.optional(), // одна строка — одна группа
	}),
});

const news = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/news" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			date: z.coerce.date(), // ГГГГ-ММ-ДД
			quantum: reference("quantums").optional(),
			excerpt: z.string().optional(), // короткое описание для поисковиков
			cover: image().optional(), // фото: путь к файлу рядом с новостью
			coverAlt: z.string().optional(),
			gallery: z.array(z.object({ src: image(), alt: z.string() })).default([]),
			draft: z.boolean().default(false), // true — новость не показывается
		}),
});

const mentors = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/mentors" }),
	schema: ({ image }) =>
		z.object({
			name: z.string(),
			role: z.string().optional(),
			quantum: reference("quantums").optional(),
			order: z.number().default(100),
			photo: image().optional(), // только с письменного согласия!
		}),
});

export const collections = { quantums, news, mentors };
