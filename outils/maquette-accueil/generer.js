// Maquette : copie figée de la page d'accueil actuelle, avec seulement le bandeau changé.
// Usage : node outils/maquette-accueil/generer.js <dossier de sortie>   (le site n'est pas modifié)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const R = path.resolve(__dirname, '../..'), OUT = path.resolve(process.argv[2]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const f = path.join(R, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const SCENES = [['maison', 'Robots, purificateurs et caméras Xiaomi', '#r-aspirateurs'], ['machines', 'Machines à laver Xiaomi', '#r-electromenager'], ['tv', 'Téléviseurs Xiaomi', '#r-televiseurs'], ['frigo', 'Réfrigérateur Xiaomi', '#r-electromenager'], ['smartphones', 'Smartphones Xiaomi', '#r-smartphones']];
(async () => {
  await new Promise(k => srv.listen(0, k)); const base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.route(u => !u.href.startsWith(base) && !u.hostname.startsWith('fonts.'), r => r.abort());
  await p.goto(base); await p.waitForSelector('#catalogue .grid'); await p.waitForTimeout(1500);
  const lien = await p.getAttribute('link[href*="googleapis.com/css2"]', 'href');
  const css = require('child_process').execFileSync('curl', ['-sf', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', lien]).toString();
  const html = await p.evaluate(({ SCENES }) => {
    document.querySelectorAll('script,noscript,iframe,link[rel=preconnect],link[rel=preload],link[rel=canonical],link[href*="fonts.googleapis"],meta[property],meta[name^=twitter],meta[name^=google]').forEach(e => e.remove());
    document.querySelectorAll('.rev').forEach(e => e.classList.add('in'));
    document.querySelectorAll('img').forEach(i => {
      const l = (i.getAttribute('srcset') || '').split(',').map(x => x.trim().split(' ')).filter(x => /640w/.test(x[1]))[0];
      if (l) i.setAttribute('src', l[0]); i.removeAttribute('srcset'); i.removeAttribute('sizes');
    });
    document.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (h[0] === '#' || /^(tel|mailto):/.test(h)) return; a.href = new URL(h, 'https://mihoussetech.com/').href; a.target = '_blank'; a.rel = 'noopener'; });
    const v = document.getElementById('vedette'); v.className = 'hero-art'; v.id = 'scenes';
    v.innerHTML = SCENES.map((s, i) => `<img class="sc${i ? '' : ' on'}" src="img/bandeau/${s[0]}.webp" alt="${s[1]}" data-l="${s[2]}">`).join('') + '<span class="sl-dots">' + SCENES.map((s, i) => `<button type="button" aria-label="${s[1]}"${i ? '' : ' class="on"'}></button>`).join('') + '</span>';
    return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
  }, { SCENES });
  await b.close(); srv.close();
  fs.mkdirSync(OUT + '/polices', { recursive: true });
  let polices = '', n = 0;   // polices latines embarquées
  for (const m of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
    if (m[1] !== 'latin') continue;
    const u = m[2].match(/url\(([^)]+)\)/)[1], f = 'polices/' + u.split('/').pop();
    if (!fs.existsSync(OUT + '/' + f)) { require('child_process').execFileSync('curl', ['-sf', '-o', OUT + '/' + f, u]); n++; }
    polices += m[2].replace(u, f) + '\n';
  }
  const imgs = new Set();
  let h = html.replace(/(src=")([^"]+)"/g, (t, a, u) => { if (/^(https?:|data:)/.test(u)) return t; u = u.replace(/^\/+/, ''); imgs.add(u); return a + u + '"'; });
  h = h.replace(/(<link[^>]+href=")\/?(fav|apple)[^>]+>/g, '');
  h = h.replace(/<title>.*?<\/title>/, '<title>Maquette accueil Mi Housse Tech</title>')
    .replace('</head>', '<meta name="robots" content="noindex"><style>\n' + polices + fs.readFileSync(__dirname + '/bandeau.css', 'utf8') + '</style></head>')
    .replace('</body>', '<script>' + fs.readFileSync(__dirname + '/bandeau.js', 'utf8') + '</script></body>');
  for (const u of imgs) {
    const s = u.startsWith('img/bandeau/') ? path.join(__dirname, u) : path.join(R, u), d = path.join(OUT, u);
    if (!fs.existsSync(s)) { console.log('MANQUE', u); continue; }
    fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d);
  }
  fs.writeFileSync(OUT + '/index.html', h); console.log('images', imgs.size, 'polices', n);
})();
