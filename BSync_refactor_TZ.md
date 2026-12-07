# Техническое задание: BSync — refactor, Cyberpunk UI, PWA, Invite Links и стабилизация синхронизации

**Проект:** BSync  
**Репозиторий:** `BADtochka/BSync`  
**Статус документа:** Draft / implementation-ready  
**Дата:** 2026-08-24  
**Цель:** провести архитектурный и UX-рефактор BSync без потери текущей функциональности, убрать ручной room/server join-flow, стабилизировать media sync (особенно в iframe), добавить PWA и привести релиз Chrome/Firefox к воспроизводимому CI/CD.

---

## 1. Контекст текущей реализации

На момент подготовки ТЗ проект уже организован как monorepo:

```text
apps/
  extension/       # WXT + Preact browser extension
  sync-server/     # Bun WebSocket relay
packages/
  sync-protocol/   # shared protocol types
```

Текущая логика расширения включает:

- popup на Preact;
- content-script overlay;
- WXT storage для состояния;
- WebSocket relay;
- синхронизацию страницы/фокуса и media playback;
- Chrome и Firefox release workflow'ы.

### 1.1. Основные проблемы текущего UX

1. Для подключения к комнате пользователь вручную вводит 6-значный код.
2. Пользователь-гость также должен вручную указать тот же WebSocket server URL, что используется у хоста.
3. Server URL находится в основном пользовательском flow, хотя для гостя это техническая деталь.
4. Нет единой web-точки входа для приглашения, установки расширения и перехода в комнату.
5. Визуальный язык интерфейса должен быть полностью переработан.

### 1.2. Основные технические проблемы

1. Media state периодически пропадает даже при наличии плеера.
2. Особенно заметна проблема с iframe: статус может постоянно переключаться между текущим media state и `~No media detected`.
3. Текущее сканирование media выполняется во всех frame'ах, при этом top-frame способен публиковать `null`, даже если media найден в дочернем iframe. Это создаёт конкурирующие источники состояния и является вероятной причиной наблюдаемого flicker.
4. Remote media apply в текущем подходе может рассылаться по нескольким frame'ам вкладки, вместо применения к одному выбранному media source.
5. WebSocket/session lifecycle недостаточно устойчив к кратковременным disconnect/reload/navigation сценариям.
6. Firefox publish завершается ошибкой AMO `400 Upload is not valid`.
7. Chrome Web Store публикация ещё не доведена до первой рабочей версии.

---

# 2. Цели рефактора

## 2.1. Product goals

После рефактора пользователь должен иметь возможность:

1. Создать BSync room в один клик.
2. Получить единую invite-ссылку.
3. Отправить ссылку другому пользователю любым способом.
4. Открыть ссылку без ручного ввода room code и server URL.
5. Если расширение установлено — быстро присоединиться к комнате.
6. Если расширение не установлено — попасть на PWA-страницу с корректной ссылкой на Chrome Web Store / Firefox Add-ons и сохранить возможность продолжить join после установки.
7. Получать стабильную синхронизацию при media внутри top document и внутри iframe.
8. Автоматически восстанавливать соединение после кратковременного сетевого сбоя.

## 2.2. Engineering goals

- единый дизайн-системный слой для extension + PWA;
- protocol v2 с invite payload/token и версионированием;
- server-authoritative room lifecycle;
- frame-aware media registry;
- детерминированный media source selection;
- targeted media apply;
- reconnect/resume state machine;
- воспроизводимый release pipeline;
- CI с диагностируемыми ошибками вместо generic failure;
- покрытие критического flow автоматическими тестами.

---

# 3. Не входит в scope текущего этапа

Если отдельно не согласовано, в этот рефактор **не входят**:

- полноценные аккаунты пользователей;
- OAuth/social login;
- чат внутри комнаты;
- передача/проксирование самого video/audio stream через BSync;
- видеозвонки/voice chat;
- собственный каталог контента;
- мобильное native-приложение;
- обязательное E2E-шифрование room messages;
- marketplace публичных BSync серверов.

PWA является landing/invite/install surface и мостом к расширению, а не заменой расширения для управления media на сторонних сайтах.

---

# 4. Целевая структура monorepo

Рекомендуемая структура:

```text
apps/
  extension/
  sync-server/
  web/                 # новый PWA

packages/
  sync-protocol/       # protocol v2 + legacy parser
  invite/              # encode/decode/validate invite payload
  ui/                  # общие design tokens / Preact UI primitives
```

Допускается не создавать отдельный `packages/ui`, если shared-компоненты окажутся слишком tightly coupled к среде extension/PWA. Design tokens в любом случае должны иметь один источник истины.

---

# 5. Design direction: Cyberpunk Minimalism

## 5.1. Общая стилистика

Новый интерфейс должен быть:

- тёмным;
- минималистичным;
- квадратным;
- outline-first;
- технологичным, но не перегруженным декоративным «неоном»;
- хорошо читаемым при длительном использовании;
- визуально одинаковым в extension и PWA.

Ключевые признаки:

- углы 0–2 px, без больших rounded-card/pill элементов;
- тонкие 1 px borders;
- акцентные outline-состояния;
- крупные геометрические заголовки;
- моноширинный/технический secondary typography;
- минимум теней;
- без glassmorphism;
- без чрезмерных glow-эффектов;
- motion короткий и функциональный;
- активные состояния должны считываться не только по цвету.

## 5.2. Базовые design tokens

