#!/usr/bin/env python3
"""Static site generator for kurdiani.ge.

Reads content/ and assets/, writes the finished site into docs/ (GitHub Pages).

Languages: Georgian (default, at /), Russian (/ru/), English (/en/).
Any string with no translation falls back to English, so a half-translated
site still builds and reads sensibly.

Content model, per project (content/projects/<slug>/):
  project.md   frontmatter: title, title_ka, title_ru, year, order, layout
               body: description text (optional, English)
  cover.jpg    cover image for the project tiles (displayed 10:7)
  images/NN.*  project images, shown in filename order
  videos/NN.mp4  optional videos

layout tokens in document order, e.g. "video:1 grid:1-10 full:11":
  grid:a-b  justified grid of images a..b
  full:n    image n full-width
  video:n   video n centered
Missing layout -> one grid of all images.

Per-language page copy lives in content/about/about.<lang>.html and
content/footer.<lang>.html.

Usage: python3 build.py [--clean]
"""
import argparse
import datetime
import filecmp
import functools
import hashlib
import html
import json
import math
import os
import re
import shutil
import sys

from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageOps

import logo
import schemes

ROOT = os.path.dirname(os.path.abspath(__file__))
CONTENT = os.path.join(ROOT, "content")
ASSETS = os.path.join(ROOT, "assets")
DOCS = os.path.join(ROOT, "docs")

SITE_NAME = "Kurdiani Architects"
DOMAIN = "https://kurdiani.ge"
WHATSAPP_NUMBER = "995599505971"  # Paata, digits only — wa.me link format
PHONE_NUMBER = "+995599505971"  # Paata — same line as WhatsApp
MESSENGER_URL = "https://m.me/kurdiani.ge"  # facebook.com/kurdiani.ge
# Cloudflare Web Analytics beacon (cookieless). Empty string = no analytics.
CF_BEACON_TOKEN = "67a8f54725b9422fa77bb06b6967aba6"
# Google Analytics 4 measurement ID ("G-XXXXXXXXXX"). Empty string = no GA.
GA_MEASUREMENT_ID = "G-PPLBVGZHTR"


def ga_snippet():
    """The counter for <head>; shared with the sync scripts. The first line keeps us out of
    our own statistics: drafts on localhost, automated checks, and browsers that once
    opened any page with ?count=off (?count=on brings them back). The gtag lines after it
    stay exactly as Google gives them, Search Console may know the owner by them.
    count.js reports contacts, films and 3D views."""
    if not GA_MEASUREMENT_ID:
        return ""
    return (
        "<script>(()=>{let no=!/(^|\\.)kurdiani\\.ge$/.test(location.hostname)||navigator.webdriver;"
        "try{const q=new URLSearchParams(location.search).get('count'),s=localStorage;"
        "if(q==='off')s.setItem('uncounted','1');if(q==='on')s.removeItem('uncounted');"
        "no=no||s.getItem('uncounted')}catch{}"
        f"if(no)window['ga-disable-{GA_MEASUREMENT_ID}']=true}})()</script>"
        "<script async src='https://www.googletagmanager.com/gtag/js"
        f"?id={GA_MEASUREMENT_ID}'></script>"
        "<script>window.dataLayer=window.dataLayer||[];"
        "function gtag(){dataLayer.push(arguments);}"
        f"gtag('js',new Date());gtag('config','{GA_MEASUREMENT_ID}');</script>"
        "<script async src='/js/count.js'></script>"
    )

# The Kutaisi land page is a self-contained site built in the separate
# kutaisi-land repo; a rewritten copy lives in content/kutaisi-project/ and is
# served verbatim. Its language folders are /, ge/, ru/ — not this site's
# prefix scheme — hence the explicit map.
KUTAISI_PATHS = {"ka": "/kutaisi-project/ge/", "ru": "/kutaisi-project/ru/",
                 "en": "/kutaisi-project/"}
# What our own pages link to. The plain address asks where the visitor is, so from an
# English page it has to say English, or a private window in Georgia opens Georgian.
# Not /kutaisi-project/en/: that is a redirect, and the way back would forget the page
# one came from.
KUTAISI_LINKS = {**KUTAISI_PATHS, "en": KUTAISI_PATHS["en"] + "?lang=en"}

# Retired URLs stay live as meta-refresh stubs, one per language: slug typos
# point at the renamed project, dropped projects point at the projects index
# (their files are in archive/projects/, see the README there).
SLUG_REDIRECTS = {
    "two-vllas-in-krtsanisi-tbilisi-georgia": "projects/",
    "orthodox-curch-project": "orthodox-church-project/",
    "interrior": "projects/",
    "interior-6": "projects/",
    "restaurant-in-dusheti-georgia": "projects/",
    "interior": "projects/",
    "villa-in-tsavkisi-georgia": "projects/",
    "interior-3": "projects/",
    "interior-4": "projects/",
    "center-of-allergy-immunology-tbilisi-georgia": "projects/",
    "condominium-project": "projects/",
    "condominium": "projects/",
    "condominium-1": "projects/",
    "two-villas-in-krtsanisi-tbilisi-georgia": "projects/",
    "hotel-project": "projects/",
    "old-house-reconstruction": "projects/",
    "villa-in-tabakhmela-georgia": "projects/",
    "old-hotel-renovation-project": "projects/",
    "interior-1": "projects/",
    "interior-5": "projects/",
    "interior-2": "projects/",
    "villa-at-lisi-lake-tbilisi": "projects/",
}

# Georgian is the default language and lives at the site root.
LANGS = [
    {"code": "ka", "label": "GE", "prefix": ""},
    {"code": "en", "label": "EN", "prefix": "/en"},
    {"code": "ru", "label": "RU", "prefix": "/ru"},
]
DEFAULT_LANG = "ka"

# Languages nobody is offered (owner's wish, 2026-12-26): no link in the menu, no
# line in the language lists. Their pages stay at their addresses, in the sitemap
# and in hreflang. The Kutaisi land page is for investors and keeps every
# language; so do the projects in EVERY_LANG (the cathedral has a Russian film).
# To bring Russian back everywhere: HIDDEN_LANGS = set()
HIDDEN_LANGS = {"ru"}
EVERY_LANG = {"orthodox-church-project"}

# Who sees what on arrival (owner's wish, 2026-12-26): visitors in Georgia get
# Georgian, everybody else gets this. See language_entry
OTHERS_LANG = "en"

STRINGS = {
    "en": {
        "scene_alt": "Ujarma, a resort in Kakheti, architect Paata Kurdiani",
        "elevation_alt": "Hotel Project in Bakuriani",
        "hero_title": "From the first sketch to the finished building",
        "hero_line": "Paata and Keti Kurdiani, architects in Tbilisi. Apartment buildings, hotels, interiors and construction.",
        "studio_title": "An architecture studio in Tbilisi",
        "day": "Day",
        "evening": "Evening",
        "walk": "Explore the Ujarma resort",
        "skip_opening": "Skip",
        "replay": "Show the animation",
        "all": "All",
        "menu": "Menu",
        "studio_alt": "Kurdiani Architects at work in the Tbilisi studio",
        "projects": "Projects",
        "all_projects": "All projects",
        "home": "Home",
        "projects_title": "Projects in Tbilisi and across Georgia — Kurdiani Architects",
        "projects_desc": "Selected projects by Kurdiani Architects: hotels, restaurants, offices, homes and public buildings in Tbilisi and across Georgia.",
        "cat_residential": "Residential",
        "cat_hotel": "Hotel",
        "cat_restaurant": "Restaurant",
        "cat_office": "Office",
        "cat_public": "Public",
        "cat_interior": "Interior",
        "selected_work": "Selected work",
        "services": "Services",
        "service_list": "Architecture|Concept design|Interior design|Reconstruction and renovation|Construction",
        "skip_to_content": "Skip to content",
        "close_menu": "Close menu",
        "menu_primary": "Primary",
        "menu_mobile": "Mobile menu",
        "view_image": "View larger",
        "play": "Play",
        "quote": "“{}”",
        "lightbox": "Image viewer",
        "prev_image": "Previous image",
        "next_image": "Next image",
        "close": "Close",
        "work": "Work",
        "about": "About",
        "call": "Call",
        "contact": "Contact",
        "about_title": "Paata and Keti Kurdiani",
        "kutaisi_btn": "Kutaisi Project",
        "not_found": "Page not found",
        "lost": "This page is not on the plan",
        "lost_sub": "We looked in every room.",
        "brand": "Kurdiani Architects",
        "home_title": "Architects in Tbilisi, Georgia — Kurdiani Architects",
        "about_page_title": "Paata and Keti Kurdiani — Kurdiani Architects, Tbilisi",
        "how_title": "How we work",
        "how_page_title": "How we work, from the plot to the finished building — Kurdiani Architects",
        "how_description": "The five steps of a project with Kurdiani Architects in Tbilisi: first talk and site, sketch, working drawings, permit, construction. What you have after each step and how long it takes.",
        "hotels_title": "Hotel and resort design",
        "hotels_page_title": "Hotel and resort architects in Georgia — Kurdiani Architects",
        "hotels_description": "Six hotels and resorts in Kakheti, Kobuleti, Bakuriani and at Kutaisi airport, from 8 to 300 rooms. What shapes a hotel, how long its design takes and what it costs.",
        "hotels_link": "Our hotels and resorts",
        "flats_title": "Apartment building design",
        "flats_page_title": "Apartment building architects in Tbilisi — Kurdiani Architects",
        "flats_description": "For developers: a house with 52 flats, sold before it was finished, and two joined towers 120 metres high. How the floors are divided, how long the design takes and what it costs.",
        "flats_link": "How we design apartment buildings",
        "fees_title": "What a building design costs",
        "fees_page_title": "Architect fees in Georgia, per square metre — Kurdiani Architects",
        "fees_description": "The full design of a building with supervision until it is finished costs roughly 65 to 105 lari per square metre. What the sketch costs, how you pay and what is free.",
        "project_desc": (
            "{title} — an architecture project by Kurdiani Architects, "
            "the Tbilisi practice of Paata and Keti Kurdiani."
        ),
        "locale": "en_US",
        "prev": "Previous project",
        "next": "Next project",
        "site_description": (
            "Paata and Keti Kurdiani, architects in Tbilisi. Apartment buildings, hotels, restaurants, "
            "interiors and reconstruction, from the first sketch to the finished building."
        ),
        "about_description": (
            "Kurdiani Architects, an architecture practice in Tbilisi, Georgia, "
            "led by Paata and Keti Kurdiani."
        ),
    },
    "ka": {
        "scene_alt": "უჯარმა, კურორტი კახეთში, არქიტექტორი პაატა ქურდიანი",
        "elevation_alt": "სასტუმროს პროექტი, ბაკურიანი",
        "hero_title": "პირველი ესკიზიდან დასრულებულ შენობამდე",
        "hero_line": "პაატა და ქეთი ქურდიანი, არქიტექტორები თბილისში. საცხოვრებელი კორპუსები, სასტუმროები, ინტერიერები და მშენებლობა.",
        "studio_title": "არქიტექტურული სტუდია თბილისში",
        "day": "დღე",
        "evening": "საღამო",
        "walk": "დაათვალიერეთ კურორტი უჯარმა",
        "skip_opening": "გამოტოვება",
        "replay": "ანიმაციის ნახვა",
        "all": "ყველა",
        "menu": "მენიუ",
        "studio_alt": "ქურდიანი არქიტექტორები მუშაობის პროცესში თბილისის სტუდიაში",
        "projects": "პროექტები",
        "all_projects": "ყველა პროექტი",
        "home": "მთავარი",
        "projects_title": "პროექტები თბილისსა და საქართველოში — ქურდიანი არქიტექტორები",
        "projects_desc": "ქურდიანი არქიტექტორების შერჩეული პროექტები: სასტუმროები, რესტორნები, ოფისები, საცხოვრებელი სახლები და საზოგადოებრივი შენობები თბილისსა და საქართველოში.",
        "cat_residential": "საცხოვრებელი",
        "cat_hotel": "სასტუმრო",
        "cat_restaurant": "რესტორანი",
        "cat_office": "ოფისი",
        "cat_public": "საზოგადოებრივი",
        "cat_interior": "ინტერიერი",
        "selected_work": "შერჩეული პროექტები",
        "services": "მომსახურება",
        "service_list": "არქიტექტურა|კონცეფცია|ინტერიერის დიზაინი|რეკონსტრუქცია და რენოვაცია|მშენებლობა",
        "skip_to_content": "შიგთავსზე გადასვლა",
        "close_menu": "მენიუს დახურვა",
        "menu_primary": "მთავარი",
        "menu_mobile": "მობილური მენიუ",
        "view_image": "გადიდება",
        "play": "ჩართვა",
        "quote": "„{}“",
        "lightbox": "სურათების დათვალიერება",
        "prev_image": "წინა სურათი",
        "next_image": "შემდეგი სურათი",
        "close": "დახურვა",
        "work": "პროექტები",
        "about": "ჩვენ შესახებ",
        "call": "დარეკვა",
        "contact": "კონტაქტი",
        "about_title": "პაატა და ქეთი ქურდიანი",
        "kutaisi_btn": "ქუთაისის პროექტი",
        "not_found": "გვერდი ვერ მოიძებნა",
        "lost": "ეს გვერდი გეგმაზე არ არის",
        "lost_sub": "ყველა ოთახი შევამოწმეთ.",
        "brand": "ქურდიანი არქიტექტორები",
        "home_title": "არქიტექტურული სტუდია თბილისში — ქურდიანი არქიტექტორები",
        "about_page_title": "პაატა და ქეთი ქურდიანი — ქურდიანი არქიტექტორები, თბილისი",
        "how_title": "როგორ ვმუშაობთ",
        "how_page_title": "როგორ ვმუშაობთ: ნაკვეთიდან დასრულებულ შენობამდე — ქურდიანი არქიტექტორები",
        "how_description": "პროექტის ხუთი ნაბიჯი: საუბარი და ნაკვეთი, ესკიზი, სამუშაო ნახაზები, ნებართვა, მშენებლობა. რას იღებთ თითო ნაბიჯის ბოლოს და რამდენ ხანს გრძელდება.",
        "hotels_title": "სასტუმროებისა და კურორტების პროექტირება",
        "hotels_page_title": "სასტუმროს პროექტირება საქართველოში — ქურდიანი არქიტექტორები",
        "hotels_description": "ექვსი სასტუმრო და კურორტი კახეთში, ქობულეთში, ბაკურიანსა და ქუთაისის აეროპორტთან, 8-დან 300 ნომრამდე. რა განსაზღვრავს სასტუმროს ფორმას, რამდენ ხანს გრძელდება პროექტირება და რა ღირს.",
        "hotels_link": "ჩვენი სასტუმროები და კურორტები",
        "flats_title": "მრავალბინიანი სახლების პროექტირება",
        "flats_page_title": "მრავალბინიანი საცხოვრებელი სახლის პროექტი თბილისში — ქურდიანი არქიტექტორები",
        "flats_description": "დეველოპერებისთვის: 52-ბინიანი სახლი, რომელიც დასრულებამდე გაიყიდა, და 120 მეტრის სიმაღლის ორი შეერთებული კოშკი. როგორ ნაწილდება სართულები, რამდენ ხანს გრძელდება პროექტირება და რა ღირს.",
        "flats_link": "როგორ ვაპროექტებთ მრავალბინიან სახლებს",
        "fees_title": "რა ღირს არქიტექტურული პროექტი",
        "fees_page_title": "არქიტექტურული პროექტის ფასი საქართველოში — ქურდიანი არქიტექტორები",
        "fees_description": "შენობის სრული პროექტი, მშენებლობის ზედამხედველობასთან ერთად, კვადრატულ მეტრზე დაახლოებით 65-დან 105 ლარამდე ღირს. რა ღირს ესკიზი, როგორ იხდით და რა არის უფასო.",
        "project_desc": (
            "{title} — არქიტექტურული პროექტი. ქურდიანი არქიტექტორები, "
            "პაატა და ქეთი ქურდიანების სტუდია თბილისში."
        ),
        "locale": "ka_GE",
        "prev": "წინა პროექტი",
        "next": "შემდეგი პროექტი",
        "site_description": (
            "პაატა და ქეთი ქურდიანი, არქიტექტორები თბილისში. საცხოვრებელი კორპუსები, სასტუმროები, რესტორნები, "
            "ინტერიერები და რეკონსტრუქცია — პირველი ესკიზიდან დასრულებულ შენობამდე."
        ),
        "about_description": (
            "ქურდიანი არქიტექტორები — არქიტექტურული სტუდია თბილისში, "
            "პაატა და ქეთი ქურდიანების ხელმძღვანელობით."
        ),
    },
    "ru": {
        "scene_alt": "Уджарма, курорт в Кахетии, архитектор Паата Курдиани",
        "elevation_alt": "Проект гостиницы, Бакуриани",
        "hero_title": "От первого эскиза до готового здания",
        "hero_line": "Паата и Кети Курдиани, архитекторы в Тбилиси. Жилые комплексы, гостиницы, интерьеры и строительство.",
        "studio_title": "Архитектурное бюро в Тбилиси",
        "day": "День",
        "evening": "Вечер",
        "walk": "Осмотреть курорт Уджарма",
        "skip_opening": "Пропустить",
        "replay": "Показать анимацию",
        "all": "Все",
        "menu": "Меню",
        "studio_alt": "Kurdiani Architects за работой в тбилисской студии",
        "projects": "Проекты",
        "all_projects": "Все проекты",
        "home": "Главная",
        "projects_title": "Проекты в Тбилиси и по всей Грузии — Kurdiani Architects",
        "projects_desc": "Избранные проекты Kurdiani Architects: гостиницы, рестораны, офисы, жилые дома и общественные здания в Тбилиси и по всей Грузии.",
        "cat_residential": "Жильё",
        "cat_hotel": "Гостиница",
        "cat_restaurant": "Ресторан",
        "cat_office": "Офис",
        "cat_public": "Общественное",
        "cat_interior": "Интерьер",
        "selected_work": "Избранные проекты",
        "services": "Услуги",
        "service_list": "Архитектура|Концепция|Дизайн интерьеров|Реконструкция и реновация|Строительство",
        "skip_to_content": "Перейти к содержанию",
        "close_menu": "Закрыть меню",
        "menu_primary": "Основное",
        "menu_mobile": "Мобильное меню",
        "view_image": "Увеличить",
        "play": "Смотреть",
        "quote": "«{}»",
        "lightbox": "Просмотр изображений",
        "prev_image": "Предыдущее изображение",
        "next_image": "Следующее изображение",
        "close": "Закрыть",
        "work": "Проекты",
        "about": "О нас",
        "call": "Позвонить",
        "contact": "Контакты",
        "about_title": "Паата и Кети Курдиани",
        "kutaisi_btn": "Проект в Кутаиси",
        "not_found": "Страница не найдена",
        "lost": "Этой страницы нет на плане",
        "lost_sub": "Мы заглянули в каждую комнату.",
        "brand": "Kurdiani Architects",
        "home_title": "Архитекторы в Тбилиси — архитектурное бюро Kurdiani Architects",
        "about_page_title": "Паата и Кети Курдиани — Kurdiani Architects, Тбилиси",
        "how_title": "Как мы работаем",
        "how_page_title": "Как мы работаем: от участка до готового здания — Kurdiani Architects",
        "how_description": "Пять шагов проекта в Kurdiani Architects: разговор и участок, эскиз, рабочие чертежи, разрешение, стройка. Что у вас на руках после каждого шага и сколько он занимает.",
        "hotels_title": "Проектирование гостиниц и курортов",
        "hotels_page_title": "Проектирование гостиниц и курортов в Грузии — Kurdiani Architects",
        "hotels_description": "Шесть гостиниц и курортов в Кахетии, Кобулети, Бакуриани и у аэропорта Кутаиси, от 8 до 300 номеров. Что задаёт форму гостиницы, сколько длится проектирование и сколько оно стоит.",
        "hotels_link": "Наши гостиницы и курорты",
        "flats_title": "Проектирование жилых домов",
        "flats_page_title": "Проектирование многоквартирных домов в Тбилиси — Kurdiani Architects",
        "flats_description": "Для девелоперов: дом на 52 квартиры, проданный до окончания стройки, и две соединённые башни высотой 120 метров. Как распределены этажи, сколько длится проектирование и сколько оно стоит.",
        "flats_link": "Как мы проектируем жилые дома",
        "fees_title": "Сколько стоит проект здания",
        "fees_page_title": "Сколько стоит проект здания в Грузии — Kurdiani Architects",
        "fees_description": "Полный проект здания вместе с надзором на стройке стоит примерно от 65 до 105 лари за квадратный метр. Сколько стоит эскиз, как вы платите и что бесплатно.",
        "project_desc": (
            "{title} — архитектурный проект бюро Kurdiani Architects, "
            "студии Пааты и Кети Курдиани в Тбилиси."
        ),
        "locale": "ru_RU",
        "prev": "Предыдущий проект",
        "next": "Следующий проект",
        "site_description": (
            "Паата и Кети Курдиани, архитекторы в Тбилиси. Жилые комплексы, гостиницы, рестораны, "
            "интерьеры и реконструкция — от первого эскиза до готового здания."
        ),
        "about_description": (
            "Kurdiani Architects — архитектурная практика в Тбилиси, Грузия, "
            "которую ведут Паата и Кети Курдиани."
        ),
    },
}


