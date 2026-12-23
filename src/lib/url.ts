// Адрес страницы или файла внутри сайта с учётом base из astro.config.mjs.
// Сайт лежит не в корне домена, а в подпапке (например /site/),
// поэтому все внутренние ссылки пишем так: url("/kvantumy/").
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function url(path: string) {
	return base + path;
}
