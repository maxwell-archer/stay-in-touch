#!/bin/sh
# Everything that must pass before the page is updated. Uses no personal data except the final build.
set -e
cd "$(dirname "$0")/.."
python3 -m py_compile build.py rules.py scripts/*.py collect/*.py
for f in web/*.js; do node --check "$f"; done
node --test tests/*.test.js
python3 -m unittest -q tests/test_python.py
python3 build.py
python3 - <<'P'
import re, subprocess, tempfile
page = open("dist/stay-in-touch.html").read()
left = re.findall(r"__[A-Z]+__", page)
assert not left, f"unfilled placeholders: {left}"
js = max(re.findall(r"<script>(.*?)</script>", page, re.S), key=len)
with tempfile.NamedTemporaryFile("w", suffix=".js") as t:
    t.write(js); t.flush(); subprocess.run(["node", "--check", t.name], check=True)
print("page ok")
P