Рекомендуемая отправная точка, допускается корректировка в процессе визуальной полировки:

```css
--bg-0: #07090D;
--bg-1: #0B0F15;
--surface-0: #0E131B;
--surface-1: #121923;

--border-subtle: #232D3A;
--border-default: #344154;
--border-active: #65F3FF;

--text-primary: #F1F6FA;
--text-secondary: #9AA8B7;
--text-muted: #687484;

--accent-cyan: #65F3FF;
--accent-magenta: #FF4FB8;
--success: #99FF68;
--warning: #FFC857;
--danger: #FF5D6C;
```

### Требования к теме

- фон не должен быть абсолютно чёрным (`#000`), кроме отдельных decorative деталей;
- контентные поверхности отделяются border'ом, а не тяжёлой тенью;
- основной CTA — outline + accent fill/инверсия на hover/active;
- focus-visible должен быть явно заметен;
- status state обязан иметь icon/label, а не только цвет;
- поддержать `prefers-reduced-motion`.

## 5.3. Typography и локальные шрифты

Использовать **только локально bundled шрифты** из каталога `fonts/`. Подключение Google Fonts, CDN или любых внешних font-hosting сервисов запрещено как для extension, так и для PWA.

Обязательный набор файлов:

```text
fonts/
  PixelGlobal-Regular.otf
  PixeloidMono.otf
  PixeloidSans.otf
  PixeloidSans-Bold.otf
```

Назначение шрифтов фиксированное:

| Файл | Назначение | Ограничения |
|---|---|---|
| `PixelGlobal-Regular.otf` | новый логотип / wordmark **BSync** | **только для логотипа**; не использовать в заголовках, кнопках, labels и основном UI |
| `PixeloidSans.otf` | основной UI-текст | body, descriptions, inputs, меню, secondary text |
| `PixeloidSans-Bold.otf` | акцентная UI-типографика | headings, buttons, active states, важные labels |
| `PixeloidMono.otf` | техническая информация | room metadata, invite/code fragments, server/domain, status/debug values, timestamps и технические labels |

Требования:

- `PixelGlobal-Regular` является частью визуальной идентичности нового логотипа и не должен превращаться в основной display-font интерфейса;
- основной интерфейс строится на `Pixeloid Sans`;
- технические значения и machine-like metadata строятся на `Pixeloid Mono`;
- использовать одинаковый typography mapping в extension и PWA;
- не подменять эти шрифты похожими web-font альтернативами;
- fallback stack допускается только как аварийный вариант при ошибке загрузки локального asset;
- для `@font-face` использовать `font-display: swap`;
- не применять synthetic bold: для жирного начертания использовать именно `PixeloidSans-Bold.otf`;
- проверить отображение латиницы, кириллицы, цифр, URL, room ID и спецсимволов во всех компонентах;
- пути к шрифтам должны оставаться локальными и корректно работать внутри production build Chrome, Firefox и PWA.

Рекомендуемое именование CSS families:

