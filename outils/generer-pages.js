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


// Titre <= 60 caractères : premier candidat qui tient (Google coupe au-delà)
function court(...c) { return c.find(t => t.length <= 60) || c[c.length - 1]; }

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
// Versions légères des images (créées par outils/images-legeres.py) : le navigateur choisit la plus adaptée.
let IMGV = {};
try { IMGV = JSON.parse(fs.readFileSync(path.join(RACINE, 'img/_l/variantes.json'), 'utf8')); } catch (e) { IMGV = {}; }
function srcs(u, sizes) {
  const k = String(u || '').replace(/^\/+/, ''), m = IMGV[k];
  if (!m || !fs.existsSync(path.join(RACINE, k))) return '';
  const l = m.v.filter(x => fs.existsSync(path.join(RACINE, x[1]))).map(x => '/' + x[1] + ' ' + x[0] + 'w');
  return l.length ? ` srcset="${l.join(', ')}, /${k} ${m.W}w" sizes="${sizes}"` : '';
}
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

// Aucun produit n'est exposé en boutique : ne pas inviter à venir voir ou essayer, mais à demander la disponibilité.

// ---------- Conseil d'achat selon le rayon (aucune caractéristique inventée) ----------
function conseil(p) {
  const r = p._r[0], n = p.nom;
  if (r === 'televiseurs') {
    if (/box/i.test(p.type)) return 'Avant l’achat, vérifiez que votre téléviseur a une prise HDMI libre. Nous pouvons vous montrer la mise en route en boutique.';
    if (/projecteur/i.test(p.type)) return 'Pour choisir un vidéoprojecteur, regardez la distance entre l’appareil et le mur, et la lumière de la pièce. Décrivez-nous votre salon, nous vous conseillons.';
    const m = n.match(/\b(32|43|50|55|65|75|85|98|100)\b/);
    if (m) {
      // Distance selon la définition écrite dans la fiche : la 4K permet de s'asseoir plus près
      const uhd = (p.fiche || []).some(l => /^Résolution\s*\|.*4K/i.test(l)), po = +m[1];
      const d = k => (po * 2.54 * k / 100).toFixed(1).replace('.', ',');
      return `Quelle distance pour un écran de ${po} pouces ? ${uhd ? 'Pour une image 4K confortable' : 'Pour une image confortable'}, placez-vous à environ ${uhd ? d(1.2) : d(1.6)} à ${uhd ? d(1.6) : d(2.5)} mètres de l'écran. Donnez-nous les mesures de votre salon sur WhatsApp : nous vous aidons à choisir la bonne taille.`;
    }
    return 'Donnez-nous les mesures de votre salon sur WhatsApp : nous vous aidons à choisir la bonne taille.';
  }
  if (r === 'smartphones') return `Avant d'acheter votre ${n}, demandez-nous la disponibilité sur WhatsApp : nous vous aidons ensuite à transférer vos contacts et vos photos depuis votre ancien téléphone, et à choisir la bonne capacité de stockage.`;
  if (r === 'tablettes' && /stylet/i.test(p.type)) return 'Avant l’achat, donnez-nous le modèle exact de votre tablette : nous vérifions avec vous que le stylet est compatible.';
  if (r === 'tablettes') return `La ${n} se prête aussi bien aux cours en ligne qu'au travail et aux films. Demandez-nous conseil pour choisir la capacité et les accessoires (stylet, clavier, coque).`;
  if (r === 'objets' && /batterie/i.test(p.type)) return 'Dites-nous quels appareils vous voulez recharger : nous vérifions avec vous la puissance et le câble adaptés.';
  if (r === 'objets' && /traceur/i.test(p.type)) return 'Dites-nous quel téléphone vous utilisez : nous vérifions la compatibilité et vous montrons comment configurer le traceur en boutique.';
  if (r === 'objets') return `${/montre/i.test(p.type) ? 'La' : /casque/i.test(p.type) ? 'Le casque' : 'Les'} ${n} se ${/couteurs/i.test(p.type) ? 'connectent' : 'connecte'} à votre téléphone Android ou iPhone. Nous pouvons vous aider à faire le jumelage et la configuration directement en boutique.`;
  if (r === 'ecrans') return `L'écran ${n} convient au bureau comme au jeu selon le modèle. Vérifiez avec nous les ports de votre ordinateur ou de votre console avant l'achat : nous vous indiquons le câble adapté.`;
  if (r === 'securite') return `La caméra ${n} se pilote depuis l'application Xiaomi Home : vous voyez votre maison ou votre commerce en direct sur votre téléphone. Nous vous aidons à l'installer et à la connecter au Wi-Fi.`;
  if (r === 'purificateurs') return `Pour bien choisir un purificateur d'air, comptez la surface de la pièce à traiter : dites-nous la taille de votre salon ou de votre chambre, nous vous orientons vers le bon modèle.`;
  if (r === 'electromenager') return `Le ${n} fait partie de la gamme maison Xiaomi. Demandez-nous ses dimensions et ses fonctions sur WhatsApp avant de prévoir sa place chez vous.`;
  if (r === 'aspirateurs') return `L'aspirateur ${n} se choisit selon la surface de votre logement et le type de sol (carrelage, tapis, parquet). Dites-nous comment est votre maison, nous vous conseillons le bon modèle.`;
  if (r === 'mobilite') return `Avant de rouler avec la ${n}, portez un casque et respectez la vitesse autorisée. Nous vous montrons en boutique comment la plier, la recharger et l'entretenir.`;
  return '';
}

// ---------- Texte de présentation ----------
function presentation(p) {
  const r = p._r, out = [];
  if (p.description) {
    const d = String(p.description).split(/\n\s*\n/).map(t => t.trim()).filter(Boolean);
    const cs = conseil(p), fin = d.length > 1 && /^Produit 100/.test(d[d.length - 1]) ? d.pop() : null;
    if (cs) d.push(cs);
    if (p.statut === 'epuise') d.push(`Le ${p.nom} est actuellement épuisé : appelez-nous ou écrivez-nous sur WhatsApp au 06 43 74 58 42 pour connaître la date de retour en stock.`);
    if (fin) d.push(fin);
    return d;
  }
  const genre = /^s[ée]rie\b/i.test(p.type) ? '' : ` (${p.type})`;
  out.push(`Le ${p.nom}${genre} est disponible chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra. ${r[2]}`);
  const v = (p.versions || []).filter(x => x.nom);
  if (v.length > 1) out.push(`Il existe en ${v.length} versions : ${liste(v.map(x => x.nom + (num(x.prix) ? ' à ' + dh(num(x.prix)) : '')))}.`);
  else if (v.length === 1) out.push(`Version : ${v[0].nom}${num(v[0].prix) ? ', à ' + dh(num(v[0].prix)) : ''}.`);
  else if (num(p.prix)) out.push(`Prix : ${dh(num(p.prix))}.`);
  const c = (p.couleurs || []).map(x => x.nom).filter(Boolean);
  if (c.length > 1) out.push(`Couleurs disponibles : ${liste(c)}.`);
  else if (c.length === 1) out.push(`Couleur : ${c[0]}.`);
  const cs = conseil(p);
  if (cs) out.push(cs);
  if (p.statut === 'epuise' || p.statut === 'épuisé') out.push(`Le ${p.nom} est actuellement épuisé : appelez-nous ou écrivez-nous sur WhatsApp au 06 43 74 58 42 pour connaître la date de retour en stock.`);
  out.push('Produit 100 % original, vendu avec garantie officielle et suivi après-vente assuré par notre équipe à Kénitra. Disponible en boutique au Centre commercial City Center, avenue Mohammed V.');
  return out;
}

