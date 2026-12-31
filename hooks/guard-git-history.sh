#!/usr/bin/env bash
# PreToolUse(Bash) guard: stops destructive git history rewrites in shared repos.
# POSIX twin of guard-git-history.ps1.
#
# Denies:
#   git commit --amend                          always (add a follow-up commit)
#   git push -f | --force | --force-with-lease  unless command contains ALLOW-FORCE-PUSH
#   git push <remote> +<ref>                    unless command contains ALLOW-FORCE-PUSH
#   git push <remote> --delete main|master      always
#   git push <remote> :main | :master           always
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

if not cmd or not re.search(r"(?i)\bgit(\.exe)?\b", cmd):
    allow()

allow_force = "ALLOW-FORCE-PUSH" in cmd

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
        i += 2 if t in takes_val else 1
    if i >= len(toks):
        return None
    return toks[i].lower(), toks[i+1:]

for seg in split_segments(cmd):
    parsed = parse_git(seg)
    if not parsed:
        continue
    sub, args = parsed
    if sub == "commit":
        i = 0
        while i < len(args):
            a = args[i]
            if a == "--":
                break
            if a in ("-m", "-F", "-c", "-C", "--file", "--message", "--author", "--date"):
                i += 2; continue
            if a == "--amend":
                deny(
                    "BLOCKED: git commit --amend is a history rewrite and is banned in shared repos.\n\n"
                    "The commit you are about to amend may belong to another session or already be pushed.\n\n"
                    "Do this instead:\n"
                    "  git add <the file>\n"
                    "  git commit -m \"fix: <what>\""
                )
            i += 1
    elif sub == "push":
        deleting = ("--delete" in args) or ("-d" in args)
        trunk_arg = any(re.match(r"^(refs/heads/)?(main|master)$", a) for a in args)
        colon_trunk = any(re.match(r"^\+?:(refs/heads/)?(main|master)$", a) for a in args)
        if (deleting and trunk_arg) or colon_trunk:
            deny(
                "BLOCKED: this command deletes a trunk branch (main/master) on the remote. "
                "That is never part of an agent task; if it truly is needed, a human runs it."
            )
        force_flags = [a for a in args if re.match(r"^(-f|--force|--force-with-lease(=.*)?|--force-if-includes)$", a) or re.match(r"^\+[^:\s]", a)]
        if force_flags and not allow_force:
            deny(
                f"BLOCKED: force-push without an explicit request ({' '.join(force_flags)}).\n\n"
                "Rewriting a remote branch silently drops commits pushed by other sessions or teammates.\n\n"
                "If the user explicitly asked for this push, re-run with: # ALLOW-FORCE-PUSH\n"
                "(prefer --force-with-lease over --force)."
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
