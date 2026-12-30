// Capturas y pruebas con Edge: node herramientas/ver.cjs NOMBRE ANCHO ALTO CARPETA [uso|quieto]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const [, , n, w, h, sal, op] = process.argv, raiz = path.join(__dirname, '../sitio'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', glb: 'model/gltf-binary' };
const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d || ''); }); });
s.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ channel: 'msedge', args: process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, isMobile: +w < 760, hasTouch: +w < 760, reducedMotion: op === 'quieto' ? 'reduce' : 'no-preference' });
  p.on('console', m => m.type() === 'error' && console.log(n, 'ERROR', m.text().slice(0, 900))); p.on('pageerror', e => console.log(n, 'EXCEPCION', e.message));
  await p.goto(process.env.WEB || `http://127.0.0.1:${s.address().port}/`); await p.waitForSelector('body.listo', { timeout: 30000 }).catch(() => console.log(n, 'NO CARGÓ')); await p.waitForTimeout(1500);
  const f = async k => p.screenshot({ path: `${sal}/${n}-${k}.png` }); await f(0);
  const fps = () => p.evaluate(() => new Promise(r => { let c = 0, t = performance.now(); const g = () => { c++; performance.now() - t < 1500 ? requestAnimationFrame(g) : r(Math.round(c / 1.5)); }; g(); }));
  const ir = async (x, ms = 1300) => { await p.evaluate(x => scrollTo(0, x * (document.documentElement.scrollHeight - innerHeight)), x); await p.waitForTimeout(ms); };
  console.log(n, 'cuadros/s sal:', await fps());
  let i = 1; for (const x of [.17, .25, .34, .5]) { await ir(x); await f(i++); }
  console.log(n, 'cuadros/s salar:', await fps());
  await p.click('#sin'); await p.waitForTimeout(400); await f(5); await p.waitForTimeout(700); await f(6);
  await ir(.69); await f(7); await ir(1, 1600); await f(8);
  console.log(n, 'desborde:', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  if (op === 'uso') {
    const op1 = async (g, v, t = 1200) => { await p.click(`[name=${g}][value=${v}]+span`); await p.waitForTimeout(t); };
    await p.click('#desarmar'); await p.waitForTimeout(1400); await f(9); await p.click('#desarmar'); await p.waitForTimeout(1200);
    await op1('modelo', 'titicaca'); await op1('cristal', 'laguna', 300); await op1('armazon', 'carey'); await f(10);
    await op1('modelo', 'tunupa'); await op1('cristal', 'colorada', 300); await op1('armazon', 'hueso'); await f(11);
    await op1('cristal', 'altura', 300); await op1('armazon', 'rojo'); await f(12);
    await op1('modelo', 'sajama'); await op1('cristal', 'oro', 300); await op1('armazon', 'cobalto'); await f(13);
    console.log(n, 'cuadros/s taller:', await fps());
    await p.evaluate(() => { window.open = u => { window.__u = u; }; }); await p.click('.pedir'); console.log(n, decodeURIComponent(await p.evaluate(() => window.__u)));
    await ir(0); await f(14); await ir(.5); await f(15);
  }
  await b.close(); s.close();
});