def t(lang, key):
    """Translated string, falling back to English."""
    return STRINGS.get(lang, {}).get(key) or STRINGS["en"][key]


def icon(paths):
    return (
        '<svg viewBox="0 0 24 24" aria-hidden="true">'
        + paths
        + "</svg>"
    )


PHONE_ICON = icon(
    '<path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.28.67-.36 1.02-.25'
    "1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17"
    " 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02"
    'l-2.2 2.2z"/>'
)
MESSENGER_ICON = icon(
    '<path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.15.26.35.27.57'
    "l.05 1.78c.02.57.6.94 1.12.71l1.98-.87c.17-.07.36-.09.54-.04 1.09.3 2.25.46 3.4.46"
    "5.64 0 10-4.13 10-9.7S17.64 2 12 2zm6 7.46l-2.94 4.66c-.47.74-1.47.93-2.18.4"
    "l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66"
    'c.47-.74 1.47-.93 2.18-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z"/>'
)
WA_ICON = icon(
    '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.06s.89 2.39 1.01 2.56c.12.16 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.28z"/>'
)
GRID_BASE = 260  # justified grid: item width = aspect * GRID_BASE px

# Content fingerprints appended to /css and /js URLs. GitHub Pages serves
# assets with max-age=600, so without these a returning visitor keeps the
# stale stylesheet for ten minutes after a deploy. Set in main().
ASSET_TAGS = {"css": "", "js": ""}


def fingerprint(path):
    with open(path, "rb") as f:
        return hashlib.md5(f.read()).hexdigest()[:8]


# Every picture and film this build stands for in docs/img and docs/video. What
# is there beside them was left by an earlier build, and sweep() takes it away.
MADE = set()


def sweep():
    for sub in ("img", "video"):
        for folder, _, files in os.walk(os.path.join(DOCS, sub)):
            for path in (os.path.join(folder, f) for f in files if not f.startswith(".")):
                if path not in MADE:
                    os.remove(path)
                    print("no longer used, removed:", os.path.relpath(path, DOCS))


def share(slug, keeper):
    """Two pages made from the same pictures and films: docs/ keeps them once, in the
    keeper's folder, and this page looks for them there. content/ keeps both pages
    whole. A folder in which a file differs is left alone."""
    here, there = os.path.join(DOCS, slug), os.path.join(DOCS, keeper)
    shared = []
    for sub in ("pics", "clips", "film"):
        a, b = os.path.join(here, sub), os.path.join(there, sub)
        if not (os.path.isdir(a) and os.path.isdir(b)):
            continue
        names = [f for f in os.listdir(a) if not f.startswith(".")]
        differ = [f for f in names if os.path.exists(os.path.join(b, f))
                  and not filecmp.cmp(os.path.join(a, f), os.path.join(b, f), shallow=False)]
        if differ:
            print(f"{slug}/{sub} is kept twice, not the same as in {keeper}: {', '.join(sorted(differ)[:4])}")
            continue
        for f in names:
            if not os.path.exists(os.path.join(b, f)):
                shutil.move(os.path.join(a, f), os.path.join(b, f))
        shutil.rmtree(a)
        shared.append(sub)
    scripts = [f for f in os.listdir(here) if f.endswith(".js")]
    pages = [os.path.join(DOCS, *url_for(l["code"], slug).strip("/").split("/"), "index.html") for l in LANGS]
    for path in [os.path.join(here, f) for f in scripts] + pages:
        with open(path, encoding="utf-8") as f:
            text = f.read()
        for sub in shared:
            text = text.replace("${root}" + sub + "/", f"/{keeper}/{sub}/").replace(f"/{slug}/{sub}/", f"/{keeper}/{sub}/")
        if path in pages:          # the scripts have changed, so do their addresses
            for f in scripts:
                text = re.sub(rf"(/{slug}/{re.escape(f)}\?v=)\w+", rf"\g<1>{fingerprint(os.path.join(here, f))}", text)
        write(path, text)


# ---------------------------------------------------------------- content

def parse_frontmatter(path):
    """Return (meta dict, body str) from a file with ----delimited frontmatter."""
    text = open(path, encoding="utf-8").read()
    meta, body = {}, text
    m = re.match(r"---\n(.*?)\n---\n?(.*)", text, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        body = m.group(2)
    return meta, body.strip()


@functools.lru_cache(maxsize=None)
def load_projects():
    projects = []
    pdir = os.path.join(CONTENT, "projects")
    for slug in sorted(os.listdir(pdir)):
        d = os.path.join(pdir, slug)
        md = os.path.join(d, "project.md")
        if not os.path.isdir(d) or not os.path.exists(md):
            continue
        meta, body = parse_frontmatter(md)
        imgdir = os.path.join(d, "images")
        images = []
        if os.path.isdir(imgdir):
            images = sorted(
                f for f in os.listdir(imgdir)
                if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
            )
        videos = []
        viddir = os.path.join(d, "videos")
        if os.path.isdir(viddir):
            videos = sorted(f for f in os.listdir(viddir) if f.lower().endswith(".mp4"))
        cover = os.path.join(d, "cover.jpg")
        projects.append({
            "slug": slug,
            "dir": d,
            "titles": {
                "en": meta.get("title", slug),
                "ka": meta.get("title_ka", ""),
                "ru": meta.get("title_ru", ""),
            },
            "category": meta.get("category", ""),
            "year": meta.get("year", ""),
            "order": int(meta.get("order", 9999)),
            "layout": meta.get("layout", ""),
            # which image opens the project, and where to hold it when cropped
            "lead": meta.get("lead", ""),
            "focus": meta.get("focus", ""),
            # a tile can open a self-contained page instead of a project page;
            # {lang} in the address passes on the language of our page
            "link": meta.get("link", ""),
            # its page is made elsewhere and lies ready in content/<slug>/, one
            # index.<lang>.html per language (see sync_church.py)
            "own": bool(meta.get("own", "")),
            # an old project shown anew stands among the new ones: the year to
            # sort by, while `year` stays the true one
            "sort": meta.get("sort", ""),
            # frontmatter is line-based, so a literal \n marks a paragraph break
            "descs": {
                code: (meta.get(key, "") or fallback).replace("\\n", "\n")
                for code, key, fallback in (
                    ("en", "desc", body), ("ka", "desc_ka", ""), ("ru", "desc_ru", "")
                )
            },
            "images": images,
            "videos": videos,
            "cover": cover if os.path.exists(cover) else None,
        })
    # newest work first — a range like "2015–2018" sorts by its completion
    # year, and `order` breaks ties within a year
    def completion(p):
        years = re.findall(r"\d{4}", str(p["sort"] or p["year"]))
        return int(years[-1]) if years else 0
    projects.sort(key=lambda p: (-completion(p), p["order"]))
    return projects


def href_of(project, lang):
    """Where a tile leads: the project's own page here, or its self-contained one."""
    return project["link"].replace("{lang}", lang) or url_for(lang, project["slug"] + "/")


def address_of(project, lang):
    """The same for search engines: a self-contained page has one address."""
    return project["link"].split("?")[0] or url_for(lang, project["slug"] + "/")


def title_of(project, lang):
    return project["titles"].get(lang) or project["titles"]["en"]


def desc_of(project, lang):
    """What a project is, in a sentence or two: the opening line of its story,
    or the text of project.md where there is no story."""
    story = read_story(project, lang)
    text = story["open"] if story else project["descs"].get(lang) or project["descs"]["en"]
    # "36 318 m²" must not break across lines
    return re.sub(r"(?<=\d) (?=\d{3}\b)", "\u00a0", text) if text else text


def read_lang_file(directory, stem, lang):
    """content/<dir>/<stem>.<lang>.html, falling back to English."""
    for code in (lang, "en"):
        path = os.path.join(directory, f"{stem}.{code}.html")
        if os.path.exists(path):
            return open(path, encoding="utf-8").read()
    return ""


# ---------------------------------------------------------------- images

_processed = 0
_skipped = 0

# AVIF at 60 matches the JPEGs' q85 by PSNR (36.8 vs 36.7 dB, measured on 30
# project photos) at about half the bytes. Every JPEG derivative gets an AVIF
# twin beside it; <picture> offers the twin and keeps the JPEG as the fallback.
AVIF_QUALITY = 60


def avif_twin(path):
    return os.path.splitext(path)[0] + ".avif"


@functools.lru_cache(maxsize=None)  # three languages ask for the same picture
def derivative(src, dest, max_width, quality=85):
    """Write a resized JPEG derivative of src and its AVIF twin, skipping
    whichever is already up to date. Returns the JPEG's size."""
    global _processed, _skipped
    twin = avif_twin(dest)
    MADE.update((dest, twin))

    def fresh(path):
        return os.path.exists(path) and os.path.getmtime(path) >= os.path.getmtime(src)

    if fresh(dest) and fresh(twin):
        _skipped += 1
        with Image.open(dest) as im:
            return im.size
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode not in ("RGB", "L"):
            background = Image.new("RGB", im.size, "#ffffff")
            im = im.convert("RGBA")
            background.paste(im, mask=im.split()[-1])
            im = background
        elif im.mode == "L":
            im = im.convert("RGB")
        if im.width > max_width:
            im = im.resize(
                (max_width, round(im.height * max_width / im.width)), Image.LANCZOS
            )
        # an existing JPEG is left byte-for-byte alone when only its twin is
        # missing, so adding AVIF did not rewrite every JPEG in git
        if not fresh(dest):
            im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
        if not fresh(twin):
            im.save(twin, "AVIF", quality=AVIF_QUALITY, speed=6)
        _processed += 1
        return im.size


@functools.lru_cache(maxsize=None)
def ink(src, dest, width, quality=52):
    """A drawing (or any grey map) as a small AVIF for the shader in site.js.
    There is no JPEG twin: a browser without AVIF just shows the photographs.
    The address carries the version: a drawing kept by the browser from before
    the photograph changed would lie over the wrong picture."""
    global _processed, _skipped
    path = os.path.join(DOCS, dest.lstrip("/"))
    MADE.add(path)
    if os.path.exists(path) and os.path.getmtime(path) >= os.path.getmtime(src):
        _skipped += 1
        return f"{dest}?v={fingerprint(path)}"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("L")
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(path, "AVIF", quality=quality, speed=5)
    _processed += 1
    return f"{dest}?v={fingerprint(path)}"


@functools.lru_cache(maxsize=None)
def image_size(path):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im)
        return im.size


