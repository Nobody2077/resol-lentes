import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { GLSL } from './mundo.js';

// ───────── lo que se puede cambiar ─────────
const WHATSAPP = '59168093701';
const MODELOS = [
  { id: 'sajama', nombre: 'Sajama', forma: 'Anguloso, puntas arriba', bs: 280 },
  { id: 'titicaca', nombre: 'Titicaca', forma: 'Redondo', bs: 260 },
  { id: 'tunupa', nombre: 'Tunupa', forma: 'Visor de una pieza', bs: 320 }];
const CRISTALES = [ // tinte/oscuro/claro = cómo se ve el mundo; fondo = pared; boton/sobre = botón de pedir
  { id: 'ocaso', nombre: 'Ocaso', tinte: '#FF4D00', oscuro: '#4A0038', claro: '#FFE27A', fondo: '#14B4FF', tinta: '#00163A', boton: '#00163A', sobre: '#FFFFFF' },
  { id: 'laguna', nombre: 'Laguna', tinte: '#00C06A', oscuro: '#00324A', claro: '#EBFF7A', fondo: '#FFD000', tinta: '#0C2A00', boton: '#00603A', sobre: '#FFFFFF' },
  { id: 'colorada', nombre: 'Colorada', tinte: '#F5004F', oscuro: '#35004A', claro: '#FFC59A', fondo: '#FF8FD0', tinta: '#3A0024', boton: '#C2003E', sobre: '#FFFFFF' },
  { id: 'altura', nombre: 'Altura', tinte: '#0A66FF', oscuro: '#0A0060', claro: '#9DF6FF', fondo: '#FF6420', tinta: '#240500', boton: '#0A1690', sobre: '#FFFFFF' },
  { id: 'oro', nombre: 'Oro', tinte: '#FFAA00', oscuro: '#6A1500', claro: '#FFF8B8', fondo: '#6420F0', tinta: '#FFFFFF', boton: '#FFC21A', sobre: '#28005E' }];
const ARMAZONES = [
  { id: 'negro', nombre: 'Negro', color: '#0B0B10' }, { id: 'carey', nombre: 'Carey', color: '#B8560F', carey: 1 },
  { id: 'hueso', nombre: 'Hueso', color: '#FFF3DC' }, { id: 'rojo', nombre: 'Rojo', color: '#E0101A' }, { id: 'cobalto', nombre: 'Cobalto', color: '#0B34D8' }];

const $ = s => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const v3 = h => new T.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t;
const elegido = { modelo: 'sajama', cristal: 'ocaso', armazon: 'negro' };

const lienzo = $('#lienzo'), R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
const escena = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .04, 400), SOL = new T.Vector3(.34, .66, -.62).normalize();
let ancho = 1, alto = 1, vertical = false, dpr = 1;

// ───────── variables compartidas por fondo y cristales ─────────
const c0 = CRISTALES[0], som = new T.WebGLRenderTarget(1024, 1024, { generateMipmaps: false });
const U = { uTinte: v3(c0.tinte), uOscuro: v3(c0.oscuro), uClaro: v3(c0.claro), uFondo: v3(c0.fondo), uSol: SOL, uCielo: v3('#0A4BE8'), uHora: 0, uAgua: 0, uLetras: 1, uEstudio: 0, uSombra: 1, uAlto: .001,
  uCaja: new T.Vector4(0, 70, 26, -60), uTexto: null, uSomT: som.texture, uSomM: new T.Matrix4(), uVentana: 0, uDentro: 0, uSin: 0, uRayo: new T.Matrix4(), uOjo: new T.Vector3(), uPant: new T.Vector2() };
for (const k in U) U[k] = { value: U[k] };

