#!/usr/bin/env bash
# Tests scripts/deploy-ssh.sh against two SSH servers started on this machine: one with a shell and rsync,
# one that offers SFTP only. Nothing leaves this machine.
#
#   npm run test:deploy        needs sshd, sftp, rsync and ssh-keygen
set -uo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
sshd_bin="$(command -v sshd || echo /usr/sbin/sshd)"
for tool in "$sshd_bin" sftp rsync ssh-keygen; do
  command -v "$tool" >/dev/null || { echo "Missing tool: $tool"; exit 1; }
done

work="$(mktemp -d)"
pids=()
cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null; done
  rm -rf "$work"
}
trap cleanup EXIT

SHELL_PORT=8922
SFTP_PORT=8923
user="$(id -un)"

# ---------------------------------------------------------------- two local SSH servers

ssh-keygen -q -t ed25519 -N '' -f "$work/host_key"
ssh-keygen -q -t ed25519 -N '' -f "$work/other_host_key"
ssh-keygen -q -t ed25519 -N '' -f "$work/deploy_key"
cp "$work/deploy_key.pub" "$work/authorized_keys"
chmod 600 "$work/authorized_keys"

start_sshd() { # port, extra configuration line
  cat >"$work/sshd_$1.conf" <<EOF
Port $1
ListenAddress 127.0.0.1
HostKey $work/host_key
PidFile $work/sshd_$1.pid
AuthorizedKeysFile $work/authorized_keys
PasswordAuthentication no
KbdInteractiveAuthentication no
UsePAM no
StrictModes no
Subsystem sftp internal-sftp
$2
EOF
  "$sshd_bin" -D -e -f "$work/sshd_$1.conf" 2>"$work/sshd_$1.log" &
  pids+=("$!")
}
start_sshd "$SHELL_PORT" ""
start_sshd "$SFTP_PORT" "ForceCommand internal-sftp"

printf '[127.0.0.1]:%s %s\n[127.0.0.1]:%s %s\n' "$SHELL_PORT" "$(cut -d' ' -f1,2 "$work/host_key.pub")" "$SFTP_PORT" "$(cut -d' ' -f1,2 "$work/host_key.pub")" >"$work/known_hosts"
printf '[127.0.0.1]:%s %s\n' "$SFTP_PORT" "$(cut -d' ' -f1,2 "$work/other_host_key.pub")" >"$work/known_hosts_wrong"

for _ in $(seq 1 50); do
  if ssh-keyscan -p "$SHELL_PORT" 127.0.0.1 >/dev/null 2>&1 && ssh-keyscan -p "$SFTP_PORT" 127.0.0.1 >/dev/null 2>&1; then break; fi
  sleep 0.1
done

# ---------------------------------------------------------------- a small built site and a web space

site="$work/site"
space="$work/space"   # stands for the web space: a WordPress at its root, the new site in a subfolder
target="$space/nuovo-sito"

make_site() {
  rm -rf "$site"
  mkdir -p "$site/contact" "$site/news/old-item" "$site/_astro" "$site/api" "$site/biomimx-private"
  echo '<h1>Home</h1>' >"$site/index.html"
  echo 'Options -Indexes' >"$site/.htaccess"
  echo '<h1>Contact</h1>' >"$site/contact/index.html"
  echo '<h1>Old item</h1>' >"$site/news/old-item/index.html"
  echo 'body{}' >"$site/_astro/Base.abc123.css"
  echo '<?php // handler' >"$site/api/form.php"
  echo 'Require all denied' >"$site/biomimx-private/.htaccess"
  echo '{}' >"$site/biomimx-private/forms.json"
  echo '<?php // template' >"$site/biomimx-private/form-config.example.php"
}

make_space() {
  rm -rf "$space"
  mkdir -p "$space/wp-content" "$target"
  echo '<?php // wordpress' >"$space/index.php"
  echo '<?php // db password' >"$space/wp-config.php"
  echo '# BEGIN WordPress' >"$space/.htaccess"
  echo 'upload' >"$space/wp-content/file.txt"
}

# Everything in the web space, with content hashes, to compare before and after.
snapshot() { (cd "$space" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum); }

deploy() { # port, then NAME=value settings
  local port="$1"
  shift
  env DEPLOY_HOST=127.0.0.1 DEPLOY_USER="$user" DEPLOY_PORT="$port" DEPLOY_KEY_FILE="$work/deploy_key" \
    DEPLOY_KNOWN_HOSTS_FILE="$work/known_hosts" DEPLOY_PATH="$target" DEPLOY_SOURCE="$site" DEPLOY_DRY_RUN=false "$@" \
    bash "$root/scripts/deploy-ssh.sh" >"$work/out" 2>&1
}

