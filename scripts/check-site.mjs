// One request per check. Do not retry rate-limited requests.
const home = 'https://svdzd.sourcecraft.site/kvantorium/';
const response = await fetch(home, { redirect: 'error', signal: AbortSignal.timeout(20000) });
if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) {
  throw Error('Главная страница недоступна, HTTP ' + response.status);
}
const page = await response.text();
if (!page.includes('Кванториум') || !page.includes('id="main"') || !page.includes('id="kvantumy"')) {
  throw Error('Отсутствуют основные разделы сайта');
}
console.log('Главная страница доступна');