```css
@font-face {
  font-family: "PixelGlobal";
  src: url("/fonts/PixelGlobal-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Pixeloid Sans";
  src: url("/fonts/PixeloidSans.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Pixeloid Sans";
  src: url("/fonts/PixeloidSans-Bold.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Pixeloid Mono";
  src: url("/fonts/PixeloidMono.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

Базовые typography tokens:

```css
--font-logo: "PixelGlobal", sans-serif;
--font-ui: "Pixeloid Sans", sans-serif;
--font-mono: "Pixeloid Mono", monospace;
```

Для production-сборки фактический URL может быть преобразован bundler'ом; логически все исходные font assets должны находиться в `fonts/`, а extension/PWA не должны обращаться к сети для их загрузки.

## 5.4. Motion

- 120–180 ms для hover/press/focus transitions;
- только `opacity`, `transform` и дешёвые CSS transitions там, где возможно;
- не использовать постоянные пульсации для обычного connected state;
- animated/glitch эффекты допустимы только как редкий декоративный акцент;
- reconnect/error может иметь ненавязчивую activity-индикацию.

---

# 6. Extension UX

## 6.1. Основные состояния popup

Popup должен быть построен вокруг state machine, а не вокруг набора несвязанных полей.

### A. Idle / No room

Показывать:

- BSync logo/name;
- краткий connection status;
- `Create room` — основной CTA;
- `Join from invite` — secondary CTA / paste invite;
- link/button `Settings`.

**Не показывать server URL как обязательное поле.**

Server URL остаётся в Advanced/Settings как default host server.

### B. Host room

Показывать:

- role `HOST`;
- room title/short ID;
- connection state;
- peer count;
- media state;
- current page/domain;
- primary button `Copy invite`;
- `Share` через Web Share API, если доступно;
- `Leave room`;
- compact server badge, например `sync.example.com`, без длинного URL в основном UI.

### C. Guest room

Показывать:

- role `GUEST`;
- host/room metadata;
- server domain;
- sync status;
- media status;
- follow-host toggle;
- reconnecting state;
- `Leave room`.

Guest не должен вручную вводить server URL при нормальном invite-flow.

## 6.2. Overlay

Overlay должен стать компактнее текущего popup-like блока.

Минимальный вид:

```text
┌──────────────────────────────────────┐
│ BSYNC  HOST  ● SYNCED   2 PEERS      │
│ ▶ 01:23 / 42:10   example.com        │
└──────────────────────────────────────┘
```

Требования:

- квадратный outline style;
- collapsed/expanded state;
- статус соединения;
- role;
- peer count;
- media summary;
- не перекрывать критичные элементы страницы;
- draggable/position presets — optional, если уже есть или легко добавить;
- Shadow DOM isolation сохранить;
- overlay не должен мигать при временной смене media candidate.

## 6.3. Settings

Настройки:

- Default sync server;
- Trusted domains;
- Auto-switch host content;
- Debug mode;
- Show overlay;
- Reset local state.

Server field должен маркироваться как advanced setting.

---

# 7. PWA

## 7.1. Назначение

Новый `apps/web` выполняет сразу три функции:

1. Landing page проекта.
2. Страница скачивания/установки расширения.
3. Invite entrypoint для присоединения к room.

## 7.2. Минимальные маршруты

```text
/                 landing + stores
/invite            обработчик invite payload
/privacy           privacy policy
```

Можно добавить:

```text
/download
/about
```

но они не обязательны для MVP.

## 7.3. Landing page

Содержимое:

- hero: что делает BSync;
- короткая демонстрация `Create → Share → Watch in sync`;
- Chrome CTA;
- Firefox CTA;
- GitHub link;
- Privacy link;
- статус доступности браузерных версий.

PWA должна автоматически выделять наиболее подходящий store CTA по браузеру, но **всегда показывать обе доступные версии**.

Если Chrome listing ещё не опубликован, показывать корректный disabled/`Coming soon` state, а не несуществующую ссылку.

## 7.4. Installability

- `manifest.webmanifest`;
- standalone display там, где поддерживается;
- иконки нужных PWA размеров;
- theme/background colors в общей design system;
- service worker;
- offline app shell для landing/invite error UI.

PWA должна корректно работать как обычный responsive website даже в браузерах, где standalone PWA install недоступен.

## 7.5. Invite page UX

При открытии invite:

1. Parse и validate payload.
2. Показать:
   - BSync branding;
   - room status;
   - server hostname;
   - optional target page title/domain;
   - expiration/error, если применимо.
3. Попытаться выполнить handshake с установленным BSync extension.
4. Если extension доступно — показать `Join room` / автоматически передать invite в extension после явного пользовательского действия.
5. Если extension не найдено — показать store CTA.
6. Invite URL должен остаться тем же после установки, чтобы пользователь мог вернуться и продолжить join.

## 7.6. Web ↔ Extension handshake

Рекомендуемый вариант без custom URL protocol:

- content script BSync присутствует на собственном web-origin PWA;
- PWA отправляет строго типизированный `window.postMessage`/DOM CustomEvent handshake;
- content script отвечает только на разрешённом BSync web-origin;
- content script передаёт invite payload в background;
- background выполняет validation + connection/join.

Требования безопасности:

- не принимать extension command с произвольного сайта;
- проверять `event.origin`;
- schema validate payload;
- не передавать secret/session data обратно странице без необходимости;
- не использовать `eval`/inline script обходы CSP.

---

# 8. Invite Links

## 8.1. UX-требование

В основном пользовательском flow полностью убрать:

- ручной ввод 6-значного room code;
- ручной ввод server URL гостем.

Host нажимает `Create room` → получает invite link.

Guest открывает invite link → получает все необходимые параметры подключения автоматически.

## 8.2. Формат invite

Для self-hosted server compatibility рекомендуется self-contained envelope в URL fragment, чтобы данные приглашения не попадали в обычные HTTP access logs и `Referer`.

Пример концепции:

```text
https://<PUBLIC_WEB_ORIGIN>/invite#<BASE64URL_ENVELOPE>
```

Payload v2:

```ts
interface InviteEnvelopeV2 {
  v: 2;
  serverUrl: string;      // только wss:// в production
  roomId: string;
  inviteToken: string;    // capability, валидируется sync server
  expiresAt?: number;     // unix ms
}
```

`BASE64URL` сам по себе **не является защитой**. Безопасность join должна обеспечиваться `inviteToken`, который создаётся сервером и проверяется сервером.

## 8.3. URL rules

Production:

- разрешать только `wss://`;
- `ws://localhost:*` / `ws://127.0.0.1:*` разрешать только в dev/local mode;
- ограничить максимальную длину invite;
- reject unknown protocol version;
- reject malformed URL;
- reject expired invite;
- не сохранять guest invite token в permanent preferences.

## 8.4. Server-authoritative room creation

В protocol v2 рекомендуется уйти от модели «клиент сам сообщает role + room code».

### Host

```text
client -> room:create
server -> room:created
```

Server генерирует:

- `roomId`;
- `inviteToken`;
- `hostResumeToken`;
- optional expiry.

### Guest

```text
client -> room:join { roomId, inviteToken }
server -> room:joined { role: "guest", snapshot }
```

Role назначает сервер.

### Причины

- guest не может просто объявить себя host;
- room lifecycle контролируется relay;
- проще безопасно реализовать reconnect;
- invite становится capability вместо декоративного room code.

## 8.5. Backward compatibility

На один переходный релиз допускается `Legacy join` в Advanced:

- server URL;
- 6-digit room code.

Legacy mode:

- скрыт по умолчанию;
- отмечен как deprecated;
- не используется PWA;
- удаляется после подтверждённой миграции.

---

# 9. Protocol v2

## 9.1. Общий envelope

Все сообщения protocol v2 должны иметь минимальные common fields:

