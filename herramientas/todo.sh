# Prueba en PC y celular y arma hojas en pruebas/. WEB=direccion prueba la publicada.
cd "$(dirname "$0")/.."; export PLAYWRIGHT=G:/Desarrollo/Proyectos/aula-daemon/node_modules/playwright-core GPU=1
timeout 100 node herramientas/ver.cjs pc 1440 900 pruebas ${1:-uso} & timeout 100 node herramientas/ver.cjs cel 390 844 pruebas ${1:-uso} & wait
cd pruebas; py -c "
from PIL import Image
for n,w,h,k in (('pc',640,400,4),('cel',250,541,8)):
    c=Image.new('RGB',(k*(w+6),(16//k)*(h+6)))
    for i in range(16): c.paste(Image.open(f'{n}-{i}.png').convert('RGB').resize((w,h)),(i%k*(w+6),i//k*(h+6)))
    c.save(n+'.png')"
