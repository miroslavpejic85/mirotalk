#!/usr/bin/env bash

# Keep your settings up to date after updating MiroTalk P2P in place
# (git pull / docker compose pull), the CLI twin of MiroTalk Admin's "Sync env template".
#
#   .env       -> keys from the new .env.template that are missing are appended with their
#                 comments and default values. Existing keys and values are never changed.
#                 A backup is made first.
#   config.js  -> checked for syntax errors and compared with the new config.template.js.
#
# Run from the repository root with: ./scripts/sync-env.sh [--dry-run] [install_dir]
# or: npm run sync-env (npm run sync-env:dry to preview)
# install_dir defaults to this repository.

set -Eeuo pipefail

if [[ -t 1 ]] && command -v tput >/dev/null 2>&1 && [[ -n "${TERM:-}" ]]; then
    readonly RED="$(tput setaf 1)"
    readonly GREEN="$(tput setaf 2)"
    readonly YELLOW="$(tput setaf 3)"
    readonly RESET="$(tput sgr0)"
else
    readonly RED=''
    readonly GREEN=''
    readonly YELLOW=''
    readonly RESET=''
fi

ok() { printf '%b✔ %s%b\n' "$GREEN" "$*" "$RESET"; }
warn() { printf '%b⚠ %s%b\n' "$YELLOW" "$*" "$RESET"; }
die() {
    printf '%b✘ %s%b\n' "$RED" "$*" "$RESET" >&2
    exit 1
}

usage() {
    echo "Usage: $0 [--dry-run] [install_dir]"
    echo "  --dry-run   only show what would change"
    exit 1
}

DRY_RUN=''
DIR_ARG=''
for arg in "$@"; do
    case "$arg" in
        -h | --help) usage ;;
        -n | --dry-run) DRY_RUN=1 ;;
        -*) usage ;;
        *)
            [[ -z $DIR_ARG ]] || usage
            DIR_ARG="$arg"
            ;;
    esac
done

DIR="$(cd "${DIR_ARG:-$(dirname "${BASH_SOURCE[0]}")/..}" 2>/dev/null && pwd)" || die "Install not found: $DIR_ARG"
readonly ENV_FILE="$DIR/.env"
readonly ENV_TPL="$DIR/.env.template"
readonly CFG_FILE="$DIR/app/src/config.js"
readonly CFG_TPL="$DIR/app/src/config.template.js"
readonly STAMP="$(date +%Y%m%d-%H%M%S)"
FAILED=''

[[ -f $ENV_TPL ]] || die "Missing $ENV_TPL"

# ---------------- .env ----------------
if [[ ! -f $ENV_FILE ]]; then
    if [[ -n $DRY_RUN ]]; then
        warn ".env not found, it would be created from .env.template"
    else
        cp "$ENV_TPL" "$ENV_FILE"
        ok ".env not found, created from .env.template"
    fi
else
    # Template entries whose key is not in .env (also commented-out "# KEY=" counts as present),
    # each with the comment lines right above it.
    MISSING="$(awk '
    function key(l) {
        sub(/\r$/, "", l); sub(/^[ \t]*/, "", l); sub(/^export[ \t]+/, "", l)
        if (l !~ /^[A-Za-z_][A-Za-z0-9_]*[ \t]*=/) return ""
        sub(/[ \t]*=.*/, "", l); return l
    }
    NR == FNR { l = $0; sub(/^[ \t]*#[ \t]*/, "", l); k = key(l); if (k != "") have[k] = 1; next }
    {
        line = $0; sub(/[ \t\r]+$/, "", line)
        k = key(line)
        if (k != "") {
            if (!(k in have) && !(k in added)) {
                added[k] = 1
                if (out != "") out = out "\n\n"
                out = out comments line
            }
            comments = ""
        } else if (line ~ /^[ \t]*#/) comments = comments line "\n"
        else comments = ""
    }
    END { if (out != "") print out }' "$ENV_FILE" "$ENV_TPL")"

    if [[ -z $MISSING ]]; then
        ok ".env is already up to date with .env.template"
    else
        KEYS="$(printf '%s\n' "$MISSING" | awk '!/^[ \t]*#/ && /=/ { sub(/^[ \t]*(export[ \t]+)?/, ""); sub(/[ \t]*=.*/, ""); print "    " $0 }')"
        COUNT="$(printf '%s\n' "$KEYS" | wc -l | tr -d ' ')"
        if [[ -n $DRY_RUN ]]; then
            warn ".env: $COUNT new option(s) in .env.template would be added with their defaults:"
            echo "$KEYS"
        else
            cp "$ENV_FILE" "$ENV_FILE.bak-$STAMP"
            NEEDS_NL=''
            [[ -s $ENV_FILE && -n $(tail -c 1 "$ENV_FILE") ]] && NEEDS_NL=1
            {
                [[ -n $NEEDS_NL ]] && echo
                echo
                echo "# --- Added from .env.template on $(date +%Y-%m-%d) (review: defaults only) ---"
                echo
                printf '%s\n' "$MISSING"
            } >>"$ENV_FILE"
            ok ".env: $COUNT new option(s) added with their defaults (your values are unchanged):"
            echo "$KEYS"
            echo "    backup: $ENV_FILE.bak-$STAMP"
        fi
    fi
fi

# ---------------- config.js ----------------
if [[ -f $CFG_FILE && -f $CFG_TPL ]]; then
    if grep -qE '^(<<<<<<<|>>>>>>>)' "$CFG_FILE"; then
        FAILED=1
        warn "app/src/config.js contains merge conflict markers (<<<<<<< / >>>>>>>), MiroTalk will NOT start."
    elif command -v node >/dev/null 2>&1 && ! node --check "$CFG_FILE"; then
        FAILED=1
        warn "app/src/config.js has a syntax error (see above), MiroTalk will NOT start."
    fi

    if cmp -s "$CFG_FILE" "$CFG_TPL"; then
        ok "app/src/config.js matches config.template.js"
    else
        warn "app/src/config.js differs from the new config.template.js (custom edits or an older version)."
        echo "    Most settings can live in .env instead. To see the differences:"
        echo "      diff $CFG_TPL $CFG_FILE"
        echo "    To start from the new defaults (move any custom edits to .env first):"
        echo "      cp $CFG_FILE $CFG_FILE.bak-$STAMP && cp $CFG_TPL $CFG_FILE"
        echo "    Docker: or keep the config.js volume in docker-compose.yml commented out; the image ships the latest one."
    fi
fi

[[ -z $FAILED ]] || exit 1