def build_image(slug, imgdir, fname):
    """Generate derivatives; return (entries, aspect), where entries is
    [(width, jpeg_url)] smallest first and the last one is the full size."""
    stem = os.path.splitext(fname)[0]
    src = os.path.join(imgdir, fname)
    w, h = image_size(src)
    outdir = os.path.join(DOCS, "img", slug)
    widths = sorted({wd for wd in (600, 1200) if wd < w} | {min(w, 1920)})
    entries = []
    for width in widths:
        eff_w, _ = derivative(src, os.path.join(outdir, f"{stem}-{width}.jpg"), width)
        entries.append((eff_w, f"/img/{slug}/{stem}-{width}.jpg"))
    return entries, w / h


def film(slug, src):
    """Copies a film of a story; its address changes when the film does."""
    dest = os.path.join(DOCS, "video", slug, os.path.basename(src))
    MADE.add(dest)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if not os.path.exists(dest) or fingerprint(dest) != fingerprint(src):
        shutil.copyfile(src, dest)
    return f"/video/{slug}/{os.path.basename(src)}?v={fingerprint(dest)}"


def picture(entries, src, sizes, attrs):
    """An <img> wrapped in <picture> so browsers that read AVIF take the
    smaller twins; the rest get the JPEGs. attrs is the img's other markup."""
    jpeg = ", ".join(f"{u} {w}w" for w, u in entries)
    avif = ", ".join(f"{avif_twin(u)} {w}w" for w, u in entries)
    return (f'<picture><source type="image/avif" srcset="{avif}" sizes="{sizes}">'
            f'<img src="{src}" srcset="{jpeg}" sizes="{sizes}" {attrs}></picture>')


def grid_basis(aspect, k=1):
    """An item's base width in the justified grid, as a % of the row.
    k: phones use twice the base, so two photographs across, not four."""
    return min(100, k * aspect * GRID_BASE / 15.76)


def grid_shares(aspects, k=1):
    """Fraction of the row each grid item ends up filling. Bases are
    percentages and flex-grow is proportional to aspect, so rows break and
    fill the same way at every viewport — which means the build can work out
    each image's display width for its sizes attribute. Mirrors flex-wrap:
    an item that would overflow the row starts the next one."""
    shares, row, used = [], [], 0.0

    def close_row():
        free = 100 - sum(grid_basis(a, k) for a in row)
        shares.extend((grid_basis(a, k) + free * a / sum(row)) / 100 for a in row)

    for a in aspects:
        if row and used + grid_basis(a, k) > 100:
            close_row()
            row, used = [], 0.0
        row.append(a)
        used += grid_basis(a, k)
    if row:
        close_row()
    return shares


def grid_sizes(share, phone):
    return f"(max-width: 640px) {math.ceil(phone * 100)}vw, {math.ceil(share * 100)}vw"


# ---------------------------------------------------------------- plates

def lead(p):
    """(entries, aspect, drawing url or None, image index) of the picture a
    project opens with: `lead: NN` in project.md, else image 01, else the
    cover. drawings.py draws the same one."""
    slug, imgdir = p["slug"], os.path.join(p["dir"], "images")
    if p["images"]:
        i = next((n for n, f in enumerate(p["images"])
                  if os.path.splitext(f)[0] == p["lead"]), 0)
        entries, aspect = build_image(slug, imgdir, p["images"][i])
    else:
        i, entries = -1, []
        w, h = image_size(p["cover"])
        for width in (640, 1280):
            eff, _ = derivative(p["cover"], os.path.join(DOCS, "img", slug, f"cover-{width}.jpg"), width)
            entries.append((eff, f"/img/{slug}/cover-{width}.jpg"))
        aspect = w / h
    src = os.path.join(p["dir"], "drawing.png")
    drawn = None
    if os.path.exists(src):
        drawn = (ink(src, f"/img/{slug}/ink-800.avif", 800),
                 ink(src, f"/img/{slug}/ink-1600.avif", 1600))
    return entries, aspect, drawn, i


def plate(p, lang, sizes, rise, large=False, extra="", loading="lazy", first=False):
    """The project's photograph with its drawing alongside. site.js shows the
    drawing first and builds the photo out of it; without the script, or with
    motion turned down, this is simply the photograph.
    rise: scroll | view | load | hover — what sets the building going.
    first: in sight on arrival, so the drawing does not wait for the script."""
    entries, _, drawn, _ = lead(p)
    attrs = f' data-ink="{drawn[1 if large else 0]}" data-rise="{rise}"' if drawn else ""
    style = ([f'--at:{p["focus"]}'] if p["focus"] else []) + ([f"--first:url({drawn[1 if large else 0]})"] if first and drawn else [])
    at = f' style="{";".join(style)}"' if style else ""
    img = picture(entries, entries[min(1, len(entries) - 1)][1], sizes,
                  f'alt="{html.escape(title_of(p, lang))}" loading="{loading}" decoding="async"'
                  + (f" {extra}" if extra else ""))
    return f'<figure class="plate"{attrs}{at}>{img}</figure>'


def lede(text, limit=210):
    """The first whole sentences of a description, up to about limit."""
    out = ""
    for sentence in re.findall(r"[^.!?]+[.!?]+[”»“)]*\s*", text.split("\n")[0] + " "):
        if out and len(out) + len(sentence) > limit:
            break
        out += sentence
    return out.strip()


def meta_line(p, lang):
    cat = t(lang, "cat_" + p["category"]) if p["category"] else ""
    return " · ".join(x for x in (cat, p["year"]) if x)


# ---------------------------------------------------------------- html

def url_for(lang, path=""):
    """Site-absolute URL for a page in a given language ('' = home)."""
    prefix = next(l["prefix"] for l in LANGS if l["code"] == lang)
    return f"{prefix}/{path}"


def language_entry(to=None, kept=""):
    """Script for <head>: the language a visitor arrives in.

    GitHub Pages does not tell the country, so the clock of the device decides
    (time zone Asia/Tbilisi), or a browser set to Georgian. What was chosen in a
    menu or a list is remembered and goes first. It acts only on arrival at an
    address that names no language: never on /en/ or ?lang=, never on the way
    from one page of the site to another. Search engines are left alone, because
    Google comes from America and would lose the Georgian pages.
    to: language -> address, for a page with an address per language.
    kept: the storage name such a choice has on a page with one address for all."""
    return ("<script>(()=>{const A=%s,K=%s,L=location,T=f=>{try{return f()}catch{}},"
            "keep=v=>T(()=>localStorage.setItem('lang',v));"
            "addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[hreflang]');if(a)keep(a.hreflang)},true);"
            "addEventListener('change',e=>{if(e.target.id==='lang')keep(e.target.value)},true);"
            # Analytics should still learn where a visitor came from before being sent on
            "const r=T(()=>sessionStorage.getItem('came-from'));if(r){T(()=>sessionStorage.removeItem('came-from'));"
            "window.dataLayer=window.dataLayer||[];(function(){dataLayer.push(arguments)})('set',{page_referrer:r})}"
            "if(!A||new URLSearchParams(L.search).has('lang')||!K&&document.referrer.startsWith(L.origin+'/')"
            "||/(google|bing|yandex|apple|duckduck|baidu|petal|ahrefs|semrush)(bot|spider)|Google-InspectionTool|Lighthouse|crawler/i.test(navigator.userAgent))return;"
            "let l=T(()=>localStorage.getItem('lang'));"
            "if(!A[l])l=T(()=>Intl.DateTimeFormat().resolvedOptions().timeZone)==='Asia/Tbilisi'||/^ka\\b/i.test(navigator.language)?'ka':%s;"
            "if(K){try{localStorage.setItem(K,l)}catch{const u=new URL(L);u.searchParams.set('lang',l);history.replaceState(null,'',u)}}"
            "else if(A[l]!==L.pathname){document.documentElement.style.visibility='hidden';window['ga-disable-%s']=true;"
            "T(()=>sessionStorage.setItem('came-from',document.referrer));L.replace(A[l]+L.search+L.hash)}"
            "})()</script>") % (json.dumps(to), json.dumps(kept), json.dumps(OTHERS_LANG), GA_MEASUREMENT_ID)


def head(lang, title, path, og_image=None, description=None, og_type="website",
         jsonld=None, alternates=True, preload=""):
    """path is the page path without language prefix ('' = home)."""
    canonical = f"{DOMAIN}{url_for(lang, path)}"
    desc = description or t(lang, "site_description")
    image = og_image or f"{DOMAIN}/img/about/portrait-1200.jpg"

    # only pages that genuinely exist in every language may advertise
    # alternates — the 404 page is served from the root only
    alts = ""
    if alternates:
        alts = "\n".join(
            f'  <link rel="alternate" hreflang="{l["code"]}" '
            f'href="{DOMAIN}{url_for(l["code"], path)}">'
            for l in LANGS
        )
        alts += (f'\n  <link rel="alternate" hreflang="x-default" '
                 f'href="{DOMAIN}{url_for(OTHERS_LANG, path)}">')
    entry = language_entry({l["code"]: url_for(l["code"], path) for l in LANGS if l["code"] not in HIDDEN_LANGS}
                           if alternates and lang == DEFAULT_LANG else None)

    other_locales = "\n".join(
        f'  <meta property="og:locale:alternate" content="{t(l["code"], "locale")}">'
        for l in LANGS if l["code"] != lang
    )

    # Preload the face that renders this language's body copy, so the first
    # paint isn't held up switching from the fallback font.
    preload_font = ("/fonts/NotoSansGeorgian-georgian-variable.woff2" if lang == "ka"
                    else "/fonts/Jost-variable.woff2")

    structured = ""
    if jsonld:
        structured = ('\n  <script type="application/ld+json">'
                      + json.dumps(jsonld, ensure_ascii=False, separators=(",", ":"))
                      + "</script>")

    ga = "\n  " + ga_snippet() if GA_MEASUREMENT_ID else ""
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
  <meta charset="utf-8">
  {entry}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="theme-color" content="#eff0ed">
  <link rel="canonical" href="{canonical}">
{alts}
  <meta property="og:type" content="{og_type}">
  <meta property="og:site_name" content="{html.escape(t(lang, "brand"))}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{image}">
  <meta property="og:locale" content="{t(lang, "locale")}">
{other_locales}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{html.escape(title)}">
  <meta name="twitter:description" content="{html.escape(desc)}">
  <meta name="twitter:image" content="{image}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" as="font" type="font/woff2" href="{preload_font}" crossorigin>
{preload}  <link rel="stylesheet" href="/css/main.css?v={ASSET_TAGS['css']}">
  <script>if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&window.WebGL2RenderingContext)document.documentElement.className='draws'</script>{structured}{ga}
