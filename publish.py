#!/usr/bin/env python3
# 通过 GitHub API 发布：本机直连 github.com 不通时，用 api.github.com 提交全部改动
import base64, json, os, subprocess, sys, urllib.request

REPO = "soarwithai/liuyao-najia"
ROOT = os.path.dirname(os.path.abspath(__file__))
TOKEN = None
with open(os.path.join(ROOT, ".git/git-credentials"), encoding="utf-8") as f:
    raw = f.read().strip()
    import re
    TOKEN = re.search(r"(ghp_[A-Za-z0-9_]+)", raw).group(1)


def api(path, method="GET", body=None):
    url = "https://api.github.com" + path
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + TOKEN)
    req.add_header("Accept", "application/vnd.github+json")
    if data:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())


msg = sys.argv[1] if len(sys.argv) > 1 else "update"

ref = api("/repos/%s/git/ref/heads/main" % REPO)
head = ref["object"]["sha"]
commit = api("/repos/%s/git/commits/%s" % (REPO, head))
base_tree = commit["tree"]["sha"]

files = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True).stdout.split()
skip = (".git/",)
tree = []
for p in files:
    if p.startswith(skip):
        continue
    full = os.path.join(ROOT, p)
    if not os.path.isfile(full):
        # 文件被删除：从树里去掉（base_tree 上置空 sha 不行，这里用 null sha 表示删除）
        tree.append({"path": p, "mode": "100644", "type": "blob", "sha": None})
        continue
    with open(full, "rb") as f:
        content = f.read()
    blob = api("/repos/%s/git/blobs" % REPO, "POST",
               {"content": base64.b64encode(content).decode(), "encoding": "base64"})
    tree.append({"path": p, "mode": "100644", "type": "blob", "sha": blob["sha"]})

new_tree = api("/repos/%s/git/trees" % REPO, "POST", {"base_tree": base_tree, "tree": tree})
if new_tree["sha"] == base_tree:
    print("远端已是最新，没有改动。")
    sys.exit(0)

new_commit = api("/repos/%s/git/commits" % REPO, "POST",
                 {"message": msg, "tree": new_tree["sha"], "parents": [head]})
api("/repos/%s/git/refs/heads/main" % REPO, "PATCH", {"sha": new_commit["sha"], "force": False})
print("已发布：%s (%s)" % (msg, new_commit["sha"][:7]))