// ---------- Morceaux communs ----------
const ITINERAIRE = '<a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&amp;query=Store+Xiaomi+Kenitra&amp;query_place_id=ChIJzZYwMQBZpw0RlBE6AiBSOdk" target="_blank" rel="noopener">Voir l\'itinéraire</a>';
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
<link rel="stylesheet" href="/produits/produit.css?v=${Date.now().toString(36)}">
${(o.ld || []).map(x => '<script type="application/ld+json">' + json(x) + '</script>').join('\n')}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/logo.png" alt="Logo Mi Housse Tech, Store Xiaomi Kénitra" width="36" height="36"><span class="bn">Mi Housse<b class="tech">TECH</b></span></a>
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
  <p><a href="/">Accueil</a> · <a href="/produits/">Tous nos produits</a> · <a href="/compte.html">Mon compte</a> · <a href="/fidelite.html">Programme fidélité</a> · <a href="/suivi.html">Suivre ma commande</a> · <a href="/confidentialite.html">Mentions légales</a> · <a href="https://www.instagram.com/mi_housse_tech/" target="_blank" rel="noopener">Instagram</a></p>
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
  return `<a class="card${p.statut === 'epuise' ? ' out' : ''}" href="/produits/${p._s}.html"><div class="ph">${badge}<img src="${esc(rel(p.photo))}"${srcs(p.photo, '(max-width:600px) 50vw, 300px')} alt="${esc(p.nom)}" loading="lazy"></div><p class="kind">${esc(p.type)}</p><h3>${esc(p.nom)}</h3><div class="row">${pr ? '<span class="pr">' + (many ? '<small>À partir de</small>' : '') + dh(pr) + '</span>' : '<span class="pr ask">Prix sur demande</span>'}<span class="go" aria-hidden="true">→</span></div></a>`;
}