const fondo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: GLSL + /* glsl */`varying vec2 v;uniform mat4 uRayo;uniform vec3 uOjo;uniform float uDentro,uSin;uniform vec2 uPant;
  void main(){vec4 q=uRayo*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w-uOjo),c;
    float lava=smoothstep(-.003,.003,uEstudio*2.4-1.2-v.y-.10*sin(v.x*2.4+1.));
    if(lava<1.){c=mundo(uOjo,d);
      if(uDentro>.5){ // quitarse los lentes: el borde del armazón sube y detrás queda el resol
        float b=uSin*2.7-1.35+.16*v.x*v.x,k=v.y-b,px=2./uPant.y;vec3 re=mix(c,vec3(1.),.22)*1.13+.05;
        c=mix(re,por(c),smoothstep(-px,px,k));float g=.11;c=mix(c,vec3(.03,.03,.05)+.22*smoothstep(.03,.0,abs(k+.03)),smoothstep(-g-px,-g+px,k)*smoothstep(px,-px,k)*step(.001,uSin)*step(uSin,.999));}}
    if(lava>0.)c=mix(c,estudio(uOjo,d),lava);
    gl_FragColor=vec4(c,1.);}` }));
fondo.frustumCulled = false; fondo.renderOrder = -10; escena.add(fondo);

const mCristal = new T.ShaderMaterial({ uniforms: U, transparent: true,
  vertexShader: 'varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: GLSL + /* glsl */`varying vec3 w,n;uniform float uVentana;
  void main(){vec3 d=normalize(w-cameraPosition),N=normalize(n);if(dot(N,d)>0.)N=-N;vec3 r=reflect(d,N);
    vec3 c;float a=1.;
    if(uEstudio<.5)c=por(mundo(cameraPosition,d));
    else{float t=clamp(r.y*.5+.5,0.,1.);c=mix(uTinte,mix(uTinte,uOscuro,.72),smoothstep(.35,.95,t));c=mix(c,uClaro,smoothstep(.50,.18,t)*.55);a=.93;}
    float f=pow(1.-max(dot(-d,N),0.),4.);vec3 ref=cielo(vec3(r.x,abs(r.y),r.z));
    float luz=smoothstep(.02,.05,r.x*.8+r.y*.55-.18)*smoothstep(.36,.33,r.x*.8+r.y*.55-.18)+.5*smoothstep(.0,.02,r.x*.8+r.y*.55-.42)*smoothstep(.07,.05,r.x*.8+r.y*.55-.42);
    float k=(1.-uVentana);c=mix(c,por(ref)*1.1,(uEstudio<.5?.16:.22)*k);c=mix(c,ref,f*.75*k);c+=luz*(uEstudio<.5?.10:.30)*k;
    gl_FragColor=vec4(c,mix(a,1.,f));}` });

// materiales
const mArmazon = new T.MeshPhysicalMaterial({ color: '#0B0B10', roughness: .24, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }), uCarey = { value: 0 };
mArmazon.onBeforeCompile = s => { s.uniforms.uCarey = uCarey; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform float uCarey;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float r3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+1.),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\nif(uCarey>.5){float q=r3(vP*vec3(1.1,1.7,1.1)+20.)*.65+r3(vP*4.6+40.)*.35;diffuseColor.rgb=mix(vec3(.62,.17,.012),vec3(.03,.006,.003),smoothstep(.36,.62,q));}`); };
const mMetal = new T.MeshStandardMaterial({ color: '#F1C46B', metalness: 1, roughness: .22 }), mGoma = new T.MeshPhysicalMaterial({ color: '#FFE9D6', roughness: .25, transparent: true, opacity: .62 });
const MATS = { armazon: mArmazon, cristal: mCristal, metal: mMetal, goma: mGoma };
const plano = (c, al = 1) => new T.ShaderMaterial({ uniforms: { c }, side: 2, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,' + al.toFixed(1) + ');}' });
const sOscura = plano({ value: new T.Vector3(.30, .36, .58) }), sTinte = plano(U.uTinte, 0);
const sol = new T.DirectionalLight('#fff4e0', 2.6); sol.position.copy(SOL).multiplyScalar(40); const frente = new T.DirectionalLight('#ffffff', 1.5); frente.position.set(-14, 20, 30); escena.add(sol, frente);
{ // reflejos: cielo, sal y dos ventanas de luz
  const e = new T.Scene(), g = new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.05,.055,.07),vec3(.12,.20,.45),smoothstep(-.1,.8,d.y));c+=vec3(.30,.32,.36)*smoothstep(-.25,-.8,d.y);gl_FragColor=vec4(c,1.);}' })); e.add(g);
  const caja = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  caja(-14, 16, 14, 16, 5, 9); caja(18, 6, 10, 4, 18, 6); caja(0, 22, -6, 26, 6, 7); escena.environment = new T.PMREMGenerator(R).fromScene(e, .015).texture; }

