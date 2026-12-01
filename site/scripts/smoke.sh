#!/bin/sh
# Smoke test of a running docs site stack. It checks nine behaviors and nothing else.
# Usage: scripts/smoke.sh   (run in site/; it reads site/.env)
# Needs: a running stack with the project name in COMPOSE_PROJECT (default tenant-docsite-test),
#        a registry row "fixture" whose folder holds the fixture page (the script adds it with POST),
#        and the seed row "tenant-docsite" for the docs/site copy.
# Exit 0: all nine checks pass. 1: a check fails.
set -u
cd "$(dirname "$0")/.." || exit 1
[ -f .env ] || { echo "smoke: no .env in site/" >&2; exit 1; }
set -a
. ./.env
set +a
project=${COMPOSE_PROJECT:-tenant-docsite-test}
fixture_folder=${FIXTURE_FOLDER:-fixture}
url="http://$SITE_BIND:$SITE_PORT"
auth="$BASIC_AUTH_USER:$BASIC_AUTH_PASSWORD"
tmp=$(mktemp -d) || exit 1
failed=0
passed=0

pass() { echo "PASS $1"; passed=$((passed + 1)); }
fail() { echo "FAIL $1: $2"; failed=$((failed + 1)); }
code() { curl -s -o "$tmp/body" -w '%{http_code}' "$@"; }
post() { code -u "$auth" -H 'Content-Type: application/json' -d "$1" "$url/api/registry"; }
row_field() { # one field of a registry row from GET /api/registry (JSON), by name: row_field NAME FIELD
  curl -s -u "$auth" "$url/api/registry" |
    node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s).rows.find(r=>r.name===process.argv[1]);console.log(r?r[process.argv[2]]:"")})' "$1" "$2"
}

# 1. Docs pages of docs/site give 200 and hold their H1 text.
# The expected text is the first `# ` line of each source file (after the frontmatter) in the test docs base.
docs_dir="$DOCS_BASE_HOST/${REGISTRY_SEED_FOLDER:-tenant-docsite/docs/site}"
source_h1() { # the text of the first `# ` line of a Markdown file, outside the frontmatter
  awk 'NR == 1 && $0 == "---" { fm = 1; next } fm && $0 == "---" { fm = 0; next } fm { next }
       /^# / { sub(/^# +/, ""); sub(/ +$/, ""); print; exit }' "$1"
}
page_h1() { # the text of each <h1> element of a response, without tags
  tr '\n' ' ' <"$1" | grep -o '<h1[^>]*>.*</h1>' | sed 's#</h1>#\n#g' | sed 's/<[^>]*>//g'
}
ok=1
for path in "" blog blog/2026/11/03/introducing-the-docsite-skills; do
  if [ -z "$path" ]; then src="$docs_dir/index.md"; elif [ -f "$docs_dir/$path.md" ]; then src="$docs_dir/$path.md"; else src="$docs_dir/$path/index.md"; fi
  h1=$(source_h1 "$src" 2>/dev/null)
  if [ -z "$h1" ]; then ok=0; fail 1 "no '# ' line in $src"; continue; fi
  c=$(code "$url/docs/tenant-docsite${path:+/$path}")
  if [ "$c" != 200 ]; then ok=0; fail 1 "/docs/tenant-docsite/$path gave $c"; continue; fi
  page_h1 "$tmp/body" | grep -qxF -- "$h1" || { ok=0; fail 1 "/docs/tenant-docsite/$path has no H1 '$h1'"; }
done
[ $ok = 1 ] && pass "1 docs pages give 200 with their H1 (landing, blog index, one post)"

# 2. /registry: 401 without credentials, 401 with a wrong password, 200 with the test credentials.
a=$(code "$url/registry")
b=$(code -u "$BASIC_AUTH_USER:wrong-$BASIC_AUTH_PASSWORD" "$url/registry")
c=$(code -u "$auth" "$url/registry")
if [ "$a $b $c" = "401 401 200" ]; then pass "2 /registry gives 401, 401, 200"; else fail 2 "codes $a $b $c"; fi

# 3. A POST change of a row persists after a restart of the site.
c=$(post "{\"name\":\"fixture\",\"folder\":\"$fixture_folder\",\"branch\":\"fixture\"}")
[ "$c" = 200 ] || [ "$c" = 409 ] || fail 3 "add of the fixture row gave $c"
id=$(row_field fixture id)
value="smoke-$(date +%s)"
c=$(post "{\"id\":$id,\"name\":\"fixture\",\"folder\":\"$fixture_folder\",\"branch\":\"$value\"}")
if [ "$c" != 200 ]; then
  fail 3 "POST change gave $c"
else
  docker compose -p "$project" restart site >/dev/null 2>&1 || fail 3 "restart failed"
  i=0
  until [ "$(code -u "$auth" "$url/api/registry")" = 200 ] || [ $i -ge 30 ]; do i=$((i + 1)); sleep 1; done
  got=$(row_field fixture branch)
  if [ "$got" = "$value" ]; then pass "3 POST change persists after a restart of the site"; else fail 3 "branch is '$got', not $value, in GET /api/registry"; fi
fi