// ---------- Page produit ----------
function pageProduit(p) {
  const r = p._r, url = `${SITE}/produits/${p._s}.html`;
  const pmin = prixMin(p), pmax = prixMax(p), out = p.statut === 'epuise';
  const coul = (p.couleurs || []).filter(c => c.nom);
  const vers = (p.versions || []).filter(v => v.nom);
  const photo0 = (coul[0] && coul[0].photo) || p.photo;
  const resume = presentation(p)[0]; // texte court affiché sous les caractéristiques, et repris tel quel pour Google
  const sousTableau = (p.fiche || []).length > 0; // texte placé sous le tableau des caractéristiques
  const prixTxt = pmin ? (pmax > pmin ? 'dès ' + dh(pmin) : dh(pmin)) : '';
  const titre = pmin ? court(`${p.nom} – Prix au Maroc | Mi Housse Tech Kénitra`, `${p.nom} – Prix au Maroc | Mi Housse Tech`, `${p.nom} – Prix au Maroc | Kénitra`, `${p.nom} – Prix au Maroc`, `${p.nom} – Prix Maroc`, p.nom) : court(`${p.nom} | Mi Housse Tech Kénitra`, `${p.nom} | Mi Housse Tech`, p.nom);
  const desc = `${p.nom}${prixTxt ? ' ' + prixTxt : ''} chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra. Produit original, garantie officielle, SAV à Kénitra.`;
  const images = [p.photo].concat(coul.map(c => c.photo)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).map(abs);
  const produitLD = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nom, image: images,
    description: resume, category: r[1], brand: { '@type': 'Brand', name: 'Xiaomi' }, url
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

  // Smartphone épuisé : proposer le modèle disponible du même type au prix le plus proche (25 % d'écart au plus)
  const ecart = x => Math.abs(prixMin(x) - pmin);
  const rempl = out && pmin && r[0] === 'smartphones' ? voisins.filter(x => x.type === p.type && x.statut !== 'epuise' && prixMin(x) && ecart(x) <= pmin * 0.25).sort((a, b) => ecart(a) - ecart(b))[0] : null;

  const donnees = { nom: p.nom, photo: p.photo, prix: num(p.prix), statut: p.statut || '', url,
    couleurs: coul.map(c => ({ nom: c.nom, hex: c.hex || '', photo: c.photo || '' })),
    versions: vers.map(v => ({ nom: v.nom, prix: num(v.prix) })) };
  const v0 = vers.length ? num(vers[0].prix) || pmin : pmin;

  return tete({ titre, desc, url, image: abs(photo0), ogType: 'product', ogTitre: `${p.nom}${prixTxt ? ' · ' + prixTxt : ''} | Mi Housse Tech`, ld: pmin ? [produitLD, fil] : [fil] }) + `
<main class="wrap prod">
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> <span>›</span> <a href="/produits/#${r[0]}">${esc(r[1])}</a> <span>›</span> <span aria-current="page">${esc(p.nom)}</span></nav>
  <div class="fiche">
    <div class="fi-ph">${p.statut === 'nouveau' ? '<span class="badge">Nouveau</span>' : out ? '<span class="badge out">Épuisé</span>' : ''}<img id="fi-img" src="${esc(rel(photo0))}"${srcs(photo0, '(max-width:860px) 92vw, 600px')} alt="${esc(p.nom + (coul[0] ? ' – ' + coul[0].nom : ''))}" width="1040" height="600"></div>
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
      </div>${rempl ? `
      <p class="fi-alt">Disponible maintenant : <a href="/produits/${rempl._s}.html"><b>${esc(rempl.nom)}</b>, ${prixMax(rempl) > prixMin(rempl) ? 'dès ' : ''}${dh(prixMin(rempl))} →</a></p>` : ''}
      <ul class="reassure"><li><b>Original</b>Revendeur agréé Xiaomi</li><li><b>Garantie</b>Officielle, SAV à Kénitra</li><li><b>Boutique</b>City Center, Kénitra</li></ul>
    </div>
  </div>

  <section class="about">
    ${sousTableau ? '' : `<p>${esc(resume)}</p>`}
    ${(p.fiche || []).length ? `<h2>Caractéristiques</h2><table class="specs"><tbody>${p.fiche.map(l => { const i = String(l).indexOf('|'); return i > 0 ? `<tr><th>${esc(l.slice(0, i).trim())}</th><td>${esc(l.slice(i + 1).trim())}</td></tr>` : ''; }).join('')}</tbody></table>` : ''}
    ${sousTableau ? `<p>${esc(resume)}</p>` : ''}
    ${/^REDMI Note 17\b/i.test(p.nom) ? '<p><a href="/redmi-note-17-kenitra.html"><b>Comparer toute la série Redmi Note 17 à Kénitra →</b></a></p>' : ''}
    ${GUIDES[r[0]] ? `<p><a href="/kenitra/${GUIDES[r[0]][0]}.html"><b>Voir tous nos ${esc(GUIDES[r[0]][2])} Xiaomi à Kénitra →</b></a></p>` : ''}
    <div class="shop"><div><b>Ce modèle vous intéresse ?</b><span>Demandez la disponibilité sur WhatsApp avant de vous déplacer. Boutique au City Center, avenue Mohammed V, Kénitra.</span></div><div class="shop-b"><a class="btn btn-ink" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, est-ce que ce modèle est disponible : ' + p.nom + ' ?')}" target="_blank" rel="noopener">Demander la disponibilité</a>${ITINERAIRE}</div></div>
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
  return tete({ titre: 'Produits Xiaomi et REDMI – Prix au Maroc | Mi Housse Tech', desc: `Les ${TOUS.length} produits Xiaomi et REDMI de Mi Housse Tech à Kénitra : smartphones, tablettes, montres, téléviseurs, électroménager, trottinettes. Prix en DH.`, url, image: SITE + '/img/partage.jpg', ld: [ld] }) + `
<main class="wrap liste">
  <h1>Tous nos <em>produits</em></h1>
  <p class="sub">${TOUS.length} produits Xiaomi et REDMI originaux, avec garantie officielle. Disponibles en boutique à Kénitra.</p>
  <nav class="chips">${RAYONS.filter(r => PAR[r[0]].length).map(r => `<a class="chip" href="#${r[0]}">${esc(r[1])}</a>`).join('')}</nav>
  ${RAYONS.filter(r => PAR[r[0]].length).map(r => `<section class="rayon" id="${r[0]}"><h2>${esc(r[1])} <small>${PAR[r[0]].length}</small></h2><p class="sub">${esc(r[2])}</p>${GUIDES[r[0]] ? `<p><a class="pill" href="/kenitra/${GUIDES[r[0]][0]}.html">Prix et comparatif →</a></p>` : ''}<div class="grid">${PAR[r[0]].map(carte).join('')}</div></section>`).join('\n  ')}
</main>
` + pied();
}

// ---------- Page guide « Redmi Note 17 à Kénitra » ----------
const SERIE17 = TOUS.filter(p => /^REDMI Note 17\b/i.test(p.nom));
const URL17 = SITE + '/redmi-note-17-kenitra.html';
// Tableau « 4 modèles côte à côte », rempli depuis les fiches produits : [ligne, champ de la fiche, valeur courte]
const COMPARE17 = [
  ['Réseau', 'Réseau', x => x],
  ['Écran', 'Écran', x => (x.match(/[\d,]+″/) || [x])[0]],
  ['Luminosité de l\'écran', 'Écran', x => (x.match(/\d+ nits/) || ['–'])[0]],
  ['Définition', 'Résolution', x => x.replace(/\s*\(.*/, '')],
  ['Batterie', 'Batterie', x => x.replace(/\s*\(.*/, '')],
  ['Recharge', 'Recharge', x => (x.match(/\d+ W/) || [x])[0]],
  ['Photo', 'Appareil photo arrière', x => x.replace(/\s*\+.*/, '').replace(/\s*\(OIS\)/, '')],
  ['Ultra grand-angle', 'Appareil photo arrière', x => (x.match(/ultra grand-angle (\d+ MP)/) || [0, 'Non'])[1]],
  ['Vidéo', 'Vidéo', x => x.split(' ')[0]],
  ['Caméra avant', 'Caméra avant', x => x],
  ['Résistance à l\'eau', 'Étanchéité', x => /IP68/.test(x) ? 'IP68' : x],
  ['Processeur', 'Processeur', x => x.replace(/\s*\(.*/, '')],
  ['Poids', 'Dimensions / Poids', x => (x.match(/[\d,]+ g/) || ['–'])[0]]
];
function comparatif17(s) {
  const champ = (p, c) => ((p.fiche || []).find(l => l.split('|')[0] === c) || '|').split('|').slice(1).join('|').trim();
  const insec = x => esc(x).replace(/(\d) (nits|mAh|W|MP|g)\b/g, '$1&nbsp;$2');
  return `<section><h2>Les ${s.length} modèles côte à côte</h2><table class="cmp"><thead><tr>${s.map(p => `<th scope="col"><a href="/produits/${p._s}.html">${p.photo ? `<img src="${esc(rel(p.photo))}"${srcs(p.photo, '90px')} alt="" loading="lazy">` : ''}<b>${esc(p.nom.replace(/^REDMI /i, ''))}</b></a><small>dès ${dh(prixMin(p))}</small></th>`).join('')}</tr></thead>${COMPARE17.map(([nom, c, court]) => {
    const v = s.map(p => { const x = champ(p, c); return x ? court(x) : '–'; });
    return `<tbody><tr class="l"><th colspan="${s.length}" scope="rowgroup">${esc(nom)}</th></tr><tr>${v.map(x => `<td>${insec(x)}</td>`).join('')}</tr></tbody>`;
  }).join('')}</table></section>`;
}
function pageNote17() {
  const s = SERIE17;
  const min = Math.min.apply(null, s.map(prixMin).filter(Boolean));
  const choix = PRIX[0].choix.map(c => [c[0], s.find(p => p.nom === c[1] && p.statut !== 'epuise'), c[2]]).filter(c => c[1]);
  const lignes = [];
  s.forEach(p => {
    const v = (p.versions || []).filter(x => x.nom && num(x.prix));
    (v.length ? v : [{ nom: '–', prix: p.prix }]).forEach((x, i) => lignes.push(
      `<tr>${i === 0 ? `<th rowspan="${Math.max(v.length, 1)}"><a href="/produits/${p._s}.html">${esc(p.nom)}</a></th>` : ''}<td>${esc(x.nom)}</td><td class="n">${dh(num(x.prix))}</td><td>${p.statut === 'epuise' ? 'Épuisé' : 'Disponible'}</td></tr>`));
  });
  const faq = [
    ['Où acheter le Redmi Note 17 à Kénitra ?', 'Chez Mi Housse Tech (Store Xiaomi Kénitra), revendeur agréé Xiaomi, au centre commercial City Center, avenue Mohammed V. Vous pouvez aussi commander en ligne sur mihoussetech.com ou sur WhatsApp au 06 43 74 58 42.'],
    ['Quel est le prix du Redmi Note 17 au Maroc ?', `La série Redmi Note 17 commence à ${dh(min)} chez Mi Housse Tech. ` + s.map(p => `${p.nom} : dès ${dh(prixMin(p))}`).join(' · ') + '.'],
    ['Le Redmi Note 17 est-il original et garanti ?', 'Oui. Tous nos téléphones sont 100 % originaux et vendus avec la garantie officielle Xiaomi. Le service après-vente se fait dans notre boutique à Kénitra.'],
    ['Quels sont les horaires de la boutique ?', 'Nous sommes ouverts tous les jours de 10h à 20h, et le vendredi de 16h30 à 20h.']
  ];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Série REDMI Note 17 à Kénitra', itemListElement: s.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/produits/${p._s}.html`, name: p.nom })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Redmi Note 17 à Kénitra', item: URL17 }] }
  ];
  return tete({ titre: court(`Redmi Note 17 à Kénitra – Prix dès ${dh(min)} | Store Xiaomi Kénitra`, `Redmi Note 17 à Kénitra – Prix dès ${dh(min)} | Mi Housse Tech`, `Redmi Note 17 à Kénitra – Prix dès ${dh(min)}`), desc: `Redmi Note 17, Note 17 5G, Note 17 Pro 5G et Pro Max 5G à Kénitra dès ${dh(min)}. Originaux, garantie officielle Xiaomi. City Center, av. Mohammed V.`, url: URL17, image: SITE + '/img/gbp/redmi-note-17-pro-max-5g.jpg', ld }) + `
<style>
.guide h1{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(34px,6vw,56px);line-height:1.05;margin:18px 0 10px}
.guide h1 em{font-style:italic}.guide .sub{max-width:720px}
.tab{width:100%;border-collapse:collapse;margin:14px 0 6px;background:#fff;border-radius:16px;overflow:hidden;font-size:15px}
.tab th,.tab td{padding:12px 14px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
.tab thead th{background:#141416;color:#fff;font-weight:600}.tab td.n{white-space:nowrap;font-weight:600}
.tab tbody th a{text-decoration:underline}
.faq details{background:#fff;border-radius:14px;padding:14px 18px;margin:10px 0}
.faq summary{cursor:pointer;font-weight:600}.faq p{margin:10px 0 0}
.guide section{margin:38px 0}
.choix{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:0;list-style:none}
.choix li{background:#fff;border-radius:16px;padding:16px 18px}.choix b{display:block;margin-bottom:4px}.choix a{text-decoration:underline}
.cmp{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;background:#fff;border-radius:18px;margin-top:14px;text-align:center}
.cmp thead th{position:sticky;top:58px;z-index:2;background:#fff;padding:12px 6px;border-bottom:1px solid #ddd;vertical-align:top;font-weight:400}
.cmp thead th:first-child{border-top-left-radius:18px}.cmp thead th:last-child{border-top-right-radius:18px}
.cmp img{display:block;width:100%;height:70px;object-fit:contain;background:#f5f5f7;border-radius:10px;margin-bottom:6px}
.cmp b{display:block;font-size:15px;line-height:1.2;text-decoration:underline}.cmp small{display:block;margin-top:4px;font-size:13px}
.cmp .l th{padding:12px 6px 2px;font-size:12.5px;font-weight:500;color:var(--muted)}
.cmp td{padding:2px 6px 12px;font-size:15px;font-weight:600;border-bottom:1px solid #eee;vertical-align:top}
.cmp tbody:last-child td{border-bottom:0}
@media(max-width:600px){.cmp img{height:48px}.cmp b{font-size:13px}.cmp small{font-size:12px}.cmp td{font-size:13px;padding:2px 4px 10px}.cmp thead th{padding:10px 4px}}
@media(max-width:600px){.tab{font-size:13px}.tab th,.tab td{padding:9px}}
</style>
<main class="wrap guide">
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Redmi Note 17 à Kénitra</span></nav>
  <h1>Redmi Note 17 <em>à Kénitra</em></h1>
  <p class="sub">Toute la série REDMI Note 17 est disponible chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra, à partir de <b>${dh(min)}</b>. Téléphones 100 % originaux, garantie officielle Xiaomi, disponibles en boutique au centre commercial City Center, avenue Mohammed V.</p>
  ${comparatif17(s)}
  ${choix.length > 1 ? `<section><h2>Lequel choisir ?</h2><ul class="choix">${choix.map(([b, p, y]) => `<li><b>${esc(b)}</b><a href="/produits/${p._s}.html">${esc(p.nom)}</a> <span style="white-space:nowrap">(dès ${dh(prixMin(p))})</span> : ${esc(y)}</li>`).join('')}</ul></section>` : ''}
  <section><h2>Prix de chaque version</h2>
    <table class="tab"><thead><tr><th>Modèle</th><th>Version</th><th>Prix</th><th>Stock</th></tr></thead><tbody>${lignes.join('')}</tbody></table>
    <p class="sub">Prix en dirhams, mis à jour avec notre catalogue.</p>
  </section>
  <section><h2>Pourquoi l'acheter chez nous</h2>
    <ul class="reassure"><li><b>Original</b>Revendeur agréé Xiaomi</li><li><b>Garantie</b>Officielle, SAV à Kénitra</li><li><b>Boutique</b>City Center, Kénitra</li></ul>
  </section>
  <section><div class="shop"><div><b>Demandez la disponibilité avant de venir</b><span>Centre commercial City Center, avenue Mohammed V, Kénitra. Ouvert tous les jours de 10h à 20h, le vendredi de 16h30 à 20h.</span></div><div class="shop-b"><a class="btn btn-ink" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, je voudrais connaître la disponibilité pour ' + 'les Redmi Note 17' + '. Modèle : ')}" target="_blank" rel="noopener">Demander la disponibilité</a>${ITINERAIRE}</div></div></section>
  <section class="faq"><h2>Questions fréquentes</h2>${faq.map(q => `<details><summary>${esc(q[0]).replace(/ \?$/, '&nbsp;?')}</summary><p>${esc(q[1])}</p></details>`).join('')}</section>
</main>
` + pied();
}


