"""Import communes from a CSV file with columns: wilaya_code,name_fr,name_ar

Usage: python manage.py import_communes communes.csv
"""

import csv

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.shipping.models import Commune, Wilaya


class Command(BaseCommand):
    help = "Import communes (wilaya_code,name_fr,name_ar) from a CSV file."

    def add_arguments(self, parser):
        parser.add_argument("path")

    @transaction.atomic
    def handle(self, *args, path, **opts):
        wilayas = {w.code: w for w in Wilaya.objects.all()}
        created = skipped = 0
        try:
            with open(path, newline="", encoding="utf-8-sig") as fh:
                for row in csv.DictReader(fh):
                    w = wilayas.get(int(row["wilaya_code"]))
                    name_fr = (row.get("name_fr") or "").strip()
                    if not w or not name_fr:
                        skipped += 1
                        continue
                    _, was_created = Commune.objects.get_or_create(
                        wilaya=w, name_fr=name_fr, defaults={"name_ar": (row.get("name_ar") or "").strip()}
                    )
                    created += was_created
        except (OSError, KeyError, ValueError) as exc:
            raise CommandError(f"Cannot import {path}: {exc}") from exc
        self.stdout.write(self.style.SUCCESS(f"{created} communes created, {skipped} rows skipped."))