// letras gigantes plantadas en el horizonte
await Promise.all([document.fonts.load('900 100px Archivo'), document.fonts.load('600 16px Archivo')]);
let razon = 3; { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; const F = '900 560px Archivo, sans-serif'; x.font = F; try { x.letterSpacing = '-14px'; } catch {} const m = x.measureText('RESOL'), k = 2000 / m.width, H = m.actualBoundingBoxAscent * k; c.height = Math.ceil(H) + 8;
  x.setTransform(k, 0, 0, k, 24, 0); x.font = F; try { x.letterSpacing = '-14px'; } catch {} x.fillStyle = '#fff'; x.fillText('RESOL', 0, (c.height - 2) / k); const t = new T.CanvasTexture(c); t.anisotropy = 8; U.uTexto.value = t; razon = c.width / c.height; }

// ───────── lentes ─────────
const grupo = new T.Group(), piezas = {}; escena.add(grupo);
const gl = await new GLTFLoader().loadAsync('modelos/lentes.glb');
for (const m of MODELOS) { const g = new T.Group(); g.visible = m.id === elegido.modelo; grupo.add(g); piezas[m.id] = { g, p: [] }; }
for (const o of [...gl.scene.children]) { const [m, parte, lado] = o.name.split('_'); o.material = MATS[o.material.name]; if (parte === 'cristal') o.renderOrder = 5; piezas[m].g.add(o); piezas[m].p.push({ o, parte, s: lado === 'i' ? -1 : lado === 'd' ? 1 : 0 }); }
for (const m in piezas) { const q = piezas[m], caja = n => new T.Box3().setFromObject(q.p.find(p => p.parte === n).o); const f = caja('frente'), t = caja('patilla'), l = new T.Box3().setFromObject(q.p.find(p => p.parte === 'cristal' && p.s > 0 || p.parte === 'cristal').o);
  q.piso = -f.min.y; q.inclina = Math.atan((t.min.y - f.min.y) / (f.min.z - t.min.z)); q.ojo = new T.Vector3(3.5, -.1, 0); }
const EXPL = { frente: [0, 0, .6], cristal: [.9, -.1, 4.6], patilla: [3.4, 0, -2.4], bisf: [1.4, 0, -.9], bisp: [2.3, 0, -1.6], tornillo: [1.9, 3.1, -1.2], remache: [.5, 0, 3], plaqueta: [-.4, -1.9, -1.6] };
const est = { desarme: 0, girY: 0, girX: 0, vuelta: 0, tam: 1 };
function arma() { const e = est.desarme; for (const { o, parte, s } of piezas[elegido.modelo].p) { const v = EXPL[parte]; o.position.set(v[0] * s * e, v[1] * e, v[2] * e); } }

// sombra de color: los lentes vistos desde el sol
const camSol = new T.OrthographicCamera(-15, 15, 15, -15, 1, 90), esS = new T.Scene(), SOL2 = new T.Vector3(.16, .86, -.36).normalize(), SESGO = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function sombras() { const g = piezas[elegido.modelo], L = g.p.map(p => p.o.material); g.p.forEach(p => p.o.material = p.parte === 'cristal' ? sTinte : sOscura);
  camSol.position.copy(grupo.position).addScaledVector(e < eje.sale + .09 ? SOL : SOL2, 45); camSol.up.set(0, 1, 0); camSol.lookAt(grupo.position); camSol.updateMatrixWorld(); U.uSomM.value.multiplyMatrices(SESGO, camSol.projectionMatrix).multiply(camSol.matrixWorldInverse);
  const f = fondo.visible, am = escena.environment; fondo.visible = false; escena.environment = null; R.setRenderTarget(som); R.setClearColor(0xffffff, 1); R.clear(); R.render(escena, camSol); R.setRenderTarget(null); fondo.visible = f; escena.environment = am; g.p.forEach((p, i) => p.o.material = L[i]); }

