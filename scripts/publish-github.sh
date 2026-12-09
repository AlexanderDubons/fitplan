#!/usr/bin/env bash
# Публикация на GitHub Pages одним шагом (после `gh auth login`):
#   1) создаёт репозиторий на GitHub (если ещё нет) и запушивает main;
#   2) включает Pages и ждёт завершения workflow;
#   3) печатает адрес приложения.
#
# Использование:  bash scripts/publish-github.sh [имя-репозитория] [--private]
# По умолчанию репозиторий публичный (Pages для приватных требует GitHub Pro).
set -euo pipefail

cd "$(dirname "$0")/.."
REPO="${1:-fitplan}"
VISIBILITY="public"
[[ "${2:-}" == "--private" ]] && VISIBILITY="private"

if ! command -v gh >/dev/null 2>&1; then
  echo "Нужен GitHub CLI: brew install gh && gh auth login" >&2
  exit 1
fi
gh auth status >/dev/null 2>&1 || { echo "Сначала выполните: gh auth login" >&2; exit 1; }
gh auth setup-git >/dev/null 2>&1 || true

OWNER="$(gh api user --jq .login)"
if gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Репозиторий $OWNER/$REPO уже существует — использую его."
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
else
  gh repo create "$REPO" --"$VISIBILITY" --source=. --remote=origin --description "FitPlan — PWA-планировщик тренировок для iPhone и iPad" >/dev/null
  echo "Создан репозиторий $OWNER/$REPO ($VISIBILITY)."
fi

git push -u origin main

echo "Ждём завершения GitHub Actions (первая сборка ~1–2 минуты)…"
sleep 5
RUN_ID="$(gh run list --workflow pages.yml --limit 1 --json databaseId --jq '.[0].databaseId' || true)"
if [[ -n "${RUN_ID:-}" ]]; then
  gh run watch "$RUN_ID" --exit-status || gh run watch "$RUN_ID" --exit-status || true
fi

URL="https://$OWNER.github.io/$REPO/"
echo
echo "Готово. Приложение: $URL"
echo "Репозиторий:       https://github.com/$OWNER/$REPO"
echo "Статус сборки:     https://github.com/$OWNER/$REPO/actions"
