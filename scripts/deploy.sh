#!/usr/bin/env bash
# Phase 2: Terraform (platform, then apps), images to ACR, static site upload, seed, cloud tests and proof.
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
OUT=proof/phase2-cloud; mkdir -p "$OUT/logs" "$OUT/tests" .local
TAG=${IMAGE_TAG:-v$(date -u +%H%M%S)}
[ -f .local/cloud-start.txt ] || date -u +%FT%TZ > .local/cloud-start.txt
log "cloud window started $(cat .local/cloud-start.txt)"

log "stage 1: platform (group, VNet, environment, ACR, Cosmos DB, storage, Log Analytics)"
tf init -input=false >/dev/null
tf apply -input=false -auto-approve -var deploy_apps=false | tail -2

ACR=$(out acr_name); REG=$(out acr_login_server); SA=$(out storage_account); WEB=$(out web_url)
log "build and push images ($TAG) to $REG"
build_all
az acr login --subscription "$SUB" -n "$ACR" >/dev/null
for app in gateway simulator; do
  docker build -q -f "apps/$app/Dockerfile" -t "$REG/atb/$app:$TAG" --label project=angular-trading-blotter . >/dev/null
  docker push -q "$REG/atb/$app:$TAG" >/dev/null
done

log "stage 2: container apps (redis, gateway, simulator)"
tf apply -input=false -auto-approve -var deploy_apps=true -var image_tag="$TAG" | tail -2
GW=$(out gateway_url)
wait_http "$GW/healthz" 600

log "upload the static site to $WEB (shell at /, order ticket at /order-ticket/)"
STAGE=.local/web; rm -rf "$STAGE"; mkdir -p "$STAGE/order-ticket"
cp -r dist/apps/shell/. "$STAGE/"; cp -r dist/apps/order-ticket/. "$STAGE/order-ticket/"
printf '{ "gatewayUrl": "%s", "orderTicketEntry": "order-ticket/mf-manifest.json" }\n' "$GW" > "$STAGE/config.json"
printf '{ "gatewayUrl": "%s" }\n' "$GW" > "$STAGE/order-ticket/config.json"
KEY=$(az storage account keys list --subscription "$SUB" -n "$SA" --query "[0].value" -o tsv)
az storage blob upload-batch --account-name "$SA" --account-key "$KEY" -d '$web' -s "$STAGE" --overwrite -o none
# ES modules must be served as JavaScript or the browser refuses to import them.
for f in $(cd "$STAGE" && find . -name '*.mjs' | sed 's#^\./##'); do
  az storage blob upload --account-name "$SA" --account-key "$KEY" -c '$web' -n "$f" -f "$STAGE/$f" --overwrite --content-type application/javascript -o none
done
az storage blob upload --account-name "$SA" --account-key "$KEY" -c '$web' -n config.json -f "$STAGE/config.json" --overwrite --content-type application/json --content-cache-control no-store -o none

log "seed (the gateway also seeds on start)"
GATEWAY_URL=$GW scripts/seed.sh

{ echo "# Deployed resources @ $(date -u +%FT%TZ) (subscription redacted)"; echo "web: $WEB"; echo "gateway: $GW"; echo
  az resource list --subscription "$SUB" -g "$RG" --query "[].{name:name, type:type, location:location}" -o table
  echo; echo "# Container apps"; az resource list --subscription "$SUB" -g "$RG" --resource-type Microsoft.App/containerApps --query "[].name" -o tsv
} | redact > "$OUT/resources.txt"
printf 'BASE_URL=%s\nGATEWAY_URL=%s\n' "${WEB%/}" "$GW" > .local/cloud.env
log "deployed: $WEB  gateway $GW"
