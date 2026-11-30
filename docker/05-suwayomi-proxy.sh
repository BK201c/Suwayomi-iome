#!/bin/sh
set -eu

SUWAYOMI_SERVER_URL="${SUWAYOMI_SERVER_URL:-http://suwayomi:4567}"
export SUWAYOMI_SERVER_URL="${SUWAYOMI_SERVER_URL%/}"
envsubst '${SUWAYOMI_SERVER_URL}' < /etc/nginx/suwayomi.conf.template > /etc/nginx/conf.d/default.conf
