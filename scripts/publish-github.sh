#!/usr/bin/env bash
# Публикация на GitHub Pages одним шагом:
#   1) создаёт репозиторий на GitHub (если ещё нет) и запушивает main;
#   2) включает Pages (build_type: workflow) и ждёт завершения сборки;
#   3) печатает адрес приложения.
#
# Авторизация — один из вариантов:
#   A) GitHub CLI: `brew install gh && gh auth login` (вход через браузер)
#   B) Токен в файле ~/.config/fitplan/github_token (chmod 600), fine-grained PAT с правами:
#      Contents: Read and write, Workflows: Read and write, Pages: Read and write, Actions: Read
#      (репозиторий будет создан, поэтому доступ — ко всем репозиториям)
#
# Использование:  bash scripts/publish-github.sh [имя-репозитория] [--private]
# По умолчанию репозиторий публичный (Pages для приватных требует GitHub Pro).
set -euo pipefail

cd "$(dirname "$0")/.."
REPO="${1:-fitplan}"
VISIBILITY="public"
[[ "${2:-}" == "--private" ]] && VISIBILITY="private"
TOKEN_FILE="$HOME/.config/fitplan/github_token"
API="https://api.github.com"

json() { python3 -c "import json,sys; d=json.load(sys.stdin); print($1)"; }

# ── Авторизация: gh или токен из файла ──
MODE=""
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  MODE="gh"
  gh auth setup-git >/dev/null 2>&1 || true
  OWNER="$(gh api user --jq .login)"
elif [[ -s "$TOKEN_FILE" ]]; then
  MODE="token"
  TOKEN="$(tr -d '[:space:]' < "$TOKEN_FILE")"
  OWNER="$(curl -fsSL -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" "$API/user" | json 'd["login"]')"
else
  echo "Нет авторизации. Либо установите gh и выполните `gh auth login`," >&2
  echo "либо сохраните токен в $TOKEN_FILE (см. комментарии в начале скрипта)." >&2
  exit 1
fi
echo "Режим авторизации: $MODE, пользователь: $OWNER"

# ── Создание репозитория ──
if [[ "$MODE" == "gh" ]]; then
  if gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
    echo "Репозиторий $OWNER/$REPO уже существует — использую его."
    git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
  else
    gh repo create "$REPO" --"$VISIBILITY" --source=. --remote=origin --description "FitPlan — PWA-планировщик тренировок для iPhone и iPad" >/dev/null
    echo "Создан репозиторий $OWNER/$REPO ($VISIBILITY)."
  fi
else
  CODE="$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $TOKEN" "$API/repos/$OWNER/$REPO")"
  if [[ "$CODE" == "200" ]]; then
    echo "Репозиторий $OWNER/$REPO уже существует — использую его."
  else
    curl -fsSL -X POST -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
      "$API/user/repos" -d "{\"name\":\"$REPO\",\"private\":$([[ "$VISIBILITY" == "private" ]] && echo true || echo false),\"description\":\"FitPlan — PWA-планировщик тренировок для iPhone и iPad\"}" >/dev/null
    echo "Создан репозиторий $OWNER/$REPO ($VISIBILITY)."
  fi
fi
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
git remote set-url origin "https://github.com/$OWNER/$REPO.git"

# ── Push (токен не попадает в аргументы процессов: credential helper читает файл) ──
if [[ "$MODE" == "gh" ]]; then
  git push -u origin main
else
  git -c "credential.helper=!f() { echo username=x-access-token; echo \"password=\$(tr -d '[:space:]' < $TOKEN_FILE)\"; }; f" push -u origin main
fi

# ── Включение Pages (workflow) ──
if [[ "$MODE" == "gh" ]]; then
  gh api -X POST "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 || true
else
  curl -s -o /dev/null -X POST -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
    "$API/repos/$OWNER/$REPO/pages" -d '{"build_type":"workflow"}' || true
fi

# ── Ожидание сборки ──
echo "Ждём завершения GitHub Actions (первая сборка ~1–2 минуты)…"
sleep 8
for i in $(seq 1 40); do
  if [[ "$MODE" == "gh" ]]; then
    STATE="$(gh run list --workflow pages.yml --limit 1 --json status,conclusion --jq '.[0] | "\(.status) \(.conclusion)"' 2>/dev/null || echo "")"
  else
    STATE="$(curl -fsSL -H "Authorization: Bearer $TOKEN" "$API/repos/$OWNER/$REPO/actions/workflows/pages.yml/runs?per_page=1" 2>/dev/null | json 'r=d["workflow_runs"]; (r[0]["status"]+" "+str(r[0]["conclusion"])) if r else "none"')"
  fi
  echo "  [$i] $STATE"
  case "$STATE" in
    "completed success") break ;;
    "completed failure"|"completed cancelled") echo "Сборка не удалась — проверьте лог: https://github.com/$OWNER/$REPO/actions"; exit 1 ;;
  esac
  sleep 10
done

URL="https://$OWNER.github.io/$REPO/"
echo
echo "Готово. Приложение: $URL"
echo "Репозиторий:       https://github.com/$OWNER/$REPO"
echo "Статус сборки:     https://github.com/$OWNER/$REPO/actions"
echo "Первая публикация Pages может стать доступна через 1–3 минуты после сборки."
