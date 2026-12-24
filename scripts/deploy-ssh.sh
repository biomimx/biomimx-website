#!/usr/bin/env bash
# Copies a built site to a folder of a web space over SSH. Used by .github/workflows/deploy-aruba.yml.
#
# What it never does:
#   - write to a folder that does not contain the marker file (see MARKER), which only the owner creates by hand;
#   - delete or overwrite a file it did not upload itself: it keeps a list of its own files on the server and
#     removes only files on that list that are no longer part of the site. WordPress and anything else stay untouched;
#   - upload, overwrite or delete the configuration of the forms (biomimx-private/form-config.php) or what the
#     form handler writes (biomimx-private/data/);
#   - write to a folder that holds a WordPress installation (wp-config.php).
#
# Settings, all from the environment:
#   DEPLOY_HOST, DEPLOY_USER       the SSH server and the user
#   DEPLOY_PORT                    default 22
#   DEPLOY_KEY_FILE                file with the private key
#   DEPLOY_KNOWN_HOSTS_FILE        file with the server's public key; an unknown or changed key stops everything
#   DEPLOY_PATH                    absolute path of the folder on the server
#   DEPLOY_SOURCE                  the built site, default "dist"
#   DEPLOY_DRY_RUN                 "false" to really copy; anything else only lists what would change
#   DEPLOY_TRANSFER                "auto" (default): rsync when the server has it, otherwise SFTP; or "rsync" / "sftp"
#   DEPLOY_FULL                    "true" uploads every file again, not only the changed ones
set -euo pipefail

MARKER='biomimx-deploy-target.txt'
MANIFEST='biomimx-private/deploy-manifest.txt'
# Never uploaded, never deleted.
PROTECTED_PATTERN='^biomimx-private/(form-config\.php$|data(/|$))'
# File names the SFTP commands can carry without quoting surprises, and that cannot leave the folder.
SAFE_PATH='^[A-Za-z0-9._@+=,-]+(/[A-Za-z0-9._@+=,-]+)*$'
safe_path() { [[ "$1" =~ $SAFE_PATH && ! "/$1/" =~ /\.\.?/ ]]; }

fail() {
  echo "::error::$*" >&2
  exit 1
}
note() { echo "$*"; }

: "${DEPLOY_HOST:?DEPLOY_HOST is not set}"
: "${DEPLOY_USER:?DEPLOY_USER is not set}"
: "${DEPLOY_KEY_FILE:?DEPLOY_KEY_FILE is not set}"
: "${DEPLOY_KNOWN_HOSTS_FILE:?DEPLOY_KNOWN_HOSTS_FILE is not set}"
: "${DEPLOY_PATH:?DEPLOY_PATH is not set}"
port="${DEPLOY_PORT:-22}"
source_dir="${DEPLOY_SOURCE:-dist}"
transfer="${DEPLOY_TRANSFER:-auto}"
dry_run=true
[ "${DEPLOY_DRY_RUN:-true}" = "false" ] && dry_run=false
target="${DEPLOY_PATH%/}"

# ---------------------------------------------------------------- checks before any connection