</head>
<body>"""


def organization_ld(lang):
    """The practice itself — reused as publisher/creator across page types."""
    return {
        "@type": "ArchitecturalService",
        "@id": f"{DOMAIN}/#organization",
        "name": t(lang, "brand"),
        "alternateName": "Kurdiani Architects",
        "url": DOMAIN + url_for(lang),
        "image": f"{DOMAIN}/img/about/portrait-1200.jpg",
        "logo": f"{DOMAIN}/apple-touch-icon.png",
        "description": t(lang, "site_description"),
        "telephone": PHONE_NUMBER,
        "email": "paata@kurdiani.ge",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "Aleksidze str. N 6, 52 B",
            "addressLocality": "Tbilisi",
            "postalCode": "0193",
            "addressCountry": "GE",
        },
        "areaServed": {"@type": "Country", "name": "Georgia"},
        "founder": {
            "@type": "Person",
            "name": "Paata Kurdiani",
            "jobTitle": "Chief Architect",
        },
        "sameAs": ["https://www.facebook.com/kurdiani.ge"],
        "knowsLanguage": ["ka", "ru", "en"],
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": t(lang, "services"),
            "itemListElement": [
                {
                    "@type": "Offer",
                    "itemOffered": {"@type": "Service", "name": name,
                                    "serviceType": name,
                                    "provider": {"@id": f"{DOMAIN}/#organization"},
                                    "areaServed": {"@type": "Country", "name": "Georgia"}},
                }
                for name in t(lang, "service_list").split("|")
            ],
        },
    }


def graph(lang, *nodes):
    return {"@context": "https://schema.org", "@graph": list(nodes)}


def breadcrumb_ld(lang, trail):
    """trail: [(name, path), ...] where path is language-less ('' = home)."""
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i,
                "name": name,
                "item": f"{DOMAIN}{url_for(lang, path)}",
            }
            for i, (name, path) in enumerate(trail, start=1)
        ],
    }


def contact_links(lang, cls=""):
    """Call, WhatsApp, Messenger. The name is always in the markup; the header
    shows only the icon."""
    c = f' class="{cls}"' if cls else ""
    return (
        f'<a{c} href="tel:{PHONE_NUMBER}" title="{t(lang, "call")}">'
        f'{PHONE_ICON}<span>{t(lang, "call")}</span></a>'
        f'<a{c} href="https://wa.me/{WHATSAPP_NUMBER}" target="_blank" rel="noopener" '
        f'title="WhatsApp">{WA_ICON}<span>WhatsApp</span></a>'
        f'<a{c} href="{MESSENGER_URL}" target="_blank" rel="noopener" '
        f'title="Messenger">{MESSENGER_ICON}<span>Messenger</span></a>'
    )


def lang_links(lang, path, cls=""):
    """GE / EN / RU links pointing at the same page in each language."""
    c = f' class="{cls}"' if cls else ""
    return "".join(
        f'<a{c} href="{url_for(l["code"], path)}" hreflang="{l["code"]}"'
        + (' aria-current="true"' if l["code"] == lang else "") + f'>{l["label"]}</a>'
        for l in LANGS if l["code"] not in HIDDEN_LANGS
    )


def _flag(body):
    return f'<svg class="flag" viewBox="0 0 60 40" aria-hidden="true">{body}</svg>'


# The two languages a visitor can choose: flag, code, and the name each calls itself
_SMALL_CROSS = ("M-1.7-4.2Q0-3.9 1.7-4.2Q.9-2.5.9-.9Q2.5-.9 4.2-1.7Q3.9 0 4.2 1.7Q2.5.9.9.9Q.9 2.5 1.7 4.2Q0 3.9-1.7 4.2"
                "Q-.9 2.5-.9.9Q-2.5.9-4.2 1.7Q-3.9 0-4.2-1.7Q-2.5-.9-.9-.9Q-.9-2.5-1.7-4.2Z")
CHOICES = {
    "ka": (_flag('<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#da291c" d="M26 0h8v16h26v8H34v16h-8V24H0v-8h26z"/>'
                 + "".join(f'<path fill="#da291c" transform="translate({x} {y})" d="{_SMALL_CROSS}"/>'
                           for x in (13, 47) for y in (8, 32))), "GE", "ქართული"),
    "en": (_flag('<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40M60 0 0 40"/>'
                 '<path fill="#c8102e" d="m0 0 30 20v2.7L0 2.7zM30 20l30 20v-2.7L30 17.3zM60 0 30 20v-2.7l30-20zM30 20 0 40v2.7l30-20z"/>'
                 '<path stroke="#fff" stroke-width="13" d="M0 20h60M30 0v40"/><path stroke="#c8102e" stroke-width="8" d="M0 20h60M30 0v40"/>'),
           "EN", "English"),
}


def other_language(lang, path):
    """One button for phones: the flag and the code of the language one can
    change to, on the same page."""
    to = "en" if lang == "ka" else "ka"
    flag, code, name = CHOICES[to]
    return (f'<a class="lang-go" href="{url_for(to, path)}" hreflang="{to}" lang="{to}" '
            f'title="{name}" aria-label="{code}, {name}">{flag}<span>{code}</span></a>')


# The same button on a page made elsewhere that offers these two languages in a
# list. It sits beside the list and works through it; on phones it takes its place.
LANG_GO = ('<button type="button" id="lang-go" hidden>'
           + "".join(f'<span lang="{c}" title="{name}">{flag}{code}</span>' for c, (flag, code, name) in CHOICES.items())
           + '</button><style>#lang-go{display:none}@media(max-width:760px){select#lang:has(+#lang-go:not([hidden])){display:none}'
           '#lang-go:not([hidden]){display:block;padding:0 16px 0 14px;min-height:48px;border-radius:99px;white-space:nowrap}'
           '#lang-go span{display:flex;align-items:center;gap:8px}#lang-go .flag{width:21px;height:14px;border-radius:2px;flex:none}'
           'html:lang(ka) #lang-go [lang=ka],html:not(:lang(ka)) #lang-go [lang=en]{display:none}}</style>'
           "<script>(()=>{const s=document.getElementById('lang'),b=document.getElementById('lang-go');b.hidden=false;"
           "b.addEventListener('click',()=>{s.value=document.documentElement.lang==='ka'?'en':'ka';"
           "s.dispatchEvent(new Event('change',{bubbles:true}))})})()</script>")


def languages(file, hide=True, to=None, kept=""):
    """Languages of a page made elsewhere. Its <select>: the order of LANGS, the
    page's own language chosen, HIDDEN_LANGS left out. An address that asks for a
    hidden language still opens in it, so the list has to be able to name it.
    And the language on arrival: see language_entry for to and kept."""
    with open(file, encoding="utf-8", newline="") as f:
        text = f.read()
    own = re.search(r'<html[^>]*\blang="?(\w+)', text)[1]
    found = re.findall(r'(<select id="lang"[^>]*>)(.*?)(</select>)', text, re.S)
    if len(found) != 1:
        sys.exit(f"{file}: expected one language list, found {len(found)}")
    start, body, end = found[0]
    names = dict(re.findall(r'<option value="(\w+)"[^>]*>([^<]*)</option>', body))
    if set(names) != {l["code"] for l in LANGS}:
        sys.exit(f"{file}: unexpected languages in the list: {sorted(names)}")
    hidden = HIDDEN_LANGS if hide else set()
    options = "".join(
        f'<option value="{c}"{" selected" if c == own else ""}{" hidden" if c in hidden else ""}>{names[c]}</option>'
        for c in (l["code"] for l in LANGS) if c not in hidden or c == own)
    script = ""
    if hidden:
        rest = json.dumps({c: names[c] for c in sorted(hidden) if c != own}, ensure_ascii=False)
        script = ("<script>(()=>{const H=%s,u=new URL(location),s=document.getElementById('lang');let l=u.searchParams.get('lang');"
                  "if(H[l]){const o=new Option(H[l],l);o.hidden=true;s.add(o)}" % rest)
        script += "})()</script>"
        script = LANG_GO + script
    with open(file, "w", encoding="utf-8", newline="") as f:
        text = text.replace(start + body + end, start + options + end + script)
        text, n = re.subn(r'<meta charset="utf-8">', lambda m: m[0] + language_entry(to, kept), text, count=1)
        if not n:
            sys.exit(f"{file}: no place for the language script")
        others = re.search(rf'<link rel="alternate" hreflang="{OTHERS_LANG}" href="([^"]*)">', text)
        if others:
            text = re.sub(r'(<link rel="alternate" hreflang="x-default" href=")[^"]*', lambda m: m[1] + others[1], text)
        f.write(text)


def studio_mark(file):
    """The studio on a page made elsewhere: its mark and name join the way back,
    in the place they have on every other page (css/shell.css). The way back
    returns to where one came from, the mark leads to the home page. Both addresses
    stand in the page itself, because in a new tab no script on the click helps; they
    follow the language when it is changed on the spot."""
    with open(file, encoding="utf-8", newline="") as f:
        text = f.read()
    home = url_for(re.search(r'<html[^>]*\blang="?(\w+)', text)[1])
    follow = ("<script>(()=>{const d=document.documentElement,H=%s;let h='%s';new MutationObserver(()=>{const n=H[d.lang];"
              "document.querySelectorAll('#studio a').forEach(a=>{if(a.getAttribute('href')===h)a.setAttribute('href',n)});h=n})"
              ".observe(d,{attributeFilter:['lang']})})()</script>" % (json.dumps({l["code"]: url_for(l["code"]) for l in LANGS}), home))
    text, n = re.subn(
        r'<a id="back" href="/"(.*?</a>)',
        lambda m: (f'<div id="studio"><a id="back" href="{home}"{m[1]}<a class="studio-home" href="{home}" aria-label="{SITE_NAME}">'
                   f'{logo.svg()}<span>{SITE_NAME.replace(" ", "</span> <span>")}</span></a></div>{follow}'),
        text, count=1, flags=re.S)
    text, m = re.subn("</head>", f'<link rel="stylesheet" href="/css/shell.css?v={ASSET_TAGS["shell"]}">\n</head>', text, count=1)
    if not (n and m):
        sys.exit(f"{file}: no way back to put the mark beside")
    with open(file, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def this_year():
    """© and the year. The year is the one of the build, and a page that nobody
    rebuilt after New Year puts it right by itself."""
    return (f'© <span>{datetime.date.today().year}</span><script>(s=>{{const y=new Date().getFullYear();'
            "if(y>+s.textContent)s.textContent=y})(document.currentScript.previousElementSibling)</script>")


def closing(file):
    """The end of a page made elsewhere (css/shell.css): the way to all projects,
    unless the page has one of its own, guides(), and © year and studio. Most of these
    pages change their language in place, so every language is there."""
    with open(file, encoding="utf-8", newline="") as f:
        text = f.read()
    every = "" if "data-all" in text else '<p class="every">' + "".join(
        f'<a lang="{l["code"]}" href="{url_for(l["code"], "projects/")}">{t(l["code"], "all_projects")}'
        '<span aria-hidden="true">&rarr;</span></a>' for l in LANGS) + "</p>"
    if '<div class="fine">' not in text:
        every += '<p class="every guides">' + "".join(guides(l["code"], f' lang="{l["code"]}"') for l in LANGS) + "</p>"
    line = (f'<div class="closing">{every}<p class="rights">{this_year()} <span lang="ka">{t("ka", "brand")}</span>'
            f'<span lang="en">{t("en", "brand")}</span></p></div>')
    # the land page ends with a block of small print; there it belongs into that
    text, n = re.subn(r"(</p>)(</div></footer>)" if '<div class="fine">' in text else "()(</footer>)",
                      lambda m: m[1] + line + m[2], text)
    if n != 1:
        sys.exit(f"{file}: no footer to put the year in")
    with open(file, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def opening_button(file):
    """The button that skips the opening of a page made elsewhere and fills as
    the opening goes (js/opening.js). The cathedral has one of its own; where a
    button leads on into the page after the opening, that one does it; the land
    page gets one beside the pause, and on phones its second button does it."""
    words = "".join(f'<span lang="{c}">{w}</span>' for c, w in
                    (("ka", "გამოტოვება"), ("en", "Skip"), ("ru", "Пропустить")))    # as on the cathedral's page
    with open(file, encoding="utf-8", newline="") as f:
        text = f.read()
    n = 1
    if 'class="go"' in text:
        text, n = re.subn(r'(<a class="go".*?)(</a>)', lambda m: f'{m[1]}<span class="pass">{words}</span>{m[2]}',
                          text, count=1, flags=re.S)
    elif 'class="quiet skip"' not in text:
        text, n = re.subn(r'<div class="ctl">', lambda m: f'{m[0]}<button type="button" class="pass-go pass">{words}</button>',
                          text, count=1)
        text, k = re.subn(r'<a class="btn"( href="#location">.*?)</a>', lambda m: f'<a class="btn go"{m[1]}<span class="pass">{words}</span></a>',
                          text, count=1, flags=re.S)
        n = n and k
    text, m = re.subn("</body>", f'<script src="/js/opening.js?v={ASSET_TAGS["opening"]}"></script></body>', text, count=1)
    if not (n and m):
        sys.exit(f"{file}: no opening to put a button on")
    with open(file, "w", encoding="utf-8", newline="") as f:
        f.write(text)


CLOSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>'




def header_nav(lang, active, path=""):
    def link(key, href, label, cls=""):
        cur = ' aria-current="page"' if active == key else ""
        c = f' class="{cls}"' if cls else ""
        return f'<a{c} href="{href}"{cur}>{html.escape(t(lang, label))}</a>'

    def pages(cls=""):
        return (link("projects", url_for(lang, "projects/"), "projects", cls)
                + link("how", url_for(lang, HOW), "how_title", cls)
                + link("about", url_for(lang, "about/"), "about", cls)
                + link("kutaisi", KUTAISI_LINKS[lang], "kutaisi_btn", cls))

    return f"""
  <a class="skip-link" href="#main">{html.escape(t(lang, "skip_to_content"))}</a>
  <header>
    <a class="logo" href="{url_for(lang)}">{logo.svg()}<span>{SITE_NAME.replace(" ", "</span> <span>")}</span></a>
    <nav class="site-nav pill" aria-label="{html.escape(t(lang, "menu_primary"))}">
      {other_language(lang, path)}{pages("wide")}{link("contact", "#contact", "contact", "wide special")}<i class="wide"></i>{contact_links(lang, "icon")}<i class="wide"></i>{lang_links(lang, path, "lang wide")}
      <button class="menu-open" type="button" aria-expanded="false" aria-controls="menu"><span>{html.escape(t(lang, "menu"))}</span></button>
    </nav>
    <dialog id="menu" aria-label="{html.escape(t(lang, "menu_mobile"))}">
      <button class="menu-close" type="button" aria-label="{html.escape(t(lang, "close_menu"))}">{CLOSE_SVG}</button>
      <nav class="menu-links" aria-label="{html.escape(t(lang, "menu_mobile"))}">
        {link("home", url_for(lang), "home")}{pages()}
        <div class="menu-lang">{lang_links(lang, path)}</div>
      </nav>
      <div class="pill menu-call">{contact_links(lang)}</div>
    </dialog>
  </header>
  <main id="main" tabindex="-1">"""


def scene_dir(name):
    return os.path.join(CONTENT, "home", "scene", name)


def guides(lang, tag=""):
    """The pages a client looks for before calling: how the work goes, what a design
    costs, apartment buildings, hotels. They stand at the foot of every page (owner's wish, 2026-12-28),
    because from a project one never came past them. tag: for pages in many languages."""
    return "".join(f'<a{tag} href="{url_for(lang, path)}">{html.escape(t(lang, key))}</a>'
                   for path, key in ((HOW, "how_title"), (FEES, "fees_title"), (FLATS, "flats_title"), (HOTELS, "hotels_title")))


def footer(lang):
    contact = read_lang_file(CONTENT, "footer", lang).replace('<div class="footer-name">', f'<div class="footer-name">{this_year()} ', 1)
    call = re.search(r'<p class="cta-line">(.*?)</p>',
                     read_lang_file(os.path.join(CONTENT, "home"), "intro", lang), re.S)
    night = ""
    if os.path.exists(scene_dir("night.jpg")):
        entries = []
        for width in (1000, 1600, 2560):
            w, _ = derivative(scene_dir("night.jpg"),
                              os.path.join(DOCS, "img", "scene", f"night-{width}.jpg"), width)
            entries.append((w, f"/img/scene/night-{width}.jpg"))
        w, h = image_size(scene_dir("night.jpg"))
        night = ('<div class="night-house">'
                 + picture(entries, entries[0][1], "max(100vw, 760px)",
                           f'alt="" width="{w}" height="{h}" loading="lazy" decoding="async"')
                 + "</div>")
    # labels the lightbox needs at runtime, in the page's language
    i18n = json.dumps(
        {k: t(lang, v) for k, v in (
            ("lightbox", "lightbox"), ("prev", "prev_image"),
            ("next", "next_image"), ("close", "close"),
        )},
        ensure_ascii=False,
    )
    beacon = ""
    if CF_BEACON_TOKEN:
        beacon = (
            "\n  <script type='module' "
            "src='https://static.cloudflareinsights.com/beacon.min.js' "
            f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'></script>"
        )
    return f"""
  </main>
  <footer class="site-footer" id="contact">
    <div class="wrap night-top">
      <p class="title night-call">{call.group(1) if call else ""}</p>
      <div class="pill">{contact_links(lang)}</div>
      <nav class="footer-links" aria-label="{html.escape(t(lang, "services"))}">{guides(lang)}</nav>
      <div class="footer-cols">
        {contact}
      </div>
    </div>
    {night}
  </footer>
  <script>window.__i18n={i18n};</script>
  <script src="/js/site.js?v={ASSET_TAGS['js']}" onerror="document.documentElement.className=''"></script>{beacon}
</body>
</html>"""


def parse_layout(layout, n_images):
    """Return ordered module list [(kind, payload)] from a layout string."""
    if not layout.strip():
        return [("grid", list(range(1, n_images + 1)))] if n_images else []
    modules = []
    for token in layout.split():
        kind, _, arg = token.partition(":")
        if kind == "grid":
            a, _, b = arg.partition("-")
            modules.append(("grid", list(range(int(a), int(b or a) + 1))))
        elif kind == "full":
            modules.append(("full", int(arg)))
        elif kind == "video":
            modules.append(("video", int(arg)))
        else:
            raise ValueError(f"unknown layout token {token!r}")
    return modules


def read_story(p, lang):
    """content/projects/<slug>/story.<lang>.txt, falling back to English: the
    project told in chapters. One block a line:
        > the sentence the page opens with
        ## Heading                  starts a chapter; plain lines are its text
        " Words | Name              a quotation; a third part stands under the name
        [04] Caption                a picture from images/, the whole width
        [03 side] / [05 small]      beside the text / no wider than the text
        [05 half]                   half the width; two of them stand in a row
        [02 1.9 62%]                cropped to 1.9:1, held at 62% of its height
                                    (40% 62%: and at 40% of its width)
        [05 06] Caption | One | Two two pictures of the same view, one over the
                                    other, with an edge to pull between them
        [a.svg b.svg] One | Two     drawings from schemes.py, side by side; one
                                    alone takes the whole width, or that of the
                                    text if it is no wide one
        [dome.svg] One | Two | Three   one that moves (moves.js): its
                                    caption, then the words on its controls
        [kit.mp4 02] One | Two | Three   a film with a slider (moves.js) that
                                    ends in picture 02, or in kit-end.jpg if no
                                    number is given; kit-s.mp4 is for phones,
                                    kit-first.jpg stands until the film is there
        = Name | Value              a line of the facts at the end
    {words|slug} in a paragraph links to another project, {words|https://…} to
    another site."""
    for code in (lang, "en"):
        path = os.path.join(p["dir"], f"story.{code}.txt")
        if os.path.exists(path):
            break
    else:
        return None
    story = {"open": "", "chapters": [], "facts": []}
    for line in filter(None, map(str.strip, open(path, encoding="utf-8"))):
        kind, rest = line[0], line[1:].strip()
        if kind == ">":
            story["open"] = rest
        elif line.startswith("##"):
            story["chapters"].append((line[2:].strip(), []))
        elif kind == "=":
            story["facts"].append([x.strip() for x in rest.split("|", 1)])
        elif kind == "[":
            what, _, caption = rest.partition("]")
            story["chapters"][-1][1].append(("fig", what.split(), [x.strip() for x in caption.split("|")]))
        elif kind == '"':
            story["chapters"][-1][1].append(("quote", *[x.strip() for x in rest.split("|", 2)]))
        else:
            story["chapters"][-1][1].append(("text", line))
    return story


def rich(words, lang):
    """Escaped text; {words|slug} leads to another project, {words|/ujarma/walk/} to
    a page that holds all its languages itself, {words|https://…} to another site,
    {words|#name} to a chapter of the same page."""
    def where(x):
        if x.startswith("https://"):
            return f'{x}" target="_blank" rel="noopener'
        if x[0] == "#":
            return x
        return f"{x}?lang={lang}" if x[0] == "/" else url_for(lang, x + "/")
    return re.sub(r"\{([^|{}]+)\|(https://[^\s{}|]+|/[\w/-]+/|#?[\w-]+)\}",
                  lambda m: f'<a href="{where(m.group(2))}">{m.group(1)}</a>', html.escape(words))


def render_story(p, lang, story, built):
    """The chapters of read_story() as HTML."""
    esc, title, slug = html.escape, title_of(p, lang), p["slug"]
    by_stem = {os.path.splitext(f)[0]: built[i] for i, f in enumerate(p["images"], start=1)} | p.get("borrowed", {})

    def figure(what, captions):
        if what[0].endswith(".svg"):
            cells = "".join(
                f'<figure>{open(os.path.join(p["dir"], name), encoding="utf-8").read().strip()}'
                f"<figcaption>{esc(cap)}</figcaption></figure>"
                for name, cap in zip(what, captions))
            one = "" if len(what) > 1 else " wide" if re.search(r'viewBox="\S+ \S+ 1200 ', cells) else " one"
            moves = ""
            live = "<svg data-moves" in cells
            if live:                                            # more captions name its controls
                moves = f' data-words="{esc("|".join(captions[len(what):]))}"'
                cells += f'<script src="/js/moves.js?v={ASSET_TAGS["moves"]}" defer></script>'
            return f'<div class="schemes{one}"{moves}>{cells}</div>', "schemes"
        if what[0].endswith(".mp4"):
            stem = what[0][:-4]
            src = {k: film(slug, os.path.join(p["dir"], f"{stem}{k}.mp4")) for k in ("", "-s")}
            entries, ar = by_stem[what[1]] if len(what) > 1 else build_image(slug, p["dir"], f"{stem}-end.jpg")
            first, _ = build_image(slug, p["dir"], f"{stem}-first.jpg")
            last = picture(entries, entries[-1][1], "100vw", f'data-lightbox="{entries[-1][1]}" role="button" tabindex="0" '
                           f'aria-label="{esc(captions[-1])} — {esc(t(lang, "view_image"))}" alt="{esc(captions[0])}" loading="lazy" decoding="async"')
            start = picture(first, first[0][1], "100vw", 'alt="" loading="lazy" decoding="async"')
            return (f'<figure class="shot whole film" style="--ar:{ar:.4f}" data-words="{esc("|".join(captions[1:]))}" data-play="{esc(t(lang, "play"))}">'
                    f'<div class="reel">{last}<div class="first">{start}</div><video muted playsinline preload="none" tabindex="-1" aria-hidden="true" '
                    f'data-src="{src[""]}" data-small="{src["-s"]}"></video></div><figcaption>{esc(captions[0])}</figcaption></figure>'
                    f'<script src="/js/moves.js?v={ASSET_TAGS["moves"]}" defer></script>'), "whole"
        entries, ar = by_stem[what[0]]
        if len(what) > 1 and what[1] in by_stem:                # site.js pulls the edge
            over = "".join(picture(by_stem[w][0], by_stem[w][0][-1][1], "100vw", f'alt="{esc(word)}" loading="lazy" decoding="async"')
                           for w, word in zip(what, captions[1:]))
            return (f'<figure class="shot whole versus" style="--ar:{ar:.4f};--at:50%"><div class="both">{over}'
                    f'<span>{esc(captions[1])}</span><span>{esc(captions[2])}</span>'
                    f'<input type="range" min="0" max="100" step=".5" value="50" aria-label="{esc(captions[1])} – {esc(captions[2])}"></div>'
                    f"<figcaption>{esc(captions[0])}</figcaption></figure>"), "whole"
        kind = next((w for w in what[1:] if w in ("side", "small", "half")), "whole")
        crop = next((float(w) for w in what[1:] if re.fullmatch(r"[\d.]+", w)), ar)
        at = [w for w in what[1:] if w.endswith("%")] or ["50%"]
        full, native = entries[-1][1], entries[-1][0]
        sizes = {"whole": "100vw", "side": "(max-width: 860px) 100vw, 54vw", "small": "(max-width: 860px) 100vw, 56vw",
                 "half": "(max-width: 640px) 100vw, 48vw"}[kind]
        img = picture(entries, entries[min(1, len(entries) - 1)][1], sizes,
                      f'data-lightbox="{full}" role="button" tabindex="0" '
                      f'aria-label="{esc(captions[0] or title)} — {esc(t(lang, "view_image"))}" '
                      f'alt="{esc(captions[0] or title)}" loading="lazy" decoding="async"')
        cap = f"<figcaption>{esc(captions[0])}</figcaption>" if captions[0] else ""
        width = f";--w:{native}px" if native < 1280 else ""
        return f'<figure class="shot {kind}" style="--ar:{crop:.4f};--at:{" ".join(at if len(at) > 1 else ["50%", *at])}{width}">{img}{cap}</figure>', kind

    out = []
    for heading, blocks in story["chapters"]:
        words, shots, kinds = [], [], set()
        for block in blocks:
            if block[0] == "text":
                words.append(f"<p>{rich(block[1], lang)}</p>")
            elif block[0] == "quote":
                said = "</p><p>".join(map(esc, block[1].split(" // ")))      # a long one has paragraphs
                words.append(f"<blockquote{' class=long' if ' // ' in block[1] else ''}><p>{t(lang, 'quote').format(said)}</p><cite>{'<br>'.join(map(esc, block[2:]))}</cite></blockquote>")
            else:
                shot, kind = figure(block[1], block[2])
                shots.append(shot)
                kinds.add(kind)
        side = " beside" if "side" in kinds else ""
        out.append(f'<section class="chapter{side}"><h2>{esc(heading)}</h2>'
                   f'<div class="words">{"".join(words)}</div>{"".join(shots)}</section>')
    if story["facts"]:
        rows = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in story["facts"])
        out.append(f'<dl class="facts">{rows}</dl>')
    return f'<div class="story">{"".join(out)}</div>'


def project_ld(p, lang, description, images):
    """A project for search engines: what it is, by whom, of which year."""
    title, path = title_of(p, lang), p["slug"] + "/"
    work = {
        "@type": "CreativeWork",
        "@id": f"{DOMAIN}{url_for(lang, path)}#project",
        "name": title,
        "url": f"{DOMAIN}{url_for(lang, path)}",
        "description": description,
        "inLanguage": lang,
        "creator": {"@id": f"{DOMAIN}/#organization"},
        "image": images,
    }
    # dateCreated must be a date, so a range like "2015–2018" gives its
    # completion year — the same year the grid sorts it by
    years = re.findall(r"\d{4}", str(p["year"]))
    if years:
        work["dateCreated"] = years[-1]
    return graph(lang, organization_ld(lang), work,
                 breadcrumb_ld(lang, [(t(lang, "projects"), "projects/"), (title, path)]))


def described(file, make):
    """The same on a page made elsewhere. make gets the description and the
    picture that stand in its <head>, and says what the page is."""
    with open(file, encoding="utf-8", newline="") as f:
        text = f.read()
    desc, image = (re.search(p, text) for p in (r'<meta name="description" content="([^"]*)"', r'<meta property="og:image" content="([^"]*)"'))
    if not (desc and image) or text.count("</head>") != 1:
        sys.exit(f"{file}: nothing to describe the page with")
    data = json.dumps(make(html.unescape(desc[1]), image[1]), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    with open(file, "w", encoding="utf-8", newline="") as f:
        f.write(text.replace("</head>", f'<script type="application/ld+json">{data}</script>\n</head>'))


def render_project_page(p, lang, nxt):
    slug = p["slug"]
    title = title_of(p, lang)
    imgdir = os.path.join(p["dir"], "images")
    built = {i: build_image(slug, imgdir, f) for i, f in enumerate(p["images"], start=1)}

    entries0, ar0, drawn, first = lead(p)

    story = read_story(p, lang)
    parts = [render_story(p, lang, story, built)] if story else []
    for kind, payload in [] if story else parse_layout(p["layout"], len(p["images"])):
        if kind == "grid":
            # the lead image already opens the page
            payload = [i for i in payload if i != first + 1]
            if not payload:
                continue
            items = []
            aspects = [built[i][1] for i in payload]
            for i, share, phone in zip(payload, grid_shares(aspects), grid_shares(aspects, 2)):
                entries, ar = built[i]
                full = entries[-1][1]
                # percentage base width keeps row grouping identical at every
                # viewport (matches the original's proportional mobile grid)
                img = picture(
                    entries, full, grid_sizes(share, phone),
                    f'data-lightbox="{full}" role="button" tabindex="0" '
                    f'aria-label="{html.escape(title)} — {html.escape(t(lang, "view_image"))} ({i})" '
                    f'alt="{html.escape(title)} ({i})" loading="lazy" decoding="async"',
                )
                items.append(
                    f'<div class="it" style="--b:{grid_basis(ar):.3f}%;--b2:{grid_basis(ar, 2):.3f}%;'
                    f'flex-grow:{ar * GRID_BASE:.1f}">'
                    f'<span class="fill" style="padding-bottom:{100 / ar:.4f}%"></span>'
                    f"{img}</div>"
                )
            parts.append('<div class="pgrid">' + "".join(items) + "</div>")
        elif kind == "full":
            entries, ar = built[payload]
            full = entries[-1][1]
            img = picture(
                entries, full, "100vw",
                f'data-lightbox="{full}" role="button" tabindex="0" '
                f'aria-label="{html.escape(title)} — {html.escape(t(lang, "view_image"))}" '
                f'alt="{html.escape(title)} ({payload})" loading="lazy" decoding="async"',
            )
            parts.append(f'<div class="module-full">{img}</div>')
        elif kind == "video":
            fname = p["videos"][payload - 1]
            vsrc = os.path.join(p["dir"], "videos", fname)
            vdest = os.path.join(DOCS, "video", slug, fname)
            MADE.add(vdest)
            os.makedirs(os.path.dirname(vdest), exist_ok=True)
            if not os.path.exists(vdest) or os.path.getmtime(vdest) < os.path.getmtime(vsrc):
                shutil.copy2(vsrc, vdest)
            # a poster keeps the player from showing a black rectangle while
            # the file loads, and gives something to look at if it never does.
            poster = ""
            if built:
                # the smallest entry is always 600 or below, so this never empties
                poster = f' poster="{[u for w, u in built[1][0] if w <= 1200][-1]}"'
            parts.append(
                f'<div class="module-video">'
                f'<video src="/video/{slug}/{fname}" controls preload="metadata" '
                f'playsinline{poster} '
                f'aria-label="{html.escape(title)}"></video>'
                f"</div>"
            )

    body_text = desc_of(p, lang)
    desc_html = ""
    if body_text:
        paras = "".join(
            f"<p>{html.escape(para.strip())}</p>"
            for para in body_text.split("\n") if para.strip()
        )
        desc_html = paras

    og_image = f"{DOMAIN}/img/{slug}/cover-1280.jpg" if p["cover"] else None
    if p["cover"]:          # only this link uses it, so it has to be made here
        derivative(p["cover"], os.path.join(DOCS, "img", slug, "cover-1280.jpg"), 1280)
    path = f"{slug}/"
    # a written description makes a far better search snippet than the
    # generic template, so prefer it when there is one
    if body_text:
        flat = " ".join(body_text.split())
        story = read_story(p, lang)
        if story:               # the place, the year and the architect
            facts = story["facts"]
            flat += "".join(f" {x}." for x in (facts[0][1], *(v for _, v in facts if re.match(r"\d{4}\D", v)), " ".join(facts[-1])))
        description = flat if len(flat) <= 300 else flat[:297].rsplit(" ", 1)[0] + "…"
    else:
        description = t(lang, "project_desc").format(title=title)

    jsonld = project_ld(p, lang, description, [f"{DOMAIN}{entries[-1][1]}" for entries, _ in built.values()][:8])

    # the next project waits at the foot of the page as a drawing; it also
    # gives crawlers a path through every project
    nav = f"""
        <nav class="after wrap"><a href="{href_of(nxt, lang)}">
          <span class="title"><small>{t(lang, "next")}</small>{html.escape(title_of(nxt, lang))}</span>
          {plate(nxt, lang, "(max-width: 860px) 100vw, 58vw", "hover", large=True)}
        </a></nav>"""

    # small photographs are not blown up past a third over their real size
    native = entries0[-1][0]
    width = f"--w:{round(native * 1.35)}px;" if native < 1280 else ""
    full = entries0[-1][1]
    opening = plate(p, lang, "100vw", "load", large=True, loading="eager",
                    extra=f'fetchpriority="high" data-lightbox="{full}" role="button" tabindex="0" '
                          f'aria-label="{html.escape(title)} — {html.escape(t(lang, "view_image"))}"')

    page = head(lang, f'{title} — {t(lang, "brand")}', path, og_image,
                description=description, og_type="article", jsonld=jsonld,
                preload=f'  <link rel="preload" as="image" type="image/avif" media="(prefers-reduced-motion: no-preference)" href="{drawn[1]}">\n'
                if drawn else "")
    page += header_nav(lang, "projects", path)
    body = f'<div class="job-body"><div class="lead">{desc_html}</div></div>' if desc_html else '<div class="job-body"></div>'
    if story:
        body = f'<p class="title story-open">{html.escape(story["open"])}</p>'
    guide = (HOTELS, "hotels_link") if p["category"] == "hotel" else (FLATS, "flats_link") if p["slug"] in FLATS_SHOWN else None
    more = (f'<p class="work-more"><a class="go" href="{url_for(lang, guide[0])}">{html.escape(t(lang, guide[1]))} '
            '<span aria-hidden="true">&rarr;</span></a></p>') if guide else ""
    page += f"""
      <article class="wrap page-top">
        <header class="job-head">
          <h1 class="title">{html.escape(title)}</h1>
          <p>{html.escape(meta_line(p, lang))}</p>
        </header>
        <div class="job-lead" style="{width}--ar:{ar0:.4f}">{opening}</div>
        {body}
        {"".join(parts)}{more}
      </article>{nav}"""
    page += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang), slug]), "index.html"), page)


