#!/usr/bin/env node
// Génère une page par produit (produits/*.html), la page « Tous nos produits »
// et le plan du site (sitemap.xml) à partir du catalogue data/*.json.
// Lancé automatiquement par GitHub à chaque modification du catalogue.
// Utilisation locale :  node outils/generer-pages.js
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const SITE = 'https://mihoussetech.com';
const TEL = '212643745842';
const RAYONS = [
  ['smartphones', 'Smartphones', 'Les séries REDMI et Xiaomi, pour chaque budget.'],
  ['tablettes', 'Tablettes', 'Pour travailler, étudier et regarder vos séries.'],
  ['objets', 'Objets connectés', 'Montres, bracelets, écouteurs et batteries.'],
  ['televiseurs', 'Téléviseurs', 'De 32 à 100 pouces, avec Google TV.'],
  ['ecrans', 'Écrans PC', 'Pour le bureau et pour le jeu.'],
  ['securite', 'Sécurité', 'Caméras intérieures et extérieures.'],
  ['purificateurs', 'Purificateurs d’air', 'Un air plus sain, du studio au grand salon.'],
  ['electromenager', 'Électroménager', 'Cuisine, linge, froid et bien-être.'],
  ['aspirateurs', 'Aspirateurs', 'Robots, balais sans fil et aspirateurs à main.'],
  ['mobilite', 'Trottinettes', 'Trottinettes électriques Xiaomi.']
];

// Même calcul que dans index.html (lien « Voir la page du produit »)
function slug(n) {
  return String(n).toLowerCase().replace(/\+/g, ' plus ').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'produit';
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function num(p) { return parseInt(String(p || '').replace(/[^\d]/g, ''), 10) || 0; }
function dh(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DH'; }
function abs(u) { return /^https?:/.test(u) ? u : SITE + '/' + String(u || '').replace(/^\/+/, ''); }
function rel(u) { return /^https?:/.test(u) ? u : '/' + String(u || '').replace(/^\/+/, ''); }
function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]; }
function prixMin(p) {
  const v = (p.versions || []).map(x => num(x.prix)).filter(Boolean);
  return v.length ? Math.min.apply(null, v) : num(p.prix);
}
function prixMax(p) {
  const v = (p.versions || []).map(x => num(x.prix)).filter(Boolean);
  return v.length ? Math.max.apply(null, v) : num(p.prix);
}
function json(o) { return JSON.stringify(o).replace(/</g, '\\u003c'); }

