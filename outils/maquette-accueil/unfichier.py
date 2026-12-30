# Regroupe la maquette générée (images et polices comprises) dans un seul fichier HTML.
# Usage : python unfichier.py <dossier de generer.js> <sortie.html>
import base64, os, re, sys
d, s = sys.argv[1:3]
T = {'.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'}
def data(u): return f"data:{T[os.path.splitext(u)[1]]};base64," + base64.b64encode(open(os.path.join(d, u), 'rb').read()).decode()
h = open(d + '/index.html').read()
h = re.sub(r'src="((?!https?:|data:)[^"]+\.\w+)"', lambda m: f'src="{data(m[1])}"', h)
h = re.sub(r'url\((polices/[^)]+)\)', lambda m: f'url({data(m[1])})', h)
open(s, 'w').write(h); print(len(h) // 1024, 'Ko')