```ts
interface ProtocolEnvelope<TType extends string, TPayload> {
  protocolVersion: 2;
  type: TType;
  messageId: string;
  sentAt: number;
  payload: TPayload;
}
```

Для упорядочиваемых room/media сообщений добавить server/host sequence:

```ts
seq: number;
```

Старые сообщения с меньшим `seq` не должны откатывать более новое состояние.

## 9.2. Room messages

Минимальный набор:

```text
room:create
room:created
room:join
room:joined
room:resume
room:snapshot
room:presence
room:leave
room:closed
error
ping
pong
```

## 9.3. Media messages

```text
media:snapshot
media:command
media:request-snapshot
```

Рекомендуется разделить:

- authoritative host state;
- guest apply command;
- local detection state.

Внутренний local media detection state **не должен напрямую совпадать** с сетевым protocol state.

## 9.4. Media sync fields

Минимум:

```ts
interface MediaSyncStateV2 {
  mediaKey: string;
  url: string;
  paused: boolean;
  currentTime: number;
  duration: number | null;
  playbackRate: number;
  updatedAt: number;
  seq: number;
}
```

По умолчанию **не синхронизировать guest volume/muted**, чтобы не менять локальную громкость пользователя. Если это потребуется, сделать отдельной opt-in настройкой.

---

# 10. Исправление media detection и iframe flicker

## 10.1. Наблюдаемая проблема

Текущий content script запускается с `allFrames: true`.

Frame'ы независимо сканируют media. При этом:

- iframe может сообщить top-frame о найденном `<video>/<audio>`;
- top-frame, в котором собственного media нет, периодически публикует `null`;
- UI получает конкурирующие состояния;
- результат — регулярное переключение `media ↔ No media detected`.

Это соответствует наблюдаемому поведению с частотой порядка текущего publish interval.

## 10.2. Требуемая архитектура

Вместо `null`-broadcast от каждого frame нужен **Frame Media Registry**.

Рекомендуемый владелец registry — extension background.

```text
content frame 0 ─┐
content frame 1 ─┼─> background MediaRegistry(tabId, frameId)
content frame 2 ─┘                 │
                                   ├─ selectActiveCandidate()
                                   ├─ notify top overlay
                                   └─ publish/apply selected media only
```

Registry key:

```ts
TabId -> FrameId -> MediaCandidate[]
```

## 10.3. Frame media agent

Каждый content frame:

1. Находит media элементы только внутри своего document.
2. Назначает стабильный `mediaKey` на lifetime элемента.
3. Отправляет `media:frame-upsert`.
4. Отправляет `media:frame-remove`, когда элемент действительно удалён/invalid.
5. Отправляет heartbeat/liveness.

Использовать:

- `MutationObserver` для added/removed `<video>/<audio>`;
- `play`;
- `pause`;
- `playing`;
- `waiting`;
- `seeking`;
- `seeked`;
- `loadedmetadata`;
- `durationchange`;
- `ratechange`;
- `emptied`;
- throttled progress update.

Постоянный `querySelectorAll('video,audio')` каждую секунду не должен быть основным механизмом обнаружения.

## 10.4. Candidate model

```ts
interface MediaCandidate {
  tabId: number;
  frameId: number;
  mediaKey: string;
  url: string;
  paused: boolean;
  currentTime: number;
  duration: number | null;
  readyState: number;
  visible: boolean;
  viewportArea?: number;
  lastSeenAt: number;
  lastPlayingAt?: number;
}
```

## 10.5. Candidate selection

Алгоритм обязан быть детерминированным и иметь hysteresis.

Приоритет:

1. Текущий уже выбранный media, пока он валиден.
2. Playing media.
3. Visible media.
4. Большая площадь/основной player.
5. Большая meaningful duration.
6. Более свежая user/media activity.

Новый candidate не должен заменять текущий при незначительной разнице score.

Это предотвращает flapping между:

- основным video;
- рекламным video;
- скрытым preload player;
- video в другом iframe.

## 10.6. No media debounce / grace period

`No media detected` можно показывать только когда:

- registry не содержит валидных candidates;
- истёк grace period после последнего валидного candidate.

Рекомендуемый стартовый grace period: **3000 ms**.

То есть `null` из frame 0 не может очистить media из frame 3.

## 10.7. Targeted remote apply

Remote apply должен отправляться **только в frame выбранного media candidate**.

Нельзя без необходимости рассылать `play/pause/seek` во все frame'ы вкладки.

Target:

```text
tabId + frameId + mediaKey
```

Если selected media исчез:

1. попытаться reacquire candidate;
2. обновить selection;
3. только после этого применить remote state;
4. при невозможности — показать стабильный degraded state, а не повторять apply каждую секунду во все frame'ы.

## 10.8. `play()` rejected

Если browser policy блокирует programmatic `play()`:

- не запускать бесконечный retry loop;
- выставить состояние `user-action-required`;
- показать overlay action `Click to resume sync`;
- после user gesture повторить apply.

---

# 11. Стабилизация WebSocket и session lifecycle

## 11.1. Connection state machine

Ввести явные состояния:

```text
idle
resolving-invite
connecting
joining
synced
reconnecting
degraded
error
```

UI не должен самостоятельно выводить статус из разрозненных boolean flags.

## 11.2. Reconnect

Exponential backoff + jitter.

Стартовые значения:

```text
0.5s -> 1s -> 2s -> 4s -> 8s -> max 15s
```

Backoff сбрасывается после стабильного соединения.