// ───────── recorrido ─────────
let e = 0, apX = 0, apY = 0, ax = 0, ay = 0, paso = '';
const P0 = new T.Vector3(), M0 = new T.Vector3(), P1 = new T.Vector3(), P2 = new T.Vector3(), mira = new T.Vector3(), a = new T.Vector3();
const eje = { hero: .05, entra: .30, sale: .64, taller: .78 };
function coloca(t) {
  const q = piezas[elegido.modelo], g = grupo; ax += (apX - ax) * .07; ay += (apY - ay) * .07;
  const tan = Math.tan(cam.fov * Math.PI / 360) * 2, asp = ancho / alto;
  if (e < eje.sale + .09) { // en la sal
    g.rotation.set(-q.inclina, -.42 + (quieto ? 0 : ax * .05), 0, 'YXZ'); g.scale.setScalar(1); g.position.set(vertical ? -.7 : 3.2, q.piso + .02, 0); g.updateMatrixWorld();
    const D = vertical ? 17.5 / (tan * asp) : Math.max(25, 27 / (tan * asp));
    P0.set(vertical ? 1 : -1.5, vertical ? 5 : 3.1, D); M0.set(vertical ? 0 : 0, vertical ? 1.2 : 3.6, 0); P0.x += ax * 1.6; P0.y += -ay * .7;
    a.copy(q.ojo).applyMatrix4(g.matrixWorld); P1.set(a.x, a.y, a.z + 5); P2.set(a.x, a.y, a.z - 3);
    const k = suave(eje.hero, .235, e), k2 = lim((e - .20) / (eje.entra - .20)); cam.position.lerpVectors(P0, P1, k); if (k2 > 0) cam.position.lerpVectors(cam.position, P2, k2 * k2);
    mira.copy(M0).lerp(a.setZ(cam.position.z - 30), suave(eje.hero, .22, e));
    const dentro = cam.position.z < P2.z + 3 + .32 + (cam.position.x - P2.x) * .45; U.uDentro.value = dentro ? 1 : 0; g.visible = !dentro;
    const r = suave(.26, eje.sale + .08, e); if (dentro) { const av = Math.max(0, e - .27) / (eje.sale - .19); cam.position.z -= av * av * 900 + av * 260; cam.position.y += r * 34; cam.position.x += Math.sin(av * 3) * 22 * av; mira.set(cam.position.x + Math.cos(av * 3) * 1.2 * av, cam.position.y - r * 1.6, cam.position.z - 30); }
    U.uVentana.value = suave(.10, .22, e); U.uLetras.value = 1 - suave(.24, .31, e); U.uAgua.value = suave(.36, .56, e); U.uEstudio.value = suave(eje.sale, eje.sale + .09, e); U.uSombra.value = dentro ? 0 : 1;
  } else { // en el estudio
    const k = suave(eje.sale + .09, eje.taller + .03, e), mv = quieto ? 0 : Math.sin(t * .9) * .16; U.uEstudio.value = 1; U.uDentro.value = 0; U.uVentana.value = 0; U.uSombra.value = 1; U.uLetras.value = 0; g.visible = true;
    const bajo = alto < 480, an = vertical ? 22 : bajo ? 38 : 29, D = an / (tan * asp), H = 6.5; cam.position.set(0, H + 4.6, Math.max(D, 24)); mira.set(vertical ? 1.2 : bajo ? 4.6 : 1.3, vertical ? (alto < 700 ? .6 : 1.6) : bajo ? 5.6 : 4.4, 0);
    g.position.set(0, H + mv - (1 - k) * 16, 0); g.rotation.set(est.girX + ay * .06 + (1 - k) * .9, est.girY + est.vuelta - .45 + ax * .16 - (1 - k) * 3.4, 0, 'YXZ'); g.scale.setScalar(est.tam * (1 - .22 * est.desarme));
  }
  cam.lookAt(mira); cam.updateMatrixWorld();
}
function cuadroPaso() { const p = e < .13 ? 'inicio' : e < eje.entra + .02 ? 'entra' : e < eje.sale - .01 ? 'mundo' : e < eje.taller ? 'sale' : 'taller'; if (p !== paso) { document.body.dataset.paso = paso = p; if (p !== 'mundo') quita(0); $('#taller').inert = p !== 'taller'; $('#sin').tabIndex = p === 'mundo' ? 0 : -1; } }

