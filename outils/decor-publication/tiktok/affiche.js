// Pose les textes d'affiche.html sur rendu.png et écrit affiche.png (2160 x 3840)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 });
  await p.goto('file://' + __dirname + '/affiche.html');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: __dirname + '/affiche.png' });
  await b.close();
})();