// ---------- Lecture du catalogue ----------
const TOUS = [], PAR = {}, PRIS = {};
RAYONS.forEach(r => {
  let d = { produits: [] };
  try { d = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', r[0] + '.json'), 'utf8')); } catch (e) { console.warn('Lecture impossible : data/' + r[0] + '.json'); }
  PAR[r[0]] = [];
  (d.produits || []).filter(p => p && p.nom && p.statut !== 'masque').forEach(p => {
    let s = slug(p.nom), i = 2;
    while (PRIS[s]) s = slug(p.nom) + '-' + i++;
    PRIS[s] = 1;
    const x = Object.assign({}, p, { _s: s, _r: r });
    TOUS.push(x); PAR[r[0]].push(x);
  });
});

// ---------- Texte de présentation ----------
function presentation(p) {
  const r = p._r, out = [];
  if (p.description) return String(p.description).split(/\n\s*\n/).map(t => t.trim()).filter(Boolean);
  const genre = /^s[ée]rie\b/i.test(p.type) ? '' : ` (${p.type})`;
  out.push(`Le ${p.nom}${genre} est disponible chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra. ${r[2]}`);
  const v = (p.versions || []).filter(x => x.nom);
  if (v.length > 1) out.push(`Il existe en ${v.length} versions : ${liste(v.map(x => x.nom + (num(x.prix) ? ' à ' + dh(num(x.prix)) : '')))}.`);
  else if (v.length === 1) out.push(`Version : ${v[0].nom}${num(v[0].prix) ? ', à ' + dh(num(v[0].prix)) : ''}.`);
  else if (num(p.prix)) out.push(`Prix : ${dh(num(p.prix))}.`);
  const c = (p.couleurs || []).map(x => x.nom).filter(Boolean);
  if (c.length > 1) out.push(`Couleurs disponibles : ${liste(c)}.`);
  else if (c.length === 1) out.push(`Couleur : ${c[0]}.`);
  out.push('Produit 100 % original, vendu avec garantie officielle et suivi après-vente assuré par notre équipe à Kénitra. Paiement à la livraison, livraison partout au Maroc, ou retrait en boutique au Centre commercial City Center, avenue Mohammed V.');
  return out;
}

// ---------- Morceaux communs ----------
const ICO_PANIER = '<svg class="ico" viewBox="0 0 24 24"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/></svg>';
const ICO_WA = '<svg class="ico" viewBox="0 0 24 24"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.7 7.4L3.5 20.5l1.6-4.3a8.5 8.5 0 1 1 15.4-4.7Z"/></svg>';
function tete(o) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<!-- Google tag (statistiques de visites) -->
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-K4JK9326"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.titre)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${esc(o.url)}">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="Mi Housse Tech">
<meta property="og:title" content="${esc(o.ogTitre || o.titre)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(o.url)}">
<meta property="og:image" content="${esc(o.image)}">
<meta property="og:locale" content="fr_MA">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f3efe8">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/produits/produit.css">
${(o.ld || []).map(x => '<script type="application/ld+json">' + json(x) + '</script>').join('\n')}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/logo.png" alt="" width="36" height="36"><span class="bn">Mi Housse<b class="tech">TECH</b></span></a>
  <div class="top-r">
    <a class="pill hide-s" href="/produits/">Tous nos produits</a>
    <a class="pill icon-btn" id="acc-btn" href="/compte.html" aria-label="Mon compte" title="Mon compte"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></a>
    <a class="pill dark icon-btn cart-btn" href="/#panier" aria-label="Panier" title="Panier">${ICO_PANIER}<span class="count" id="cartCount" hidden>0</span></a>
  </div>
</div></header>
`;
}
function pied() {
  return `<footer><div class="wrap">
  <p><b>Mi Housse Tech</b> · Revendeur agréé Xiaomi<br>Avenue Mohammed V, Centre commercial City Center, Kénitra<br>Téléphone et WhatsApp : <a href="tel:+${TEL}">06 43 74 58 42</a></p>
  <p><a href="/">Accueil</a> · <a href="/produits/">Tous nos produits</a> · <a href="/compte.html">Mon compte</a> · <a href="/fidelite.html">Programme fidélité</a> · <a href="/suivi.html">Suivre ma commande</a> · <a href="/confidentialite.html">Mentions légales</a></p>
  <p class="fine">Xiaomi et Redmi sont des marques de leurs propriétaires respectifs. © ${new Date().getFullYear()} Mi Housse Tech</p>
</div></footer>
<a class="wa" id="wa-float" href="https://wa.me/${TEL}" target="_blank" rel="noopener" aria-label="Écrire sur WhatsApp">${ICO_WA}<span>WhatsApp</span></a>
<div class="toast" id="toast" role="status"></div>
<script src="/produits/produit.js"></script>
</body>
</html>
`;
}
function carte(p) {
  const pr = prixMin(p), many = (p.versions || []).length > 1;
  const badge = p.statut === 'nouveau' ? '<span class="badge">Nouveau</span>' : p.statut === 'epuise' ? '<span class="badge out">Épuisé</span>' : '';
  return `<a class="card${p.statut === 'epuise' ? ' out' : ''}" href="/produits/${p._s}.html"><div class="ph">${badge}<img src="${esc(rel(p.photo))}" alt="${esc(p.nom)}" loading="lazy"></div><p class="kind">${esc(p.type)}</p><h3>${esc(p.nom)}</h3><div class="row">${pr ? '<span class="pr">' + (many ? '<small>À partir de</small>' : '') + dh(pr) + '</span>' : '<span class="pr ask">Prix sur demande</span>'}<span class="go" aria-hidden="true">→</span></div></a>`;
}

// ---------- Page produit ----------
function pageProduit(p) {
  const r = p._r, url = `${SITE}/produits/${p._s}.html`;
  const pmin = prixMin(p), pmax = prixMax(p), out = p.statut === 'epuise';
  const coul = (p.couleurs || []).filter(c => c.nom);
  const vers = (p.versions || []).filter(v => v.nom);
  const photo0 = (coul[0] && coul[0].photo) || p.photo;
  const textes = presentation(p);
  const prixTxt = pmin ? (pmax > pmin ? 'dès ' + dh(pmin) : dh(pmin)) : '';
  const titre = `${p.nom}${pmin ? ' – Prix au Maroc' : ''} | Mi Housse Tech Kénitra`;
  const desc = `${p.nom}${prixTxt ? ' ' + prixTxt : ''} chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra. Produit original, garantie officielle, paiement à la livraison partout au Maroc.`;
  const images = [p.photo].concat(coul.map(c => c.photo)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).map(abs);
  const produitLD = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nom, image: images,
    description: textes.join(' '), category: r[1], brand: { '@type': 'Brand', name: 'Xiaomi' }, url
  };
  if (pmin) {
    const base = { priceCurrency: 'MAD', availability: out ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', url, seller: { '@type': 'Organization', name: 'Mi Housse Tech' } };
    produitLD.offers = pmax > pmin
      ? Object.assign({ '@type': 'AggregateOffer', lowPrice: pmin, highPrice: pmax, offerCount: vers.filter(v => num(v.prix)).length }, base)
      : Object.assign({ '@type': 'Offer', price: pmin }, base);
  }
  const fil = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: r[1], item: `${SITE}/produits/#${r[0]}` },
    { '@type': 'ListItem', position: 3, name: p.nom, item: url }] };

  // Produits proches : même type d'abord, puis même rayon
  const voisins = PAR[r[0]].filter(x => x !== p);
  const proches = voisins.filter(x => x.type === p.type).concat(voisins.filter(x => x.type !== p.type)).slice(0, 4);

  const donnees = { nom: p.nom, photo: p.photo, prix: num(p.prix), statut: p.statut || '', url,
    couleurs: coul.map(c => ({ nom: c.nom, hex: c.hex || '', photo: c.photo || '' })),
    versions: vers.map(v => ({ nom: v.nom, prix: num(v.prix) })) };
  const v0 = vers.length ? num(vers[0].prix) || pmin : pmin;

  return tete({ titre, desc, url, image: abs(photo0), ogType: 'product', ogTitre: `${p.nom}${prixTxt ? ' · ' + prixTxt : ''} | Mi Housse Tech`, ld: pmin ? [produitLD, fil] : [fil] }) + `
<main class="wrap prod">
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> <span>›</span> <a href="/produits/#${r[0]}">${esc(r[1])}</a> <span>›</span> <span aria-current="page">${esc(p.nom)}</span></nav>
  <div class="fiche">
    <div class="fi-ph">${p.statut === 'nouveau' ? '<span class="badge">Nouveau</span>' : out ? '<span class="badge out">Épuisé</span>' : ''}<img id="fi-img" src="${esc(rel(photo0))}" alt="${esc(p.nom + (coul[0] ? ' – ' + coul[0].nom : ''))}" width="1040" height="600"></div>
    <div class="fi-body">
      <p class="fi-kind">${esc(p.type)}</p>
      <h1>${esc(p.nom)}</h1>
      <p class="fi-price" id="fi-price">${v0 ? dh(v0) : 'Prix sur demande'}</p>
      ${v0 && !out ? `<p class="fi-pts" id="fi-pts">🎁 Gagnez <b>${Math.floor(v0 / 10)} points</b> fidélité avec cet achat · <a href="/fidelite.html">En savoir plus</a></p>` : ''}
      ${coul.length ? `<div><p class="lbl">Couleur : <span id="fi-cn">${esc(coul[0].nom)}</span></p><div class="sw" id="fi-sw">${coul.map((c, i) => `<button type="button" data-i="${i}" style="--c:${esc(c.hex || '#ddd')}" title="${esc(c.nom)}" aria-label="${esc(c.nom)}"${i ? '' : ' class="on"'}></button>`).join('')}</div></div>` : ''}
      ${vers.length ? `<div><p class="lbl">Version</p><div class="vers" id="fi-vers">${vers.map((v, i) => `<button type="button" data-i="${i}"${i ? '' : ' class="on"'}>${esc(v.nom)}${num(v.prix) ? '<small>' + dh(num(v.prix)) + '</small>' : ''}</button>`).join('')}</div></div>` : ''}
      ${pmin && !out ? '<div><p class="lbl">Quantité</p><div class="qty"><button type="button" id="fi-m" aria-label="Diminuer">−</button><output id="fi-q">1</output><button type="button" id="fi-p" aria-label="Augmenter">+</button></div></div>' : ''}
      <div class="fi-acts" id="fi-acts">${out
        ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, le produit ' + p.nom + ' est épuisé sur le site. Pouvez-vous me prévenir quand il revient ?')}">${ICO_WA} Me prévenir quand il revient</a>`
        : !pmin ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, je voudrais le prix et la disponibilité : ' + p.nom + '.')}">${ICO_WA} Demander le prix sur WhatsApp</a>`
        : `<button class="btn btn-ink" type="button" id="b-add">Ajouter au panier</button><button class="btn btn-ghost" type="button" id="b-cmd">Commander maintenant</button><a class="btn btn-wa" id="b-wa" target="_blank" rel="noopener" href="https://wa.me/${TEL}">${ICO_WA} Commander sur WhatsApp</a>`}
        <button class="btn btn-share" type="button" id="b-share"><svg class="ico" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg> Partager ce produit</button>
      </div>
      <ul class="reassure"><li><b>Original</b>Revendeur agréé Xiaomi</li><li><b>Garantie</b>Officielle, SAV à Kénitra</li><li><b>Paiement</b>À la livraison</li></ul>
    </div>
  </div>

  <section class="about">
    <h2>Présentation</h2>
    ${textes.map(t => '<p>' + esc(t) + '</p>').join('\n    ')}
    <div class="shop"><div><b>Envie de le voir en vrai ?</b><span>Passez au City Center, avenue Mohammed V, Kénitra. Ouvert tous les jours de 10h à 20h, le vendredi de 16h30 à 20h.</span></div><a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&amp;query=Store+Xiaomi+Kenitra&amp;query_place_id=ChIJzZYwMQBZpw0RlBE6AiBSOdk" target="_blank" rel="noopener">Voir l'itinéraire</a></div>
  </section>

  ${proches.length ? `<section class="more"><h2>Vous aimerez aussi</h2><div class="grid">${proches.map(carte).join('')}</div><p class="all"><a class="pill" href="/produits/#${r[0]}">Tout le rayon ${esc(r[1])} →</a></p></section>` : ''}