## 11.3. Heartbeat

- ping примерно каждые 10 s;
- connection считается stale при отсутствии valid traffic/pong примерно 25–30 s;
- после stale state закрыть socket и запустить reconnect.

Значения сделать config constants, а не magic numbers.

## 11.4. Room resume

Host и guest должны иметь ephemeral resume credentials.

При временном disconnect:

```text
room:resume { roomId, resumeToken, lastSeq }
```

Server возвращает актуальный room snapshot.

Host room не должен мгновенно уничтожаться при одиночном кратком disconnect. Рекомендуемый host reconnect grace: **30 s**.

## 11.5. Snapshot after reconnect

После join/resume клиент обязательно получает authoritative snapshot:

- room metadata;
- current target page;
- peer count;
- current media state;
- latest sequence.

Клиент не должен пытаться восстановить room исключительно из старого локального UI state.

---

# 12. Media synchronization quality

## 12.1. Drift policy

Рекомендуемая стартовая политика:

- drift `< 250 ms` — не корректировать;
- `250–1000 ms` — мягкая коррекция playbackRate в небольшом диапазоне;
- `> 1000 ms` — seek к authoritative host position;
- при pause — точное выравнивание position.

Значения вынести в config и проверить на реальных streaming sites.

## 12.2. Latency compensation

Для playing media рассчитывать ожидаемую позицию:

```text
expectedTime = hostTime + networkAge * playbackRate
```

где `networkAge` определяется по timestamp/RTT с защитой от явно некорректных clock values.

## 12.3. Event loops

Программно применённый remote `seek/play/pause` не должен тут же публиковаться обратно как новое user action и создавать echo loop.

Нужен suppression window / command id.

---

# 13. Page navigation / iframe lifecycle

- `navigation` и `media` должны быть отдельными подсистемами.
- Reload iframe не должен считаться потерей media всей вкладки до истечения grace period.
- При SPA navigation media registry должен очищать только действительно obsolete candidates.
- При уничтожении frame background удаляет candidates этого `frameId`.
- Target page change должен быть idempotent.
- Один и тот же target URL не должен вызывать navigation loop.
- Normalized URL logic должна быть общей для host/guest.

---

# 14. Firefox Add-ons publication

## 14.1. Фактическая ошибка

Последний предоставленный лог заканчивается на:

```text
Uploading new ZIP file
Waiting for validation results
Submitting new version

Response:
{
  "_data": {
    "upload": [
      "Upload is not valid."
    ]
  }
}

400 Bad Request
```

Это означает:

- JWT/authentication прошла достаточно далеко для работы с addon API;
- ZIP был передан в upload flow;
- проблема проявилась на стадии использования результата upload/validation для создания новой version;
- сообщение AMO является generic и **не раскрывает конкретную validator error**.

В AMO backend такое сообщение используется, в частности, когда upload имеет `valid=false` либо validation timeout. Поэтому нельзя считать установленной причиной ни manifest, ни source ZIP, ни version number без полного validator result.

## 14.2. Дополнительный warning

В Actions присутствует:

```text
[warn] Entrypoints directory not found: ./entrypoints
```

При этом реальные WXT entrypoints находятся в:

```text
apps/extension/entrypoints
```

Publish CLI запускается из monorepo root через `bunx wxt submit`.

Это не доказано как непосредственная причина AMO rejection, однако pipeline должен быть исправлен так, чтобы:

- WXT запускался из `apps/extension`;
- использовалась версия WXT из lockfile/package dependency;
- CI не скачивал случайный `wxt@latest` во время submit;
- warning `Entrypoints directory not found` отсутствовал.

## 14.3. Требуемый Firefox pipeline

Pipeline:

```text
checkout
  -> bun setup
  -> bun install --frozen-lockfile
  -> typecheck
  -> build firefox
  -> zip firefox + sources
  -> local artifact validation
  -> AMO validation diagnostics
  -> submit
  -> save artifacts/logs
```

### Обязательные требования

1. Запуск WXT из `apps/extension`.
2. Вывести в log фактические версии:
   - Bun;
   - WXT;
   - publish-browser-extension, если доступно.
3. Вывести:
   - имена ZIP;
   - sizes;
   - SHA-256.
4. Сохранить Firefox extension ZIP и sources ZIP как GitHub Actions artifacts даже при failed publish.
5. Проверить, что ZIP содержит ожидаемый `manifest.json` в корне.
6. Проверить Firefox manifest до upload.
7. Выполнить `web-ext lint` или эквивалентный local lint.
8. Получать **полный AMO validation report** с errors/warnings, если upload невалиден.
9. Generic `Upload is not valid` не должен быть единственным сообщением в CI.
10. Проверить, что version больше последней отправленной версии.
11. Проверить точное совпадение Firefox extension ID/GUID с AMO listing.
12. Проверить channel `listed/unlisted`.
13. `--dry-run` использовать для проверки release configuration/auth, но не считать его полной проверкой ZIP: dry-run WXT не заменяет AMO artifact validation.

## 14.4. AMO diagnostic helper

Если WXT CLI не печатает validation details, добавить отдельный script, например:

```text
scripts/amo-validate.ts
```

Он должен:

1. Авторизоваться теми же AMO credentials.
2. Upload Firefox ZIP через AMO API.
3. Poll upload validation до terminal state.
4. Напечатать:
   - valid;
   - processed;
   - validation timeout;
   - errors;
   - warnings;
   - notices/messages;
   - upload UUID/id.