passed=0
failed=0
check() { # name, command...
  local name="$1"
  shift
  if "$@"; then
    echo "ok    $name"
    passed=$((passed + 1))
  else
    echo "FAIL  $name"
    sed 's/^/      /' "$work/out" | tail -n 8
    failed=$((failed + 1))
  fi
}
refused() { ! deploy "$@"; }                       # the script stops with an error
said() { grep -qF "$1" "$work/out"; }
unchanged() { [ "$(snapshot)" = "$before" ]; }
same_as_site() { # the target holds exactly the site, plus the files given as arguments
  local expected actual
  expected="$( (cd "$site" && find . -type f | sed 's|^\./||'; printf '%s\n' "$@") | LC_ALL=C sort)"
  actual="$( (cd "$target" && find . -type f | sed 's|^\./||') | LC_ALL=C sort)"
  [ "$expected" = "$actual" ] || { echo "files differ:"; diff <(echo "$expected") <(echo "$actual"); return 1; } >>"$work/out"
  (cd "$site" && find . -type f) | while IFS= read -r file; do cmp -s "$site/$file" "$target/$file" || exit 1; done
}

# ---------------------------------------------------------------- refusals: nothing may be written

make_site
make_space
before="$(snapshot)"

check "no marker file in the folder: refused" refused "$SFTP_PORT"
check "  ...and the message says why" said "does not contain the file biomimx-deploy-target.txt"
check "  ...and nothing changed on the server" unchanged

check "folder that does not exist: refused" refused "$SFTP_PORT" DEPLOY_PATH="$space/missing"
check "  ...and it was not created" test ! -e "$space/missing"

touch "$target/biomimx-deploy-target.txt"
before="$(snapshot)"

check "server shows another public key: refused" refused "$SFTP_PORT" DEPLOY_KNOWN_HOSTS_FILE="$work/known_hosts_wrong"
check "  ...and the message says why" said "did not show the expected public key"
check "server with no pinned key at all: refused" refused "$SHELL_PORT" DEPLOY_KNOWN_HOSTS_FILE="$work/known_hosts_wrong"
ssh-keygen -q -t ed25519 -N '' -f "$work/stranger_key"
check "key the server does not know: refused" refused "$SFTP_PORT" DEPLOY_KEY_FILE="$work/stranger_key"
check "  ...and nothing changed on the server" unchanged

touch "$space/biomimx-deploy-target.txt"
check "folder with WordPress, even with the marker: refused" refused "$SFTP_PORT" DEPLOY_PATH="$space"
check "  ...and the message says why" said "holds a WordPress installation"
rm "$space/biomimx-deploy-target.txt"
check "  ...and nothing changed on the server" unchanged

check "path with '..': refused" refused "$SFTP_PORT" DEPLOY_PATH="$target/../nuovo-sito"
check "relative path: refused" refused "$SFTP_PORT" DEPLOY_PATH="nuovo-sito"

echo 'secret' >"$site/biomimx-private/form-config.php"
check "built site that contains form-config.php: refused" refused "$SFTP_PORT"
rm "$site/biomimx-private/form-config.php"
mkdir "$site/biomimx-private/data" && echo x >"$site/biomimx-private/data/form.log"
check "built site that contains biomimx-private/data: refused" refused "$SFTP_PORT"
rm -r "$site/biomimx-private/data"
rm "$site/.htaccess"
check "site not built for this hosting (no .htaccess): refused" refused "$SFTP_PORT"
make_site
echo x >"$site/bad name.html"
check "file name with a space: refused" refused "$SFTP_PORT"
make_site
check "  ...and nothing changed on the server" unchanged

check "dry run: succeeds" deploy "$SFTP_PORT" DEPLOY_DRY_RUN=true
check "  ...says how many files it would upload" said "Files to upload (new or changed): 9"
check "  ...and nothing changed on the server" unchanged
check "dry run is the default when DEPLOY_DRY_RUN is not 'false'" deploy "$SFTP_PORT" DEPLOY_DRY_RUN=yes
check "  ...and nothing changed on the server" unchanged

# ---------------------------------------------------------------- first publication, SFTP-only server

check "first publication (server without rsync, automatic choice)" deploy "$SFTP_PORT"
check "  ...used SFTP" said "Transfer: sftp"
check "  ...the folder holds exactly the site, the marker and the list" same_as_site biomimx-deploy-target.txt biomimx-private/deploy-manifest.txt
check "  ...WordPress next to it is untouched" sh -c "cd '$space' && echo '<?php // wordpress' | cmp -s - index.php && echo '# BEGIN WordPress' | cmp -s - .htaccess && test -f wp-content/file.txt && test -f wp-config.php"

