#!/bin/sh
set -eu

cd /app

if [ -z "${APP_KEY:-}" ]; then
    echo "ERROR: APP_KEY is not set. Generate one with: php artisan key:generate --show" >&2
    exit 1
fi

mkdir -p \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache public

if [ "${RUN_INIT:-false}" = "true" ]; then
    if [ ! -L public/storage ]; then
        su-exec www-data php artisan storage:link --no-interaction
    fi

    su-exec www-data php artisan migrate --force --no-interaction

    if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
        su-exec www-data php artisan db:seed --force --no-interaction
    fi

    su-exec www-data php artisan optimize --no-interaction
else
    su-exec www-data php artisan config:cache --no-interaction
fi

exec su-exec www-data "$@"
