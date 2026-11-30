#!/usr/bin/env bash
# Render build step: install, collect static files, migrate, create the admin, seed data.
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --no-input
python manage.py migrate --no-input

# Staff account from DJANGO_SUPERUSER_EMAIL / DJANGO_SUPERUSER_PASSWORD (skipped if it already exists)
if [[ -n "${DJANGO_SUPERUSER_EMAIL:-}" && -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]]; then
  python manage.py createsuperuser --no-input || echo "Superuser already exists."
fi

# SEED_DEMO=true -> demo catalog (idempotent); otherwise only wilayas, colours, sizes and settings
if [[ "${SEED_DEMO:-false}" == "true" ]]; then
  python manage.py seed_demo
else
  python manage.py seed_demo --essentials
fi
