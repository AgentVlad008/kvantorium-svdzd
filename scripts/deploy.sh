#!/bin/sh
# Запасной способ публикации, если CI на SourceCraft не работает.
# Собирает сайт на этом компьютере и отправляет папку dist в ветку release.
# Запуск: npm run deploy (из папки site). Пароль/токен спросит сам git — в файлы его не пишем.
set -e

cd "$(dirname "$0")/.."
remote_url=$(git remote get-url origin)

npm run build

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R dist "$tmp/dist"

cd "$tmp"
git init -q -b release
git add dist
git commit -q -m "Публикация сайта (npm run deploy)"
git push -f "$remote_url" release

echo "Готово: сайт обновится на SourceCraft через несколько минут."
