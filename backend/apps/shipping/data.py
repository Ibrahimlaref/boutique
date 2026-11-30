"""Algeria's 69 wilayas (58 + the 11 created in 2025) and default delivery pricing by zone.

Prices are demo defaults; staff edit them in the dashboard (Livraison).
"""

# zone -> (home_price, desk_price or None, delivery_days)
ZONE_PRICING = {
    "local": (300, 200, "24h"),
    "north": (500, 350, "1-2"),
    "highlands": (600, 400, "2-3"),
    "south": (800, 550, "3-5"),
    "deep_south": (1200, None, "4-7"),
}

HIGHLANDS = {3, 4, 5, 12, 14, 17, 20, 28, 32, 38, 40, 45, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69}
SOUTH = {1, 7, 8, 30, 39, 47, 49, 51, 52, 55, 57, 58}
DEEP_SOUTH = {11, 33, 37, 50, 53, 54, 56}
LOCAL = {31}

WILAYAS = [
    (1, "Adrar", "أدرار"), (2, "Chlef", "الشلف"), (3, "Laghouat", "الأغواط"),
    (4, "Oum El Bouaghi", "أم البواقي"), (5, "Batna", "باتنة"), (6, "Béjaïa", "بجاية"),
    (7, "Biskra", "بسكرة"), (8, "Béchar", "بشار"), (9, "Blida", "البليدة"), (10, "Bouira", "البويرة"),
    (11, "Tamanrasset", "تمنراست"), (12, "Tébessa", "تبسة"), (13, "Tlemcen", "تلمسان"),
    (14, "Tiaret", "تيارت"), (15, "Tizi Ouzou", "تيزي وزو"), (16, "Alger", "الجزائر"),
    (17, "Djelfa", "الجلفة"), (18, "Jijel", "جيجل"), (19, "Sétif", "سطيف"), (20, "Saïda", "سعيدة"),
    (21, "Skikda", "سكيكدة"), (22, "Sidi Bel Abbès", "سيدي بلعباس"), (23, "Annaba", "عنابة"),
    (24, "Guelma", "قالمة"), (25, "Constantine", "قسنطينة"), (26, "Médéa", "المدية"),
    (27, "Mostaganem", "مستغانم"), (28, "M'Sila", "المسيلة"), (29, "Mascara", "معسكر"),
    (30, "Ouargla", "ورقلة"), (31, "Oran", "وهران"), (32, "El Bayadh", "البيض"), (33, "Illizi", "إليزي"),
    (34, "Bordj Bou Arréridj", "برج بوعريريج"), (35, "Boumerdès", "بومرداس"), (36, "El Tarf", "الطارف"),
    (37, "Tindouf", "تندوف"), (38, "Tissemsilt", "تيسمسيلت"), (39, "El Oued", "الوادي"),
    (40, "Khenchela", "خنشلة"), (41, "Souk Ahras", "سوق أهراس"), (42, "Tipaza", "تيبازة"),
    (43, "Mila", "ميلة"), (44, "Aïn Defla", "عين الدفلى"), (45, "Naâma", "النعامة"),
    (46, "Aïn Témouchent", "عين تموشنت"), (47, "Ghardaïa", "غرداية"), (48, "Relizane", "غليزان"),
    (49, "Timimoun", "تيميمون"), (50, "Bordj Badji Mokhtar", "برج باجي مختار"),
    (51, "Ouled Djellal", "أولاد جلال"), (52, "Béni Abbès", "بني عباس"), (53, "In Salah", "عين صالح"),
    (54, "In Guezzam", "عين قزام"), (55, "Touggourt", "تقرت"), (56, "Djanet", "جانت"),
    (57, "El M'Ghair", "المغير"), (58, "El Meniaa", "المنيعة"),
    (59, "Aflou", "أفلو"), (60, "Barika", "بريكة"), (61, "Ksar Chellala", "قصر الشلالة"),
    (62, "Messaad", "مسعد"), (63, "Aïn Oussera", "عين وسارة"), (64, "Bou Saâda", "بوسعادة"),
    (65, "El Abiodh Sidi Cheikh", "الأبيض سيدي الشيخ"), (66, "El Kantara", "القنطرة"),
    (67, "Bir El Ater", "بئر العاتر"), (68, "Ksar El Boukhari", "قصر البخاري"), (69, "El Aricha", "العريشة"),
]

# A few communes for the biggest wilayas (import the full list with `manage.py import_communes`).
COMMUNES = {
    16: [("Alger Centre", "الجزائر الوسطى"), ("Bab El Oued", "باب الوادي"), ("Hydra", "حيدرة"),
         ("Kouba", "القبة"), ("El Biar", "الأبيار"), ("Bir Mourad Raïs", "بئر مراد رايس"),
         ("Dar El Beïda", "الدار البيضاء"), ("Bab Ezzouar", "باب الزوار")],
    31: [("Oran", "وهران"), ("Bir El Djir", "بئر الجير"), ("Es Senia", "السانية"), ("Arzew", "أرزيو"),
         ("Aïn El Turk", "عين الترك"), ("Sidi Chami", "سيدي الشحمي")],
    25: [("Constantine", "قسنطينة"), ("El Khroub", "الخروب"), ("Hamma Bouziane", "حامة بوزيان")],
    9: [("Blida", "البليدة"), ("Boufarik", "بوفاريك"), ("Ouled Yaïch", "أولاد يعيش"), ("Bouinan", "بوعينان")],
    23: [("Annaba", "عنابة"), ("El Bouni", "البوني"), ("El Hadjar", "الحجار"), ("Sidi Amar", "سيدي عمار")],
    19: [("Sétif", "سطيف"), ("El Eulma", "العلمة"), ("Aïn Arnat", "عين أرنات")],
}


def zone_for(code: int) -> str:
    if code in LOCAL:
        return "local"
    if code in DEEP_SOUTH:
        return "deep_south"
    if code in SOUTH:
        return "south"
    if code in HIGHLANDS:
        return "highlands"
    return "north"
