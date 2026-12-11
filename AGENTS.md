# AGENTS.md — контекст проекта FitPlan (для Cline и других агентов)

> Загружается в контекст агента автоматически при старте сессии. Здесь только самое важное,
> подробно — в `README.md`. После значимых изменений обновляйте раздел «Статус» и README.

## Что это

FitPlan — PWA-планировщик тренировок для iPhone и iPad: план на 8 недель по анкете (опыт, цель, инвентарь,
дни, длительность, ограничения по здоровью), база 93 упражнений с техникой и видео, дневник с таймером отдыха,
история и графики, работа офлайн. Опционально: синхронизация через Supabase и ИИ-тренер (Edge Function).

Стек: Vite 8 · React 19 · TypeScript 5.9 · Tailwind CSS 4 · Dexie 4 (IndexedDB) · vite-plugin-pwa 2 ·
Vitest 5 + Testing Library · ESLint 10. Опционально `@supabase/supabase-js` 2; zod.

## Команды

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # tsc --noEmit
npm run lint
npm test             # vitest run
npm run build        # typecheck + production-сборка в dist/
npm run icons        # перегенерировать PNG-иконки
```

Перед коммитом: `npm run typecheck && npm run lint && npm test && npm run build`.

## Структура

- `src/types/` — доменная модель (Exercise, UserProfile, Plan, WorkoutLog, Tombstone…)
- `src/data/` — `exercises/` (база по категориям), `splits.ts`, `rules.ts`, `info.ts`
- `src/lib/` — `generator.ts` (детерминированный алгоритм плана, офлайн), `plan.ts`, `db.ts` (Dexie),
  `sync.ts` (merge LWW + tombstones — чистая логика), `supabase*.ts` / `syncService.ts`, `coach.ts` / `coachContext.ts`,
  `analysis.ts`
- `src/components/`, `src/pages/`, `src/hooks/` (`useAppData`, `useAuth`, `useInstallState`, `useConfirm`)
- `supabase/schema.sql` (таблицы + RLS), `supabase/functions/ai-coach/` (Edge Function, Deno),
  `functions/_shared/coach.ts` (чистая логика, тестируется Vitest)
- `scripts/` — `generate-icons.mjs`, `summarize-tests.mjs`, `publish-github.sh`
- `.github/workflows/` — `ci.yml`, `pages.yml` (GitHub Pages), `deploy-cloudflare-pages.yml`

## Архитектурные принципы

- **Local-first**: данные всегда в IndexedDB; функции Supabase появляются только при наличии `VITE_SUPABASE_*`.
  Без переменных приложение полностью работает — без аккаунтов, синхронизации и тренера.
- Генератор плана — правила без ИИ, детерминированный (seed). Инварианты покрыты property-тестами
  (`generator.test.ts`: 3 инвентаря × 4 уровня × 5 вариантов дней × 5 целей).
- Синхронизация: last-write-wins по времени изменения, удаления через tombstones (`sync.test.ts` — две Dexie-базы).
- ИИ-тренер: Edge Function проверяет JWT, ограничивает тему, не даёт медицинских советов; экстренные симптомы
  обрабатываются без обращения к модели.
- Глубокие ссылки (`/plan/w1-d1`, `/exercise/leg_press`) — через SPA-fallback (копия `index.html` → `404.html` на Pages).

## Публикация

`npm run build` → любой HTTPS-хостинг статики (service worker требует HTTPS). GitHub Pages — автоматически
workflow `pages.yml` при push в `main` (базовый путь `/<repo>/`). Также готовы Cloudflare Pages, Vercel, Netlify.
`VITE_SITE_URL` — SEO (robots, sitemap, canonical, OG); `VITE_BASE_PATH` — для хостинга в подпути.
Ключи `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — в `.env.local` или секретах репозитория, **в git никогда**.

## Статус на 11.12.2026

- 09.12.2026 — MVP; этапы 5–6 (синхронизация, ИИ-тренер); этап 8 (SEO-плагин, OG, JSON-LD, заголовки/CSP);
  модальные подтверждения вместо `window.confirm`; подготовка к GitHub Pages; скрипт `publish-github.sh`.
- 10.12.2026 — SEO-уточнение (`VITE_SITE_URL` — только домен); SVG-иллюстрации упражнений (рендер фигуры по суставам,
  60+ поз, привязка всех 93 упражнений).
- Дальше (README «Что дальше»): собственная видеотека (HLS), push-напоминания (iOS 16.4+), редактор плана,
  замена упражнения «на лету», подписка.

## Git

- Репозиторий https://github.com/AlexanderDubons/fitplan, ветка `main` (локальная папка называется иначе —
  `workout-planner-pwa`; remote `origin` уже настроен).
- Репозиторий **публичный**: не добавлять ключи, токены и приватные данные. `.env` и `.env.*` игнорируются,
  в git только шаблон `.env.example`. `node_modules/` и `dist/` игнорируются — на новом ПК выполнить `npm install`.
