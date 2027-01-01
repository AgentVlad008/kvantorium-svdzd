import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const dir = resolve('src/content/news');
const headers = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' };
async function request(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(25000), redirect: 'error' });
  if (!response.ok) throw Error('VK HTTP ' + response.status);
  return response;
}

// Limit the decoded stream even when Content-Length is missing.
async function boundedBody(response, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > limit) throw Error('Превышен лимит размера ответа ВК');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

// Читаем только JSON стены указанного сообщества. Скрипты страницы не исполняются.
function wall(html) {
  const request = [...html.matchAll(/"method"\s*:\s*"wall\.get"\s*,\s*"request"\s*:\s*\{([^{}]{0,4096})\}/g)]
    .find(m => /"(?:domain|owner_id)"\s*:\s*"?-165917495"?(?=\s*[,}]|\s*$)/.test(m[1]));
  const start = request?.index ?? -1;
  const key = '"response":';
  const pos = html.indexOf(key, start);
  if (start < 0 || pos < 0) throw Error('Стена ВК недоступна');
  const json = html.slice(pos + key.length).trimStart();
  let depth = 0, quoted = false;
  for (let i = 0; i < json.length; i++) {
    if (quoted && json[i] === '\\') { i++; continue; }
    if (json[i] === '"') quoted = !quoted;
    if (quoted) continue;
    if (json[i] === '{') depth++;
    if (json[i] === '}' && --depth === 0) return JSON.parse(json.slice(0,i+1)).items;
  }
  throw Error('Неполный ответ ВК');
}

function plain(text) {
  return text.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
    .replace(/\[(?:id|club|public)\d+\|([^\]]+)\]/g, '$1').trim();
}

// Не позволяем тексту поста задавать HTML, разметку и внешние картинки.
function paragraph(line) {
  return line.trim().replace(/[!-/:-@\x5b-\x60{-~]/g, c => '&#' + c.charCodeAt(0) + ';');
}

async function readWall() {
  for (const path of ['wall-165917495','wall-165917495?own=1','kvantoriumsvdzd']) {
    try {
      const response = await request('https://vk.com/' + path);
      const data = await boundedBody(response, 16 * 1024 * 1024);
      const encoding = /windows-1251/i.test(response.headers.get('content-type') + data.toString('ascii',0,4096)) ? 'windows-1251' : 'utf-8';
      const posts = wall(new TextDecoder(encoding).decode(data));
      if (Array.isArray(posts) && posts.length) return posts;
    } catch (error) {
      if (path === 'kvantoriumsvdzd' || error.message.includes('429')) throw error;
    }
  }
  throw Error('ВК не вернул записи');
}
const items = await readWall();
const known = new Set(readdirSync(dir).filter(f => f.endsWith('.md')).map(f =>
  readFileSync(resolve(dir,f),'utf8').match(/vk\.com\/wall(-?\d+_\d+)/)?.[1]));
// Последний пост, уже оформленный вручную. Не переносим старый архив.
const cutoff = Date.parse('2026-12-17T18:18:00+05:00');
const posts = items.slice(0, 10).filter(p => p?.owner_id === -165917495 && Number.isSafeInteger(p.date) && p.date*1000 > cutoff && !p.marked_as_ads &&
  Number.isSafeInteger(p.id) && p.id > 0 &&
  !known.has(p.owner_id + '_' + p.id));
console.log('Записей в ВК:', items.length, 'новых:', posts.length);
if (posts.length && process.argv.includes('--ci')) execFileSync('npm',['ci'],{stdio:'inherit'});
for (const post of posts) {
  const id = post.owner_id + '_' + post.id;
  if (known.has(id)) continue;
  const source = 'https://vk.com/wall' + id;
  const original = post.copy_history?.[0];
  const media = post.attachments?.find(a => a.type === 'clip' || a.type === 'video');
  const video = media?.[media.type];
  const text = [post.text || video?.description, original?.text].filter(Boolean).map(plain).join('\n\n');
  const lines = text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const title = lines[0]?.length > 95 ? Array.from(lines[0]).slice(0,90).join('').replace(/\s+\S*$/, '') + '…' : lines[0] || 'Новость Кванториума';
  if (lines.length > 1 && lines[0] === title) lines.shift();
  const photos = (post.attachments ?? []).filter(a=>a.type==='photo');
  if (!photos.length) photos.push(...(original?.attachments ?? []).filter(a=>a.type==='photo'));
  if (!photos.length && video?.image?.length) photos.push({photo:{sizes:video.image}});
  if (!text && !photos.length) continue;
  const gallery = [];
  const slug = 'vk-' + id.replace('-', 'club');
  for (const {photo} of photos.slice(0, 10)) {
    const best = photo.sizes.slice().sort((a,b)=>b.width-a.width)[0];
    const url = new URL(best.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !/\.(userapi\.com|vkuserphoto\.ru|vkuserphoto\.com)$/.test(url.hostname)) throw Error('Неизвестный источник фото');
    const {default: sharp} = await import('sharp');
    const file = slug + '-' + gallery.length + '.webp';
    const image = await request(url);
    const bytes = await boundedBody(image, 20 * 1024 * 1024);
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const png = bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
    const webp = bytes.toString('latin1',0,4)==='RIFF' && bytes.toString('latin1',8,12)==='WEBP';
    if (!jpeg && !png && !webp) throw Error('Ожидалась фотография JPEG, PNG или WebP');
    await sharp(bytes,{limitInputPixels:50000000})
      .rotate().resize(1800,1800,{fit:'inside',withoutEnlargement:true}).webp({quality:86}).toFile(resolve(dir,file));
    gallery.push({src:'./'+file,alt:title+' — фото '+(gallery.length+1)});
  }
  const cover = gallery.shift();
  const meta = { title, date:new Date(post.date*1000).toISOString(), excerpt:Array.from(text).slice(0,180).join(''),
    cover:cover?.src, coverAlt:cover?.alt, gallery };
  const front = Object.entries(meta).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n');
  writeFileSync(resolve(dir,slug+'.md'), ['---',front,'---','',lines.map(paragraph).join('\n\n'),'','[Оригинал во ВКонтакте]('+source+')',''].join('\n'),{flag:'wx'});
  known.add(id);
}

if (posts.length && process.argv.includes('--ci')) execFileSync('npm',['run','build'],{stdio:'inherit'});
