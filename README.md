# FitPlan — PWA-планировщик тренировок для iPhone и iPad

FitPlan — веб-приложение (PWA), которое составляет персональный план тренировок на 8 недель по анкете:
опыт, цель, инвентарь (**тренажёры / свободные веса / смешанная**), количество дней и длительность,
ограничения по здоровью. К каждому упражнению — пошаговая техника, ключевые моменты, частые ошибки
и видео. Есть дневник тренировок с таймером отдыха, история и графики прогресса. Всё работает офлайн.

## Возможности

- **Генератор плана** — детерминированный алгоритм на правилах: сплит под 2–6 дней (фулбоди, верх/низ,
  Push/Pull/Ноги), подбор упражнений по паттернам движения и целевым мышцам с учётом инвентаря, уровня
  и противопоказаний; подходы/повторения/RPE/отдых по цели; прогрессия по неделям и разгрузочная неделя.
- **База из 93 упражнений**: тренажёры, блоки, штанга, гантели, гири, вес тела.
- **Техника и видео**: шаги, ключевые моменты, ошибки, дыхание, замены; YouTube-embed при наличии `videoId`,
  иначе ссылка на подборку техники.
- **Режим тренировки**: ввод веса и повторений, отметка подходов запускает таймер отдыха (звук + вибрация),
  подсказка веса из прошлой тренировки, итоги по объёму.
- **История**: объём по неделям, прогресс по упражнению, список тренировок.
- **PWA для iOS**: установка через Safari «Поделиться → На экран Домой», standalone-режим, safe area,
  service worker с предкэшированием (работа офлайн), тёмная тема по системе, раскладка для iPad (сайдбар).
- **Синхронизация (опционально, Supabase)**: local-first — данные всегда в IndexedDB; при наличии
  `VITE_SUPABASE_*` появляется вход по email и фоновая синхронизация между устройствами
  (last-write-wins по времени изменения, удаления — через tombstones, при расхождении планов остаётся самый свежий).
- **ИИ-тренер (опционально)**: чат в отдельной вкладке; Edge Function проверяет JWT, передаёт модели профиль,
  текущую неделю плана и последние тренировки; ограничение темы, отказ от медицинских советов, экстренные симптомы
  обрабатываются без обращения к модели.

## Стек

Vite 8 · React 19 · TypeScript 5.9 · Tailwind CSS 4 · Dexie 4 · vite-plugin-pwa 2 (Workbox) ·
Vitest 5 + Testing Library · ESLint 10. Опционально: Supabase (Auth + Postgres + Edge Functions), `@supabase/supabase-js` 2.

## Разработка

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # vitest run (unit + property-тесты генератора + сквозной сценарий)
npm run build        # проверка типов + production-сборка в dist/ (манифест, sw.js)
npm run preview      # локальный просмотр production-сборки
npm run icons        # перегенерировать PNG-иконки (без внешних зависимостей)
```

Для проверки PWA на iPhone: запустите `npm run build && npm run preview -- --host`, откройте адрес
с телефона по локальной сети (нужен HTTPS для service worker — используйте, например, `cloudflared` или
задеплойте на Cloudflare Pages / Vercel с preview-окружением), затем Safari → «Поделиться» → «На экран Домой».

## Структура

```
src/
  types/            доменная модель (Exercise, UserProfile, Plan, WorkoutLog, Tombstone…)
  data/
    exercises/      база упражнений по категориям (машин, кабели, штанга, гантели, вес тела, гири)
    splits.ts       шаблоны сплитов и слотов (паттерн + мышцы + роль)
    rules.ts        повторения/подходы/RPE/отдых/прогрессия, оценка времени
    info.ts         справочники для UI, константы рекомендаций
  lib/
    generator.ts    алгоритм подбора упражнений и сборки плана (детерминированный, офлайн)
    plan.ts         параметры упражнения на неделю, оценка длительности, навигация по дню
    db.ts           IndexedDB через Dexie (профиль, план, логи, настройки, tombstones)
    sync.ts         чистая логика синхронизации: merge (LWW + tombstones), syncAll
    supabase.ts / supabaseRepo.ts / syncService.ts   клиент Supabase (lazy), адаптер, автосинхронизация
    coach.ts / coachContext.ts                      запрос к ИИ-тренеру и сборка контекста
    analysis.ts     объём, прогресс по упражнению, серия недель
    format.ts, labels.ts, sound.ts, rng.ts
  components/       UI-кит (кнопки, карточки, формы), AppShell, VideoPlayer, RestTimer, графики, ConfirmDialog
  pages/            Onboarding, Home, Plan, PlanDayDetail, ExerciseDetail, Workout(+Session), History, Coach, Settings
  hooks/            useAppData (live-запросы Dexie), useAuth, useInstallState, useConfirm