// ───────── cuadro a cuadro ─────────
let antes = 0, lento = 0, cuenta = 0; const luz = new T.Vector2();
function cuadro(ms) { const t = ms / 1000, dt = ms - antes; antes = ms;
  if (dt < 200) { lento += dt; if (++cuenta === 45) { if (lento / 45 > 23 && dpr > .75) { dpr = Math.max(.75, dpr * .82); R.setPixelRatio(dpr); U.uPant.value.set(ancho, alto).multiplyScalar(dpr); } cuenta = lento = 0; } }
  if (!arrastra) { vel *= .94; est.girY += vel; } U.uHora.value = quieto ? 4 : t; cuadroPaso(); arma(); coloca(t); grupo.updateMatrixWorld(true);
  if (grupo.visible) sombras(); U.uOjo.value.copy(cam.position); U.uRayo.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); R.render(escena, cam); }
function medir() { const c = $('.fijo'); ancho = c.clientWidth; alto = c.clientHeight; vertical = ancho < alto; dpr = Math.min(devicePixelRatio, 1.5); R.setPixelRatio(dpr); R.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.fov = vertical ? 38 : 34; cam.updateProjectionMatrix();
  const tan = Math.tan(cam.fov * Math.PI / 360) * 2, D = vertical ? 17.5 / (tan * cam.aspect) : Math.max(25, 27 / (tan * cam.aspect)), w = (D + 60) * tan * cam.aspect * .93; U.uCaja.value.set(vertical ? -.4 : 2.1, w, w / razon * (vertical ? 1.5 : 1), -60); U.uAlto.value = tan / alto; U.uPant.value.set(ancho, alto).multiplyScalar(dpr); }

// ───────── controles ─────────
const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger); addEventListener('resize', medir); medir();
const lenis = quieto ? null : new Lenis({ lerp: .1 }); if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const al = s => e = s.progress; ScrollTrigger.create({ trigger: '.pista', start: 'top top', end: 'bottom bottom', onUpdate: al, onRefresh: al });
const ir = p => { const y = p * (document.documentElement.scrollHeight - innerHeight); lenis ? lenis.scrollTo(y, { duration: 1 + 5 * Math.abs(p - e), easing: x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2, lock: false }) : scrollTo(0, y); };
$('#mirar').onclick = () => ir(.46); $('#seguir').onclick = $('#pedidoTop').onclick = () => ir(1); $('.marca').onclick = ev => { ev.preventDefault(); ir(0); };
addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') { apX = ev.clientX / innerWidth * 2 - 1; apY = ev.clientY / innerHeight * 2 - 1; } });

let sinT; function quita(v) { if (sinT === v) return; sinT = v; $('#sin').setAttribute('aria-pressed', !!v); $('#sin').textContent = v ? 'Ponerme los lentes' : 'Quitarme los lentes'; $('#rotulo').textContent = v ? 'Sin lentes' : `Con cristal ${CRISTALES.find(c => c.id === elegido.cristal).nombre}`; document.body.classList.toggle('sin', !!v); gsap.to(U.uSin, { value: v, duration: quieto ? 0 : .8, ease: 'power3.inOut', overwrite: true }); }
$('#sin').onclick = () => quita(sinT ? 0 : 1);

let arrastra = false, vel = 0, px = 0, py = 0;
lienzo.addEventListener('pointerdown', ev => { if (paso !== 'taller') return; arrastra = true; vel = 0; px = ev.clientX; py = ev.clientY; lienzo.setPointerCapture(ev.pointerId); });
lienzo.addEventListener('pointermove', ev => { if (!arrastra) return; vel = (ev.clientX - px) * .009; est.girY += vel; if (ev.pointerType === 'mouse') est.girX = lim(est.girX + (ev.clientY - py) * .006, -.7, .9); px = ev.clientX; py = ev.clientY; });
for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => arrastra = false);

