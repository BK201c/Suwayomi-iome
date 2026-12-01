#!/bin/sh
set -eu

HTML_DIR="/usr/share/nginx/html"
LOCK_DIR="/tmp/webui-update.lock"
SELF_SCRIPT="${WEBUI_SELF_SCRIPT:-$0}"

get_local_md5() {
    cat "${HTML_DIR}/.md5sum" 2>/dev/null | tr -cd 'a-fA-F0-9' || true
}

get_remote_md5() {
    MD5_URL="${GITHUB_PROXY:-}${WEBUI_MD5_URL:-}"
    [ -n "$MD5_URL" ] || return 0
    curl -fsSL -H "Cache-Control: no-cache" --connect-timeout 10 --max-time 20 "$MD5_URL" 2>/dev/null | tr -cd 'a-fA-F0-9' || true
}

# Returns: 0 = updated, 2 = already up to date, 1 = failed
update_webui_locked() {
    ZIP_URL="${GITHUB_PROXY:-}${WEBUI_ZIP_URL:-}"
    [ -n "$ZIP_URL" ] || return 2
    REMOTE_MD5="$(get_remote_md5)"
    LOCAL_MD5="$(get_local_md5)"
    if [ -f "${HTML_DIR}/index.html" ] && [ -n "$REMOTE_MD5" ] && [ "$REMOTE_MD5" = "$LOCAL_MD5" ]; then
        return 2
    fi
    if curl -fsSL -H "Cache-Control: no-cache" --connect-timeout 15 --max-time 120 "$ZIP_URL" -o /tmp/webui.zip; then
        rm -rf /tmp/webui_extract && mkdir -p /tmp/webui_extract
        if unzip -oq /tmp/webui.zip -d /tmp/webui_extract; then
            rm -f /tmp/webui.zip
            if [ ! -f /tmp/webui_extract/index.html ]; then
                SUBDIR="$(find /tmp/webui_extract -mindepth 1 -maxdepth 1 -type d | head -n 1)"
                [ -n "$SUBDIR" ] && [ -f "$SUBDIR/index.html" ] && mv "$SUBDIR"/* /tmp/webui_extract/ && rmdir "$SUBDIR"
            fi
            if [ -f /tmp/webui_extract/index.html ]; then
                if [ -d /tmp/webui_extract/assets ]; then
                    mkdir -p "${HTML_DIR}/assets"
                    cp -a /tmp/webui_extract/assets/. "${HTML_DIR}/assets/"
                fi
                find "$HTML_DIR" -mindepth 1 -maxdepth 1 ! -name assets -exec rm -rf {} +
                for item in /tmp/webui_extract/*; do
                    [ "$(basename "$item")" = "assets" ] && continue
                    cp -a "$item" "${HTML_DIR}/"
                done
                if [ -d /tmp/webui_extract/assets ]; then
                    for f in "${HTML_DIR}/assets/"*; do
                        [ -e "$f" ] || continue
                        [ -e "/tmp/webui_extract/assets/$(basename "$f")" ] || rm -rf "$f"
                    done
                fi
                rm -rf /tmp/webui_extract
                [ -n "$REMOTE_MD5" ] && printf '%s\n' "$REMOTE_MD5" > "${HTML_DIR}/.md5sum"
                echo "[webui] Updated successfully (md5: ${REMOTE_MD5:-unknown})" >&2
                return 0
            fi
            rm -rf /tmp/webui_extract
        else
            rm -f /tmp/webui.zip
            rm -rf /tmp/webui_extract
        fi
    fi
    return 1
}

update_webui() {
    mkdir "$LOCK_DIR" 2>/dev/null || return 0
    trap 'rmdir "$LOCK_DIR" 2>/dev/null || true' EXIT
    update_webui_locked || true
    rmdir "$LOCK_DIR" 2>/dev/null || true
    trap - EXIT
}

send_json() {
    STATUS="$1"
    BODY="$2"
    LEN="${#BODY}"
    printf 'HTTP/1.1 %s\r\nContent-Type: application/json; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: %s\r\nConnection: close\r\n\r\n%s' "$STATUS" "$LEN" "$BODY"
}

handle_http_request() {
    IFS= read -r REQ_LINE || exit 0
    REQ_LINE="$(printf '%s' "$REQ_LINE" | tr -d '\r')"
    METHOD="${REQ_LINE%% *}"
    REST="${REQ_LINE#* }"
    RAW_PATH="${REST%% *}"
    REQ_PATH="${RAW_PATH%%\?*}"

    while IFS= read -r HDR; do
        HDR="$(printf '%s' "$HDR" | tr -d '\r')"
        [ -z "$HDR" ] && break
    done

    case "$METHOD $REQ_PATH" in
        "GET /_webui/check")
            LOCAL_MD5="$(get_local_md5)"
            REMOTE_MD5="$(get_remote_md5)"
            UPDATING="false"
            [ -d "$LOCK_DIR" ] && UPDATING="true"
            if [ -z "$REMOTE_MD5" ]; then
                send_json "200 OK" "{\"supported\":true,\"localMd5\":\"$LOCAL_MD5\",\"remoteMd5\":\"\",\"updateAvailable\":false,\"updating\":$UPDATING,\"remoteError\":\"Failed to fetch remote md5sum\"}"
            else
                AVAIL="false"
                if [ ! -f "${HTML_DIR}/index.html" ] || [ "$REMOTE_MD5" != "$LOCAL_MD5" ]; then
                    AVAIL="true"
                fi
                send_json "200 OK" "{\"supported\":true,\"localMd5\":\"$LOCAL_MD5\",\"remoteMd5\":\"$REMOTE_MD5\",\"updateAvailable\":$AVAIL,\"updating\":$UPDATING}"
            fi
            ;;
        "POST /_webui/update")
            if ! mkdir "$LOCK_DIR" 2>/dev/null; then
                send_json "409 Conflict" '{"supported":true,"ok":false,"updating":true,"error":"Update already in progress"}'
                exit 0
            fi
            trap 'rmdir "$LOCK_DIR" 2>/dev/null || true' EXIT
            RC=0
            update_webui_locked || RC=$?
            LOCAL_MD5="$(get_local_md5)"
            if [ "$RC" -eq 0 ]; then
                send_json "200 OK" "{\"supported\":true,\"ok\":true,\"updated\":true,\"localMd5\":\"$LOCAL_MD5\",\"remoteMd5\":\"${REMOTE_MD5:-$LOCAL_MD5}\"}"
            elif [ "$RC" -eq 2 ]; then
                send_json "200 OK" "{\"supported\":true,\"ok\":true,\"updated\":false,\"localMd5\":\"$LOCAL_MD5\",\"remoteMd5\":\"${REMOTE_MD5:-$LOCAL_MD5}\"}"
            else
                send_json "502 Bad Gateway" "{\"supported\":true,\"ok\":false,\"updated\":false,\"localMd5\":\"$LOCAL_MD5\",\"error\":\"Failed to download or extract WebUI archive\"}"
            fi
            ;;
        *)
            send_json "404 Not Found" '{"supported":true,"error":"Not found"}'
            ;;
    esac
}

if [ "${1:-}" = "--serve-http" ]; then
    handle_http_request
    exit 0
fi

NEED_PKGS=""
command -v curl >/dev/null 2>&1 || NEED_PKGS="$NEED_PKGS curl"
command -v socat >/dev/null 2>&1 || NEED_PKGS="$NEED_PKGS socat"
[ -z "$NEED_PKGS" ] || apk add --no-cache $NEED_PKGS

rmdir "$LOCK_DIR" 2>/dev/null || true
( update_webui ) || true

socat TCP-LISTEN:8081,bind=127.0.0.1,reuseaddr,fork "EXEC:sh ${SELF_SCRIPT} --serve-http" &

INTERVAL="${AUTO_UPDATE_INTERVAL:-3600}"
if [ "$INTERVAL" -gt 0 ] 2>/dev/null; then
    (
        while true; do
            sleep "$INTERVAL"
            ( update_webui ) || true
        done
    ) &
fi

exec nginx -g "daemon off;"
