// Post-produzione della guida: il mondo va in un'immagine HDR con profondità, poi luce nell'aria, scia di movimento, alone; infine l'auto, nitida, sopra
import * as THREE from 'three';
const VS = 'varying vec2 t;void main(){t=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const NL = 10;
export class Post {
  constructor(r, U, low) {
    this.r = r; this.U = U; this.low = low; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.pm = new THREE.Matrix4(); this.prevVP = new THREE.Matrix4(); this.prevG = new THREE.Matrix4(); this.first = true;
    const mk = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
    this.uD = { depth: { value: null }, col: { value: null }, inv: { value: new THREE.Matrix4() }, toW: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, eyeC: { value: new THREE.Vector3() }, k: { value: 0 }, res: { value: new THREE.Vector2() }, seed: { value: 0 }, bl: { value: null }, b2: { value: null }, b3: { value: null }, vol: { value: null }, dir: { value: new THREE.Vector2() }, cut: { value: 1 }, dens: { value: 1 }, far: { value: 1 } };
    const POS = 'uniform sampler2D depth;uniform mat4 inv,toW,prev;uniform vec3 eyeC;uniform float seed;varying vec2 t;float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))+seed*.6180339));}vec3 pos(vec2 u,float d){vec4 p=inv*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}';
    // luce diffusa dall'aria: integrale esatto per i lampioni, passi con ombre per il sole, passi per i fari
    this.mVol = mk({ ...this.uD, ...U }, `precision highp sampler2DShadow;${POS}
uniform vec3 sunD,sunC,skyH,lp[${NL}],lc[${NL}];uniform float night,lamps,haze,dens,storm;uniform sampler2DShadow smap;uniform mat4 smat;
void main(){float d=texture2D(depth,t).r;vec3 pc=pos(t,min(d,.999999)),rc=pc-eyeC;float D=min(length(rc),420.);rc=normalize(rc);vec3 ro=(toW*vec4(eyeC,1.)).xyz,rd=normalize(mat3(toW)*rc);vec3 o=vec3(0.);float j=hs(gl_FragCoord.xy);
if(night>.01)for(int i=0;i<${NL};i++){vec3 q=ro-lp[i];float b=dot(rd,q),h=sqrt(max(dot(q,q)-b*b,.02));float I=(atan((D+b)/h)-atan(b/h))/h;vec3 m=ro+rd*clamp(-b,0.,D);float dn=.35+.65*smoothstep(1.2,-3.5,m.y-lp[i].y);o+=lc[i]*I*dn*.0150;}
o*=night*(1.+storm*.9);
{float S=min(D,78.)/13.,ph=.055+.60*pow(max(dot(rd,sunD),0.),7.);float a=0.;for(int i=0;i<13;i++){vec3 p=ro+rd*(float(i)+j)*S;vec4 s=smat*vec4(p,1.);vec3 c=s.xyz/s.w;float v=1.;if(all(greaterThan(c,vec3(.01)))&&all(lessThan(c,vec3(.99))))v=texture(smap,vec3(c.xy,c.z-.002));a+=v;}o+=sunC*a*S*ph*.00105*haze*(1.-night)*(1.-storm);}
if(lamps>.02){float S=min(D,46.)/12.;for(int i=0;i<12;i++){vec3 q=eyeC+rc*(float(i)+j)*S-vec3(2.0,.60,0.);float f=max(q.x,.05);vec2 a=vec2((abs(q.z)-.70-.05*f)/f,(q.y+.02*f)/f);float b=exp(-a.x*a.x*30.)*exp(-a.y*a.y*160.)*step(.05,q.x)/(1.+q.x*q.x*.035);o+=vec3(1.,.95,.86)*b*S*.030*(1.+storm)*lamps*mix(.06,1.,night);}}
gl_FragColor=vec4(o*dens,1.);}`);
    this.mPre = mk(this.uD, 'varying vec2 t;uniform sampler2D col;uniform vec2 res;uniform float cut;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;vec3 q=min(texture2D(col,t+o*2./res).rgb,vec3(14.));float l=max(q.r,max(q.g,q.b));c+=q*max(l-cut,0.)/max(l,.001);}gl_FragColor=vec4(c*.25,1.);}');
    this.mBlur = mk(this.uD, 'varying vec2 t;uniform sampler2D col;uniform vec2 dir;void main(){vec3 c=texture2D(col,t).rgb*.2042;vec2 a=dir*1.407,b=dir*3.294;c+=(texture2D(col,t+a).rgb+texture2D(col,t-a).rgb)*.3040;c+=(texture2D(col,t+b).rgb+texture2D(col,t-b).rgb)*.0939;gl_FragColor=vec4(c,1.);}');
    this.mOut = mk(this.uD, `${POS}uniform sampler2D col,vol,bl,b2,b3;uniform float k,far;uniform vec2 res;
void main(){float d=texture2D(depth,t).r;vec3 p=pos(t,min(d,.9999995));vec4 q=prev*vec4(p,1.);vec2 v=(t-(q.xy/q.w*.5+.5))*k;if(q.w<=0.)v=vec2(0.);float l=length(v*vec2(res.x/res.y,1.));v*=min(1.,.085/max(l,1e-5));l=length(v*res);
vec3 c=texture2D(col,t).rgb;if(l>1.2){float j=hs(gl_FragCoord.xy)-.5;c=vec3(0.);float w=0.;for(int i=0;i<17;i++){vec2 u=t-v*((float(i)+j+.5)/17.-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;c+=min(texture2D(col,u).rgb,vec3(9.));w+=1.;}c/=max(w,1.);}
vec2 h=1.6/res;vec3 vo=(texture2D(vol,t+h).rgb+texture2D(vol,t-h).rgb+texture2D(vol,t+vec2(h.x,-h.y)).rgb+texture2D(vol,t+vec2(-h.x,h.y)).rgb)*.25;
c+=vo+texture2D(bl,t).rgb*.20+texture2D(b2,t).rgb*.16+texture2D(b3,t).rgb*.13;vec2 e=t-.5;c*=1.-dot(e,e)*.34;gl_FragColor=vec4(c,1.);gl_FragDepth=d;
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(hs(gl_FragCoord.yx+9.)-.5)/255.;}`, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.free(); this.w = w; this.h = h; const H = THREE.HalfFloatType, dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.A = new THREE.WebGLRenderTarget(w, h, { type: H, samples: this.low ? 2 : 4, depthTexture: dt }); const m = k => new THREE.WebGLRenderTarget(Math.max(1, w / k | 0), Math.max(1, h / k | 0), { type: H, depthBuffer: false }); this.V = m(2); this.B = [4, 8, 16].map(k => [m(k), m(k)]);
  }
  free() { if (!this.A) return; this.A.depthTexture.dispose(); for (const t of [this.A, this.V, ...this.B.flat()]) t.dispose(); this.A = null; this.w = 0; }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(scene, cam, G, dt, blur) {
    const r = this.r, u = this.uD, s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y); const need = r.shadowMap.needsUpdate, ac = r.autoClear; r.shadowMap.needsUpdate = false;
    cam.layers.set(2); r.setRenderTarget(this.A); r.render(scene, cam); // il mondo
    u.depth.value = this.A.depthTexture; u.inv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const VP = u.inv.value.clone(); u.inv.value.invert(); u.toW.value.copy(G).invert(); u.eyeC.value.setFromMatrixPosition(cam.matrixWorld); u.prev.value.multiplyMatrices(this.prevVP, this.prevG).multiply(u.toW.value); u.k.value = this.first || !blur ? 0 : Math.min(.9, .0100 / Math.max(dt, .004)); this.prevVP.copy(VP); this.prevG.copy(G); this.first = false; u.seed.value = (u.seed.value + 1) % 64;
    this.pass(this.mVol, this.V); u.col.value = this.A.texture; u.res.value.set(this.B[0][0].width * 2, this.B[0][0].height * 2); u.cut.value = 1.05; this.pass(this.mPre, this.B[0][0]);
    this.B.forEach(([a, b], i) => { if (i) { u.col.value = this.B[i - 1][0].texture; u.dir.value.set(0, 0); this.pass(this.mBlur, a); } for (const k of [1, 2.2]) { u.col.value = a.texture; u.dir.value.set(k / a.width, 0); this.pass(this.mBlur, b); u.col.value = b.texture; u.dir.value.set(0, k / a.height); this.pass(this.mBlur, a); } });
    u.col.value = this.A.texture; u.vol.value = this.V.texture; u.bl.value = this.B[0][0].texture; u.b2.value = this.B[1][0].texture; u.b3.value = this.B[2][0].texture; u.res.value.set(s.x, s.y); this.pass(this.mOut, null);
    r.shadowMap.needsUpdate = need; r.autoClear = false; cam.layers.set(0); r.render(scene, cam); r.autoClear = ac; // l'auto
  }
}
