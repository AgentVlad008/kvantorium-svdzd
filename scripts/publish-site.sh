#!/bin/sh
set -eu
commit_site() {
  git -c user.name='CI SourceCraft' -c user.email='ci@users.noreply.invalid' commit -m "$1"
}
if [ "${1:-}" = vk ]; then
  git add -- src/content/news
  if git diff --cached --quiet; then
    echo 'Новых публикаций нет'
    exit 0
  fi
  commit_site 'Добавить новые публикации Кванториума из ВК'
  # Не затираем параллельные изменения в main.
  git push origin HEAD:main
fi
# Обновляем сайт и в случае, если push от CI не вызывает повторную сборку.
if [ "$(git ls-remote origin refs/heads/main | cut -f1)" != "$(git rev-parse HEAD)" ]; then
  echo 'В main уже есть более свежая версия'
  exit 0
fi
source=$(git rev-parse HEAD)
git checkout -b release
git add -f dist
commit_site 'Публикация сайта'
git push origin release -f
echo "$source" > .git/kv-published
