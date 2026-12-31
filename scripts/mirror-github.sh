#!/bin/sh
# Only run after publish-site.sh has successfully pushed release.
set -eu
[ -f .git/kv-published ] || exit 0
source=$(cat .git/kv-published)
latest() { git ls-remote origin refs/heads/main | cut -f1; }
[ "$(latest)" = "$source" ] || exit 0
umask 077
dir=$(mktemp -d)
trap 'rm -f "$dir/key" "$dir/hosts" "$dir/index" "$dir/index.lock"; rmdir "$dir"' EXIT
printf '%s' "${KV_GITHUB_DEPLOY_KEY:?}" | base64 -d > "$dir/key"
unset KV_GITHUB_DEPLOY_KEY
# GitHub's published Ed25519 host key, pinned for SSH over port 443.
echo '[ssh.github.com]:443 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' > "$dir/hosts"
export GIT_SSH_COMMAND="ssh -F /dev/null -i $dir/key -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$dir/hosts"
repo=ssh://git@ssh.github.com:443/AgentVlad008/kvantorium-svdzd.git
tree_of() { git ls-tree "$1" | awk '$4 != ".github"' | git mktree; }
tree=$(tree_of "$source")
git cat-file -e "$tree:src/pages/index.astro"
git cat-file -e "$tree:package.json"
git fetch --no-tags --depth=1 "$repo" refs/heads/main
parent=$(git rev-parse FETCH_HEAD)
current=$(tree_of "$parent")
[ "$tree" != "$current" ] || exit 0
if [ "$current" != "$(git show "$parent":.github/sourcecraft-tree)" ]; then
  echo 'GitHub contains independent edits. Sync stopped.' >&2
  exit 1
fi
export GIT_INDEX_FILE="$dir/index"
git read-tree "$tree"
git read-tree --prefix=.github/ "$parent":.github
marker=$(echo "$tree" | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$marker,.github/sourcecraft-tree"
commit=$(git -c user.name='SourceCraft CI' -c user.email='ci@users.noreply.invalid' commit-tree "$(git write-tree)" -p "$parent" -m "Обновить сайт из SourceCraft $(echo "$source"|cut -c1-12)")
[ "$(latest)" = "$source" ] || exit 0
git push "$repo" "$commit:refs/heads/main"
