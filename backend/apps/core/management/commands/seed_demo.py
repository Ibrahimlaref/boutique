"""Populate a demo store: settings, 69 wilayas with prices, categories, products, content, coupons, users.

Usage:  python manage.py seed_demo [--reset] [--admin-email E] [--admin-password P]
"""

import os
import random

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import User
from apps.catalog.models import Category, Color, Product, ProductImage, ProductVariant, Size
from apps.core.models import FAQ, HeroSlide, SiteSettings, StoreLocation, Testimonial
from apps.core.placeholder_art import render, render_banner
from apps.promotions.models import Coupon
from apps.reviews.models import Review
from apps.shipping.data import COMMUNES, WILAYAS, ZONE_PRICING, zone_for
from apps.shipping.models import Commune, Wilaya

COLORS = [
    ("Noir", "أسود", "#1F1F1F"), ("Camel", "جملي", "#B07A4A"), ("Café", "بني قهوة", "#5B3A29"),
    ("Beige", "بيج", "#D8C3A5"), ("Blanc cassé", "أبيض عاجي", "#F2F0EB"), ("Bordeaux", "خمري", "#6D1A2A"),
    ("Rose poudré", "وردي فاتح", "#D9A7A0"), ("Doré", "ذهبي", "#C9A15B"), ("Bleu nuit", "أزرق داكن", "#1F2A44"),
    ("Taupe", "رمادي بني", "#8B7D72"), ("Vert olive", "زيتي", "#6B6B3A"),
]
SHOE_SIZES = ["35", "36", "37", "38", "39", "40", "41"]

# slug, fr, ar, art kind, price range, featured tile
CATEGORIES = [
    ("boots", "Boots", "أحذية طويلة", "boot", (6500, 9800), True),
    ("escarpins", "Escarpins", "كعب عالي", "heel", (4800, 7500), True),
    ("souliers-sandales", "Souliers sandales", "صنادل أنيقة", "sandal", (4200, 6500), False),
    ("mocassins", "Mocassins", "موكاسان", "loafer", (4500, 6800), True),
    ("baskets", "Baskets", "أحذية رياضية", "sneaker", (4900, 7900), True),
    ("soirees", "Soirées", "أحذية سهرة", "heel", (5900, 8900), False),
    ("mules", "Mules", "ميول", "mule", (3500, 5200), False),
    ("sandales", "Sandales", "صنادل", "sandal", (2900, 4500), False),
    ("espadrilles", "Espadrilles", "إسبادريل", "espadrille", (3200, 4800), False),
    ("sacs", "Sacs", "حقائب", "bag", (5500, 9500), True),
    ("pochettes", "Pochettes", "حقائب يد صغيرة", "clutch", (2900, 5200), False),
    ("orthopedique", "Orthopédique", "طبي مريح", "loafer", (5200, 7200), False),
    ("sabots", "Sabots", "سابو", "mule", (3800, 5600), False),
    ("compenses", "Compensés", "كعب ويدج", "wedge", (4600, 6900), False),
    ("derbies", "Derbies", "ديربي", "loafer", (5200, 7900), False),
]

NAMES = [
    ("Élise", "إليز"), ("Nora", "نورا"), ("Lina", "لينا"), ("Yasmine", "ياسمين"), ("Sofia", "صوفيا"),
    ("Inès", "إيناس"), ("Maya", "مايا"), ("Rania", "رانيا"), ("Amel", "أمل"), ("Céleste", "سيليست"),
    ("Dalia", "داليا"), ("Selma", "سلمى"), ("Ilyana", "إليانا"), ("Mila", "ميلا"), ("Kenza", "كنزة"),
]
SINGULAR = {
    "boots": "Bottine", "escarpins": "Escarpin", "souliers-sandales": "Soulier", "mocassins": "Mocassin",
    "baskets": "Basket", "soirees": "Escarpin de soirée", "mules": "Mule", "sandales": "Sandale",
    "espadrilles": "Espadrille", "sacs": "Sac", "pochettes": "Pochette", "orthopedique": "Confort",
    "sabots": "Sabot", "compenses": "Compensé", "derbies": "Derby",
}
MATERIALS = [("Cuir véritable", "جلد طبيعي"), ("Daim", "شمواه"), ("Cuir verni", "جلد لامع"),
             ("Toile & cuir", "قماش وجلد"), ("Similicuir premium", "جلد صناعي فاخر")]