// ---------- Pages « <rayon> à Kénitra » (une par rayon) ----------
const GUIDES = {
  smartphones: ['smartphones-xiaomi-kenitra', 'Smartphones Xiaomi et REDMI', 'smartphones'],
  tablettes: ['tablettes-xiaomi-kenitra', 'Tablettes Xiaomi et REDMI Pad', 'tablettes'],
  objets: ['montres-ecouteurs-xiaomi-kenitra', 'Montres, écouteurs et batteries Xiaomi', 'objets connectés'],
  televiseurs: ['televiseurs-xiaomi-kenitra', 'Téléviseurs Xiaomi', 'téléviseurs'],
  ecrans: ['ecrans-pc-xiaomi-kenitra', 'Écrans PC Xiaomi', 'écrans'],
  securite: ['cameras-xiaomi-kenitra', 'Caméras de surveillance Xiaomi', 'caméras'],
  purificateurs: ['purificateurs-air-xiaomi-kenitra', 'Purificateurs d’air Xiaomi', 'purificateurs'],
  electromenager: ['electromenager-xiaomi-kenitra', 'Électroménager Xiaomi et Mijia', 'appareils'],
  aspirateurs: ['aspirateurs-xiaomi-kenitra', 'Aspirateurs Xiaomi', 'aspirateurs'],
  mobilite: ['trottinettes-xiaomi-kenitra', 'Trottinettes électriques Xiaomi', 'trottinettes']
};
// Aide au choix propre à chaque rayon, d'après les fiches produits : [besoin, nom exact du produit, raison].
// Un produit retiré du catalogue ou épuisé n'est plus proposé ; le prix vient toujours du catalogue.
const AIDES = {
  smartphones: {
    choix: [
      ['Petit budget', 'REDMI A7 Pro', 'écran de 6,9 pouces et batterie de 6000 mAh, pour les appels, WhatsApp et les vidéos.'],
      ['Tous les jours', 'REDMI Note 15', 'écran AMOLED, photo 108 MP et batterie de 6000 mAh.'],
      ['La 5G à prix doux', 'REDMI Note 17 5G', 'un grand écran AMOLED de 6,99 pouces et une batterie de 7700 mAh.'],
      ['Les photos', 'REDMI Note 15 Pro', 'capteur de 200 MP stabilisé et ultra grand-angle. Il est en 4G.'],
      ['La plus grosse batterie', 'REDMI Note 17 Pro Max 5G', '10 000 mAh, avec une recharge de 100 W.'],
      ['Le zoom et la puissance', 'Xiaomi 17T', 'téléobjectif périscope de 50 MP, optique Leica et 12 Go de mémoire.']
    ],
    faq: [
      ['4G ou 5G, que choisir ?', 'La 4G suffit pour WhatsApp, les réseaux sociaux et les vidéos. Prenez la 5G si vous téléchargez beaucoup et si vous comptez garder le téléphone plusieurs années. Vérifiez que votre opérateur et votre quartier sont couverts.'],
      ['128, 256 ou 512 Go de stockage ?', '128 Go suffisent pour un usage simple. Avec beaucoup de photos, de vidéos et de jeux, prenez 256 Go. 512 Go servent surtout si vous filmez souvent.'],
      ['Mes données peuvent-elles être transférées ?', 'Oui. Apportez votre ancien téléphone en boutique : nous vous aidons à transférer vos contacts, vos photos et vos applications.']
    ]
  },
  televiseurs: {
    choix: [
      ['Chambre ou cuisine', 'Xiaomi TV A PRO 32 2026', '32 pouces, avec Google TV et Google Cast.'],
      ['Petit salon', 'Xiaomi TV A 43 4K 2026', '43 pouces en 4K, avec Dolby Audio.'],
      ['Salon familial', 'Xiaomi TV A 55 2026', '55 pouces en 4K, compatible Google Cast et AirPlay.'],
      ['Des couleurs plus riches', 'Xiaomi TV A Pro 55 2026', 'écran QLED, qui couvre 94 % des couleurs du cinéma (DCI-P3).'],
      ['Pièce lumineuse et jeux', 'Xiaomi TV S Mini LED 55 2026', 'jusqu\'à 1200 nits et un mode jeu à 120 Hz.'],
      ['Comme au cinéma', 'Xiaomi TV Max 85 2025', '85 pouces, 144 Hz, Dolby Vision et Dolby Atmos.']
    ],
    faq: [
      ['Quelle taille pour mon salon ?', 'En 4K, comptez entre 1,3 et 1,7 mètre de recul pour un 43 pouces, 1,7 et 2,2 mètres pour un 55 pouces, 2 et 2,6 mètres pour un 65 pouces, et 2,3 et 3 mètres pour un 75 pouces.'],
      ['LED, QLED ou Mini LED, quelle différence ?', 'Le LED est le plus abordable. Le QLED affiche des couleurs plus riches. Le Mini LED est plus lumineux et donne des noirs plus profonds : il convient aux pièces claires, aux films et aux jeux.'],
      ['Faut-il acheter un boîtier en plus ?', 'Non. Nos téléviseurs Xiaomi ont Google TV intégré : une connexion internet suffit pour les applications. Un boîtier TV Box sert à moderniser un ancien téléviseur avec une prise HDMI.']
    ]
  },
  aspirateurs: {
    choix: [
      ['Petit budget', 'Xiaomi Robot Vacuum E5', 'il aspire et lave, et se commande depuis l\'appli Xiaomi Home.'],
      ['Tous les jours', 'Xiaomi Robot Vacuum S40C', 'navigation laser et aspiration de 5000 Pa.'],
      ['Le moins d\'entretien', 'Xiaomi Robot Vacuum X20+', 'sa station vide la poussière, lave et sèche les serpillières.'],
      ['Les coins et le plus de puissance', 'Xiaomi Robot Vacuum H50 Pro', '15 000 Pa et deux bras extensibles pour les bords.'],
      ['Nettoyer soi-même, même les liquides', 'Xiaomi Truclean W20 Wet Dry Vacuum', 'il aspire et lave en un passage, puis se nettoie sur sa base.']
    ],
    faq: [
      ['À quoi sert la station ?', 'Elle vide la poussière du robot, puis lave et sèche ses serpillières. Sur les X20+ et H50 Pro, le sac à poussière dure jusqu\'à 75 jours. Sans station, vous videz le bac vous-même.'],
      ['Que veut dire la puissance en Pa ?', 'C\'est la force d\'aspiration : plus le chiffre est élevé, plus le robot aspire fort. Nos robots vont de 2000 Pa pour le E5 à 15 000 Pa pour le H50 Pro.'],
      ['Un robot suffit-il pour toute la maison ?', 'Il entretient les sols au quotidien, sur un seul étage à la fois. Pour les escaliers, les canapés et les gros nettoyages, gardez un aspirateur à main.']
    ]
  },
  mobilite: {
    choix: [
      ['Petit budget', 'Xiaomi Electric Scooter 4 Lite (2e gén.)', 'pliable, avec un double freinage et l\'appli Xiaomi Home.'],
      ['Petits trajets en ville', 'Xiaomi Electric Scooter 6 Lite', 'jusqu\'à 25 km d\'autonomie, pour environ 18 kg à porter.'],
      ['Trajets de tous les jours', 'Xiaomi Electric Scooter 6', 'jusqu\'à 45 km, avec des suspensions avant et arrière.'],
      ['Longs trajets et routes abîmées', 'Xiaomi Electric Scooter 6 Pro', 'jusqu\'à 70 km, des pneus tout-terrain de 12 pouces et des pentes jusqu\'à 22 %.'],
      ['Le plus de puissance', 'Xiaomi Electric Scooter 6 Ultra', '1200 W en pointe et jusqu\'à 75 km. Elle pèse 33,7 kg : évitez les escaliers.']
    ],
    faq: [
      ['Quelle est la vitesse maximale ?', '25 km/h sur les modèles 6 Lite, 6 Pro et 6 Ultra. Pour les autres modèles, demandez-nous la fiche sur WhatsApp.'],
      ['Quel poids la trottinette peut-elle porter ?', 'Jusqu\'à 100 kg pour la 6 Lite, 120 kg pour la 6 et la 6 Pro, et 140 kg pour la 6 Ultra.'],
      ['L\'autonomie annoncée est-elle réelle ?', 'C\'est un maximum. Votre poids, les pentes, le vent et la vitesse la réduisent. Choisissez un modèle qui dépasse nettement votre trajet aller-retour.']
    ]
  }
};
function urlGuide(k) { return `${SITE}/kenitra/${GUIDES[k][0]}.html`; }
// Vignettes des autres rayons : photo, nom court et premier prix (un produit disponible de préférence)
const NOMS_COURTS = { objets: 'Montres et écouteurs', securite: 'Caméras' };
// Produits à ne pas compter dans le « Dès … » : un accessoire ne doit pas fixer le prix d'une télé ou d'une montre
const HORS_PRIX = { televiseurs: /TV Box|Projector/i, objets: /Power Bank|Tag\b/i };
function autresRayons(k) {
  const tuile = (href, nom, sous, photo) => `<a href="${href}"><span class="ph">${photo ? `<img src="${esc(rel(photo))}"${srcs(photo, '56px')} alt="" loading="lazy">` : '→'}</span><span><b>${esc(nom)}</b><small>${esc(sous)}</small></span></a>`;
  return `<div class="rayons">${Object.keys(GUIDES).filter(x => x !== k && PAR[x] && PAR[x].length).map(x => {
    const t = PAR[x].filter(p => !(HORS_PRIX[x] && HORS_PRIX[x].test(p.nom))), d = (t.length ? t : PAR[x]).filter(p => p.statut !== 'epuise'), l = d.length ? d : PAR[x], px = l.map(prixMin).filter(Boolean);
    const p = l.find(p => /\.webp$/i.test(p.photo || '')) || l.find(p => p.photo) || {};
    return tuile(`/kenitra/${GUIDES[x][0]}.html`, NOMS_COURTS[x] || RAYONS.find(r => r[0] === x)[1], px.length ? 'Dès ' + dh(Math.min.apply(null, px)) : 'Voir le rayon', p.photo);
  }).join('')}${tuile('/produits/', 'Tous nos produits', 'Catalogue')}</div>`;
}
function pageGuide(k) {
  const g = GUIDES[k], r = RAYONS.find(x => x[0] === k), s = PAR[k], url = urlGuide(k);
  const dispos = s.filter(p => p.statut !== 'epuise'), base = dispos.length ? dispos : s;
  // Le boîtier TV et le projecteur ne fixent pas le prix d'appel des téléviseurs (titre, introduction, question sur les prix)
  const chiffres = k === 'televiseurs' ? base.filter(p => !HORS_PRIX[k].test(p.nom)) : base;
  const prix = chiffres.map(prixMin).filter(Boolean), min = prix.length ? Math.min.apply(null, prix) : 0, max = prix.length ? Math.max.apply(null, chiffres.map(prixMax).filter(Boolean)) : 0;
  const dispo = s.filter(p => p.statut !== 'epuise').length;
  const aide = AIDES[k] || { choix: [], faq: [] };
  const choix = aide.choix.map(c => [c[0], dispos.find(p => p.nom === c[1]), c[2]]).filter(c => c[1]);
  const lignes = [];
  s.forEach(p => {
    const v = (p.versions || []).filter(x => x.nom && num(x.prix));
    const rows = v.length ? v : [{ nom: '–', prix: prixMin(p) }];
    rows.forEach((x, i) => lignes.push(`<tr>${i === 0 ? `<th rowspan="${rows.length}"><a href="/produits/${p._s}.html">${esc(p.nom)}</a></th>` : ''}<td>${esc(x.nom)}</td><td class="n">${num(x.prix) ? dh(num(x.prix)) : 'Sur demande'}</td><td>${p.statut === 'epuise' ? 'Épuisé' : 'Disponible'}</td></tr>`));
  });
  const faq = [
    ...aide.faq,
    [`Où acheter des ${g[2]} Xiaomi à Kénitra ?`, 'Chez Mi Housse Tech (Store Xiaomi Kénitra), revendeur agréé Xiaomi, au centre commercial City Center, avenue Mohammed V. Vous pouvez aussi commander en ligne sur mihoussetech.com ou sur WhatsApp au 06 43 74 58 42.'],
    min ? [`Quels sont les prix ?`, `Nos ${g[2]} Xiaomi vont de ${dh(min)} à ${dh(max)}. Le prix de chaque version est indiqué dans le tableau de cette page et sur la page de chaque produit.`] : null,
    ['Les produits sont-ils originaux et garantis ?', 'Oui. Mi Housse Tech est revendeur agréé Xiaomi : tous les produits sont originaux et vendus avec la garantie officielle Xiaomi. Le service après-vente se fait dans notre boutique à Kénitra.'],
    ['Quels sont les horaires de la boutique ?', 'Nous sommes ouverts tous les jours de 10h à 20h, et le vendredi de 16h30 à 20h.']
  ].filter(Boolean);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: g[1] + ' à Kénitra', itemListElement: s.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/produits/${p._s}.html`, name: p.nom })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: g[1] + ' à Kénitra', item: url }] }
  ];
  const photo = (s.find(p => p.photo) || {}).photo;
  return tete({ titre: court(`${g[1]} à Kénitra${min ? ' – Prix dès ' + dh(min) : ''} | Store Xiaomi Kénitra`, `${g[1]} à Kénitra${min ? ' – Prix dès ' + dh(min) : ''} | Mi Housse Tech`, `${g[1]} à Kénitra${min ? ' – Prix dès ' + dh(min) : ''}`, `${g[1]} à Kénitra${min ? ' – dès ' + dh(min) : ''}`, `${g[1]} à Kénitra`), desc: `${g[1]} à Kénitra${min ? ' dès ' + dh(min) : ''} : ${s.length} modèles, originaux, garantie officielle Xiaomi. Mi Housse Tech, City Center, av. Mohammed V.`, url, image: photo ? abs(photo) : SITE + '/img/partage.jpg', ld }) + `
<style>
.guide h1{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(34px,6vw,56px);line-height:1.05;margin:18px 0 10px}
.guide h1 em{font-style:italic}.guide .sub{max-width:720px}
.tab{width:100%;border-collapse:collapse;margin:14px 0 6px;background:#fff;border-radius:16px;overflow:hidden;font-size:15px}
.tab th,.tab td{padding:12px 14px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
.tab thead th{background:#141416;color:#fff;font-weight:600}.tab td.n{white-space:nowrap;font-weight:600}
.tab tbody th a{text-decoration:underline}
.faq details{background:#fff;border-radius:14px;padding:14px 18px;margin:10px 0}
.faq summary{cursor:pointer;font-weight:600}.faq p{margin:10px 0 0}
.guide section{margin:38px 0}.autres{display:flex;flex-wrap:wrap;gap:8px}
.choix{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:0;list-style:none}
.choix li{background:#fff;border-radius:16px;padding:16px 18px}.choix b{display:block;margin-bottom:4px}.choix a{text-decoration:underline}
@media(max-width:600px){.tab{font-size:13px}.tab th,.tab td{padding:9px}}
</style>
<main class="wrap guide">
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>${esc(g[1])} à Kénitra</span></nav>
  <h1>${esc(g[1])} <em>à Kénitra</em></h1>
  <p class="sub">${s.length} modèles${dispo < s.length ? ` (${dispo} disponibles)` : ''} chez Mi Housse Tech, revendeur agréé Xiaomi à Kénitra${min ? `, à partir de <b>${dh(min)}</b>` : ''}. ${esc(r[2])} Produits 100 % originaux, garantie officielle Xiaomi, disponibles en boutique au centre commercial City Center, avenue Mohammed V.</p>
  ${PRIX.filter(g => g.liste.some(p => p._r[0] === k)).length ? `<p class="autres" style="display:flex;flex-wrap:wrap;gap:8px">${PRIX.filter(g => g.liste.some(p => p._r[0] === k)).map(g => `<a class="pill" href="/prix/${g.s}.html">Prix ${esc(g.titreCourt)} au Maroc →</a>`).join('')}</p>` : ''}
  <section><h2>Nos modèles</h2><div class="grid">${s.map(carte).join('')}</div></section>
  ${choix.length > 1 ? `<section><h2>Comment choisir ?</h2><ul class="choix">${choix.map(c => `<li><b>${esc(c[0])}</b><a href="/produits/${c[1]._s}.html">${esc(c[1].nom)}</a>${prixMin(c[1]) ? ` <span style="white-space:nowrap">(${prixMax(c[1]) > prixMin(c[1]) ? 'dès ' : ''}${dh(prixMin(c[1]))})</span>` : ''} : ${esc(c[2])}</li>`).join('')}</ul></section>` : ''}
  <section><h2>Prix de chaque version</h2>
    <table class="tab"><thead><tr><th>Modèle</th><th>Version</th><th>Prix</th><th>Stock</th></tr></thead><tbody>${lignes.join('')}</tbody></table>
    <p class="sub">Prix en dirhams, mis à jour avec notre catalogue.</p>
  </section>
  <section><h2>Pourquoi acheter chez nous</h2>
    <ul class="reassure"><li><b>Original</b>Revendeur agréé Xiaomi</li><li><b>Garantie</b>Officielle, SAV à Kénitra</li><li><b>Boutique</b>City Center, Kénitra</li></ul>
  </section>
  <section><div class="shop"><div><b>Demandez la disponibilité avant de venir</b><span>Centre commercial City Center, avenue Mohammed V, Kénitra. Ouvert tous les jours de 10h à 20h, le vendredi de 16h30 à 20h.</span></div><div class="shop-b"><a class="btn btn-ink" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, je voudrais connaître la disponibilité pour ' + 'les ' + GUIDES[k][2] + ' Xiaomi' + '. Modèle : ')}" target="_blank" rel="noopener">Demander la disponibilité</a>${ITINERAIRE}</div></div></section>
  <section class="faq"><h2>Questions fréquentes</h2>${faq.map(q => `<details><summary>${esc(q[0]).replace(/ \?$/, '&nbsp;?')}</summary><p>${esc(q[1])}</p></details>`).join('')}</section>
  <section><h2>Nos autres rayons à Kénitra</h2>${autresRayons(k)}</section>
</main>
` + pied();
}

// ---------- Pages « Prix au Maroc » (une par série) ----------
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const AUJ = new Date(), DATE_MAJ = `${AUJ.getDate() === 1 ? '1er' : AUJ.getDate()} ${MOIS[AUJ.getMonth()]} ${AUJ.getFullYear()}`, DATE_ISO = AUJ.toISOString().slice(0, 10);
const PRIX = [
  { s: 'prix-redmi-note-17-maroc', nom: 'Redmi Note 17', titreCourt: 'Redmi Note 17', filtre: p => /^REDMI Note 17\b/i.test(p.nom),
    intro: 'La série REDMI Note 17 compte quatre modèles : le Note 17, le Note 17 5G, le Note 17 Pro 5G et le Note 17 Pro Max 5G. Tous misent sur une très grosse batterie, de 7700 à 10 000 mAh. Voici leurs prix au Maroc, version par version, et les différences entre eux.',
    cols: ['Écran', 'Processeur', 'Batterie', 'Photo', 'Résistance'],
    specs: {
      'REDMI Note 17': ['AMOLED 6,99″ 120 Hz', 'Snapdragon 6s 4G Gen 2', '7700 mAh, 45 W', '50 MP', 'IP65'],
      'REDMI Note 17 5G': ['AMOLED 6,99″', 'Snapdragon 4 Gen 4 (5G)', '7700 mAh, 45 W', '50 MP', 'IP65'],
      'REDMI Note 17 Pro 5G': ['AMOLED 1,5K 6,83″ 120 Hz', 'Snapdragon 6s Gen 4', '8340 mAh, 67 W', '50 MP stabilisé (OIS)', 'IP68 / IP69K'],
      'REDMI Note 17 Pro Max 5G': ['AMOLED 1,5K 6,83″ 120 Hz', 'Snapdragon 6 Gen 5', '10 000 mAh, 100 W', '50 MP OIS, vidéo 4K', 'IP68 / IP69K']
    },
    choix: [
      ['Petit budget, grande autonomie', 'REDMI Note 17', 'le moins cher de la série, avec la même batterie de 7700 mAh que le modèle 5G.'],
      ['Vous voulez la 5G', 'REDMI Note 17 5G', 'la 5G et le NFC pour quelques centaines de dirhams de plus.'],
      ['Meilleur équilibre', 'REDMI Note 17 Pro 5G', 'écran 1,5K plus lumineux, photo stabilisée et résistance à l\'eau IP68.'],
      ['Le plus endurant', 'REDMI Note 17 Pro Max 5G', 'batterie de 10 000 mAh, recharge 100 W et vidéo 4K.']
    ] },
  { s: 'prix-redmi-note-15-maroc', nom: 'Redmi Note 15', titreCourt: 'Redmi Note 15', filtre: p => /^REDMI Note 15\b/i.test(p.nom),
    intro: 'La série REDMI Note 15 reste une valeur sûre, avec des appareils photo de 108 à 200 MP et des écrans AMOLED très lumineux. Voici les prix au Maroc de chaque modèle et de chaque version, et ce qui les distingue.',
    cols: ['Écran', 'Processeur', 'Batterie', 'Photo', '5G'],
    specs: {
      'REDMI Note 15': ['AMOLED 6,77″ 120 Hz', 'Helio G100-Ultra', '6000 mAh, 33 W', '108 MP', 'Non'],
      'REDMI Note 15 Pro': ['AMOLED 6,77″ 120 Hz', 'Helio G200-Ultra', '6500 mAh, 45 W', '200 MP OIS', 'Non'],
      'REDMI Note 15 Pro 5G': ['AMOLED 1,5K 6,83″ 120 Hz', 'Dimensity 7400-Ultra', '6580 mAh, 45 W', '200 MP', 'Oui'],
      'REDMI Note 15 Pro+ 5G': ['AMOLED 1,5K 6,83″ 120 Hz', 'Snapdragon 7s Gen 4', '6500 mAh, 100 W', '200 MP OIS, vidéo 4K', 'Oui']
    },
    choix: [
      ['Le moins cher', 'REDMI Note 15', 'grand écran AMOLED et appareil photo de 108 MP à petit prix.'],
      ['La photo sans la 5G', 'REDMI Note 15 Pro', 'capteur 200 MP stabilisé et batterie de 6500 mAh.'],
      ['La 5G à bon prix', 'REDMI Note 15 Pro 5G', 'écran 1,5K et processeur Dimensity 7400-Ultra.'],
      ['Le haut de gamme', 'REDMI Note 15 Pro+ 5G', 'le meilleur photophone de la série, avec recharge 100 W.']
    ] },
  { s: 'prix-montres-redmi-xiaomi-maroc', nom: 'montres REDMI et Xiaomi', titreCourt: 'Montres REDMI et Xiaomi', filtre: p => /\bWatch\b/i.test(p.nom),
    intro: 'De la REDMI Watch 5 Active à la Xiaomi Watch S4, les montres connectées Xiaomi suivent votre sport, votre sommeil et votre rythme cardiaque, avec une autonomie de plusieurs semaines. Voici leurs prix au Maroc et ce qui les différencie.',
    cols: ['Écran', 'Autonomie', 'GPS intégré'],
    specs: {
      'REDMI Watch 5 Active': ['LCD 2″', 'jusqu\'à 18 jours', 'Non'],
      'REDMI Watch 5 Lite': ['AMOLED 1,96″', 'jusqu\'à 18 jours', 'Oui'],
      'REDMI Watch 5': ['AMOLED 2,07″', 'jusqu\'à 24 jours', 'Oui'],
      'Xiaomi Watch S4': ['AMOLED rond 1,43″', 'jusqu\'à 15 jours', 'Oui']
    },
    choix: [
      ['Petit prix', 'REDMI Watch 5 Active', 'l\'essentiel (sport, sommeil, appels Bluetooth) au meilleur prix.'],
      ['Pour courir sans téléphone', 'REDMI Watch 5 Lite', 'GPS intégré et écran AMOLED pour moins de 600 DH.'],
      ['La plus endurante', 'REDMI Watch 5', 'grand écran AMOLED et jusqu\'à 24 jours d\'autonomie.'],
      ['Look montre classique', 'Xiaomi Watch S4', 'cadran rond et finitions haut de gamme.']
    ] }
].map(g => Object.assign(g, { liste: TOUS.filter(g.filtre).sort((a, b) => prixMin(a) - prixMin(b)) })).filter(g => g.liste.length);
const URL_PRIX = g => `${SITE}/prix/${g.s}.html`;
const PRIX_DE = {};
PRIX.forEach(g => g.liste.forEach(p => { PRIX_DE[p._s] = g; }));

function pagePrix(g) {
  const s = g.liste, url = URL_PRIX(g);
  const prix = s.map(prixMin).filter(Boolean), min = Math.min.apply(null, prix), max = Math.max.apply(null, s.map(prixMax).filter(Boolean));
  const lignes = [];
  s.forEach(p => {
    const v = (p.versions || []).filter(x => x.nom && num(x.prix));
    const rows = v.length ? v : [{ nom: '–', prix: prixMin(p) }];
    rows.forEach((x, i) => lignes.push(`<tr>${i === 0 ? `<th rowspan="${rows.length}"><a href="/produits/${p._s}.html">${esc(p.nom)}</a></th>` : ''}<td>${esc(x.nom)}</td><td class="n">${dh(num(x.prix))}</td><td>${p.statut === 'epuise' ? 'Épuisé' : 'Disponible'}</td></tr>`));
  });
  const avecSpecs = s.filter(p => g.specs[p.nom]);
  const comp = avecSpecs.length ? `<section><h2>Comparatif ${esc(g.titreCourt)}</h2><div class="scroll"><table class="tab"><thead><tr><th>Modèle</th><th>Prix</th>${g.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${avecSpecs.map(p => `<tr><th><a href="/produits/${p._s}.html">${esc(p.nom)}</a></th><td class="n">dès ${dh(prixMin(p))}</td>${g.specs[p.nom].map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : '';
  const choix = g.choix.filter(c => s.some(p => p.nom === c[1]));
  const faq = [
    [`Quel est le prix du ${g.titreCourt} au Maroc ?`.replace('du Montres', 'des montres'), `Chez Mi Housse Tech, les ${g.nom} vont de ${dh(min)} à ${dh(max)}. ` + s.map(p => `${p.nom} : ${prixMax(p) > prixMin(p) ? 'dès ' : ''}${dh(prixMin(p))}`).join(' · ') + `. Prix mis à jour le ${DATE_MAJ}.`],
    [`Quel ${/montres/i.test(g.nom) ? 'modèle' : 'téléphone'} choisir ?`, choix.map(c => `${c[0]} : ${c[1]}, ${c[2]}`).join(' ')],
    ['Les produits sont-ils originaux et garantis ?', 'Oui. Mi Housse Tech est revendeur agréé Xiaomi : tous nos produits sont 100 % originaux et vendus avec la garantie officielle Xiaomi. Le service après-vente se fait dans notre boutique à Kénitra.'],
    ['Où les acheter ?', 'Chez Mi Housse Tech (Store Xiaomi Kénitra), au centre commercial City Center, avenue Mohammed V, à Kénitra. Vous pouvez aussi commander sur mihoussetech.com ou sur WhatsApp au 06 43 74 58 42.']
  ];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: `Prix ${g.titreCourt} au Maroc`, itemListElement: s.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/produits/${p._s}.html`, name: p.nom })) },
    { '@context': 'https://schema.org', '@type': 'WebPage', name: `Prix ${g.titreCourt} au Maroc`, url, dateModified: DATE_ISO },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: `Prix ${g.titreCourt} au Maroc`, item: url }] }
  ];
  const photo = (s.find(p => p.photo) || {}).photo;
  return tete({ titre: court(`Prix ${g.titreCourt} au Maroc (${MOIS[AUJ.getMonth()]} ${AUJ.getFullYear()}) – dès ${dh(min)} | Mi Housse Tech`, `Prix ${g.titreCourt} au Maroc (${MOIS[AUJ.getMonth()]} ${AUJ.getFullYear()}) – dès ${dh(min)}`, `Prix ${g.titreCourt} au Maroc – dès ${dh(min)} | Mi Housse Tech`, `Prix ${g.titreCourt} au Maroc – dès ${dh(min)}`, `Prix ${g.titreCourt} au Maroc`), desc: `Prix des ${g.nom} au Maroc, version par version, dès ${dh(min)}. Comparatif, conseils pour choisir, garantie officielle Xiaomi. Store Xiaomi Kénitra.`, url, image: photo ? abs(photo) : SITE + '/img/partage.jpg', ld }) + `
<style>
.guide h1{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(34px,6vw,56px);line-height:1.05;margin:18px 0 10px}
.guide h1 em{font-style:italic}.guide .sub{max-width:720px}.guide .maj{font-size:14px;opacity:.7}
.scroll{overflow-x:auto}
.tab{width:100%;border-collapse:collapse;margin:14px 0 6px;background:#fff;border-radius:16px;overflow:hidden;font-size:15px}
.tab th,.tab td{padding:12px 14px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
.tab thead th{background:#141416;color:#fff;font-weight:600}.tab td.n{white-space:nowrap;font-weight:600}
.tab tbody th a{text-decoration:underline}
.choix{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:0;list-style:none}
.choix li{background:#fff;border-radius:16px;padding:16px 18px}.choix b{display:block;margin-bottom:4px}
.faq details{background:#fff;border-radius:14px;padding:14px 18px;margin:10px 0}
.faq summary{cursor:pointer;font-weight:600}.faq p{margin:10px 0 0}
.guide section{margin:38px 0}.autres{display:flex;flex-wrap:wrap;gap:8px}
@media(max-width:600px){.tab{font-size:13px}.tab th,.tab td{padding:9px}}
</style>
<main class="wrap guide">
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Prix ${esc(g.titreCourt)} au Maroc</span></nav>
  <h1>Prix ${esc(g.titreCourt)} <em>au Maroc</em></h1>
  <p class="maj">Prix mis à jour le <time datetime="${DATE_ISO}">${DATE_MAJ}</time></p>
  <p class="sub">${esc(g.intro)} Chez Mi Housse Tech, revendeur agréé Xiaomi, ${/montres/i.test(g.nom) ? 'elles sont disponibles' : 'ils sont disponibles'} à partir de <b>${dh(min)}</b>, ${/montres/i.test(g.nom) ? 'originales' : 'originaux'} et avec la garantie officielle Xiaomi.</p>
  <section><h2>Prix de chaque version</h2>
    <div class="scroll"><table class="tab"><thead><tr><th>Modèle</th><th>Version</th><th>Prix</th><th>Stock</th></tr></thead><tbody>${lignes.join('')}</tbody></table></div>
    <p class="sub">Prix en dirhams (DH), toutes taxes comprises.</p>
  </section>
  ${comp}
  <section><h2>Lequel choisir ?</h2><ul class="choix">${choix.map(c => { const p = s.find(x => x.nom === c[1]); return `<li><b>${esc(c[0])}</b><a href="/produits/${p._s}.html">${esc(c[1])}</a> (dès ${dh(prixMin(p))}) : ${esc(c[2])}</li>`; }).join('')}</ul></section>
  <section><h2>Les modèles</h2><div class="grid">${s.map(carte).join('')}</div></section>
  <section><div class="shop"><div><b>Demandez la disponibilité avant de venir</b><span>Centre commercial City Center, avenue Mohammed V, Kénitra. Ouvert tous les jours de 10h à 20h, le vendredi de 16h30 à 20h.</span></div><div class="shop-b"><a class="btn btn-ink" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, je voudrais connaître la disponibilité pour ' + 'les ' + g.nom + '. Modèle : ')}" target="_blank" rel="noopener">Demander la disponibilité</a>${ITINERAIRE}</div></div></section>
  <section class="faq"><h2>Questions fréquentes</h2>${faq.map(q => `<details><summary>${esc(q[0]).replace(/ \?$/, '&nbsp;?')}</summary><p>${esc(q[1])}</p></details>`).join('')}</section>
  <section><h2>Autres comparatifs de prix</h2><div class="autres">${PRIX.filter(x => x !== g).map(x => `<a class="pill" href="/prix/${x.s}.html">Prix ${esc(x.titreCourt)} au Maroc</a>`).join('')}<a class="pill" href="/produits/">Tous nos produits</a></div></section>
</main>
` + pied();
}