def lang_dir(lang):
    """Output subdirectory for a language ('' for the default language)."""
    return next(l["prefix"] for l in LANGS if l["code"] == lang).lstrip("/")


def studio_shots(lang, dirname):
    """Wide photographs of the practice at work, from content/<dir>/studio/.
    Drop more images in and they join the column in filename order."""
    sdir = os.path.join(CONTENT, dirname, "studio")
    if not os.path.isdir(sdir):
        return ""
    shots = []
    for fname in sorted(f for f in os.listdir(sdir)
                        if f.lower().endswith((".jpg", ".jpeg", ".png"))):
        stem = os.path.splitext(fname)[0]
        outdir = os.path.join(DOCS, "img", "studio")
        entries = []
        for width in (600, 1200, 1800):
            w, _ = derivative(os.path.join(sdir, fname),
                              os.path.join(outdir, f"{stem}-{width}.jpg"), width)
            entries.append((w, f"/img/studio/{stem}-{width}.jpg"))
        img = picture(entries, entries[1][1], "(max-width: 860px) 100vw, 41vw",
                      f'alt="{html.escape(t(lang, "studio_alt"))}" '
                      f'loading="lazy" decoding="async"')
        shots.append(f'<figure class="about-shot">{img}</figure>')
    return "".join(shots)