</main>
<script type="application/json" id="p-data">${json(donnees)}</script>
` + pied();
}

// ---------- Page « Tous nos produits » ----------
function pageListe() {
  const url = SITE + '/produits/';
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: TOUS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/produits/${p._s}.html`, name: p.nom })) };
  return tete({ titre: 'Tous nos produits Xiaomi et REDMI – Prix au Maroc | Mi Housse Tech Kénitra', desc: `Les ${TOUS.length} produits Xiaomi et REDMI de Mi Housse Tech à Kénitra : smartphones, tablettes, montres, téléviseurs, électroménager, trottinettes. Prix en DH, paiement à la livraison.`, url, image: SITE + '/img/partage.jpg', ld: [ld] }) + `
<main class="wrap liste">
  <h1>Tous nos <em>produits</em></h1>
  <p class="sub">${TOUS.length} produits Xiaomi et REDMI originaux, avec garantie officielle. Paiement à la livraison partout au Maroc.</p>
  <nav class="chips">${RAYONS.filter(r => PAR[r[0]].length).map(r => `<a class="chip" href="#${r[0]}">${esc(r[1])}</a>`).join('')}</nav>
  ${RAYONS.filter(r => PAR[r[0]].length).map(r => `<section class="rayon" id="${r[0]}"><h2>${esc(r[1])} <small>${PAR[r[0]].length}</small></h2><p class="sub">${esc(r[2])}</p><div class="grid">${PAR[r[0]].map(carte).join('')}</div></section>`).join('\n  ')}
</main>
` + pied();
}

