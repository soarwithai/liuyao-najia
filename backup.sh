#!/bin/bash
# 一键备份并发布：本地提交，再推到 GitHub（直连不通时走 API 发布），Pages 自动更新
set -e
cd "$(dirname "$0")"

MSG="$1"
if [ -z "$MSG" ]; then
  MSG="update $(date '+%Y-%m-%d %H:%M')"
fi

if [ -z "$(git status --porcelain)" ]; then
  echo "没有新的改动。"
  exit 0
fi

git add -A
git commit -m "$MSG"

CRED=".git/git-credentials"
if [ -f "$CRED" ]; then
  TOKEN=$(sed 's|.*:\(ghp_[^@]*\)@.*|\1|' "$CRED")
  if git push "https://soarwithai:${TOKEN}@github.com/soarwithai/liuyao-najia.git" HEAD:main 2>/dev/null; then
    echo "已备份：$MSG"
    exit 0
  fi
  echo "直连 github.com 不通，改用 API 发布……"
  python3 publish.py "$MSG"
  echo "已备份：$MSG"
else
  git push origin HEAD:main
  echo "已备份：$MSG"
fi