# 4. A registry folder of ../x or an absolute path gives 400.
a=$(post '{"name":"bad-one","folder":"../x","branch":""}')
b=$(post '{"name":"bad-two","folder":"/etc","branch":""}')
if [ "$a $b" = "400 400" ]; then pass "4 POST with ../x and /etc gives 400"; else fail 4 "codes $a $b"; fi

# 5. A page URL with .. or %2e%2e gives 404.
a=$(code --path-as-is "$url/docs/tenant-docsite/blog/../index")
b=$(code --path-as-is "$url/docs/tenant-docsite/blog/%2e%2e/index")
c=$(code --path-as-is "$url/docs/fixture/%2e%2e/tenant-docsite/docs/site/index")
if [ "$a $b $c" = "404 404 404" ]; then pass "5 page URLs with .. and %2e%2e give 404"; else fail 5 "codes $a $b $c"; fi

# 6. The fixture page renders no code, and shows the Note box and the Deep Dive box.
c=$(code "$url/docs/fixture")
ok=1
[ "$c" = 200 ] || { ok=0; fail 6 "fixture gave $c"; }
for leak in evilimportleak EXPORTLEAK EXPRLEAK SCRIPTLEAK ONERRORLEAK OPENLEAK JSLINKLEAK 'javascript:' onError; do
  grep -q -- "$leak" "$tmp/body" && { ok=0; fail 6 "the response holds '$leak'"; }
done
# The boxes, without class names: the box texts of the fixture, a <details> element, no raw marker.
grep -qF 'The note text stays.' "$tmp/body" || { ok=0; fail 6 "no Note text"; }
grep -qF '[!NOTE]' "$tmp/body" && { ok=0; fail 6 "the raw marker [!NOTE] shows"; }
grep -qF 'The deep dive text stays.' "$tmp/body" || { ok=0; fail 6 "no Deep Dive text"; }
grep -q '<details' "$tmp/body" || { ok=0; fail 6 "no <details> element"; }
[ $ok = 1 ] && pass "6 the fixture renders no code and shows the Note and Deep Dive boxes"

# 7. The terminal fixture renders its blocks as text: no script runs, in or near a terminal block or a player.
c=$(code "$url/docs/fixture/terminal")
ok=1
[ "$c" = 200 ] || { ok=0; fail 7 "terminal fixture gave $c"; }
grep -qF 'TERMSCRIPTLEAK' "$tmp/body" || { ok=0; fail 7 "the terminal text does not show"; }
grep -qi '<script>alert' "$tmp/body" && { ok=0; fail 7 "the response holds a <script> element of the page"; }
for leak in NEARSCRIPTLEAK CASTJSLEAK 'href="javascript:'; do
  grep -q -- "$leak" "$tmp/body" && { ok=0; fail 7 "the response holds '$leak'"; }
done
grep -qF '/cast/fixture/casts/demo.cast' "$tmp/body" || { ok=0; fail 7 "no cast route URL for the player"; }
[ $ok = 1 ] && pass "7 the terminal fixture renders no code and links the cast route"

# 8. The cast route serves a .cast file of the project folder, and gives 404 for any other file or path.
a=$(code "$url/cast/fixture/casts/demo.cast")
head -c 12 "$tmp/body" | grep -qF '{"version":' || a="$a-not-a-cast"
b=$(code "$url/cast/fixture/terminal.md")
c=$(code --path-as-is "$url/cast/fixture/../tenant-docsite/docs/site/index.md")
d=$(code --path-as-is "$url/cast/fixture/casts/%2e%2e/%2e%2e/fixture/casts/demo.cast")
e=$(code "$url/cast/fixture/casts/missing.cast")
if [ "$a $b $c $d $e" = "200 404 404 404 404" ]; then pass "8 the cast route gives 200 for the cast and 404 for other files and paths"; else fail 8 "codes $a $b $c $d $e"; fi

# 9. A picture next to a page: the page links the image route, the route serves a raster picture with its type,
#    and it gives 404 for an SVG file, for a Markdown file and for a path with `..`.
ok=1
c=$(code "$url/docs/fixture/picture")
[ "$c" = 200 ] || { ok=0; fail 9 "picture fixture gave $c"; }
grep -qF '/image/fixture/images/dot.png' "$tmp/body" || { ok=0; fail 9 "no image route URL in the page"; }
grep -qF '/image/fixture/images/shape.svg' "$tmp/body" && { ok=0; fail 9 "the page links the image route for an SVG file"; }
a=$(curl -s -o "$tmp/body" -w '%{http_code} %{content_type}' "$url/image/fixture/images/dot.png")
head -c 4 "$tmp/body" | od -An -c | grep -q 'P   N   G' || a="$a-not-a-png"
b=$(code "$url/image/fixture/images/shape.svg")
d=$(code "$url/image/fixture/picture.md")
e=$(code --path-as-is "$url/image/fixture/images/%2e%2e/images/dot.png")
f=$(code "$url/image/fixture/images/missing.png")
[ "$a" = "200 image/png" ] || { ok=0; fail 9 "the picture gave '$a'"; }
[ "$b $d $e $f" = "404 404 404 404" ] || { ok=0; fail 9 "codes $b $d $e $f"; }
[ $ok = 1 ] && pass "9 the image route serves a raster picture and gives 404 for other files and paths"

echo "smoke: $passed of 9 checks pass"
[ "$passed" = 9 ] && [ "$failed" = 0 ]
