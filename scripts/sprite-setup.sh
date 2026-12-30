#!/bin/sh
# Builds CAD in this Sprite and keeps it running. Run it again to update.
# It finds the GitHub and Z.ai connectors by itself. The only key on it is the limited one for workspaces.
set -eu
cd "$(dirname "$0")/.."
connection() {
  sprite-env connectors list | node -e '
    const { connections } = JSON.parse(require("fs").readFileSync(0, "utf8"));
    process.stdout.write(connections.find((c) => c.provider === process.argv[1])?.gateway_base_url ?? "");' "$1"
}
GITHUB=$(connection github)
ZAI=$(connection zai)
[ -n "$ZAI" ] || { echo "Connect Z.ai to this Sprite first."; exit 1; }
mkdir -p "$HOME/data"
cat > .env.production.local <<ENV
CAD_DATA_DIR=$HOME/data/pg
CAD_ON_SPRITE=1
CAD_GITHUB_URL=$GITHUB
CAD_PROVIDERS=[{"id":"zai","baseUrl":"$ZAI","models":{"chat":"glm-5.3-flash","plan":"glm-5.4","code":"glm-5.4"}}]
ENV
# The key that creates workspaces, if there is one. Limited to names that start with build-.
[ -f "$HOME/.cad-secrets" ] && cat "$HOME/.cad-secrets" >> .env.production.local
chmod 600 .env.production.local
npm ci --no-audit --no-fund
npm run build
sprite-env services delete web >/dev/null 2>&1 || true
sprite-env services create web --cmd "$(command -v npm)" --args "start" --dir "$PWD" --http-port 8080