# The two opening films take turns: a on a first visit, b on the next, then a again.
# homereel/reel.py in sagarejo-house prints these seconds: how long a film lasts, when
# the sky of its last picture lies behind the words, and from when each project is in
# sight. The part of a name in a span is left out on phones.
REEL_UJARMA = ("ujarma/", {"en": "Ujarma<span>, a resort in Kakheti</span>", "ka": "კურორტი უჯარმა<span>, კახეთი</span>", "ru": "Курорт Уджарма<span>, Кахетия</span>"})
REELS = {
    "a": {"lasts": 16.37, "clear": 14.27, "shots": [
        (0, "hotel-tornado-project/", {"en": "Hotel “Tornado”<span>, Kobuleti</span>", "ka": "სასტუმრო „ტორნადო“<span>, ქობულეთი</span>", "ru": "Гостиница «Торнадо»<span>, Кобулети</span>"}),
        (4.23, "orthodox-church-project/", {"en": "Spiral, a cathedral design", "ka": "სპირალი, სამების ტაძრის პროექტი", "ru": "Спираль, проект собора"}),
        (7.6, "hotel-wave-project/", {"en": "Hotel “Wave”<span>, Kobuleti</span>", "ka": "სასტუმრო „ტალღა“<span>, ქობულეთი</span>", "ru": "Гостиница «Волна»<span>, Кобулети</span>"}),
        (11.4, *REEL_UJARMA),
    ]},
    "b": {"lasts": 17.13, "clear": 15.03, "shots": [
        (0, "sagarejo-villa/", {"en": "House in Sagarejo", "ka": "სახლი საგარეჯოში", "ru": "Дом в Сагареджо"}),
        (4.23, "aragveli/", {"en": "Aragveli<span>, two towers in Tbilisi</span>", "ka": "არაგველი<span>, ორი კოშკი თბილისში</span>", "ru": "Арагвели<span>, две башни в Тбилиси</span>"}),
        (8.03, "resort-complex-at-kutaisi-airport/", {"en": "Golden Fleece<span>, Kutaisi Airport</span>", "ka": "„ოქროს საწმისი“<span>, ქუთაისის აეროპორტი</span>", "ru": "«Золотое руно»<span>, аэропорт Кутаиси</span>"}),
        (12.17, *REEL_UJARMA),
    ]},
}


def scene_images():
    """The opening's files: Ujarma by day (several sizes) and in the evening, and
    for each of the two films the plan that draws itself. Wide and tall."""
    reel = lambda name: scene_dir(os.path.join("..", "reel", name))
    out = {}
    for kind, widths, films in (("wide", (1280, 1920, 2560), (1280, 1920)), ("tall", (780, 1170), (720, 900))):
        day = []
        for width in widths:
            w, _ = derivative(scene_dir(f"{kind}-day.jpg"),
                              os.path.join(DOCS, "img", "scene", f"{kind}-day-{width}.jpg"), width)
            day.append((w, f"/img/scene/{kind}-day-{width}.jpg"))
        big = widths[1]
        derivative(scene_dir(f"{kind}-dusk.jpg"),
                   os.path.join(DOCS, "img", "scene", f"{kind}-dusk-{big}.jpg"), big)
        plans = {}
        for k in REELS:
            plan = os.path.join(DOCS, "img", "scene", f"plan-{k}-{kind}.svg")
            shutil.copyfile(reel(f"plan-{k}-{kind}.svg"), plan)
            MADE.add(plan)
            plans[k] = f"/img/scene/plan-{k}-{kind}.svg?v={fingerprint(plan)}"
        out[kind] = {
            "day": day,
            "dusk": f"/img/scene/{kind}-dusk-{big}.avif",
            "plan": plans,
            "film": {k: [film("scene", reel(f"reel-{k}-{kind}-{w}.mp4")) for w in films] for k in REELS},
        }
    return out


# Who gets the upright pictures: phones, and narrow windows even when they are almost
# square, or the buildings stand behind the words. site.js and main.css say the same.
SCENE_TALL = "(max-aspect-ratio: 4/5), (max-width: 559px) and (max-aspect-ratio: 1/1)"
SCENE_WIDE = "(min-aspect-ratio: 4001/5000) and (min-width: 560px), (min-aspect-ratio: 1001/1000)"


def choose_reel(S):
    """A script for the head: which film plays, and its plan is fetched before all
    else. Film a first; whoever had it last time (localStorage) gets b. None for
    those who saw one in this visit, save data or want no movement."""
    plans = json.dumps({k: [S["wide"]["plan"][k], S["tall"]["plan"][k]] for k in REELS}, separators=(",", ":"))
    return ("  <script>(function(d,p){var k='a',l;try{if(matchMedia('(prefers-reduced-motion:reduce)').matches||sessionStorage.getItem('opening')"
            "||(navigator.connection||{}).saveData)return;if(localStorage.getItem('opening')==='a')k='b'}catch(e){return}"
            "d.documentElement.dataset.reel=k;l=d.createElement('link');l.rel='preload';l.as='image';l.type='image/svg+xml';"
            f"l.href=p[k][+matchMedia('{SCENE_TALL}').matches];d.head.appendChild(l)}})(document,{plans})</script>\n")


def scene(lang):
    """The opening: a plan draws itself, the camera flies from it into the place
    and on through three more projects; the last, Ujarma, stays and its evening
    comes. It plays by itself, once in a visit, and never holds the page: the
    button skips it and then leads on. REELS: the two films and what is seen when."""
    S = scene_images()
    srcset = lambda e, ext: ", ".join(f"{os.path.splitext(u)[0]}.{ext} {w}w" for w, u in e)
    tall = SCENE_TALL
    day = (f'<picture>'
           f'<source media="{tall}" type="image/avif" srcset="{srcset(S["tall"]["day"], "avif")}" sizes="100vw">'
           f'<source media="{tall}" srcset="{srcset(S["tall"]["day"], "jpg")}" sizes="100vw">'
           f'<source type="image/avif" srcset="{srcset(S["wide"]["day"], "avif")}" sizes="100vw">'
           f'<img src="{S["wide"]["day"][0][1]}" srcset="{srcset(S["wide"]["day"], "jpg")}" sizes="100vw" '
           f'alt="{html.escape(t(lang, "scene_alt"))}" fetchpriority="high" decoding="async"></picture>')
    # the plan and the evening are fetched only by those who get to see them
    dusk = (f'<picture><source media="{tall}" data-srcset="{S["tall"]["dusk"]}">'
            f'<source data-srcset="{S["wide"]["dusk"]}"><img alt=""></picture>')
    each = lambda kind: " ".join(f'data-{k}="{u}"' for k, u in S[kind]["plan"].items())
    plan = f'<picture><source media="{tall}" {each("tall")}><source {each("wide")}><img alt=""></picture>'
    films = html.escape(json.dumps({k: {"wide": S["wide"]["film"][k], "tall": S["tall"]["film"][k],
                                        "lasts": r["lasts"], "clear": r["clear"]} for k, r in REELS.items()}))
    button = lambda time, on: (f'<button type="button" data-time="{time}" aria-pressed="{on}">'
                               f'{html.escape(t(lang, time))}</button>')
    who, what = (html.escape(s) for s in t(lang, "hero_line").split(". ", 1))   # short phones show only the first sentence
    # Before anything is painted: the plan of the film that choose_reel() named in
    # the head, or the photograph at once
    first = ("(function(s,k){if(!k)return;s.dataset.at='plan';"
             "s.querySelectorAll('.scene-plan [data-'+k+']').forEach(function(e){e.srcset=e.dataset[k]})})"
             "(document.currentScript.closest('.scene'),document.documentElement.dataset.reel)")
    # from which second a project is in sight in film a and in film b; Ujarma ends both
    seen = {}
    for k, r in REELS.items():
        for at, path, name in r["shots"]:
            seen.setdefault(path, (name, {}))[1][k] = at
    seen[REEL_UJARMA[0]] = seen.pop(REEL_UJARMA[0])   # site.js takes the last name whose second has come: order of the films
    names = "".join(f'<a href="{url_for(lang, path)}" {" ".join(f"data-{k}={at}" for k, at in when.items())}{" class=on" if path == REEL_UJARMA[0] else ""}>'
                    f'<b>{name[lang]}</b><em aria-hidden="true">&rarr;</em></a>' for path, (name, when) in seen.items())
    return f"""
    <section class="scene" data-at="end" data-time="day" data-films="{films}">
      <div class="scene-box">
        <div class="scene-plan" aria-hidden="true">{plan}</div>
        <script>{first}</script>
        <video muted playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>
        <div class="scene-photo">{day}</div>
        <div class="scene-dusk" aria-hidden="true">{dusk}</div>
      </div>
      <div class="scene-words">
        <h1 class="display">{html.escape(t(lang, "hero_title"))}</h1>
        <p>{who}. <span>{what}</span></p>
      </div>
      <div class="scene-bar">
        <div class="scene-light"><div class="pill scene-times">{button("day", "true")}{button("evening", "false")}</div>
          <div class="pill"><button type="button" class="scene-again" aria-label="{html.escape(t(lang, "replay"))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.6 8.6a5.7 5.7 0 1 1-1.4-4.4L14 6M14 2.4V6h-3.6"/></svg><span>{html.escape(t(lang, "replay"))}</span></button></div></div>
        <div class="scene-names">{names}</div>
        <div class="pill onward"><a href="#after-scene"><span><svg viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1v13M1.5 8.5L7 14l5.5-5.5"/></svg>{html.escape(t(lang, "about"))}</span><span>{html.escape(t(lang, "skip_opening"))}</span></a></div>
      </div>
    </section>
    <span id="after-scene"></span>"""


def home_studio(lang):
    hdir = os.path.join(CONTENT, "home")
    paras = re.findall(r"<p>(.*?)</p>", read_lang_file(hdir, "intro", lang), re.S)
    entries = []
    for width in (600, 1200):
        w, _ = derivative(os.path.join(CONTENT, "about", "portrait.jpg"),
                          os.path.join(DOCS, "img", "about", f"portrait-{width}.jpg"), width)
        entries.append((w, f"/img/about/portrait-{width}.jpg"))
    pw, ph = image_size(os.path.join(CONTENT, "about", "portrait.jpg"))
    img = picture(entries, entries[0][1], "(max-width: 860px) 100vw, 41vw",
                  f'alt="{html.escape(t(lang, "about_title"))}" width="{pw}" height="{ph}" '
                  f'loading="lazy" decoding="async"')
    return f"""
    <section class="wrap studio">
      <figure class="studio-photo">{img}</figure>
      <div class="studio-text">
        <h2 class="title">{html.escape(t(lang, "studio_title"))}</h2>
        <p class="lead">{paras[1] if len(paras) > 1 else ""}</p>
        {"".join(f"<p>{p}</p>" for p in paras[2:])}
        {read_lang_file(hdir, "stats", lang)}
        <a class="go" href="{url_for(lang, "about/")}">{html.escape(t(lang, "about"))} <span aria-hidden="true">&rarr;</span></a>
      </div>
    </section>"""


# The home page's selection, in order, with its place in the layout (see
# .job in main.css). Chosen for the strength of the building and of the
# picture, not by date; the projects page lists everything by year.
HOME_WORK = [
    ("aragveli", "bleed", "100vw"),
    ("hotel-wave-project", "l7", "58vw"),
    ("hotel-tornado-project", "r4", "33vw"),
    ("orthodox-church-project", "bleed", "100vw"),
    ("condominium-on-aleksidze-str-tbilisi-georgia", "l5", "41vw"),
    ("cgc-office-in-rustavi-georgia", "r6", "50vw"),
    ("resort-complex-at-kutaisi-airport", "full", "100vw"),
    ("allergy-immunology-polyclinic-tbilisi-georgia", "l6", "50vw"),
    ("yezidi-cultural-center-in-tbilisi", "r6", "50vw"),
]


def home_now(projects, lang):
    """What is on the drawing board or on site, from content/home/now/now.<lang>.txt:
        # heading
        ! Stage | Stage | Stage     the way of every project
        [slug 2] words              a project, the stage it is at, how it stands;
                                    its picture is <slug>.jpg beside the file
        = Name | Value              a fact about it"""
    ndir, title, stages, jobs = os.path.join(CONTENT, "home", "now"), "", [], []
    by = {p["slug"]: p for p in projects}
    with open(os.path.join(ndir, f"now.{lang}.txt"), encoding="utf-8") as f:
        for x in filter(None, map(str.strip, f)):
            if x.startswith("# "):
                title = x[2:]
            elif x.startswith("! "):
                stages = [y.strip() for y in x[2:].split("|")]
            elif x.startswith("["):
                (slug, at), words = x[1:x.index("]")].split(), x[x.index("]") + 1:].strip()
                jobs.append((by[slug], int(at), words, []))
            else:
                jobs[-1][3].append([y.strip() for y in x.lstrip("= ").split("|", 1)])
    esc, out = html.escape, []
    for p, at, words, facts in jobs:
        entries = []
        for width in (700, 1400, 2000):
            w, _ = derivative(os.path.join(ndir, p["slug"] + ".jpg"),
                              os.path.join(DOCS, "img", "now", f'{p["slug"]}-{width}.jpg'), width)
            entries.append((w, f'/img/now/{p["slug"]}-{width}.jpg'))
        iw, ih = image_size(os.path.join(ndir, p["slug"] + ".jpg"))
        img = picture(entries, entries[1][1], "(max-width: 860px) 100vw, 58vw",
                      f'alt="{esc(title_of(p, lang))}" width="{iw}" height="{ih}" loading="lazy" decoding="async"')
        way = "".join(f'<li{" class=done" if n < at else " aria-current=step" if n == at else ""}>{esc(name)}</li>'
                      for n, name in enumerate(stages, start=1))
        rows = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in facts)
        out.append(f"""
      <div class="now-job">
        <a class="now-shot" href="{href_of(p, lang)}" tabindex="-1" aria-hidden="true">{img}</a>
        <div class="now-text">
          <h3 class="job-name"><a href="{href_of(p, lang)}">{esc(title_of(p, lang))}</a></h3>
          <ol class="stages">{way}</ol>
          <p>{esc(words)}</p>
          <dl>{rows}</dl>
        </div>
      </div>""")
    return f"""
    <section class="wrap now">
      <h2 class="title">{esc(title)}</h2>{"".join(out)}
    </section>"""


def home_work(projects, lang):
    by = {p["slug"]: p for p in projects}
    jobs = []
    for slug, place, size in HOME_WORK:
        p = by.get(slug)
        if not p:
            continue
        says = lede(desc_of(p, lang))
        says = f'<p class="job-says">{html.escape(says)}</p>' if says else ""
        jobs.append(f"""
        <a class="job {place}" href="{href_of(p, lang)}">
          {plate(p, lang, f"(max-width: 640px) 100vw, {size}", "scroll", large=True)}
          <div class="job-text">
            <div><h3 class="job-name">{html.escape(title_of(p, lang))}</h3></div>
            <p class="job-meta">{html.escape(meta_line(p, lang))}</p>
            {says}
          </div>
        </a>""")
    count = len([p for p in projects if p["cover"]])
    return f"""
    <section class="wrap work">
      <h2 class="title">{html.escape(t(lang, "selected_work"))}</h2>
      <div class="work-grid">{"".join(jobs)}
      </div>
      <p class="work-more"><a class="go" href="{url_for(lang, 'projects/')}">{html.escape(t(lang, "all_projects"))} ({count}) <span aria-hidden="true">&rarr;</span></a></p>
    </section>"""


def offer(lang, elevation=True):
    """What the studio does, under a real elevation from its drawing board."""
    services = read_lang_file(os.path.join(CONTENT, "about"), "services", lang)
    if not services:
        return ""
    top = ""
    if elevation:
        entries, ar = build_image("home", os.path.join(CONTENT, "home"), "elevation.png")
        img = picture(entries, entries[1][1], "(max-width: 860px) 190vw, 100vw",
                      f'alt="{html.escape(t(lang, "elevation_alt"))}" width="1920" height="{round(1920 / ar)}" '
                      f'loading="lazy" decoding="async"')
        top = f'<div class="elevation">{img}</div>'
    return f"""
    <section class="wrap offer">
      {top}
      <div class="offer-list">{services}<a class="go" href="{url_for(lang, HOW)}">{html.escape(t(lang, "how_title"))} <span aria-hidden="true">&rarr;</span></a>
      <a class="go" href="{url_for(lang, FEES)}">{html.escape(t(lang, "fees_title"))} <span aria-hidden="true">&rarr;</span></a></div>
    </section>"""


