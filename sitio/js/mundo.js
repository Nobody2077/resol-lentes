// El Salar, calculado por código. La misma función pinta el fondo y lo que se ve por el cristal,
// por eso al atravesar el lente no hay ningún corte.
export const GLSL = /* glsl */`
precision highp float;
uniform vec3 uTinte,uOscuro,uClaro,uFondo,uSol,uCielo;
uniform float uHora,uAgua,uLetras,uEstudio,uSombra,uAlto;
uniform vec4 uCaja;              // letras: x, ancho, alto, z
uniform sampler2D uTexto,uSomT; uniform mat4 uSomM;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ru(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 cielo(vec3 d){
  float t=max(d.y,0.);vec3 c=mix(vec3(.47,.80,1.),uCielo,1.-exp(-t*5.2));c=mix(c,uCielo*.62,smoothstep(.25,.95,t));
  vec2 q=d.xz/(t+.13);float n=fbm(q*.75+vec2(uHora*.012,0.)),m=smoothstep(.53,.68,n)*smoothstep(.0,.07,t);
  float lu=fbm(q*.75+uSol.xz*.16+vec2(uHora*.012,0.));c=mix(c,mix(vec3(1.),vec3(.70,.81,.97),smoothstep(-.08,.16,lu-n+.04)),m*.96);
  float s=max(dot(d,uSol),0.);c+=vec3(1.,.93,.75)*(pow(s,900.)*3.+pow(s,24.)*.28);
  float az=atan(d.x,-d.z),al=(ru(vec2(az*5.,3.))*.055+ru(vec2(az*17.,9.))*.017+ru(vec2(az*60.,1.))*.004)*smoothstep(.25,.5,ru(vec2(az*2.2,5.)));
  float k=smoothstep(al+.0015,al-.0015,d.y);vec3 ce=mix(vec3(.30,.34,.74),vec3(.52,.62,.95),smoothstep(.05,.0,d.y));
  ce=mix(ce,vec3(1.),smoothstep(.040,.052,d.y+ru(vec2(az*80.,4.))*.008));return mix(c,ce,k);}
vec4 letras(vec3 o,vec3 d){
  if(uLetras<.01||d.z>-.0001)return vec4(0.);float t=(uCaja.w-o.z)/d.z;if(t<0.)return vec4(0.);
  vec2 u=vec2((o.x+d.x*t-uCaja.x)/uCaja.y+.5,(o.y+d.y*t)/uCaja.z);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);
  return vec4(vec3(1.,.84,.0),texture2D(uTexto,u).a*uLetras);}
vec3 arriba(vec3 o,vec3 d){vec3 c=cielo(d);vec4 l=letras(o,d);return mix(c,l.rgb,l.a);}
vec4 sombra(vec3 p){
  vec4 s=uSomM*vec4(p,1.);vec2 u=s.xy/s.w;if(min(u.x,u.y)<.02||max(u.x,u.y)>.98)return vec4(1.);
  vec4 c=vec4(0.);for(int i=0;i<8;i++){float a=float(i)*2.4;c+=texture2D(uSomT,u+vec2(cos(a),sin(a))*.0016*sqrt(float(i)+.3));}return mix(vec4(1.),c/8.,uSombra);}
// costra de sal: bordes de Voronoi con volumen
vec3 sal(vec3 p,float D,vec3 d){
  float e=.13;vec2 x=p.xz*e,n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.);float md=8.;
  x+=.10*vec2(ru(x*3.),ru(x*3.+9.));n=floor(x);f=fract(x);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.12+.76*h2(n+g)-f;float q=dot(r,r);if(q<md){md=q;mr=r;mg=g;}}
  float b=8.;vec2 di=vec2(0.);for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+.12+.76*h2(n+g)-f;vec2 w=r-mr;if(dot(w,w)>.0001){w=normalize(w);float q=dot(.5*(mr+r),w);if(q<b){b=q;di=w;}}}
  float px=D*e*uAlto/max(-d.y,.03),an=.085,lejos=1./(1.+px*px*90.);
  float cr=smoothstep(an+px,0.,b);float lado=dot(di,normalize(uSol.xz));
  vec3 c=mix(vec3(.90,.945,1.),vec3(1.),fbm(x*2.3));c*=1.-.045*smoothstep(.0,.5,b);
  c+=cr*lejos*(lado*-.20-.05);float gr=ru(p.xz*5.)*.6+ru(p.xz*13.)*.4;c+=(gr-.5)*.11/(1.+D*D*.0012);
  return c;}
vec3 mundo(vec3 o,vec3 d){
  if(d.y>=-.0004)return arriba(o,d);
  float D=o.y/-d.y;vec3 p=o+d*D;vec3 c=sal(p,D,d);
  float fr=pow(1.-min(1.,-d.y),5.);vec2 on=vec2(ru(p.xz*.05+uHora*.25),ru(p.zx*.05-uHora*.2))-.5;
  vec3 r=normalize(vec3(d.x+on.x*.01,-d.y+.0005,d.z+on.y*.01));vec3 es=arriba(vec3(p.x,0.,p.z),r);
  float ch=smoothstep(.42,.62,fbm(p.xz*.011+3.))*smoothstep(30.,110.,D);
  float ag=clamp(max(uAgua,ch*.75)*(.35+.65*fr)+fr*.30,0.,1.);c=mix(c,es*vec3(.93,.97,1.),ag);
  c=mix(c,vec3(.80,.91,1.),smoothstep(200.,2600.,D)*.55);c*=sombra(p).rgb;vec4 l=letras(o,d);float tl=(uCaja.w-o.z)/d.z;return tl>0.&&tl<D?mix(c,l.rgb,l.a):c;}
vec3 por(vec3 c){float l=dot(c,vec3(.25,.58,.17));vec3 g=l<.52?mix(uOscuro,uTinte,smoothstep(0.,.52,l)):mix(uTinte,uClaro,(l-.52)/.48);return clamp(mix(g,c*uTinte*1.25,.16),0.,1.);}
vec3 estudio(vec3 o,vec3 d){vec3 c=uFondo;if(d.y<-.001){vec3 p=o+d*(o.y/-d.y);vec4 s=sombra(p);float w=1.-s.a;c=c*(s.rgb-w*uTinte)+w*mix(uTinte,c*uTinte,.12);}return c;}
`;