const opcion = (grupoN, x, dentro) => `<label><input type="radio" name="${grupoN}" value="${x.id}" ${elegido[grupoN] === x.id ? 'checked' : ''}><span ${x.color || x.tinte ? `style="--c:${x.color || x.tinte};--o:${x.oscuro || x.color};--l:${x.claro || x.color}" class="${x.id}"` : ''}>${dentro}</span></label>`;
$('#modelos').innerHTML = MODELOS.map(m => opcion('modelo', m, m.nombre)).join('');
const chico = x => `<i class="oculto">${x.nombre}</i>`; $('#cristales').innerHTML = CRISTALES.map(x => opcion('cristal', x, chico(x))).join(''); $('#armazones').innerHTML = ARMAZONES.map(x => opcion('armazon', x, chico(x))).join('');
const de = () => [MODELOS.find(m => m.id === elegido.modelo), CRISTALES.find(m => m.id === elegido.cristal), ARMAZONES.find(m => m.id === elegido.armazon)];
function textos() { const [m, c, z] = de(); $('#nCristal').textContent = c.nombre; $('#nArmazon').textContent = z.nombre; $('#forma').textContent = m.forma; $('#precio').textContent = `${m.bs} Bs`; if (!sinT) $('#rotulo').textContent = `Con cristal ${c.nombre}`; }
function pinta() { const c = de()[1], d = quieto ? 0 : .7; for (const [k, n] of [['uTinte', 'tinte'], ['uOscuro', 'oscuro'], ['uClaro', 'claro'], ['uFondo', 'fondo']]) { const v = v3(c[n]); gsap.to(U[k].value, { x: v.x, y: v.y, z: v.z, duration: d, ease: 'power2.out', overwrite: true }); }
  const s = document.documentElement.style; for (const k of ['fondo', 'tinta', 'boton', 'sobre', 'tinte', 'claro', 'oscuro']) s.setProperty('--' + k, c[k]); }
function armazon() { const z = de()[2]; uCarey.value = z.carey || 0; const c = new T.Color(z.color); gsap.to(mArmazon.color, { r: c.r, g: c.g, b: c.b, duration: quieto ? 0 : .4 }); }
let cambio; function modelo(id) { cambio?.kill(); const pon = () => { for (const k in piezas) piezas[k].g.visible = k === id; elegido.modelo = id; textos(); }; if (quieto) return pon();
  cambio = gsap.timeline().to(est, { vuelta: Math.PI / 2 + .45, tam: .9, duration: .26, ease: 'power2.in' }).call(pon).set(est, { vuelta: -Math.PI / 2 + .45 }).to(est, { vuelta: 0, tam: 1, duration: .7, ease: 'back.out(1.5)' }); est.girY = Math.round(est.girY / (2 * Math.PI)) * 2 * Math.PI; vel = 0; }
$('#taller').addEventListener('change', ev => { const { name, value } = ev.target; if (name === 'modelo') return modelo(value); elegido[name] = value; textos(); name === 'cristal' ? pinta() : armazon(); });
let abierto = false; $('#desarmar').onclick = () => { abierto = !abierto; $('#desarmar').textContent = abierto ? 'Armar' : 'Desarmar'; $('#desarmar').setAttribute('aria-pressed', abierto); gsap.to(est, { desarme: +abierto, duration: quieto ? 0 : 1.1, ease: abierto ? 'expo.out' : 'power3.inOut', overwrite: 'auto' }); };
$('#girar').onclick = () => gsap.to(est, { girY: est.girY + Math.PI * (quieto ? 1 : 2), duration: quieto ? 0 : 2.2, ease: 'power2.inOut' });
$('#taller').onsubmit = ev => { ev.preventDefault(); const [m, c, z] = de(); open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero los lentes ${m.nombre}: armazón ${z.nombre}, cristal ${c.nombre} (${m.bs} Bs).`)}`, '_blank', 'noopener'); };

pinta(); textos(); quita(0); arma(); R.compile(escena, cam); R.setAnimationLoop(cuadro); requestAnimationFrame(() => document.body.classList.add('listo'));
