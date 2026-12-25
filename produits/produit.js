// Pages produits Mi Housse Tech : couleurs, versions, panier (le même que la page d'accueil), partage
(function () {
  var TEL = '212643745842';
  var $ = function (id) { return document.getElementById(id); };
  function dh(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DH'; }
  function toast(t) { var e = $('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2200); }

  // Panier partagé avec la page d'accueil
  var cart = []; try { cart = JSON.parse(localStorage.getItem('mht2-panier')) || []; } catch (e) {}
  function compte() { var n = cart.reduce(function (s, x) { return s + (x.q || 0); }, 0), c = $('cartCount'); if (c) { c.textContent = n; c.hidden = !n; } }
  compte();

  // Client connecté : son prénom et ses points en haut de la page
  (function () {
    var A = null; try { A = JSON.parse(sessionStorage.getItem('mht-compte')); } catch (e) {}
    var a = $('acc-btn'); if (!a || !A || !A.t) return;
    var nm = String(A.prenom || 'Mon compte').replace(/[&<>"]/g, '');
    a.classList.remove('icon-btn'); a.classList.add('acc-on');
    a.innerHTML = '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span class="nm">' + nm + ' ·</span><span class="pt">' + String(A.points || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' pts</span>';
  })();

  var D = null; try { D = JSON.parse(($('p-data') || {}).textContent || 'null'); } catch (e) {}
  if (!D) return;
  var S = { c: 0, v: 0, q: 1 };
  function prix() { var v = D.versions[S.v]; return (v && v.prix) || D.prix || 0; }
  function maj() {
    var c = D.couleurs[S.c], v = D.versions[S.v];
    if (c) { if (c.photo) { $('fi-img').removeAttribute('srcset'); } if (c.photo) $('fi-img').src = '/' + c.photo.replace(/^\/+/, ''); $('fi-img').alt = D.nom + ' – ' + c.nom; $('fi-cn').textContent = c.nom; }
    [].forEach.call(document.querySelectorAll('#fi-sw button'), function (b, i) { b.classList.toggle('on', i === S.c); });
    [].forEach.call(document.querySelectorAll('#fi-vers button'), function (b, i) { b.classList.toggle('on', i === S.v); });
    var p = prix(); $('fi-price').textContent = p ? dh(p) : 'Prix sur demande';
    var pt = $('fi-pts'); if (pt && p) pt.querySelector('b').textContent = Math.floor(p * S.q / 10) + ' points';
    if ($('fi-q')) $('fi-q').textContent = S.q;
    var w = $('b-wa');
    if (w) w.href = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent('Bonjour Mi Housse Tech, je voudrais commander : ' + D.nom + [c && c.nom, v && v.nom].filter(Boolean).map(function (x) { return ' · ' + x; }).join('') + (p ? ' (' + dh(p) + ')' : '') + (S.q > 1 ? ' × ' + S.q : '') + '.\n' + D.url);
    // Barre du bas (téléphone) et bouton rond (ordinateur) : le message nomme le modèle, la couleur et la version choisis
    var ep = D.statut === 'epuise', opt = [c && c.nom, v && v.nom].filter(Boolean);
    var m = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent((ep ? 'Bonjour, ce produit est épuisé sur le site. Pouvez-vous me prévenir quand il revient : ' : 'Bonjour, est-ce que ce modèle est disponible : ') + [D.nom].concat(opt).join(' · ') + ' ?\n' + D.url);
    if ($('ba-wa')) { $('ba-wa').href = m; if (p) $('ba-prix').textContent = dh(p); if (!ep && opt.length) $('ba-v').textContent = opt.join(' · '); }
    if ($('wa-float')) $('wa-float').href = m;
  }
  // La barre s'efface quand les boutons de commande sont déjà à l'écran
  if ($('barre') && $('fi-acts') && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { $('barre').classList.toggle('off', es[es.length - 1].isIntersecting); }, { threshold: .5 }).observe($('fi-acts'));
  if ($('fi-sw')) $('fi-sw').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.c = +b.dataset.i; maj(); } });
  if ($('fi-vers')) $('fi-vers').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.v = +b.dataset.i; maj(); } });
  if ($('fi-m')) $('fi-m').onclick = function () { if (S.q > 1) { S.q--; maj(); } };
  if ($('fi-p')) $('fi-p').onclick = function () { if (S.q < 9) { S.q++; maj(); } };

  function ajouter() {
    var c = D.couleurs[S.c], v = D.versions[S.v];
    var key = D.nom + '|' + (c ? c.nom : '') + '|' + (v ? v.nom : '');
    var ex = cart.filter(function (x) { return x.k === key; })[0];
    if (ex) ex.q = Math.min(9, ex.q + S.q);
    else cart.push({ k: key, nom: D.nom, couleur: c ? c.nom : '', version: v ? v.nom : '', prix: prix(), photo: (c && c.photo) || D.photo, q: S.q });
    try { localStorage.setItem('mht2-panier', JSON.stringify(cart)); } catch (e) {}
    compte();
  }
  if ($('b-add')) $('b-add').onclick = function () { ajouter(); toast('Ajouté au panier'); };
  if ($('b-cmd')) $('b-cmd').onclick = function () { ajouter(); try { sessionStorage.setItem('mht-retour', location.pathname); } catch (e) {} location.href = '/#panier'; };

  // Partager
  if ($('b-share')) $('b-share').onclick = function () {
    var p = prix(), txt = D.nom + (p ? ' – ' + dh(p) : '') + ' chez Mi Housse Tech (Kénitra)';
    if (navigator.share) { navigator.share({ title: D.nom, text: txt, url: D.url }).catch(function () {}); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(txt + '\n' + D.url), '_blank', 'noopener');
  };
  maj();
})();
