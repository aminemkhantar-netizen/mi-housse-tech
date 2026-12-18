#!/usr/bin/env python3
"""Crée des versions légères (640 et 1080 px de large) des images du site,
pour que les téléphones téléchargent moins. Les images d'origine ne sont pas modifiées.
Écrit la liste dans img/_l/variantes.json (lue par outils/generer-pages.js).
Usage : python3 outils/images-legeres.py"""
import os, json
from PIL import Image
RAC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(RAC)
EXCLU = ('img/ig', 'img/reels', 'img/src', 'img/_l', 'img/gbp')
TAILLES = (640, 1080)
man = {}
for d, _, fs in os.walk('img'):
    if d.startswith(EXCLU): continue
    for f in fs:
        if not f.lower().endswith(('.webp', '.png', '.jpg', '.jpeg')): continue
        p = os.path.join(d, f).replace(os.sep, '/')
        try: im = Image.open(p)
        except Exception: continue
        W, H = im.size
        if W <= 700: continue
        base = os.path.splitext(p[len('img/'):])[0]
        vs = []
        for t in TAILLES:
            if t >= W * 0.85: continue
            out = f'img/_l/{base}-{t}.webp'
            if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(p):
                os.makedirs(os.path.dirname(out), exist_ok=True)
                r = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((t, round(H * t / W)), Image.LANCZOS)
                r.save(out, 'WEBP', quality=82, method=6)
            vs.append([t, out])
        if vs: man[p] = {'W': W, 'v': vs}
os.makedirs('img/_l', exist_ok=True)
json.dump(man, open('img/_l/variantes.json', 'w'), separators=(',', ':'))
print(len(man), 'images avec versions légères')
