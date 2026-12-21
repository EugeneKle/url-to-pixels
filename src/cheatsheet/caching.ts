import { mdiCached, mdiCookieOutline, mdiShieldLockOutline } from '@mdi/js'
import type { CheatSection } from '@/cheatsheet/types'

export const cacheControl: CheatSection = {
  id: 'cache-control',
  title: 'Cache-Control',
  icon: mdiCached,
  color: 'success',
  stations: ['caching-cookies'],
  summary: 'Директивы через запятую: `public, max-age=31536000, immutable`',
  blocks: [
    {
      kind: 'list',
      mono: true,
      items: [
        { name: 'max-age=N', text: 'ответ свежий N секунд — бери из кэша без сети' },
        { name: 's-maxage=N', text: 'то же, но для общих кэшей (CDN); там перекрывает max-age' },
        { name: 'no-cache', text: 'хранить можно, но перед каждым использованием спроси сервер' },
        { name: 'no-store', text: 'не хранить вообще нигде' },
        { name: 'private', text: 'только кэш браузера, CDN хранить нельзя' },
        { name: 'public', text: 'можно в общих кэшах, даже где обычно нельзя (например, с `Authorization`)' },
        { name: 'must-revalidate', text: 'устаревшее нельзя отдавать без проверки у сервера' },
        { name: 'immutable', text: 'пока свежий — не меняется: не перепроверять даже при перезагрузке' },
        { name: 'stale-while-revalidate=N', text: 'N секунд после устаревания можно отдать старое и обновить в фоне' },
      ],
    },
    {
      kind: 'list',
      title: 'Рецепты',
      items: [
        { name: 'Файлы с хэшем в имени', text: '`public, max-age=31536000, immutable` — новое содержимое = новое имя' },
        { name: 'HTML', text: '`no-cache` — всегда сверяться, чтобы увидеть новую версию сайта' },
        { name: 'Личные данные', text: '`private` или `no-store`, если ответ нельзя оставлять на диске' },
      ],
    },
  ],
  note: '`no-cache` ≠ «не кэшировать». Не кэшировать — это `no-store`.',
}

export const cookies: CheatSection = {
  id: 'cookies',
  title: 'Атрибуты cookie',
  icon: mdiCookieOutline,
  color: 'phase-http',
  stations: ['caching-cookies'],
  summary: '`Set-Cookie: id=42; Path=/; Secure; HttpOnly; SameSite=Lax`',
  blocks: [
    {
      kind: 'list',
      mono: true,
      items: [
        { name: 'Expires / Max-Age', text: 'до какой даты / сколько секунд жить. Без них cookie сессионная — до закрытия браузера' },
        { name: 'Domain', text: 'с ним cookie уходит и на поддомены; без него — только на этот хост' },
        { name: 'Path', text: 'для каких путей отправлять' },
        { name: 'Secure', text: 'отправлять только по HTTPS' },
        { name: 'HttpOnly', text: 'не видна в `document.cookie` — XSS её не украдёт' },
        { name: 'SameSite=Strict', text: 'только когда запрос идёт с того же сайта' },
        { name: 'SameSite=Lax', text: 'плюс переходы по ссылкам с других сайтов (GET); Chrome и Edge так считают по умолчанию' },
        { name: 'SameSite=None', text: 'и в запросах с чужих сайтов, если браузер не блокирует сторонние cookies; требует `Secure`' },
        { name: 'Partitioned', text: 'CHIPS: отдельная копия сторонней cookie для каждого сайта верхнего уровня' },
        { name: '__Host- (префикс имени)', text: 'браузер примет только с `Secure`, `Path=/` и без `Domain`' },
        { name: '__Secure- (префикс имени)', text: 'браузер примет только с `Secure`' },
      ],
    },
  ],
  note: 'Около 4 КБ на одну cookie. Cookies едут в каждом запросе к сайту — большие cookies замедляют всё.',
}

export const cors: CheatSection = {
  id: 'cors',
  title: 'CORS',
  icon: mdiShieldLockOutline,
  color: 'phase-security',
  stations: ['caching-cookies'],
  summary: 'Браузер спрашивает сервер, можно ли странице с другого origin читать ответ',
  blocks: [
    {
      kind: 'list',
      title: 'Шлёт браузер',
      mono: true,
      items: [
        { name: 'Origin', text: 'откуда запрос; ставит браузер сам' },
        { name: 'OPTIONS (preflight)', text: 'предварительный запрос перед «непростым» запросом' },
        { name: 'Access-Control-Request-Method', text: 'в preflight: каким методом хочу' },
        { name: 'Access-Control-Request-Headers', text: 'в preflight: какие свои заголовки добавлю' },
      ],
    },
    {
      kind: 'list',
      title: 'Отвечает сервер',
      mono: true,
      items: [
        { name: 'Access-Control-Allow-Origin', text: '`*` или точный origin. С cookies `*` не работает' },
        { name: 'Access-Control-Allow-Credentials: true', text: 'можно с cookies (`credentials: \'include\'`)' },
        { name: 'Access-Control-Allow-Methods', text: 'какие методы разрешены (ответ на preflight)' },
        { name: 'Access-Control-Allow-Headers', text: 'какие заголовки запроса разрешены' },
        { name: 'Access-Control-Expose-Headers', text: 'какие заголовки ответа покажут JS сверх безопасных' },
        { name: 'Access-Control-Max-Age', text: 'сколько секунд помнить ответ на preflight' },
        { name: 'Vary: Origin', text: 'нужен, если Allow-Origin зависит от origin запроса — иначе кэш перепутает' },
      ],
    },
    {
      kind: 'list',
      title: 'Когда будет preflight',
      items: [
        { name: 'Метод', text: 'не `GET`, `HEAD` или `POST`' },
        { name: 'Заголовки', text: 'свои заголовки, например `Authorization` или `X-Something`' },
        { name: 'Content-Type', text: 'не `text/plain`, `multipart/form-data` или `application/x-www-form-urlencoded` — например, `application/json`' },
      ],
    },
    {
      kind: 'list',
      title: 'JS видит без Expose-Headers',
      mono: true,
      items: [
        { name: 'Cache-Control, Content-Language, Content-Length, Content-Type, Expires, Last-Modified, Pragma', text: 'остальные заголовки чужого ответа скрыты' },
      ],
    },
  ],
  note: 'CORS проверяет только браузер. curl и сервер-сервер его не замечают. «Простой» запрос до сервера доходит — браузер прячет лишь ответ.',
}