// ---------- Écriture ----------
const DOSSIER = path.join(RACINE, 'produits');
fs.mkdirSync(DOSSIER, { recursive: true });
const garder = new Set(['produit.css', 'produit.js']);
fs.readdirSync(DOSSIER).forEach(f => { if (f.endsWith('.html') && !garder.has(f)) fs.unlinkSync(path.join(DOSSIER, f)); });
TOUS.forEach(p => fs.writeFileSync(path.join(DOSSIER, p._s + '.html'), pageProduit(p)));
fs.writeFileSync(path.join(DOSSIER, 'index.html'), pageListe());

const urls = [[SITE + '/', 'weekly', '1.0'], [SITE + '/produits/', 'weekly', '0.9']]
  .concat(TOUS.map(p => [`${SITE}/produits/${p._s}.html`, 'weekly', '0.8']))
  .concat([[SITE + '/fidelite.html', 'monthly', '0.5'], [SITE + '/confidentialite.html', 'yearly', '0.3']]);
fs.writeFileSync(path.join(RACINE, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${u[0]}</loc><changefreq>${u[1]}</changefreq><priority>${u[2]}</priority></url>`).join('\n') + '\n</urlset>\n');

// ---------- Flux produits pour Google Merchant Center ----------
// Google relit https://mihoussetech.com/produits/flux-google.xml chaque jour :
// prix et disponibilité restent les mêmes que sur les pages du site.
function x(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c])); }
const FLUX = TOUS.map(p => {
  const vers = (p.versions || []).filter(v => v.nom);
  const prix = vers.length ? num(vers[0].prix) || prixMin(p) : prixMin(p);
  if (!prix || !p.photo) return '';
  const coul = (p.couleurs || []).filter(c => c.nom);
  const autres = coul.map(c => c.photo).filter(Boolean).filter(u => u !== p.photo).slice(0, 10);
  const titre = p.nom + (vers[0] ? ' ' + vers[0].nom : '');
  return `    <item>
      <g:id>${x(p._s)}</g:id>
      <g:title>${x(titre)}</g:title>
      <g:description>${x(presentation(p).join(' '))}</g:description>
      <g:link>${SITE}/produits/${p._s}.html</g:link>
      <g:image_link>${x(abs(p.photo))}</g:image_link>
${autres.map(u => `      <g:additional_image_link>${x(abs(u))}</g:additional_image_link>`).join('\n')}${autres.length ? '\n' : ''}      <g:availability>${p.statut === 'epuise' ? 'out_of_stock' : 'in_stock'}</g:availability>
      <g:price>${prix} MAD</g:price>
      <g:condition>new</g:condition>
      <g:brand>Xiaomi</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${x(p._r[1] + (p.type ? ' > ' + p.type : ''))}</g:product_type>
    </item>`;
}).filter(Boolean);
fs.writeFileSync(path.join(DOSSIER, 'flux-google.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Mi Housse Tech – Store Xiaomi Kénitra</title>
    <link>${SITE}/</link>
    <description>Produits Xiaomi et REDMI disponibles chez Mi Housse Tech, revendeur agréé à Kénitra.</description>
${FLUX.join('\n')}
  </channel>
</rss>
`);

console.log(`${TOUS.length} pages produits générées + produits/index.html + sitemap.xml (${urls.length} adresses) + flux-google.xml (${FLUX.length} produits)`);