# What the owner and the form handler add by hand or at run time, and a file someone else put there.
echo "<?php return ['client_secret' => 'REAL'];" >"$target/biomimx-private/form-config.php"
mkdir -p "$target/biomimx-private/data/rate" && echo 'log' >"$target/biomimx-private/data/form.log" && echo 'key' >"$target/biomimx-private/data/signing.key"
mkdir -p "$target/other" && echo 'not ours' >"$target/other/file.txt" && echo 'not ours' >"$target/google-verification.html"
kept=(biomimx-deploy-target.txt biomimx-private/deploy-manifest.txt biomimx-private/form-config.php biomimx-private/data/form.log biomimx-private/data/signing.key other/file.txt google-verification.html)
protected_intact() { grep -q REAL "$target/biomimx-private/form-config.php" && grep -q log "$target/biomimx-private/data/form.log" && grep -q key "$target/biomimx-private/data/signing.key" && grep -q 'not ours' "$target/other/file.txt"; }

before="$(snapshot)"
check "publication with no change" deploy "$SFTP_PORT"
check "  ...uploads nothing" said "Files to upload (new or changed): 0"
check "  ...and changes nothing on the server" unchanged

# ---------------------------------------------------------------- the site changes; server with rsync

echo '<h1>Home, edited</h1>' >"$site/index.html"
rm -r "$site/news"                                      # a page and its folders disappear
mkdir -p "$site/news/new-item" && echo '<h1>New item</h1>' >"$site/news/new-item/index.html"
rm "$site/_astro/Base.abc123.css" && echo 'body{margin:0}' >"$site/_astro/Base.def456.css"

check "second publication (server with rsync, automatic choice)" deploy "$SHELL_PORT"
check "  ...used rsync" said "Transfer: rsync"
check "  ...uploaded only the 3 new or changed files" said "Files to upload (new or changed): 3"
check "  ...removed the 2 files no longer in the site" said "Files to remove (published before, no longer in the site): 2"
check "  ...the folder holds exactly the new site plus the files that are not ours" same_as_site "${kept[@]}"
check "  ...the folder of the removed page is gone" test ! -e "$target/news/old-item"
check "  ...configuration, handler data and foreign files are intact" protected_intact

# ---------------------------------------------------------------- same changes through SFTP

rm -r "$site/contact"
echo '<h1>Another</h1>' >"$site/another.html"
check "third publication, forced to SFTP" deploy "$SHELL_PORT" DEPLOY_TRANSFER=sftp
check "  ...the folder holds exactly the new site plus the files that are not ours" same_as_site "${kept[@]}"
check "  ...the folder of the removed page is gone" test ! -e "$target/contact"
check "  ...configuration, handler data and foreign files are intact" protected_intact

# A site built without the example file must not remove the real configuration (same folder, protected names).
check "full publication (every file again)" deploy "$SFTP_PORT" DEPLOY_FULL=true
check "  ...uploads every file" said "Files to upload (new or changed): 9"
check "  ...configuration, handler data and foreign files are intact" protected_intact

# ---------------------------------------------------------------- a damaged or hostile list on the server

cp "$target/biomimx-private/deploy-manifest.txt" "$work/manifest.backup"
for hostile in '../wp-config.php' 'news/../../wp-config.php' '/etc/passwd' './../index.php' 'a b.html' 'x"y.html'; do
  { cat "$work/manifest.backup"; printf '%064d  %s\n' 0 "$hostile"; } >"$target/biomimx-private/deploy-manifest.txt"
  before="$(snapshot)"
  check "list on the server with the path '$hostile': refused" refused "$SFTP_PORT"
  check "  ...and the message says why" said "list of the previous publication on the server"
  check "  ...and nothing changed on the server" unchanged
done
printf '%064d  biomimx-private/form-config.php\n%064d  biomimx-private/data/form.log\n' 0 0 | cat "$work/manifest.backup" - >"$target/biomimx-private/deploy-manifest.txt"
check "list on the server that names the protected files: publication succeeds" deploy "$SFTP_PORT"
check "  ...and the protected files are still there" protected_intact
check "  ...WordPress next to it is still untouched" sh -c "cd '$space' && echo '<?php // db password' | cmp -s - wp-config.php && echo '# BEGIN WordPress' | cmp -s - .htaccess"

echo
echo "$passed of $((passed + failed)) checks passed."
[ "$failed" -eq 0 ]