class Command(BaseCommand):
    help = "Seed the database with a complete demo store."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete catalog/content before seeding")
        parser.add_argument("--admin-email", default=os.getenv("DEMO_ADMIN_EMAIL", "admin@boutique.test"))
        parser.add_argument("--admin-password", default=os.getenv("DEMO_ADMIN_PASSWORD", "Admin-Boutique-2026"))
        parser.add_argument("--products-per-category", type=int, default=3)
        parser.add_argument(
            "--essentials",
            action="store_true",
            help="Only site settings, wilayas, colours and sizes (for a real store without demo products)",
        )

    @transaction.atomic
    def handle(self, *args, **opts):
        rnd = random.Random(42)
        if opts["reset"]:
            self.stdout.write("Resetting catalog and content…")
            Review.objects.all().delete()
            ProductImage.objects.all().delete()
            ProductVariant.objects.all().delete()
            Product.objects.all().delete()
            Category.objects.all().delete()
            HeroSlide.objects.all().delete()
            FAQ.objects.all().delete()
            Testimonial.objects.all().delete()
            StoreLocation.objects.all().delete()

        self._settings()
        self._wilayas()
        colors = self._colors()
        sizes = self._sizes()
        if opts["essentials"]:
            self.stdout.write(self.style.SUCCESS("Essentials ready."))
            return
        if not Product.objects.exists():
            self._catalog(rnd, colors, sizes, opts["products_per_category"])
        self._content()
        self._coupons()
        self._users(opts["admin_email"], opts["admin_password"])
        self.stdout.write(self.style.SUCCESS("Demo store ready."))

    # ------------------------------------------------------------------
    def _settings(self):
        s = SiteSettings.load()
        if s.tagline_fr:  # already configured: never overwrite edits made in the dashboard
            return
        s.brand_name = s.brand_name or "Maison Pas"
        s.tagline_fr = "Chaussures & sacs, sélectionnés avec soin"
        s.tagline_ar = "أحذية وحقائب مختارة بعناية"
        s.announcement_fr = "Livraison 69 wilayas · Paiement à la livraison · Échange sous 48h"
        s.announcement_ar = "التوصيل إلى 69 ولاية · الدفع عند الاستلام · الاستبدال خلال 48 ساعة"
        s.phone_primary = "0550 00 00 00"
        s.phone_secondary = "0660 00 00 00"
        s.whatsapp_number = "213550000000"
        s.email = "contact@boutique.test"
        s.instagram_url = "https://instagram.com/"
        s.tiktok_url = "https://tiktok.com/"
        s.facebook_url = "https://facebook.com/"
        s.opening_hours_fr = "Samedi – Jeudi : 09h00 – 21h00\nVendredi : 15h00 – 21h00"
        s.opening_hours_ar = "السبت – الخميس: 09:00 – 21:00\nالجمعة: 15:00 – 21:00"
        s.free_shipping_threshold = 15000
        s.about_text_fr = (
            "Maison Pas sélectionne des chaussures et des sacs élégants, confortables et durables. "
            "Chaque modèle est choisi pour sa qualité de fabrication et son style intemporel, "
            "et livré partout en Algérie avec paiement à la réception."
        )
        s.about_text_ar = (
            "تختار ميزون با أحذية وحقائب أنيقة ومريحة وعالية الجودة. "
            "نختار كل موديل بعناية لجودته وأناقته، ونوصله إلى كل ولايات الجزائر مع الدفع عند الاستلام."
        )
        s.exchange_policy_fr = (
            "Vous pouvez demander un échange de pointure ou de modèle dans les 48 heures suivant la réception. "
            "L'article doit être neuf, non porté et dans sa boîte d'origine. Les frais de retour sont à la charge du client, "
            "sauf en cas de défaut ou d'erreur de notre part."
        )
        s.exchange_policy_ar = (
            "يمكنك طلب استبدال المقاس أو الموديل خلال 48 ساعة من الاستلام. يجب أن يكون المنتج جديدًا وغير مستعمل وفي علبته الأصلية. "
            "مصاريف الإرجاع على عاتق الزبون إلا في حالة عيب أو خطأ من طرفنا."
        )
        s.privacy_text_fr = (
            "Nous collectons uniquement les informations nécessaires au traitement de vos commandes "
            "(nom, téléphone, adresse de livraison). Elles ne sont jamais revendues et sont partagées "
            "seulement avec notre partenaire de livraison."
        )
        s.privacy_text_ar = (
            "نجمع فقط المعلومات اللازمة لمعالجة طلباتك (الاسم، الهاتف، عنوان التوصيل). "
            "لا نبيعها أبدًا ولا نشاركها إلا مع شريك التوصيل."
        )
        s.save()

    def _wilayas(self):
        for code, fr, ar in WILAYAS:
            home, desk, days = ZONE_PRICING[zone_for(code)]
            w, created = Wilaya.objects.get_or_create(
                code=code,
                defaults={"name_fr": fr, "name_ar": ar, "home_price": home, "desk_price": desk, "delivery_days": days},
            )
            if not created and not w.name_ar:
                w.name_ar = ar
                w.save(update_fields=["name_ar"])
            for cfr, car in COMMUNES.get(code, []):
                Commune.objects.get_or_create(wilaya=w, name_fr=cfr, defaults={"name_ar": car})
        self.stdout.write(f"  wilayas: {Wilaya.objects.count()}, communes: {Commune.objects.count()}")

    def _colors(self):
        out = {}
        for fr, ar, hx in COLORS:
            c, _ = Color.objects.get_or_create(name_fr=fr, defaults={"name_ar": ar, "hex": hx})
            out[fr] = c
        return out

    def _sizes(self):
        return {label: Size.objects.get_or_create(label=label, defaults={"order": i})[0]
                for i, label in enumerate(SHOE_SIZES)}

    def _catalog(self, rnd, colors, sizes, per_cat):
        color_list = list(colors.values())
        name_i = 0
        for order, (slug, fr, ar, kind, (pmin, pmax), featured) in enumerate(CATEGORIES):
            cat = Category(slug=slug, name_fr=fr, name_ar=ar, order=order, is_featured=featured,
                           description_fr=f"Découvrez notre sélection {fr.lower()}.",
                           description_ar=f"اكتشفي تشكيلتنا من {ar}.")
            hero_color = rnd.choice(["#B07A4A", "#1F1F1F", "#6D1A2A", "#5B3A29", "#D8C3A5"])
            cat.image.save(f"cat-{slug}.webp", ContentFile(render(kind, hero_color, seed=order)), save=False)
            cat.save()

            is_bag = kind in {"bag", "clutch"}
            for i in range(per_cat):
                nfr, nar = NAMES[name_i % len(NAMES)]
                name_i += 1
                mfr, mar = rnd.choice(MATERIALS)
                price = rnd.randrange(pmin, pmax, 100)
                on_sale = rnd.random() < 0.25
                ref = f"{slug[:2].upper()}-{100 + name_i * 7}"
                product = Product.objects.create(
                    name_fr=f"{SINGULAR.get(slug, fr)} {nfr}",
                    name_ar=f"{ar} {nar}",
                    reference=ref,
                    category=cat,
                    description_fr=(
                        f"Un modèle {fr.lower()} au style intemporel, pensé pour le confort au quotidien. "
                        f"Finitions soignées, semelle intérieure rembourrée et matières sélectionnées."
                        if not is_bag else
                        "Un sac élégant et pratique, avec de belles finitions et une contenance idéale pour le quotidien."
                    ),
                    description_ar=(
                        "موديل أنيق بتصميم خالد، مصمم للراحة اليومية مع تشطيبات متقنة ونعل داخلي مريح."
                        if not is_bag else "حقيبة أنيقة وعملية بتشطيبات جميلة وسعة مثالية للاستعمال اليومي."
                    ),
                    material_fr=mfr,
                    material_ar=mar,
                    price=price,
                    compare_at_price=price + rnd.choice([1000, 1500, 2000]) if on_sale else None,
                    is_featured=rnd.random() < 0.35,
                    is_new=i == 0,
                )
                product_colors = rnd.sample(color_list, k=rnd.choice([2, 2, 3]))
                img_order = 0
                for ci, color in enumerate(product_colors):
                    for v in ([0, 1, 2] if ci == 0 else [0]):
                        img = ProductImage(product=product, color=color, order=img_order,
                                           alt_fr=f"{product.name_fr} {color.name_fr}",
                                           alt_ar=f"{product.name_ar} {color.name_ar}")
                        img.image.save(f"{product.slug}-{ci}-{v}.webp",
                                       ContentFile(render(kind, color.hex, variant=v, seed=name_i + ci)), save=False)
                        img.save()
                        img_order += 1
                    if is_bag:
                        ProductVariant.objects.create(product=product, color=color,
                                                      sku=f"{ref}-{color.name_fr[:3].upper()}",
                                                      stock=rnd.choice([0, 3, 5, 8]))
                    else:
                        for label in SHOE_SIZES[1:6]:
                            ProductVariant.objects.create(
                                product=product, color=color, size=sizes[label],
                                sku=f"{ref}-{color.name_fr[:3].upper()}-{label}",
                                stock=rnd.choice([0, 1, 2, 4, 6, 8]),
                            )
                self._reviews(rnd, product)
        self.stdout.write(f"  categories: {Category.objects.count()}, products: {Product.objects.count()}")

    def _reviews(self, rnd, product):
        samples = [
            ("Sarah", "Alger", 5, "Très belle qualité, conforme aux photos. Livraison rapide !",),
            ("Meriem", "Oran", 5, "Taille parfaitement, très confortable. Je recommande.",),
            ("Asma", "Constantine", 4, "Joli modèle, la couleur est un peu plus foncée qu'en photo.",),
            ("Hadjer", "Sétif", 5, "Service client au top et échange de pointure sans souci.",),
            ("Lamia", "Blida", 4, "Bon rapport qualité-prix, livrée en 48h.",),
        ]
        for name, city, rating, text in rnd.sample(samples, k=rnd.randint(0, 3)):
            Review.objects.create(product=product, author_name=name, city=city, rating=rating,
                                  comment=text, is_verified=True, is_approved=True)

    def _content(self):
        if not HeroSlide.objects.exists():
            slides = [
                ("Nouvelle collection automne", "مجموعة الخريف الجديدة",
                 "Boots, mocassins et cuir doux pour la saison.", "أحذية طويلة وموكاسان وجلد ناعم لهذا الموسم.",
                 "Découvrir", "اكتشفي", "/boutique?category=boots",
                 [("boot", "#5B3A29"), ("loafer", "#B07A4A"), ("bag", "#1F1F1F")], "#EFE4D6", "#D9C4AA"),
                ("L'élégance des soirées", "أناقة السهرات",
                 "Escarpins et pochettes pour vos grandes occasions.", "كعب عالي وحقائب يد لمناسباتك الكبيرة.",
                 "Voir la sélection", "شاهدي التشكيلة", "/boutique?category=soirees",
                 [("heel", "#6D1A2A"), ("clutch", "#C9A15B"), ("sandal", "#C9A15B")], "#F3E6E3", "#DDBFB9"),
                ("Confort au quotidien", "راحة كل يوم",
                 "Baskets et orthopédiques : marchez léger.", "أحذية رياضية وطبية: امشي بخفة.",
                 "Voir la boutique", "تسوقي الآن", "/boutique",
                 [("sneaker", "#F2F0EB"), ("loafer", "#1F2A44"), ("mule", "#D8C3A5")], "#E7ECEA", "#C9D3CF"),
            ]
            for i, (tfr, tar, sfr, sar, cfr, car, link, art, c1, c2) in enumerate(slides):
                slide = HeroSlide(title_fr=tfr, title_ar=tar, subtitle_fr=sfr, subtitle_ar=sar,
                                  cta_label_fr=cfr, cta_label_ar=car, cta_link=link, order=i)
                slide.image.save(f"slide-{i}.webp", ContentFile(render_banner(art, c1, c2)), save=False)
                slide.save()

        if not FAQ.objects.exists():
            faqs = [
                ("Quels sont les délais de livraison ?", "ما هي مدة التوصيل؟",
                 "24 à 48h pour la plupart des wilayas du nord, 3 à 7 jours pour le sud. Le délai exact s'affiche au moment de choisir votre wilaya.",
                 "من 24 إلى 48 ساعة لأغلب ولايات الشمال، ومن 3 إلى 7 أيام للجنوب. تظهر المدة بالضبط عند اختيار ولايتك."),
                ("Puis-je vérifier ma commande avant de payer ?", "هل يمكنني فحص الطلب قبل الدفع؟",
                 "Oui. Le paiement se fait à la livraison et vous pouvez vérifier le produit devant le livreur.",
                 "نعم. الدفع عند الاستلام ويمكنك فحص المنتج أمام عامل التوصيل."),
                ("Comment fonctionne l'échange ?", "كيف يتم الاستبدال؟",
                 "Vous avez 48h après réception pour demander un échange de pointure ou de modèle via la page Échange & réclamation.",
                 "لديك 48 ساعة بعد الاستلام لطلب استبدال المقاس أو الموديل عبر صفحة الاستبدال والشكاوى."),
                ("Comment choisir ma pointure ?", "كيف أختار مقاسي؟",
                 "Utilisez notre guide des tailles sur chaque fiche produit. En cas de doute, contactez-nous sur WhatsApp.",
                 "استعملي دليل المقاسات في صفحة كل منتج. وإن كان لديك شك تواصلي معنا عبر واتساب."),
                ("Combien coûte la livraison ?", "كم سعر التوصيل؟",
                 "Le prix dépend de votre wilaya et du mode (domicile ou stop-desk). Il est affiché sur la fiche produit et au paiement. Livraison offerte dès 15 000 DA.",
                 "يعتمد السعر على ولايتك وطريقة التوصيل (للمنزل أو المكتب). يظهر في صفحة المنتج وعند الطلب. التوصيل مجاني ابتداءً من 15000 دج."),
            ]
            for i, (qfr, qar, afr, aar) in enumerate(faqs):
                FAQ.objects.create(question_fr=qfr, question_ar=qar, answer_fr=afr, answer_ar=aar, order=i)

        if not Testimonial.objects.exists():
            for i, (name, city, text_fr, text_ar) in enumerate([
                ("Amina B.", "Oran", "Commande reçue en 24h, chaussures magnifiques et très confortables.",
                 "وصلني الطلب في 24 ساعة، الأحذية رائعة ومريحة جدًا."),
                ("Nesrine K.", "Alger", "J'ai pu échanger ma pointure facilement. Service très réactif.",
                 "استبدلت المقاس بسهولة. خدمة سريعة جدًا."),
                ("Khadidja M.", "Tlemcen", "Le sac est encore plus beau en vrai. Merci !",
                 "الحقيبة أجمل في الواقع. شكرًا!"),
            ]):
                Testimonial.objects.create(name=name, city=city, rating=5, text_fr=text_fr, text_ar=text_ar, order=i)

        if not StoreLocation.objects.exists():
            StoreLocation.objects.create(
                name_fr="Boutique Centre-ville", name_ar="محل وسط المدينة",
                address_fr="Rue principale, Oran", address_ar="الشارع الرئيسي، وهران",
                phone="0550 00 00 00", hours_fr="Sam – Jeu · 09h – 21h", hours_ar="السبت – الخميس · 09:00 – 21:00",
                map_url="https://maps.google.com/?q=Oran", order=0,
            )
            StoreLocation.objects.create(
                name_fr="Boutique Front de mer", name_ar="محل الواجهة البحرية",
                address_fr="Boulevard du front de mer, Oran", address_ar="شارع الواجهة البحرية، وهران",
                phone="0660 00 00 00", hours_fr="Sam – Jeu · 10h – 21h", hours_ar="السبت – الخميس · 10:00 – 21:00",
                map_url="https://maps.google.com/?q=Oran", order=1,
            )

    def _coupons(self):
        Coupon.objects.get_or_create(code="BIENVENUE10", defaults={
            "description": "10% sur la première commande", "discount_type": Coupon.PERCENT, "value": 10})
        Coupon.objects.get_or_create(code="LIVRAISON", defaults={
            "description": "Livraison offerte dès 8 000 DA", "discount_type": Coupon.FIXED, "value": 0,
            "free_shipping": True, "min_subtotal": 8000})

    def _users(self, email, password):
        if not User.objects.filter(email=email).exists():
            User.objects.create_superuser(email=email, password=password, first_name="Admin")
            self.stdout.write(f"  staff account created: {email} (password from --admin-password / DEMO_ADMIN_PASSWORD)")
