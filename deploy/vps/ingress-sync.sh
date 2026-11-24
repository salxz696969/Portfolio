#!/usr/bin/env bash
# Installs this site's virtual host (and certificate, once issued) into the
# server's shared nginx container, without editing that stack's own config.
#
# A conf.d file in the proxy container survives restarts but not a container
# recreation, so a systemd timer runs this every few minutes to put it back.
# Every change is checked with `nginx -t` and rolled back if it fails, so the
# shared proxy is only ever reloaded with a valid configuration.
set -euo pipefail

base=$(cd -- "$(dirname -- "$0")" && pwd)
set -a
# shellcheck source=/dev/null
source "$base/.env"
set +a

read -r -a names <<<"$DOMAINS"
primary=${names[0]}
conf_path=/etc/nginx/conf.d/saovisal-portfolio.conf
cert_dir=/etc/nginx/saovisal-portfolio
live=$base/letsencrypt/live/$primary

exec 8>"$base/ingress.lock"
flock 8

if [[ $(docker inspect -f '{{.State.Running}}' "$INGRESS_CONTAINER" 2>/dev/null) != true ]]; then
  echo "$INGRESS_CONTAINER is not running; nothing to install." >&2
  exit 0
fi

tls=false
[[ -s $live/fullchain.pem && -s $live/privkey.pem ]] && tls=true

render_conf() {
  local fallback='return 404;'
  $tls && fallback="return 301 https://$primary\$request_uri;"
  cat <<EOF
# Managed by $base/ingress-sync.sh. Do not edit here.
server {
    listen 80;
    server_name ${names[*]};

    # Only this site's ACME challenges reach the host's certbot.
    location /.well-known/acme-challenge/ {
        proxy_pass http://$ACME_ADDRESS:$ACME_PORT;
    }

    location / {
        $fallback
    }
}
EOF
  $tls || return 0
  cat <<EOF

server {
    listen 443 ssl;
    http2 on;
    server_name ${names[*]};

    ssl_certificate     $cert_dir/fullchain.pem;
    ssl_certificate_key $cert_dir/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    add_header Strict-Transport-Security "max-age=31536000" always;

    # www and other aliases redirect to the canonical name.
    if (\$host != $primary) {
        return 301 https://$primary\$request_uri;
    }

    # A variable defers the Docker DNS lookup, so the proxy still starts while
    # this site's container is down.
    resolver 127.0.0.11 ipv6=off valid=10s;
    client_max_body_size 1m;

    location / {
        set \$saovisal_portfolio_web saovisal-portfolio-web:8080;
        proxy_pass http://\$saovisal_portfolio_web;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_connect_timeout 5s;
        proxy_read_timeout 30s;
    }
}
EOF
}

stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
mkdir "$stage/certs"
render_conf >"$stage/site.conf"
$tls && cp -L "$live/fullchain.pem" "$live/privkey.pem" "$stage/certs/"

installed() { docker exec "$INGRESS_CONTAINER" cat "$1" 2>/dev/null || true; }
changed=false
cmp -s <(installed "$conf_path") "$stage/site.conf" || changed=true
if $tls; then
  for file in fullchain.pem privkey.pem; do
    cmp -s <(installed "$cert_dir/$file") "$stage/certs/$file" || changed=true
  done
fi
$changed || exit 0

docker exec "$INGRESS_CONTAINER" sh -c "
  rm -rf $cert_dir.prev $cert_dir.conf.prev
  if [ -d $cert_dir ]; then cp -a $cert_dir $cert_dir.prev; fi
  if [ -f $conf_path ]; then cp $conf_path $cert_dir.conf.prev; fi
  mkdir -p $cert_dir
"
$tls && docker cp "$stage/certs/." "$INGRESS_CONTAINER:$cert_dir/"
docker exec "$INGRESS_CONTAINER" chmod 600 "$cert_dir/privkey.pem" 2>/dev/null || true
docker cp "$stage/site.conf" "$INGRESS_CONTAINER:$conf_path"

if ! docker exec "$INGRESS_CONTAINER" nginx -t; then
  echo 'nginx rejected the new configuration; restoring the previous files.' >&2
  docker exec "$INGRESS_CONTAINER" sh -c "
    rm -rf $cert_dir
    if [ -d $cert_dir.prev ]; then mv $cert_dir.prev $cert_dir; fi
    if [ -f $cert_dir.conf.prev ]; then mv $cert_dir.conf.prev $conf_path; else rm -f $conf_path; fi
  "
  exit 1
fi
docker exec "$INGRESS_CONTAINER" nginx -s reload
docker exec "$INGRESS_CONTAINER" rm -rf "$cert_dir.prev" "$cert_dir.conf.prev"
echo "Installed the $primary virtual host (TLS: $tls) and reloaded the proxy."
