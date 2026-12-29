// Materiali PBR generati sulla scheda grafica: per ognuno una texture ripetibile con normale (rg), ruvidità (b), variazione di colore (a)
import * as THREE from 'three';
import { canvas, tex } from './materials.js';
const LIB = `precision highp float;varying vec2 t;uniform float px;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,P),b=mod(i+1.,P);return mix(mix(H(a),H(vec2(b.x,a.y)),f.x),mix(H(vec2(a.x,b.y)),H(b),f.x),f.y);}
float N(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,P),b=mod(i+1.,P);return mix(mix(H(a),H(vec2(b.x,a.y)),f.x),mix(H(vec2(a.x,b.y)),H(b),f.x),f.y);}
float F(vec2 p,float P){return N(p,P)*.5+N(p*2.+3.,P*2.)*.26+N(p*4.+7.,P*4.)*.14+N(p*8.+1.,P*8.)*.10;}
vec3 W(vec2 p,float P){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),c=mod(i+o,P);vec2 r=o+vec2(H(c),H(c+31.7))*.86+.07-f;float d=dot(r,r);if(d<a){b=a;a=d;id=H(c+7.3);}else b=min(b,d);}return vec3(sqrt(a),sqrt(b),id);}`;
// ogni funzione restituisce vec4(altezza, ruvidità, colore, 0)
const SRC = {
  asph: ['.0105', `vec3 a=W(u*56.,56.),b=W(u*110.+3.,110.);float g=smoothstep(.62,.12,a.x)*(.45+.55*a.z),f=smoothstep(.6,.1,b.x)*.35;float s=F(u*4.,4.);h=vec4(max(g,f)*.9+s*.25,.80-.16*g*a.z+.10*(s-.5),.74+.42*g*a.z+.16*f+.30*(s-.5),0.);`],
  rock: ['.055', `float r=0.,A=.5;vec2 p=u*3.;float P=3.;for(int i=0;i<6;i++){r+=A*(1.-abs(2.*N(p+float(i)*3.,P)-1.));p*=2.;P*=2.;A*=.52;}vec3 c=W(u*5.,5.);float k=smoothstep(.0,.10,c.y-c.x);r=r*.8+.35*c.z*.6-.35*(1.-k);h=vec4(r,.86-.10*r,.55+.62*r-.18*(1.-k),0.);`],
  ground: ['.020', `float a=F(u*9.,9.),b=N(u*vec2(90.,64.),vec2(90.,64.)),c=W(u*26.,26.).x;float g=a*.7+(1.-c)*.5+b*.25;h=vec4(g,.93-.05*a,.58+.55*g*.8,0.);`],
  stone: ['.030', `float R=4.,C=3.;vec2 q=u*vec2(C,R);float row=floor(q.y);q.x+=mod(row,2.)*.5+H(vec2(row,3.))*.22;float ci=mod(floor(q.x),C);vec2 f=fract(q)-.5;vec2 e=abs(f)*vec2(1./C,1./R);vec2 m=vec2(.5/C,.5/R)-e;float n=F(u*18.,18.),d=min(m.x,m.y)+(n-.5)*.012;float b=smoothstep(.006,.030,d);float id=H(vec2(ci,mod(row,R))+5.);float y=b*(.72+.28*id)+n*.22*b+N(u*70.,70.)*.05;h=vec4(y,.84-.10*b*id,mix(.46,.72+.46*id,b)*(.80+.40*n),0.);`],
  plaster: ['.010', `float a=F(u*5.,5.),b=F(u*30.,30.),s=smoothstep(.55,.75,N(u*vec2(7.,2.),vec2(7.,2.))*.6+N(u*vec2(21.,5.),vec2(21.,5.))*.4);h=vec4(b*.7+a*.5,.88-.05*b,.90+.22*(a-.5)+.10*(b-.5)-.10*s,0.);`],
  tile: ['.060', `vec2 q=u*vec2(6.,4.);float r=floor(q.y);float x=fract(q.x)-.5;float c=sqrt(max(0.,1.-x*x*4.4));float y=fract(q.y);float id=H(vec2(mod(floor(q.x),6.),mod(r,4.)));h=vec4(c*.75+y*.42+F(u*24.,24.)*.10,.82,.66+.52*id*(.6+.4*c)-.42*smoothstep(.16,.0,y)-.3*smoothstep(.34,.5,abs(x)),0.);`],
  metal: ['.006', `float s=N(u*vec2(4.,240.),vec2(4.,240.))*.6+N(u*vec2(8.,110.),vec2(8.,110.))*.4,d=F(u*6.,6.),r=smoothstep(.60,.80,F(u*11.+5.,11.));h=vec4(s*.5+r*.9,.30+.18*s+.36*r+.16*d,1.02-.16*d-.30*r,0.);`],
  bark: ['.050', `float a=1.-abs(2.*N(u*vec2(14.,3.),vec2(14.,3.))-1.),b=F(u*16.,16.);h=vec4(a*.8+b*.3,.92,.52+.55*a+.25*(b-.5),0.);`],
};
export function bakePBR(renderer, size) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q); const out = {};
  for (const k in SRC) { const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 });
    q.material = new THREE.ShaderMaterial({ uniforms: { px: { value: 1 / size } }, vertexShader: 'varying vec2 t;void main(){t=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `${LIB}vec4 S(vec2 u){vec4 h;${SRC[k][1]}return h;}void main(){vec4 a=S(t);float k=${SRC[k][0]}/px;float x=S(t+vec2(px,0.)).x-a.x,y=S(t+vec2(0.,px)).x-a.x;vec2 n=vec2(-x,-y)*k*2.2;n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,clamp(a.y,.04,1.),clamp(a.z*.5,0.,1.));}`, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    renderer.setRenderTarget(rt); renderer.render(sc, cam); q.material.dispose(); out[k] = rt.texture; } renderer.setRenderTarget(null);
  // fogliame: a sinistra rametti di foglie larghe, a destra aghi
  out.leaf = tex(canvas(1024, 512, c => { let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 190; i++) { const a = R() * 6.28, r = 205 * Math.sqrt(R()), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, l = 26 + R() * 22, v = 120 + R() * 125; c.save(); c.translate(x, y); c.rotate(a + (R() - .5) * 2); c.fillStyle = `rgb(${v * .94},${v},${v * .72})`; c.beginPath(); c.moveTo(-l / 2, 0); c.quadraticCurveTo(0, -l * .42, l / 2, 0); c.quadraticCurveTo(0, l * .42, -l / 2, 0); c.fill(); c.strokeStyle = `rgba(255,255,220,.35)`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-l / 2, 0); c.lineTo(l / 2, 0); c.stroke(); c.restore(); }
    c.lineCap = 'round'; for (let b = 0; b < 9; b++) { const y0 = 60 + b * 48, x1 = 990 - Math.abs(b - 4) * 34; for (let i = 0; i < 90; i++) { const x = 540 + (x1 - 540) * i / 90, k = 1 - i / 100, v = 105 + R() * 130, yy = 256 + (y0 - 256) * (.25 + .75 * i / 90); for (const q of [-1, 1]) { c.strokeStyle = `rgb(${v * .82},${v},${v * .80})`; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 15, yy + q * (16 + R() * 14) * (.55 + k * .5)); c.stroke(); } } } }));
  out.leaf.wrapS = out.leaf.wrapT = THREE.ClampToEdgeWrapping; return out;
}
// funzioni GLSL che i materiali usano per leggere le texture
export const PBR = `uniform sampler2D tAsph,tRock,tGround,tStone,tPlaster,tTile,tMetal,tBark,tLeaf;
vec4 T4(vec4 a){return vec4(a.xy*2.-1.,a.z,a.w*2.);}
// piana sul terreno: p in metri
vec4 flat2(sampler2D s,vec2 p,float m){return T4(texture2D(s,p/m));}
vec3 bumpY(vec3 n,vec2 g,float k){return normalize(n+vec3(-g.x,0.,-g.y)*-k);}
// triplanare per rocce e pareti senza coordinate
#ifdef LITE
vec4 tri(sampler2D s,vec3 p,vec3 n,float m,float k,out vec3 o){vec3 w=abs(n);bool y=w.y>.6,x=w.x>w.z;vec4 a=T4(texture2D(s,(y?p.xz:x?p.zy:p.xy)/m));o=normalize(n+k*(y?vec3(a.x,0.,a.y):x?vec3(0.,a.y,a.x):vec3(a.x,a.y,0.)));return a;}
#else
vec4 tri(sampler2D s,vec3 p,vec3 n,float m,float k,out vec3 o){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 a=T4(texture2D(s,p.zy/m)),b=T4(texture2D(s,p.xz/m)),c=T4(texture2D(s,p.xy/m));o=normalize(n+k*(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z));return a*w.x+b*w.y+c*w.z;}
#endif
// con coordinate uv in metri: tangenti dalle derivate
vec4 onUv(sampler2D s,vec2 u,float m,float k,inout vec3 n){vec4 a=T4(texture2D(s,u/m));vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(u),uy=dFdy(u);vec3 T=dx*uy.y-dy*ux.y,B=dy*ux.x-dx*uy.x;float l=max(dot(T,T),dot(B,B));if(l>0.){float q=inversesqrt(l)*sign(ux.x*uy.y-uy.x*ux.y);n=normalize(n+k*(T*q*a.x+B*q*a.y));}return a;}`;
