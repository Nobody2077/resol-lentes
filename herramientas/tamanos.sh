# Celular angosto, tableta, celular acostado y movimiento reducido → pruebas/tamanos.png
cd "$(dirname "$0")/.."; export PLAYWRIGHT=G:/Desarrollo/Proyectos/aula-daemon/node_modules/playwright-core GPU=1
v(){ timeout 80 node herramientas/ver.cjs $1 $2 $3 pruebas $4 | grep -v "cuadros"; }
v chico 360 640 & v tableta 820 1180 & wait; v acostado 844 390 & v calma 1440 900 quieto & wait
cd pruebas; py -c "
from PIL import Image
c=Image.new('RGB',(2000,1300),'white'); y=0
for n,h in (('chico',420),('tableta',420),('acostado',210),('calma',230)):
    x=0
    for k in (0,2,4,8):
        i=Image.open(f'{n}-{k}.png').convert('RGB'); w=round(i.width*h/i.height); c.paste(i.resize((w,h)),(x+(1000 if n=='tableta' else 0),y if n!='tableta' else 0)); x+=w+6
    y+= h+6 if n!='tableta' else 0
c.crop((0,0,2000,890)).save('tamanos.png')"