5. Завершаться non-zero при invalid upload.

Secret values в log не выводить.

## 14.5. Source ZIP reproducibility

Так как Firefox review может потребовать source code:

- source ZIP должен содержать всё необходимое для воспроизводимой сборки;
- добавить `SOURCE_CODE_REVIEW.md` или аналогичный короткий файл с командами build;
- dependency lockfile обязателен;
- исключить generated/private/unnecessary files;
- в CI желательно выполнить smoke rebuild из распакованного sources ZIP.

---

# 15. Chrome Web Store publication

## 15.1. Первый релиз

Поскольку расширение ещё не опубликовано в Chrome Web Store, автоматизация не должна предполагать, что listing уже полностью создан.

Для первого релиза:

1. Создать/завершить developer account.
2. Создать item/listing вручную в Chrome Web Store Dashboard.
3. Загрузить initial production ZIP.
4. Заполнить:
   - description;
   - screenshots/assets;
   - privacy disclosures;
   - single-purpose explanation;
   - permission justification;
   - support/contact info;
   - privacy policy URL.
5. Получить/зафиксировать Extension ID.
6. Завершить API/service account setup, который используется выбранным WXT publish flow.
7. Только после работающего listing включать полноценный auto publish.

## 15.2. Chrome CI

После bootstrap listing:

```text
build chrome
  -> validate manifest
  -> smoke test artifact
  -> upload artifact to Actions
  -> submit/upload CWS
  -> publish according to release policy
```

Chrome workflow должен использовать тот же version source of truth, что Firefox.

---

# 16. Release process

## 16.1. Single source of truth

Версия extension хранится в одном месте, рекомендуемо:

```text
apps/extension/package.json
```

Нельзя иметь независимые Chrome/Firefox version bump'ы одного и того же release.

## 16.2. Recommended flow

```text
manual release / version PR
  -> version bump
  -> CI tests
  -> create tag vX.Y.Z
  -> build immutable artifacts
  -> firefox submit
  -> chrome submit
  -> GitHub Release + artifacts
```

Не мутировать version/package files после того, как конкретные store artifacts уже собраны.

## 16.3. CI gates

Release блокируется при:

- TypeScript errors;
- protocol tests failure;
- invite codec tests failure;
- manifest validation failure;
- Firefox lint/validation failure;
- missing required store secrets/variables;
- duplicate/non-incremented version.

---

# 17. Security requirements

## 17.1. Invite

- Invite token считать bearer capability.
- Не логировать invite token полностью.
- Не сохранять token в analytics.
- Не помещать token в query string, если можно использовать URL fragment.
- Expired/revoked token должен отклоняться server-side.
- Server URL строго schema validate.

## 17.2. Extension/PWA bridge

- allowlist только собственного PWA origin;
- проверка `origin` и message schema;
- nonce/request id для handshake;
- никакого generic `execute arbitrary extension command` API из web page.

## 17.3. WebSocket

- production: `wss://`;
- лимит размера message;
- rate limit join/create/media messages;
- schema validation каждого client message;
- server не доверяет `role` от client;
- invalid payload не должен падать процесс relay.

## 17.4. Permissions

Во время рефактора пересмотреть extension permissions и оставить только реально необходимые.

Если `<all_urls>` остаётся обязательным для BSync, store description/privacy disclosure должны ясно объяснять необходимость доступа: extension ищет и управляет media только когда пользователь использует sync-функцию.

---

# 18. Privacy

PWA `/privacy` должна соответствовать фактическому поведению extension/server.

Минимально описать:

- какие данные хранятся локально;
- что передаётся на выбранный sync server;
- room/invite metadata;
- page URL/title, если они синхронизируются;
- media playback state;
- отсутствие передачи самого video/audio stream;
- срок жизни room/session data на relay;
- политика логов сервера.

Не заявлять `no data collected`, если server фактически логирует IP/URLs/request metadata.

---

# 19. Observability / Debug mode

Добавить opt-in debug mode.

Структурированные события:

```text
connection.open
connection.close
connection.retry
room.create
room.join
room.resume
room.snapshot
media.candidate.add
media.candidate.remove
media.candidate.select
media.apply
media.apply.blocked
media.no_candidate
invite.parse
invite.reject
```

Каждая запись должна иметь minimum context:

```text
sessionId
roomId (можно short/hash)
tabId
frameId
mediaKey
event
reason
timestamp
```

Не логировать полный invite token.

Для UI можно добавить `Copy debug report`, который копирует sanitized diagnostics.

---

# 20. Testing strategy

## 20.1. Unit tests

Покрыть минимум:

- invite encode/decode;
- invalid invite;
- expired invite;
- server URL validation;
- protocol schema validation;
- sequence ordering;
- media candidate scoring;
- hysteresis;
- grace period;
- reconnect backoff;
- normalized URL logic.

## 20.2. Sync-server integration tests

Сценарии:

1. Host creates room.
2. Guest joins with valid invite.
3. Invalid token rejected.
4. Guest cannot become host by modifying payload.
5. Host reconnects within grace window.
6. Guest reconnects and receives snapshot.
7. Stale seq ignored.
8. Room closes after expiry/grace policy.

## 20.3. Browser E2E

Минимум Chrome + Firefox.

Test pages должны включать:

```text
fixtures/direct-video.html
fixtures/iframe-host.html
fixtures/iframe-player.html
fixtures/multiple-media.html
fixtures/spa-player.html
fixtures/replaced-iframe.html
```