[[ "$DEPLOY_HOST" =~ ^[A-Za-z0-9.-]+$ ]] || fail "The host name has characters that are not expected."
[[ "$DEPLOY_USER" =~ ^[A-Za-z0-9._@-]+$ ]] || fail "The user name has characters that are not expected."
[[ "$port" =~ ^[0-9]+$ ]] || fail "The port must be a number."
[[ "$target" =~ ^/[A-Za-z0-9._/-]+$ ]] || fail "The target path must be absolute and made of letters, digits, dots, dashes and slashes."
[[ "/$target/" != */../* && "/$target/" != */./* ]] || fail "The target path must not contain '..' or '.'."
[[ "$transfer" =~ ^(auto|rsync|sftp)$ ]] || fail "DEPLOY_TRANSFER must be auto, rsync or sftp."
[[ "$DEPLOY_KEY_FILE" =~ ^[A-Za-z0-9._/-]+$ && "$DEPLOY_KNOWN_HOSTS_FILE" =~ ^[A-Za-z0-9._/-]+$ ]] || fail "The paths of the key files must not contain spaces or special characters."
[[ "$source_dir" =~ ^[A-Za-z0-9._/-]+$ ]] || fail "The path of the built site must not contain spaces or special characters."
[ -s "$DEPLOY_KEY_FILE" ] || fail "The private key file is missing or empty."
[ -s "$DEPLOY_KNOWN_HOSTS_FILE" ] || fail "The file with the server's public key is missing or empty."
[ -f "$source_dir/index.html" ] || fail "No built site in '$source_dir'."
[ -f "$source_dir/.htaccess" ] || fail "The site in '$source_dir' was not built for this hosting (no .htaccess)."
[ -f "$source_dir/biomimx-private/.htaccess" ] || fail "The built site has no closed folder for the forms (biomimx-private/.htaccess)."
[ ! -e "$source_dir/biomimx-private/form-config.php" ] || fail "The built site contains form-config.php. It must never be published from here."
[ ! -e "$source_dir/biomimx-private/data" ] || fail "The built site contains biomimx-private/data. It must never be published from here."
[ ! -e "$source_dir/$MARKER" ] || fail "The built site contains $MARKER. Only the owner creates that file, on the server."

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

ssh_options=(
  -p "$port" -i "$DEPLOY_KEY_FILE"
  -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes
  -o "UserKnownHostsFile=$DEPLOY_KNOWN_HOSTS_FILE" -o GlobalKnownHostsFile=/dev/null
  -o ConnectTimeout=20 -o ServerAliveInterval=30
)
sftp_options=(-P "$port" "${ssh_options[@]:2}")
remote="$DEPLOY_USER@$DEPLOY_HOST"

# Runs a file of SFTP commands. A command that starts with "-" may fail without stopping the rest.
sftp_batch() { sftp -o LogLevel=ERROR "${sftp_options[@]}" -b "$1" "$remote" >"$work/sftp.log" 2>&1; }

# ---------------------------------------------------------------- what the site contains now

(cd "$source_dir" && find . -type f -printf '%P\n' | LC_ALL=C sort) >"$work/files"
while IFS= read -r path; do
  safe_path "$path" || fail "File name not supported for publication: $path"
done <"$work/files"
(cd "$source_dir" && xargs -d '\n' sha256sum <"$work/files") >"$work/manifest.new"

# ---------------------------------------------------------------- the marker and the list of the previous publication

echo 'pwd' >"$work/batch"
if ! sftp_batch "$work/batch"; then
  if grep -qiE 'host key verification failed|REMOTE HOST IDENTIFICATION HAS CHANGED|No .* host key is known' "$work/sftp.log"; then
    fail "The server did not show the expected public key. Nothing was read or written. Check the key before trying again."
  fi
  tail -n 5 "$work/sftp.log" >&2
  fail "The connection to the server failed. Nothing was read or written."
fi

printf 'get "%s/%s" "%s/marker"\n' "$target" "$MARKER" "$work" >"$work/batch"
sftp_batch "$work/batch" ||
  fail "The folder $target does not exist or does not contain the file $MARKER. Nothing was written. The owner creates that file by hand to allow publication into a folder."

# Listing a file that is not there fails: that is the expected answer.
printf 'ls "%s/wp-config.php"\n' "$target" >"$work/batch"
if sftp_batch "$work/batch"; then
  fail "The folder $target holds a WordPress installation (wp-config.php). Nothing was written. This script does not publish over WordPress."
fi

printf -- '-get "%s/%s" "%s/manifest.old"\n' "$target" "$MANIFEST" "$work" >"$work/batch"
sftp_batch "$work/batch" || true
first_time=false
if [ ! -f "$work/manifest.old" ]; then
  first_time=true
  : >"$work/manifest.old"
fi

# The old list comes from the server: every line is checked before it can lead to a deletion.
while IFS= read -r line; do
  [[ "$line" =~ ^[0-9a-f]{64}\ \ (.+)$ ]] || fail "The list of the previous publication on the server is damaged. Nothing was written."
  safe_path "${BASH_REMATCH[1]}" || fail "The list of the previous publication on the server has an unexpected path. Nothing was written."
done <"$work/manifest.old"

# ---------------------------------------------------------------- what to upload and what to remove

if [ "${DEPLOY_FULL:-false}" = "true" ]; then
  cp "$work/files" "$work/upload"
else
  # Lines (hash and path) that are new or different.
  LC_ALL=C comm -23 <(LC_ALL=C sort "$work/manifest.new") <(LC_ALL=C sort "$work/manifest.old") | cut -c67- | LC_ALL=C sort >"$work/upload"
fi
LC_ALL=C comm -13 "$work/files" <(cut -c67- "$work/manifest.old" | LC_ALL=C sort) | { grep -vE "$PROTECTED_PATTERN" || true; } >"$work/remove"
if grep -qE "$PROTECTED_PATTERN" "$work/upload"; then fail "A protected file is in the upload list."; fi

uploads=$(wc -l <"$work/upload")
removals=$(wc -l <"$work/remove")
total=$(wc -l <"$work/files")

summary() {
  {
    echo "### $1"
    echo
    echo "- Folder on the server: \`$target\`"
    echo "- Files in the site: $total"
    echo "- Files to upload (new or changed): $uploads"
    echo "- Files to remove (published before, no longer in the site): $removals"
    $first_time && echo "- No list of a previous publication was found: every file is uploaded."
    echo
  } | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

if $dry_run; then
  summary "Dry run: nothing was written"
  note "--- would upload (first 40 of $uploads)"
  head -n 40 "$work/upload"
  note "--- would remove (first 40 of $removals)"
  head -n 40 "$work/remove"
  exit 0
fi

# ---------------------------------------------------------------- upload

if [ "$transfer" = "auto" ]; then
  if ssh "${ssh_options[@]}" "$remote" 'rsync --version' >/dev/null 2>&1; then transfer=rsync; else transfer=sftp; fi
fi
note "Transfer: $transfer"

if [ "$uploads" -gt 0 ]; then
  if [ "$transfer" = "rsync" ]; then
    rsync --files-from="$work/upload" --compress --perms --chmod=D755,F644 \
      -e "ssh ${ssh_options[*]}" "$source_dir/" "$remote:$target/"
  else
    {
      # Folders first, parents before children; a folder that already exists is not an error.
      sed -n 's|/[^/]*$||p' "$work/upload" | awk -F/ '{ p = ""; for (i = 1; i <= NF; i++) { p = p (i > 1 ? "/" : "") $i; print p } }' |
        LC_ALL=C sort -u | while IFS= read -r dir; do printf -- '-mkdir "%s/%s"\n' "$target" "$dir"; done
      while IFS= read -r path; do printf 'put "%s/%s" "%s/%s"\n' "$source_dir" "$path" "$target" "$path"; done <"$work/upload"
    } >"$work/batch"
    sftp_batch "$work/batch" || { tail -n 20 "$work/sftp.log" >&2; fail "The upload stopped before the end. Run the publication again."; }
  fi
fi

# ---------------------------------------------------------------- removal of files this script published before

if [ "$removals" -gt 0 ]; then
  {
    while IFS= read -r path; do printf -- '-rm "%s/%s"\n' "$target" "$path"; done <"$work/remove"
    # Folders left empty, deepest first. A folder that still holds something is left alone.
    sed -n 's|/[^/]*$||p' "$work/remove" | awk -F/ '{ p = ""; for (i = 1; i <= NF; i++) { p = p (i > 1 ? "/" : "") $i; print p } }' |
      LC_ALL=C sort -ur | { grep -vxF 'biomimx-private' || true; } |
      while IFS= read -r dir; do printf -- '-rmdir "%s/%s"\n' "$target" "$dir"; done
  } >"$work/batch"
  sftp_batch "$work/batch" || { tail -n 20 "$work/sftp.log" >&2; fail "The removal of old files stopped before the end. Run the publication again."; }
fi

# ---------------------------------------------------------------- the new list, last: an interrupted run is repeated in full next time

cp "$work/manifest.new" "$work/manifest.upload"
printf 'put "%s/manifest.upload" "%s/%s"\n' "$work" "$target" "$MANIFEST" >"$work/batch"
sftp_batch "$work/batch" || { tail -n 20 "$work/sftp.log" >&2; fail "The list of published files could not be saved. Run the publication again."; }

summary "Published"
