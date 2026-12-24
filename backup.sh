#!/bin/bash
# 一键备份并发布：提交当前改动并推送到 GitHub，Pages 自动更新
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

# 令牌只从本仓库的凭据文件读取，不写进提交内容，也不打印出来
CRED=".git/git-credentials"
if [ -f "$CRED" ]; then
  TOKEN=$(sed 's|.*:\(ghp_[^@]*\)@.*|\1|' "$CRED")
  git push "https://soarwithai:${TOKEN}@github.com/soarwithai/liuyao-najia.git" HEAD:main
else
  git push origin HEAD:main
fi

echo "已备份：$MSG"