// ---------- Page 404 (adresse introuvable) : GitHub Pages l'affiche toute seule ----------
function page404() {
  const h = tete({ titre: 'Page introuvable | Mi Housse Tech', desc: 'Cette page n\'existe pas ou a changé d\'adresse.', url: SITE + '/', image: SITE + '/img/partage.jpg' })
    .replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n').replace(/<meta (property="og:|name="twitter:)[^>]*>\n/g, '');
  return h + `<style>.nf h1{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(36px,8vw,60px);line-height:1.05;margin:34px 0 12px}.nf .sub{max-width:620px}.nf section{margin:38px 0}</style>
<main class="wrap nf">
  <h1>Cette page est <em>introuvable</em></h1>
  <p class="sub">L'adresse a peut-être changé, ou le produit n'est plus au catalogue. Choisissez un rayon, ou demandez-nous le modèle sur WhatsApp.</p>
  <p class="shop-b" style="margin-top:18px"><a class="btn btn-ink" href="/produits/">Voir tous nos produits</a><a class="btn btn-ghost" href="https://wa.me/${TEL}?text=${encodeURIComponent('Bonjour, je cherche un produit que je ne trouve pas sur le site : ')}" target="_blank" rel="noopener">Demander sur WhatsApp</a></p>
  <section><h2>Nos rayons</h2>${autresRayons('')}</section>
</main>
` + pied();
}