supabase/
  schema.sql                      таблицы sync_records / sync_tombstones + RLS
  functions/ai-coach/index.ts     Edge Function (Deno): JWT, rate limit, прокси к Anthropic
  functions/_shared/coach.ts      чистая логика промпта и ограничителей (тестируется Vitest)
scripts/
  generate-icons.mjs  PNG-иконки (обычные, maskable, apple-touch-icon) и og-image.png своим энкодером
  summarize-tests.mjs сводка JSON-отчёта Vitest
```

## Тестирование

`src/lib/generator.test.ts` проверяет инварианты для всех комбинаций: 3 режима инвентаря × 4 уровня ×
5 вариантов дней × 5 целей (плюс разные длительности) — отсутствие повторов в рамках дня, лимит частоты
в неделю, соответствие инвентарю/противопоказаниям/«не люблю», укладывание в бюджет времени, диапазоны
подходов и RPE. `generator-edge.test.ts` — разгрузочная неделя, детерминированность, seed, fallback'и.
`sync.test.ts` — сценарии «два устройства через общий сервер» на двух отдельных Dexie-базах.
`coach.test.ts` — ограничители ИИ-тренера и сборка контекста. `App.smoke.test.tsx` — сквозной путь
пользователя в jsdom с fake-indexeddb.

## Публикация

### 1. Соберите и разверните статику

```bash
npm run build          # → dist/
```

Любой HTTPS-хостинг статических сайтов (service worker требует HTTPS):

- **GitHub Pages (бесплатно)** — запушьте репозиторий на GitHub; workflow `.github/workflows/pages.yml`
  сам соберёт проект с базовым путём `/<repo>/` и включит Pages. Адрес: `https://<user>.github.io/<repo>/`.
  Глубокие ссылки работают через копию `index.html` → `404.html`. Синхронизация и тренер подключаются
  секретами репозитория `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **Cloudflare Pages** — подключите репозиторий или `npx wrangler pages deploy dist --project-name=fitplan`.
  Заголовки и SPA-fallback берутся из `public/_headers` и `public/_redirects`; есть готовый workflow
  `.github/workflows/deploy-cloudflare-pages.yml`.
- **Vercel** — `vercel.json` уже содержит rewrites и заголовки.
- **Netlify** — `_redirects` и `_headers` поддерживаются из коробки.

Задайте `VITE_SITE_URL` (только домен, с `https://`) — при сборке появятся `robots.txt`, `sitemap.xml`,
canonical и OG-теги. Без переменной эти элементы просто отсутствуют. Для хостинга в подпути
(как на GitHub Pages) задайте `VITE_BASE_PATH=/<repo>/` — все пути, манифест, service worker и URL в SEO-тегах
учитывают его автоматически (workflow Pages делает это сам).

### 2. Подключите Supabase (аккаунты, синхронизация, ИИ-тренер) — опционально

1. Создайте проект на supabase.com. В SQL Editor выполните `supabase/schema.sql` (таблицы + RLS).
2. Authentication → Providers → Email: включите; для упрощения первого входа можно отключить
   «Confirm email» (иначе пользователь должен перейти по ссылке из письма перед входом).
3. Скопируйте Project URL и anon-ключ (Settings → API) в `.env.local`:
   `VITE_SUPABASE_URL=`, `VITE_SUPABASE_ANON_KEY=`.
4. ИИ-тренер: установите Supabase CLI, выполните вход (`supabase login`, `supabase link --project-ref <ref>`),
   задайте секреты `supabase secrets set ANTHROPIC_API_KEY=sk-ant-... AI_MODEL=claude-haiku-4-5`
   и разверните функцию `supabase functions deploy ai-coach`.
5. Если Supabase размещён на своём домене — добавьте его в `connect-src` CSP в `public/_headers` и `vercel.json`.

Без этих переменных приложение полностью работает локально: без аккаунтов, синхронизации и тренера.

### 3. Проверка на устройствах

- iPhone/iPad: откройте сайт в Safari → «Поделиться» → «На экран Домой»; запустите с иконки —
  standalone-режим, safe area, офлайн-доступ после первой загрузки.
- Safari Web Inspector (Mac) для отладки; Lighthouse → категория PWA.
- Глубокие ссылки (`/plan/w1-d1`, `/exercise/leg_press`) должны открывать приложение (SPA-fallback).

## Что дальше

- Собственная видеотека (HLS) вместо YouTube-ссылок, лицензирование контента.
- Push-напоминания (iOS 16.4+), редактор плана, замена упражнения «на лету».
- Подписка (Stripe/Paddle) — для PWA не нужна комиссия App Store.

## Лицензия и дисклеймер

Контент (описания техники) — оригинальный, подготовлен для проекта. Приложение не является медицинской
рекомендацией: перед началом тренировок проконсультируйтесь с врачом.
