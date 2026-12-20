#!/bin/sh
set -eu
cd /var/www
port="${PORT:-8080}"
sed -i "s/^Listen 80$/Listen $port/" /etc/apache2/ports.conf
sed -i "s/\*:80>/*:$port>/" /etc/apache2/sites-available/000-default.conf
attempt=0
until php setup-cloud.php; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 12 ]; then exit 1; fi
  sleep 5
done
exec apache2-foreground