def project_tile(p, lang, first=False):
    """One project on the projects page."""
    return f"""
        <a class="tile" data-cat="{p["category"]}" href="{href_of(p, lang)}">
          {plate(p, lang, "(max-width: 520px) 100vw, (max-width: 860px) 50vw, 33vw", "view", first=first)}
          <div class="tile-text"><h2 class="tile-name">{html.escape(title_of(p, lang))}</h2>
          <div class="tile-meta">{html.escape(meta_line(p, lang))}</div></div>
        </a>"""


def grid_jsonld(projects, lang, path, name):
    return graph(
        lang,
        organization_ld(lang),
        {
            "@type": "CollectionPage",
            "@id": f"{DOMAIN}{url_for(lang, path)}#page",
            "url": f"{DOMAIN}{url_for(lang, path)}",
            "name": name,
            "inLanguage": lang,
            "isPartOf": {"@id": f"{DOMAIN}/#website"},
            "mainEntity": {
                "@type": "ItemList",
                "numberOfItems": len(projects),
                "itemListElement": [
                    {"@type": "ListItem", "position": i,
                     "url": f"{DOMAIN}{address_of(p, lang)}",
                     "name": title_of(p, lang)}
                    for i, p in enumerate(projects, start=1)
                ],
            },
        },
    )


def render_home(projects, lang):
    jsonld = graph(
        lang,
        organization_ld(lang),
        {
            "@type": "WebSite",
            "@id": f"{DOMAIN}/#website",
            "url": DOMAIN + url_for(lang),
            "name": t(lang, "brand"),
            "description": t(lang, "site_description"),
            "inLanguage": lang,
            "publisher": {"@id": f"{DOMAIN}/#organization"},
        },
    )
    page = head(lang, t(lang, "home_title"), "", jsonld=jsonld, preload=choose_reel(scene_images()),
                og_image=f"{DOMAIN}/img/scene/wide-day-1280.jpg")
    page += header_nav(lang, "home", "")
    page += scene(lang) + home_studio(lang) + home_now(projects, lang) + home_work(projects, lang) + offer(lang)
    page += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang)]), "index.html"), page)


def render_projects(projects, lang):
    shown = [p for p in projects if p["cover"]]
    tiles = "".join(project_tile(p, lang, first=i < 3) for i, p in enumerate(shown))
    cats = [c for c in ("residential", "hotel", "restaurant", "office", "public", "interior")
            if any(p["category"] == c for p in shown)]
    chips = f'<button type="button" data-cat="" aria-pressed="true">{t(lang, "all")}</button>' + "".join(
        f'<button type="button" data-cat="{c}" aria-pressed="false">{t(lang, "cat_" + c)}</button>' for c in cats)
    path = "projects/"
    page = head(lang, t(lang, "projects_title"), path,
                description=t(lang, "projects_desc"),
                jsonld=grid_jsonld(shown, lang, path, t(lang, "projects_title")),
                preload="".join(f'  <link rel="preload" as="image" type="image/avif" href="{drawn[0]}">\n'
                                for drawn in (lead(p)[2] for p in shown[:3]) if drawn))
    page += header_nav(lang, "projects", path)
    page += f"""
      <div class="wrap page-top">
        <h1 class="display">{html.escape(t(lang, "projects"))}</h1>
        <div class="tools">
          <div class="pill" data-filter hidden>{chips}</div>
        </div>
        <div class="tile-grid">{tiles}</div>
      </div>"""
    page += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang), "projects"]), "index.html"), page)


def render_about(lang):
    adir = os.path.join(CONTENT, "about")
    body = read_lang_file(adir, "about", lang)
    shots = []
    src = os.path.join(adir, "portrait.jpg")
    if os.path.exists(src):
        outdir = os.path.join(DOCS, "img", "about")
        entries = []
        for width in (600, 1200):
            w, _ = derivative(src, os.path.join(outdir, f"portrait-{width}.jpg"), width)
            entries.append((w, f"/img/about/portrait-{width}.jpg"))
        img = picture(entries, entries[0][1], "(max-width: 860px) 100vw, 41vw",
                      f'alt="{html.escape(t(lang, "about_title"))}" decoding="async"')
        shots.append(f'<figure class="about-shot">{img}</figure>')
    shots.append(studio_shots(lang, "about"))
    portrait = f'<div class="about-images">{"".join(shots)}</div>'

    path = "about/"
    jsonld = graph(
        lang,
        organization_ld(lang),
        {
            "@type": "AboutPage",
            "@id": f"{DOMAIN}{url_for(lang, path)}#page",
            "url": f"{DOMAIN}{url_for(lang, path)}",
            "name": t(lang, "about_title"),
            "description": t(lang, "about_description"),
            "inLanguage": lang,
            "about": {"@id": f"{DOMAIN}/#organization"},
        },
        {
            "@type": "Person",
            "@id": f"{DOMAIN}/#paata",
            "name": "Paata Kurdiani",
            "jobTitle": "Chief Architect",
            "worksFor": {"@id": f"{DOMAIN}/#organization"},
            "image": f"{DOMAIN}/img/about/portrait-1200.jpg",
            "alumniOf": {
                "@type": "CollegeOrUniversity",
                "name": "Tbilisi Polytechnic University",
            },
            "knowsLanguage": ["ka", "ru", "en"],
        },
        breadcrumb_ld(lang, [(t(lang, "projects"), "projects/"), (t(lang, "about"), path)]),
    )
    page = head(
        lang,
        t(lang, "about_page_title"),
        path,
        og_image=f"{DOMAIN}/img/about/portrait-1200.jpg" if portrait else None,
        description=t(lang, "about_description"),
        og_type="profile",
        jsonld=jsonld,
    )
    page += header_nav(lang, "about", path)
    page += f"""
      <div class="wrap page-top">
        <h1 class="display">{html.escape(t(lang, "about_title"))}</h1>
        <div class="about">{portrait}
          <div class="about-text">
            {body}
          </div>
        </div>
      </div>
      {offer(lang)}"""
    page += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang), "about"]), "index.html"), page)


HOW = "how-we-work/"


def read_how(lang):
    """content/how-we-work/page.<lang>.txt. One block a line:
        > the sentence the page opens with; = Name | Value  the page in short, beside it
        ## Step        its text; = Name | Value; ~ an example from a real project
        ! Caption      of the photograph the steps end in
        # Heading      a chapter after the steps (# Heading | name: {words|#name} leads to it);
                       - starts a line of a list; " Words | Name | Note   a client's words;
                       + slug slug   cards of projects under the chapter
    {words|slug} links to a project. [? ...] is an answer the architects still
    owe: it is marked on the page, and until the last one is gone the page asks
    search engines to stay away and the build says how many are left."""
    page = {"open": "", "short": [], "steps": [], "photo": "", "rest": []}
    here = ("", page["short"])
    with open(os.path.join(CONTENT, "how-we-work", f"page.{lang}.txt"), encoding="utf-8") as f:
        lines = [x.strip() for x in f if x.strip()]
    for x in lines:
        if x.startswith("> "):
            page["open"] = x[2:]
        elif x.startswith("! "):
            page["photo"] = x[2:]
        elif x.startswith("## "):
            here = (x[3:], [])
            page["steps"].append(here)
        elif x.startswith("# "):
            here = (x[2:], [])
            page["rest"].append(here)
        else:
            kind = {"=": "fact", "~": "case", "-": "item", '"': "quote", "+": "cards"}.get(x[0], "text")
            here[1].append((kind, x if kind == "text" else x[1:].strip()))
    page["open_answers"] = sum(x.count("[?") for x in lines)
    return page


def render_how(projects, lang):
    page = read_how(lang)
    words = lambda x: re.sub(r"\[\? *([^\]]*)\]", r'<mark class="ask">\1</mark>', rich(x, lang))

    def blocks(items):
        out, facts, listed = [], [], []
        for kind, x in items:
            if kind == "cards":
                continue                                       # under the chapter, see below
            if kind == "fact":
                k, v = (y.strip() for y in x.split("|", 1))
                facts.append(f"<div><dt>{html.escape(k)}</dt><dd>{words(v)}</dd></div>")
            elif kind == "item":
                listed.append(f"<li>{words(x)}</li>")
            else:
                if listed:
                    out.append(f"<ul>{''.join(listed)}</ul>")
                    listed = []
                if kind == "quote":
                    said, *who = (y.strip() for y in re.split(r"\|(?![^{]*\})", x))    # not the bar inside a link
                    out.append(f"<blockquote><p>{t(lang, 'quote').format(words(said))}</p><cite>{'<br>'.join(map(words, who))}</cite></blockquote>")
                    continue
                out.append(f'<p class="case">{words(x)}</p>' if kind == "case" else f"<p>{words(x)}</p>")
        if facts:
            at = next((i for i, x in enumerate(out) if 'class="case"' in x), len(out))
            out.insert(at, f"<dl>{''.join(facts)}</dl>")
        return "".join(out + ([f"<ul>{''.join(listed)}</ul>"] if listed else []))

    steps = "".join(
        f'<li><h2><span>{n}</span> {html.escape(name)}</h2><div class="schemes one">{schemes.way(n)}</div>{blocks(items)}</li>'
        for n, (name, items) in enumerate(page["steps"], start=1))
    house = next(p for p in projects if p["slug"] == "condominium-on-aleksidze-str-tbilisi-georgia")
    entries, _, _, _ = lead(house)
    img = picture(entries, entries[-1][1], "100vw", f'alt="{html.escape(title_of(house, lang))}" loading="lazy" decoding="async"')
    known = {p["slug"]: p for p in projects}

    def chapter(heading, items):
        name, _, anchor = (x.strip() for x in heading.partition("|"))
        cards = "".join(project_tile(known[slug], lang) for kind, x in items if kind == "cards" for slug in x.split())
        mark = f' id="{anchor}"' if anchor else ""
        return (f'<section class="chapter"{mark}><h2>{html.escape(name)}</h2><div class="words">{blocks(items)}</div></section>'
                + (f'<div class="tile-grid six">{cards}</div>' if cards else ""))

    rest = "".join(chapter(*x) for x in page["rest"])

    jsonld = graph(
        lang,
        organization_ld(lang),
        {
            "@type": "WebPage",
            "@id": f"{DOMAIN}{url_for(lang, HOW)}#page",
            "url": f"{DOMAIN}{url_for(lang, HOW)}",
            "name": t(lang, "how_title"),
            "description": t(lang, "how_description"),
            "inLanguage": lang,
            "about": {"@id": f"{DOMAIN}/#organization"},
        },
        breadcrumb_ld(lang, [(t(lang, "about"), "about/"), (t(lang, "how_title"), HOW)]),
    )
    out = head(lang, t(lang, "how_page_title"), HOW, description=t(lang, "how_description"), jsonld=jsonld,
               og_image=f"{DOMAIN}{entries[-1][1]}",
               preload='  <meta name="robots" content="noindex">\n' if page["open_answers"] else "")
    out += header_nav(lang, "how", HOW)
    out += f"""
    <article class="wrap page-top">
      <h1 class="display">{html.escape(t(lang, "how_title"))}</h1>
      <div class="way-top">
        <p class="lead story-open">{words(page["open"])}</p>
        {blocks(page["short"])}
      </div>
      <div class="way">
        <div class="sheet schemes" aria-hidden="true">{schemes.way()}</div>
        <ol>{steps}</ol>
      </div>
      <figure class="shot whole way-end" style="--ar:1.9;--at:{house["focus"] or "50% 50%"}"><a href="{href_of(house, lang)}">{img}</a><figcaption>{html.escape(page["photo"])}</figcaption></figure>
      <div class="story">{rest}</div>
    </article>"""
    out += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang), HOW.strip("/")]), "index.html"), out)
    return page["open_answers"]


HOTELS = "hotel-design/"
FEES = "architect-fees/"
FLATS = "apartment-building-design/"
FLATS_SHOWN = ("condominium-on-aleksidze-str-tbilisi-georgia", "aragveli")     # by hand: "residential" holds private houses too


def render_guide(projects, lang, path, key, opens, category=""):
    """A page for people who look for one thing: hotels, apartment buildings, or what
    a design costs.
    content/<path>/ is written like the story of a project (read_story); a picture
    from a project is [its-slug/03 side]. opens: the picture at the top, the same
    way. The first chapter stands above the tiles of a category (or of the projects
    named one by one), if there is one.
    The words are in STRINGS: <key>_title, _page_title, _description."""
    slug, title = path.strip("/"), t(lang, key + "_title")
    place = os.path.join(CONTENT, slug)
    own = os.path.join(place, "images")
    page = {"slug": slug, "dir": place, "titles": {lang: title}, "images": sorted(os.listdir(own)) if os.path.isdir(own) else []}
    built = {i: build_image(slug, own, f) for i, f in enumerate(page["images"], start=1)}
    story = read_story(page, lang)
    known = {p["slug"]: p for p in projects}

    def borrow(name):
        whose, stem = name.split("/")
        return build_image(whose, os.path.join(known[whose]["dir"], "images"), stem + ".jpg")

    page["borrowed"] = {x: borrow(x) for _, blocks in story["chapters"] for b in blocks if b[0] == "fig"
                        for x in b[1] if re.fullmatch(r"[\w-]+/\w+", x)}

    house = known[opens.split("/")[0]]
    entries, ar = borrow(opens)
    img = picture(entries, entries[-1][1], "100vw", f'alt="{html.escape(title_of(house, lang))}" fetchpriority="high" decoding="async"')
    shown = [known[x] for x in category] if isinstance(category, tuple) else [p for p in projects if category and p["category"] == category]
    tiles = f'<div class="tile-grid six{" two" if len(shown) == 2 else ""}">{"".join(project_tile(p, lang) for p in shown)}</div>' if shown else ""
    (heading, blocks), *rest = story["chapters"]
    words = "".join(f"<p>{rich(b[1], lang)}</p>" for b in blocks)

    url = f"{DOMAIN}{url_for(lang, path)}"
    service = {
        "@type": "Service",
        "@id": f"{url}#service",
        "name": title,
        "serviceType": title,
        "description": t(lang, key + "_description"),
        "url": url,
        "provider": {"@id": f"{DOMAIN}/#organization"},
        "areaServed": {"@type": "Country", "name": "Georgia"},
    }
    if path == FEES:
        service["offers"] = {"@type": "Offer", "priceSpecification": {
            "@type": "UnitPriceSpecification", "minPrice": 65, "maxPrice": 105, "priceCurrency": "GEL", "unitCode": "MTK"}}
    about = (grid_jsonld(shown, lang, path, t(lang, key + "_page_title"))["@graph"] if shown else
             [organization_ld(lang), {"@type": "WebPage", "@id": f"{url}#page", "url": url, "name": title, "inLanguage": lang,
                                      "isPartOf": {"@id": f"{DOMAIN}/#website"}, "mainEntity": {"@id": f"{url}#service"}}])
    trail = [(t(lang, "projects"), "projects/")] if shown else [(t(lang, "about"), "about/")]
    out = head(lang, t(lang, key + "_page_title"), path, description=t(lang, key + "_description"),
               jsonld=graph(lang, *about, service, breadcrumb_ld(lang, trail + [(title, path)])),
               og_image=f"{DOMAIN}{entries[-1][1]}")
    out += header_nav(lang, key, path)
    out += f"""
      <article class="wrap page-top">
        <header class="job-head"><h1 class="title">{html.escape(title)}</h1></header>
        <div class="job-lead" style="--ar:{ar:.4f}"><a href="{href_of(house, lang)}"><figure class="plate" style="--at:50% 0%">{img}</figure></a></div>
        <p class="title story-open">{html.escape(story["open"])}</p>
        <section class="chapter"><h2>{html.escape(heading)}</h2><div class="words">{words}</div></section>
        {tiles}
        {render_story(page, lang, {**story, "chapters": rest}, built)}
        <p class="work-more"><a class="go" href="{url_for(lang, HOW)}">{html.escape(t(lang, "how_title"))} <span aria-hidden="true">&rarr;</span></a></p>
      </article>"""
    out += footer(lang)
    write(os.path.join(DOCS, *filter(None, [lang_dir(lang), slug]), "index.html"), out)


