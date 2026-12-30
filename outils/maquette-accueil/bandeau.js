(function () {
  var v = document.getElementById('scenes'), I = v.querySelectorAll('.sc'), B = v.querySelectorAll('button'), c = 0, t, x0 = null, glisse = false;
  function voir(n) { c = (n + I.length) % I.length; I.forEach(function (e, i) { e.classList.toggle('on', i === c); B[i].classList.toggle('on', i === c); }); }
  function auto() { clearInterval(t); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(function () { voir(c + 1); }, 4500); }
  v.addEventListener('click', function (e) {
    e.stopPropagation(); var i = [].indexOf.call(B, e.target); if (i >= 0) { voir(i); auto(); return; }
    if (glisse) { glisse = false; return; } location.hash = I[c].dataset.l;
  });
  v.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  v.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) { glisse = true; voir(c + (d < 0 ? 1 : -1)); auto(); } }, { passive: true });
  auto();
  var toast = document.getElementById('toast'), tt;
  document.addEventListener('click', function (e) {
    if (e.target.closest('a,summary,#scenes') || !e.target.closest('button,.card,[role=button]')) return;
    toast.textContent = 'Maquette : cette action marche sur votre vrai site.'; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 2600);
  });
})();
