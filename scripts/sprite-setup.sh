#!/bin/sh
# Builds CAD in this Sprite and keeps it running. To update, unpack the new version in a new folder
# and run this there. Never build in the folder that is running: its pages would break.
# It finds the GitHub, Z.ai and Box connectors by itself. The only key on it is the limited one for workspaces.
set -eu
cd "$(dirname "$0")/.."
connection() {
  sprite-env connectors list | node -e '
    const { connections } = JSON.parse(require("fs").readFileSync(0, "utf8"));
    process.stdout.write(connections.find((c) => c.provider === process.argv[1])?.gateway_base_url ?? "");' "$1"
}
GITHUB=$(connection github)
ZAI=$(connection zai)
BOX=$(connection box)
[ -n "$ZAI" ] || { echo "Connect Z.ai to this Sprite first."; exit 1; }
mkdir -p "$HOME/data"
cat > .env.production.local <<ENV
CAD_DATA_DIR=$HOME/data/pg
CAD_ON_SPRITE=1
CAD_GITHUB_URL=$GITHUB
CAD_BOX_URL=$BOX
CAD_PROVIDERS=[{"id":"zai","baseUrl":"$ZAI","models":{"chat":"glm-5.3-flash","plan":{"model":"glm-5.4","effort":"high"},"code":{"model":"glm-5.4","effort":"high","temperature":0.2},"look":"glm-5v-turbo"}}]
ENV
# The key that creates workspaces, if there is one. Limited to names that start with build-.
[ -f "$HOME/.cad-secrets" ] && cat "$HOME/.cad-secrets" >> .env.production.local
chmod 600 .env.production.local
npm ci --no-audit --no-fund
npm run build
# Tell the running CAD first, so an update never cuts off someone's work.
busy=$(curl -s -m 5 localhost:8080/api/health | node -p 'try { JSON.parse(require("fs").readFileSync(0, "utf8")).working ?? 0 } catch { 0 }')
if [ "$busy" != 0 ] && [ "${FORCE:-}" != 1 ]; then echo "CAD is working on $busy jobs. Try again later, or set FORCE=1 to stop them."; exit 2; fi
sprite-env services delete web >/dev/null 2>&1 || true
sprite-env services create web --cmd "$(command -v npm)" --args "start" --dir "$PWD" --http-port 8080 >/dev/null
sprite-env services restart web >/dev/null
for n in $(seq 30); do
  curl -s -m 5 localhost:8080/api/health | grep -q "\"release\":\"$(basename "$PWD")\"" && { echo "CAD is running from $PWD"; exit 0; }
  sleep 1
done
echo "The new version did not start."; exit 1