### Критический iframe test

Условия:

- top document не содержит `<video>/<audio>`;
- единственное active video находится в iframe;
- room connected;
- media играет минимум 60 s.

Ожидание:

- UI не переключается на `No media detected`;
- selected candidate остаётся тем же, пока iframe/media существует;
- progress обновляется;
- guest не получает регулярные false media-loss transitions.

### Iframe reload test

- перезагрузить iframe во время playback;
- старый candidate исчезает;
- новый candidate появляется;
- во время короткого reacquire window UI остаётся в stable/reacquiring state;
- если новый media появился в пределах grace period, `No media detected` не показывается.

## 20.4. Network E2E

- оборвать WebSocket на 10 s;
- восстановить server;
- extension должен reconnect;
- room/session восстанавливается без ручного ввода invite;
- state актуализируется snapshot'ом;
- peer duplicates не появляются.

---

# 21. Acceptance criteria

## 21.1. Invite flow

- [ ] Host создаёт room без ручного выбора room code.
- [ ] Host получает invite URL.
- [ ] Invite содержит/доставляет room и server connection information.
- [ ] Guest не вводит server URL вручную.
- [ ] Guest не вводит 6-digit room code вручную.
- [ ] Invalid invite показывает понятную ошибку и не пытается бесконечно reconnect.
- [ ] Expired invite отклоняется.
- [ ] Invite не сохраняет bearer token в permanent preferences.
- [ ] Legacy join, если временно оставлен, находится только в Advanced.

## 21.2. PWA

- [ ] Есть landing page в cyberpunk minimal style.
- [ ] Есть Chrome/Firefox store CTA с корректными availability states.
- [ ] Есть invite route.
- [ ] Есть privacy route.
- [ ] PWA manifest валиден.
- [ ] Service worker не ломает обновление invite page.
- [ ] Invite secret не кэшируется в unsafe persistent cache.
- [ ] Web ↔ extension handshake работает только на разрешённом origin.

## 21.3. Extension design

- [ ] Popup полностью переведён на новую design system.
- [ ] Overlay переведён на новую design system.
- [ ] Основной flow не содержит обязательного Server input.
- [ ] Нет больших rounded cards/pills, противоречащих square outline design.
- [ ] Есть keyboard focus state.
- [ ] Status не кодируется только цветом.
- [ ] Guest с отключённым `followHost` имеет явный красный статус `Desynced` в header overlay.
- [ ] Синхронная пауза показывается как успешное состояние `Synced | Paused`, а не warning.
- [ ] Reduced motion поддерживается.

## 21.4. Media/iframe

- [ ] Top-frame `no media` не очищает media candidate дочернего iframe.
- [ ] Media registry знает `tabId/frameId/mediaKey`.
- [ ] `No media detected` появляется только после истечения grace period и отсутствия всех candidates.
- [ ] Selected media не прыгает между frame'ами без причины.
- [ ] Remote media apply направляется в выбранный frame/media.
- [ ] Iframe playback test проходит 60 s без flicker.
- [ ] Iframe reload/replacement восстанавливается без постоянного status flapping.
- [ ] Programmatic `play()` rejection не вызывает infinite retry loop.

## 21.5. Reliability

- [ ] Есть connection state machine.
- [ ] Есть exponential reconnect.
- [ ] Есть heartbeat/stale detection.
- [ ] Есть room resume или эквивалентная session recovery.
- [ ] Reconnect получает authoritative snapshot.
- [ ] Stale/out-of-order media updates не откатывают новое состояние.

## 21.6. Firefox release

- [ ] Submit запускается из `apps/extension`.
- [ ] Используется lockfile-pinned WXT, а не случайный latest package.
- [ ] Warning `Entrypoints directory not found: ./entrypoints` отсутствует.
- [ ] CI печатает версии build/publish tooling.
- [ ] Firefox ZIP и sources ZIP сохраняются в Actions artifacts.
- [ ] Firefox artifact проходит local lint.
- [ ] При invalid AMO upload CI печатает полный validator report.
- [ ] Generic `Upload is not valid` больше не является единственной диагностикой.
- [ ] Listed release успешно отправляется/публикуется через выбранный workflow.

## 21.7. Chrome release

- [ ] Chrome Web Store listing создан и заполнен.
- [ ] Получен корректный extension ID.
- [ ] Store credentials/API setup проверены.
- [ ] CI собирает и сохраняет Chrome artifact.
- [ ] Первый рабочий release опубликован.
- [ ] Следующий release можно отправить из CI без ручной пересборки ZIP.

---

# 22. Suggested implementation order

## Phase 0 — Baseline / diagnostics

1. Зафиксировать текущие regression fixtures.
2. Добавить debug logging.
3. Добавить iframe reproduction page.
4. Исправить Firefox CI working directory/pinned WXT.
5. Получить реальную AMO validator error.

**Результат:** известна точная Firefox publish-проблема и автоматически воспроизводится iframe flicker.

## Phase 1 — Media architecture

1. Frame Media Agent.
2. Background Media Registry.
3. Candidate selector + hysteresis.
4. Grace period.
5. Targeted apply.
6. E2E iframe tests.

**Результат:** устранён основной sync flicker.

## Phase 2 — Protocol v2 / reconnect

1. Versioned envelope.
2. Server-authoritative rooms.
3. Invite token.
4. Room resume.
5. Sequence numbers.
6. Snapshot after reconnect.

