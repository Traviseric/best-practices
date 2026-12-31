#!/usr/bin/env bash
# PreToolUse(Bash) guard: stops pathless staging (`git add -A`, `git add .`,
# `git commit -a`) in shared repositories. POSIX twin of guard-git-add-all.ps1.
#
# Why: in any repo where another session or background task may leave uncommitted
# files beside yours, a pathless add sweeps unrelated work or conflict markers into
# your commit under your message. Stage explicit paths instead.
#
# Denies (unless command contains the receipt token ALLOW-ADD-ALL):
#   git add -A | --all | -u | --update   with no pathspec
#   git add . | ./ | :/ | :/. | *        (whole tree by another name)
#   git commit -a | -am | --all          (implicit add of all tracked changes)
#
# Allows:
#   git add <path> <path>
#   git add -A -- <dir>                  (scoped to an explicit directory)
#
# FAILS OPEN on any error. Requires: bash and python3 (or node).

allow() { printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow"}}'; exit 0; }
trap 'allow' ERR

raw=$(cat) || allow
[ -z "$raw" ] && allow

PYCHECK='
import json, re, shlex, sys

def allow():
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "allow"}}))
    sys.exit(0)

def deny(reason):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": reason}}))
    sys.exit(0)

try:
    payload = json.loads(sys.stdin.read())
    cmd = (payload.get("tool_input") or {}).get("command") or ""
except Exception:
    allow()

if not cmd or "ALLOW-ADD-ALL" in cmd or not re.search(r"(?i)\bgit(\.exe)?\b", cmd):
    allow()

def split_segments(s):
    segs, buf, quote, esc = [], [], None, False
    i = 0
    while i < len(s):
        ch = s[i]
        if esc:
            buf.append(ch); esc = False; i += 1; continue
        if ch == "\\" and quote != "\x27":
            buf.append(ch); esc = True; i += 1; continue
        if quote:
            buf.append(ch)
            if ch == quote: quote = None
            i += 1; continue
        if ch in ("\x27", "\""):
            quote = ch; buf.append(ch); i += 1; continue
        if s[i:i+2] in ("&&", "||"):
            segs.append("".join(buf).strip()); buf = []; i += 2; continue
        if ch in (";", "\n", "|"):
            segs.append("".join(buf).strip()); buf = []; i += 1; continue
        buf.append(ch); i += 1
    if buf: segs.append("".join(buf).strip())
    return [x for x in segs if x]

def parse_git(seg):
    try:
        toks = shlex.split(seg, posix=True)
    except Exception:
        return None
    idx = 0
    while idx < len(toks) and re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", toks[idx]):
        idx += 1
    if idx >= len(toks) or not re.match(r"(?i)^git(\.exe)?$", toks[idx]):
        return None
    i = idx + 1
    takes_val = {"-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env"}
    while i < len(toks) and toks[i].startswith("-"):
        t = toks[i]
        if t in takes_val:
            i += 2
        else:
            i += 1
    if i >= len(toks):
        return None
    return toks[i].lower(), toks[i+1:]

for seg in split_segments(cmd):
    parsed = parse_git(seg)
    if not parsed:
        continue
    sub, args = parsed
    if sub == "add":
        flags, paths, after_dd = [], [], False
        for a in args:
            if a == "--" and not after_dd:
                after_dd = True; continue
            if not after_dd and a.startswith("-"):
                flags.append(a)
            else:
                paths.append(a)
        sweeping = any(f in ("-A", "--all", "-u", "--update", "--no-ignore-removal") for f in flags)
        whole_tree = any(p in (".", "./", ":/", ":/.","*") for p in paths)
        if (sweeping and not paths) or whole_tree:
            deny(
                "BLOCKED: pathless staging in a shared checkout.\n\n"
                f"  {seg}\n\n"
                "Other sessions or background tasks may hold uncommitted work beside yours. "
                "A pathless add sweeps all of it into your commit under your message.\n\n"
                "Do this instead:\n"
                "  git status --short\n"
                "  git add <path> <path>\n"
                "  git add -A -- <dir>   # scoped to a directory you own\n\n"
                "If the user explicitly asked for a whole-tree commit, re-run with: # ALLOW-ADD-ALL"
            )
    elif sub == "commit":
        i = 0
        implicit = []
        while i < len(args):
            a = args[i]
            if a == "--":
                break
            if a in ("-m", "-F", "-c", "-C", "--file", "--message", "--author", "--date"):
                i += 2; continue
            if a == "--all" or re.match(r"^-[a-zA-Z]*a[a-zA-Z]*$", a):
                implicit.append(a)
            i += 1
        if implicit:
            deny(
                f"BLOCKED: git commit {\" \".join(implicit)} implicitly stages every tracked change, "
                "which is the same sweep as git add -A.\n\n"
                "Do this instead:\n"
                "  git add <path> <path>\n"
                "  git commit -m \"<message>\"\n\n"
                "If the user explicitly asked for it, re-run with: # ALLOW-ADD-ALL"
            )

allow()
'

if command -v python3 >/dev/null 2>&1; then
  printf '%s' "$raw" | python3 -c "$PYCHECK" 2>/dev/null || allow
elif command -v python >/dev/null 2>&1; then
  printf '%s' "$raw" | python -c "$PYCHECK" 2>/dev/null || allow
else
  allow
fi
