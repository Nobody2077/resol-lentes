# RESOL · Lentes de sol

**[Ver la demo en vivo →](https://nobody2077.github.io/resol-lentes/)**

Tienda de lentes de una marca **inventada**. Miras el Salar a través del cristal, atraviesas el lente con el scroll y armas los tuyos en 3D.

![La página en computadora: portada, desarme y dos combinaciones](docs/capturas/pc.jpg)

![La página en celular](docs/capturas/celular.jpg)

## Qué hace
- El cristal tiñe lo que se ve a través de él y deja sombra de color sobre la sal.
- «Quitarme los lentes» compara la vista con y sin cristal.
- 3 modelos, 5 cristales y 5 armazones: 75 combinaciones.
- Se giran, se desarman pieza por pieza y se piden por WhatsApp.

## Cómo está hecho
HTML, CSS y JavaScript, sin compilar. Three.js, GSAP + ScrollTrigger y Lenis van incluidos. No usa fotos ni videos: el cielo, la sal, los cerros y el agua se calculan en `sitio/js/mundo.js`.

| Archivo | Para qué |
|---|---|
| `blender/lentes.py` | Modela los tres lentes y crea `sitio/modelos/lentes.glb` |
| `sitio/js/mundo.js` | El Salar (shader) |
| `sitio/js/main.js` | Recorrido, taller y pedido. Precios y colores, al principio |
| `herramientas/todo.sh`, `tamanos.sh` | Pruebas con Playwright |

Para verla: `VER.bat`, o `python -m http.server` dentro de `sitio`. Letra Archivo, licencia OFL.