def render_404():
    """The page for addresses that do not exist: a house whose rooms read 4 0 4, and
    somebody who looks into every one of them (content/404/, the plan is drawn by
    plan404.py). GitHub Pages serves one file for all of them, so it carries
    every language and shows the one of the address (/en/, /ru/); an address
    that names none follows the same rule as an arrival (language_entry)."""
    def part(name):
        with open(os.path.join(CONTENT, "404", name), encoding="utf-8") as f:
            return re.sub(r"/\*.*?\*/\s*", "", f.read(), flags=re.S).strip()

    def body(lang):
        rooms = (("projects", url_for(lang, "projects/")), ("about", url_for(lang, "about/")), ("contact", "#contact"))
        # the plan has no words: it stands in the page once and moves to the language shown
        page = header_nav(lang, "", "")
        page += f"""
      <div class="wrap page-top lost">
        <div class="lost-words">
          <h1 class="display">{html.escape(t(lang, "lost"))}</h1>
          <p class="lead">{html.escape(t(lang, "lost_sub"))}</p>
        </div>
        <div class="plan">{part("plan.svg") if lang == DEFAULT_LANG else ""}</div>
        <ol class="rooms">{"".join(f'<li><a href="{href}"><b>{i}</b><span>{html.escape(t(lang, key))}</span></a></li>' for i, (key, href) in enumerate(rooms, 1))}</ol>
      </div>"""
        return page, footer(lang)

    title = lambda lang: f'{t(lang, "not_found")} — {t(lang, "brand")}'
    page = head(DEFAULT_LANG, title(DEFAULT_LANG), "404.html", alternates=False)
    page = page.replace("</head>", f"<style>{part('plan.css')}</style>\n</head>", 1)
    top, foot = body(DEFAULT_LANG)
    foot, script = foot.split("  <script>window.__i18n=", 1)
    others = [l["code"] for l in LANGS if l["code"] != DEFAULT_LANG]
    page += f'<div id="page">{top}{foot}</div>\n'
    for lang in others:
        top, foot = body(lang)
        page += f'<template id="page-{lang}">{top}{foot.split("  <script>window.__i18n=", 1)[0]}</template>\n'
    titles = json.dumps({lang: title(lang) for lang in others}, ensure_ascii=False)
    page += ("<script>(()=>{const N=%s,T=f=>{try{return f()}catch{}};let l=(/^\\/(\\w\\w)\\//.exec(location.pathname)||[])[1];"
             "if(!N[l]){l=T(()=>localStorage.getItem('lang'));if(!N[l]&&l!=='%s')"
             "l=T(()=>Intl.DateTimeFormat().resolvedOptions().timeZone)==='Asia/Tbilisi'||/^ka\\b/i.test(navigator.language)?'%s':'%s'}"
             "if(!N[l])return;const p=document.getElementById('page'),g=p.querySelector('.plan svg');"
             "p.replaceChildren(document.getElementById('page-'+l).content);p.querySelector('.plan').append(g);"
             "document.documentElement.lang=l;document.title=N[l]})()</script>\n"
             % (titles, DEFAULT_LANG, DEFAULT_LANG, OTHERS_LANG))
    page += f"<script>{part('plan.js')}</script>\n"
    page += "  <script>window.__i18n=" + script
    write(os.path.join(DOCS, "404.html"), page)


def render_redirect(path, target="/"):
    """Keep a retired URL working by bouncing it to target (Pages can't 301)."""
    write(os.path.join(DOCS, path, "index.html"), f"""<!DOCTYPE html>
<html lang="{DEFAULT_LANG}">
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="refresh" content="0; url={target}">
  <link rel="canonical" href="{DOMAIN}{re.split("[?#]", target)[0]}">
  <meta name="robots" content="noindex">
  <title>{SITE_NAME}</title>
</head>
<body><p><a href="{target}">kurdiani.ge</a></p></body>
</html>
""")


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


# ---------------------------------------------------------------- main

def told(text):
    """What a page tells its reader: title, words and pictures, without menus, the
    end of the page, links onward, styles and scripts. As a short fingerprint."""
    title = re.search(r"<title>([^<]*)", text)[1]
    body = text[text.index("<body"):]
    if '<main id="main"' in body:                # a page made here
        body = body[body.index('<main id="main"'):body.index('<footer class="site-footer"')]
    body = re.sub(r"<(script|style|select|svg|noscript)\b.*?</\1>", " ", body, flags=re.S)
    body = re.sub(r'<nav class="(?:after|bar)\b.*?</nav>|<p class="work-more">.*?</p>|<div class="closing">.*?</div>|<div id="studio">.*?</div>|<button\b.*?</button>', " ", body, flags=re.S)
    pictures = sorted({x.split("?")[0].rsplit("/", 1)[-1] for x in re.findall(r'<(?:img|video)\b[^>]*?\bsrc="([^"]+)"', body)})
    words = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", body)).split())
    return hashlib.md5("\n".join([title, words, *pictures]).encode()).hexdigest()[:12]


def changed_on(addresses):
    """Address -> the day its page last told something new, for the sitemap. Search
    engines trust such dates only while they are true, so a new menu or script does
    not count. The days are kept in content/dates.json beside told() of the page."""
    path = os.path.join(CONTENT, "dates.json")
    known = {}
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            known = json.load(f)
    days = {}
    for a in addresses:
        with open(os.path.join(DOCS, *a.strip("/").split("/"), "index.html"), encoding="utf-8") as f:
            mark = told(f.read())
        day, before = known.get(a, ("", ""))
        days[a] = [day if mark == before else datetime.date.today().isoformat(), mark]
    if days != known:
        write(path, "{\n" + ",\n".join(f"  {json.dumps(a)}: {json.dumps(v)}" for a, v in days.items()) + "\n}\n")
    return {a: day for a, (day, _) in days.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--clean", action="store_true", help="wipe docs/ before building")
    args = ap.parse_args()

    if args.clean and os.path.isdir(DOCS):
        shutil.rmtree(DOCS)
    os.makedirs(DOCS, exist_ok=True)

    for sub in ("css", "js", "fonts"):
        src = os.path.join(ASSETS, sub)
        dst = os.path.join(DOCS, sub)
        if os.path.isdir(dst):
            shutil.rmtree(dst)
        shutil.copytree(src, dst)
    # favicons and friends live at the site root
    for fname in os.listdir(os.path.join(ASSETS, "static")):
        shutil.copy2(os.path.join(ASSETS, "static", fname), os.path.join(DOCS, fname))
    ASSET_TAGS["css"] = fingerprint(os.path.join(DOCS, "css", "main.css"))
    ASSET_TAGS["shell"] = fingerprint(os.path.join(DOCS, "css", "shell.css"))
    ASSET_TAGS["js"] = fingerprint(os.path.join(DOCS, "js", "site.js"))
    ASSET_TAGS["moves"] = fingerprint(os.path.join(DOCS, "js", "moves.js"))
    ASSET_TAGS["opening"] = fingerprint(os.path.join(DOCS, "js", "opening.js"))

    # the Kutaisi land page (see KUTAISI_PATHS), in every language
    kdst = os.path.join(DOCS, "kutaisi-project")
    if os.path.isdir(kdst):
        shutil.rmtree(kdst)
    shutil.copytree(os.path.join(CONTENT, "kutaisi-project"), kdst)
    for lang, part in KUTAISI_PATHS.items():      # the plain address is the English one
        page = os.path.join(DOCS, *part.strip("/").split("/"), "index.html")
        languages(page, hide=False, to=KUTAISI_PATHS if lang == "en" else None)
        studio_mark(page)
        closing(page)
        opening_button(page)
        with open(page, encoding="utf-8") as f:
            name = html.unescape(re.search(r"<title>([^<]*)", f.read())[1])
        described(page, lambda desc, image: graph(lang, organization_ld(lang), {
            "@type": "RealEstateListing",
            "@id": f"{DOMAIN}{part}#page",
            "name": name,
            "url": f"{DOMAIN}{part}",
            "description": desc,
            "inLanguage": lang,
            "image": image,
            "isPartOf": {"@id": f"{DOMAIN}/#website"},
        }))

    # the second Sagarejo villa is unlisted and served as it is. Off the site since
    # 28 December 2026 for its weight; sync_sagarejo2.py brings it back
    for unlisted in ("sagarejo-villa2", "ka-review"):
        ssrc, sdst = os.path.join(CONTENT, unlisted), os.path.join(DOCS, unlisted)
        if os.path.isdir(sdst):
            shutil.rmtree(sdst)
        if os.path.isdir(ssrc):
            shutil.copytree(ssrc, sdst)
    offered = [l["code"] for l in LANGS if l["code"] not in HIDDEN_LANGS]

    projects = load_projects()
    if not projects:
        sys.exit("no projects found in content/projects/")

    # Pillow lets go of the interpreter while it encodes, so new pictures are
    # made several at a time; the pages below then find them ready
    with ThreadPoolExecutor(max_workers=6) as pool:
        jobs = [pool.submit(lead, p) for p in projects]
        jobs += [pool.submit(build_image, p["slug"], os.path.join(p["dir"], "images"), f)
                 for p in projects for f in p["images"]
                 if os.path.splitext(f)[0] != (p["lead"] or os.path.splitext(p["images"][0])[0])]
        for job in jobs:
            job.result()

    # pages made elsewhere that stand at a project's own three addresses
    for p in (p for p in projects if p["own"]):
        src, sdst = os.path.join(CONTENT, p["slug"]), os.path.join(DOCS, p["slug"])
        if os.path.isdir(sdst):
            shutil.rmtree(sdst)
        shutil.copytree(src, sdst, ignore=shutil.ignore_patterns("index.??.html"))
        for lang_def in LANGS:
            page = os.path.join(DOCS, *url_for(lang_def["code"], p["slug"]).strip("/").split("/"), "index.html")
            os.makedirs(os.path.dirname(page), exist_ok=True)
            shutil.copy2(os.path.join(src, f'index.{lang_def["code"]}.html'), page)
            every = p["slug"] in EVERY_LANG
            languages(page, hide=not every,
                      to={l["code"]: url_for(l["code"], p["slug"] + "/") for l in LANGS if every or l["code"] in offered}
                      if lang_def["code"] == DEFAULT_LANG else None)
            studio_mark(page)
            closing(page)
            opening_button(page)
            described(page, lambda desc, image: project_ld(p, lang_def["code"], desc, [image]))
    share("resort-complex-at-kutaisi-airport", "kutaisi-project")
    # the 3D view of Ujarma has one address for every language
    languages(os.path.join(DOCS, "ujarma", "walk", "index.html"), to={c: 1 for c in offered}, kept="ujarma-lang")

    # entries with a link: have a tile but no project page of their own
    paged = [p for p in projects if not p["link"] and not p["own"]]
    paths = ["", "projects/", "about/", HOW, FLATS, HOTELS, FEES] + [p["slug"] + "/" for p in projects if not p["link"]]
    for lang_def in LANGS:
        lang = lang_def["code"]
        render_home(projects, lang)
        render_projects(projects, lang)
        for i, p in enumerate(paged):
            render_project_page(
                p, lang,
                nxt=paged[(i + 1) % len(paged)],
            )
        render_about(lang)
        waiting = render_how(projects, lang)
        render_guide(projects, lang, HOTELS, "hotels", "hotel-savaneti-in-ikalto-georgia/02", "hotel")
        render_guide(projects, lang, FLATS, "flats", "condominium-on-aleksidze-str-tbilisi-georgia/01", FLATS_SHOWN)
        render_guide(projects, lang, FEES, "fees", "allergy-immunology-polyclinic-tbilisi-georgia/01")
    if waiting:
        print(f"{HOW} is not ready to publish: {waiting} answers missing in content/how-we-work/")

    for lang_def in LANGS:       # /contact/ was indexed for years on the previous site
        render_redirect(lang_def["prefix"].lstrip("/") + "/contact" if lang_def["prefix"] else "contact",
                        url_for(lang_def["code"]) + "#contact")
    render_redirect("work")      # used to duplicate the home page
    # The land page has /ge/ and /ru/ but English at its root, so people try /en/ too
    render_redirect(KUTAISI_PATHS["en"].strip("/") + "/en", KUTAISI_LINKS["en"])
    for old, target in SLUG_REDIRECTS.items():
        for lang_def in LANGS:
            stub = (lang_def["prefix"].lstrip("/") + "/" if lang_def["prefix"]
                    else "") + old
            render_redirect(stub, url_for(lang_def["code"], target))
    render_404()

    # every URL declares its translations, so Google serves the right one
    changed = changed_on([url_for(l["code"], path) for path in paths for l in LANGS] + list(KUTAISI_PATHS.values()))
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
               ' xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for path in paths:
        for lang_def in LANGS:
            lang = lang_def["code"]
            sitemap.append("  <url>")
            sitemap.append(f"    <loc>{DOMAIN}{url_for(lang, path)}</loc>")
            sitemap.append(f"    <lastmod>{changed[url_for(lang, path)]}</lastmod>")
            for alt in LANGS:
                sitemap.append(
                    f'    <xhtml:link rel="alternate" hreflang="{alt["code"]}"'
                    f' href="{DOMAIN}{url_for(alt["code"], path)}"/>'
                )
            sitemap.append(
                f'    <xhtml:link rel="alternate" hreflang="x-default"'
                f' href="{DOMAIN}{url_for(OTHERS_LANG, path)}"/>'
            )
            sitemap.append(f"    <priority>{'1.0' if path == '' else '0.8'}</priority>")
            sitemap.append("  </url>")
    # The Kutaisi land page is a separate site served under /kutaisi-project/
    # with its own language folders, so it cannot go through url_for above.
    for lang_def in LANGS:
        loc = KUTAISI_PATHS[lang_def["code"]]
        sitemap.append("  <url>")
        sitemap.append(f"    <loc>{DOMAIN}{loc}</loc>")
        sitemap.append(f"    <lastmod>{changed[loc]}</lastmod>")
        for alt in LANGS:
            sitemap.append(
                f'    <xhtml:link rel="alternate" hreflang="{alt["code"]}"'
                f' href="{DOMAIN}{KUTAISI_PATHS[alt["code"]]}"/>'
            )
        sitemap.append(
            f'    <xhtml:link rel="alternate" hreflang="x-default"'
            f' href="{DOMAIN}{KUTAISI_PATHS[OTHERS_LANG]}"/>'
        )
        sitemap.append("    <priority>0.9</priority>")
        sitemap.append("  </url>")
    sitemap.append("</urlset>")
    write(os.path.join(DOCS, "sitemap.xml"), "\n".join(sitemap) + "\n")
    write(os.path.join(DOCS, "robots.txt"),
          f"User-agent: *\nAllow: /\nSitemap: {DOMAIN}/sitemap.xml\n")
    write(os.path.join(DOCS, "CNAME"), "kurdiani.ge\n")

    sweep()
    total = 0
    for dirpath, _, files in os.walk(DOCS):
        total += sum(os.path.getsize(os.path.join(dirpath, f)) for f in files)
    print(f"built {len(projects)} projects x {len(LANGS)} languages -> docs/ "
          f"({_processed} images processed, {_skipped} up to date, "
          f"site {total // (1 << 20)} MB)")


if __name__ == "__main__":
    main()
