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
git push origin main
echo "已备份：$MSG"