// ---------- Dates du plan du site ----------
// La date d'une page ne change que si son contenu change : on compare la page écrite à celle d'avant,
// sans tenir compte du numéro de version du style ni des dates affichées.
const fichierDe = u => path.join(RACINE, u.slice(SITE.length + 1).replace(/\/$/, '/index.html'));
const lire = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
const contenu = h => h.replace(/produit\.css\?v=\w+/g, '').replace(/\d{4}-\d{2}-\d{2}/g, '').replace(new RegExp('(\\d{1,2}(er)? )?(' + MOIS.join('|') + ') 20\\d\\d', 'g'), '').replace(/© 20\d\d/g, '');
const AVANT = {};
(lire(path.join(RACINE, 'sitemap.xml')).match(/<url>.*?<\/url>/g) || []).forEach(l => {
  const u = (l.match(/<loc>(.*?)<\/loc>/) || [])[1];
  if (u && u.startsWith(SITE + '/')) AVANT[u] = { date: (l.match(/<lastmod>(.*?)<\/lastmod>/) || [])[1], page: contenu(lire(fichierDe(u))) };
});
function lastmod(u) {
  if (u === SITE + '/' || !/\/(produits|kenitra|prix)\/|redmi-note-17/.test(u)) return ''; // pages écrites à la main : pas de date sûre
  const a = AVANT[u];
  return `<lastmod>${a && a.date && a.page === contenu(lire(fichierDe(u))) ? a.date : DATE_ISO}</lastmod>`;
}