**Результат:** стабильная room/session модель, готовая для invite links.

## Phase 3 — Invite UX

1. `packages/invite`.
2. Host create/share link.
3. Guest join without manual code/server.
4. Legacy migration path.

**Результат:** основной новый user flow готов внутри extension.

## Phase 4 — Design system

1. Tokens.
2. UI primitives.
3. Popup redesign.
4. Overlay redesign.
5. Settings redesign.
6. Responsive/accessibility pass.

**Результат:** extension полностью в cyberpunk minimal square-outline стиле.

## Phase 5 — PWA

1. `apps/web`.
2. Landing.
3. Invite route.
4. Extension handshake.
5. Store CTA.
6. Privacy page.
7. PWA manifest/service worker.

**Результат:** единая публичная точка входа BSync.

## Phase 6 — Stores / release

1. Firefox validation fix.
2. Firefox successful publish.
3. Chrome listing bootstrap.
4. Chrome first publish.
5. Unified release gates/artifacts.

**Результат:** воспроизводимые релизы обоих браузеров.

---

# 23. Recommended code boundaries

Чтобы следующий рефактор не вернул monolithic state, рекомендуется разделить ответственность:

```text
extension/lib/
  connection/
    connection-manager.ts
    reconnect-policy.ts
    room-session.ts

  media/
    frame-agent.ts
    media-registry.ts
    candidate-selector.ts
    media-apply.ts
    drift-controller.ts

  invite/
    extension-invite-handler.ts

  state/
    ui-state.ts
    persisted-preferences.ts

packages/sync-protocol/
  src/v1/
  src/v2/
  src/schema.ts

packages/invite/
  src/codec.ts
  src/validation.ts
  src/types.ts
```

Не обязательно буквально соблюдать имена файлов, но boundary должен сохраниться:

- UI не владеет WebSocket lifecycle;
- content frame не владеет room lifecycle;
- network protocol не зависит от popup;
- media detection не смешивается с remote drift correction;
- invite parsing имеет shared implementation.

---

# 24. Store / production configuration

Production config не должен быть разбросан по UI.

Рекомендуемые env/config values:

```text
PUBLIC_WEB_ORIGIN
DEFAULT_SYNC_SERVER
CHROME_STORE_URL
FIREFOX_STORE_URL
CHROME_EXTENSION_ID
FIREFOX_EXTENSION_ID
PROTOCOL_VERSION
```

Secrets:

```text
FIREFOX_JWT_ISSUER
FIREFOX_JWT_SECRET
<Chrome publish credentials>
```

Secret values никогда не должны попадать в client bundle/PWA.

---

# 25. Definition of Done

Рефактор считается завершённым, когда одновременно выполнено следующее:

1. Новый cyberpunk minimal UI работает в popup и overlay.
2. PWA опубликована и визуально совпадает с extension.
3. Host создаёт room и делится invite link.
4. Guest подключается по link без room code/server input.
5. Protocol v2 и reconnect работают на server + extension.
6. Iframe reproduction больше не вызывает flicker `No media detected`.
7. Media apply таргетируется на выбранный frame.
8. Автоматические critical E2E тесты проходят в Chrome и Firefox.
9. Firefox CI показывает validator details и успешно публикует рабочую версию.
10. Chrome Web Store listing создан и первый релиз опубликован.
11. Следующий release можно выпустить воспроизводимо через CI.
12. Privacy page и store disclosures соответствуют фактическому поведению приложения.

---

# 26. Investigation notes / основания для технических решений

При подготовке ТЗ были учтены текущие файлы проекта и предоставленный GitHub Actions log.

Ключевые наблюдения:

- extension использует WXT + Preact;
- content script запускается с `allFrames: true`;
- top-frame и child iframe способны независимо влиять на local-media status;
- top-frame публикует отсутствие media, даже когда media может быть найден дочерним frame;
- media scanning/publishing использует периодические timers, совпадающие по порядку величины с наблюдаемым flicker;
- remote media apply в текущей реализации работает на уровне frame'ов вкладки, что требует target-aware refactor;
- room join сегодня опирается на `roomCode`, `roomRole` и локальный `serverUrl`;
- Firefox workflow запускает `bunx wxt submit` из monorepo root;
- предоставленный log содержит `Entrypoints directory not found: ./entrypoints`;
- AMO отвечает `Upload is not valid` уже после upload/validation stage;
- WXT рекомендует отдельный first-time setup для browser store listing и поддерживает `submit --dry-run`, но dry-run не является полной server-side проверкой Firefox ZIP.

Полезные ссылки для реализации:

- BSync repository: https://github.com/BADtochka/BSync
- WXT publishing guide: https://wxt.dev/guide/essentials/publishing.html
- WXT submit CLI: https://wxt.dev/api/cli/wxt-submit.html
- Mozilla Add-ons server: https://github.com/mozilla/addons-server

---

# 27. Короткий приоритетный backlog

Если работу нужно начать с минимального набора задач, порядок такой:

**P0**

- iframe Media Registry fix;
- targeted frame apply;
- reconnect state machine;
- Firefox AMO validator diagnostics;
- pinned WXT + correct CI cwd.

**P1**

- protocol v2;
- server-generated invite token;
- invite link join;
- extension UI redesign;
- PWA invite/landing.

**P2**

- Chrome first publication;
- unified release automation;
- extended drift smoothing;
- debug report UX;
- legacy join removal.