// ---------- Écriture ----------
const DOSSIER = path.join(RACINE, 'produits');
fs.mkdirSync(DOSSIER, { recursive: true });
const garder = new Set(['produit.css', 'produit.js']);
fs.readdirSync(DOSSIER).forEach(f => { if (f.endsWith('.html') && !garder.has(f)) fs.unlinkSync(path.join(DOSSIER, f)); });
TOUS.forEach(p => fs.writeFileSync(path.join(DOSSIER, p._s + '.html'), pageProduit(p)));
fs.writeFileSync(path.join(DOSSIER, 'index.html'), pageListe());
// Liste des versions légères pour la page d'accueil (lue par son script)
{
  const pi = path.join(RACINE, 'index.html'); let h = fs.readFileSync(pi, 'utf8');
  const lst = {}; for (const k in IMGV) if (fs.existsSync(path.join(RACINE, k))) lst[k] = [IMGV[k].W].concat(IMGV[k].v.map(x => x[0]));
  const bloc = '<script id="imgv">window.IMGV=' + JSON.stringify(lst) + ';</script>';
  if (/<script id="imgv">[\s\S]*?<\/script>/.test(h)) h = h.replace(/<script id="imgv">[\s\S]*?<\/script>/, () => bloc);
  else h = h.replace('</head>', () => bloc + '\n</head>');
  fs.writeFileSync(pi, h);
}
if (SERIE17.length) fs.writeFileSync(path.join(RACINE, 'redmi-note-17-kenitra.html'), pageNote17());
const DG = path.join(RACINE, 'kenitra'); fs.mkdirSync(DG, { recursive: true });
fs.readdirSync(DG).forEach(f => fs.unlinkSync(path.join(DG, f)));
const KG = Object.keys(GUIDES).filter(k => PAR[k] && PAR[k].length);
KG.forEach(k => fs.writeFileSync(path.join(DG, GUIDES[k][0] + '.html'), pageGuide(k)));
const DP = path.join(RACINE, 'prix'); fs.mkdirSync(DP, { recursive: true });
fs.readdirSync(DP).forEach(f => fs.unlinkSync(path.join(DP, f)));
PRIX.forEach(g => fs.writeFileSync(path.join(DP, g.s + '.html'), pagePrix(g)));

fs.writeFileSync(path.join(RACINE, '404.html'), page404());

const urls = [[SITE + '/', 'weekly', '1.0'], [SITE + '/produits/', 'weekly', '0.9']].concat(SERIE17.length ? [[URL17, 'weekly', '0.9']] : []).concat(KG.map(k => [urlGuide(k), 'weekly', '0.9'])).concat(PRIX.map(g => [URL_PRIX(g), 'weekly', '0.9']))
  .concat(TOUS.map(p => [`${SITE}/produits/${p._s}.html`, 'weekly', '0.8']))
  .concat([[SITE + '/fidelite.html', 'monthly', '0.5'], [SITE + '/confidentialite.html', 'yearly', '0.3']]);
fs.writeFileSync(path.join(RACINE, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${u[0]}</loc>${lastmod(u[0])}<changefreq>${u[1]}</changefreq><priority>${u[2]}</priority></url>`).join('\n') + '\n</urlset>\n');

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
