// Pioggia e neve: particelle avvolte attorno all'occhio, gocce sul parabrezza e tergicristallo
import * as THREE from 'three';
import { NL } from './post.js';
export class Weather {
  constructor(U, low) {
    const n = this.n = low ? 1700 : 4600, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; this.low = low;
    this.u = { ...U, vel: { value: new THREE.Vector3() }, flake: { value: 0 }, amt: { value: 0 }, px: { value: .001 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 seed;uniform vec3 eye,vel,skyH,lp[${NL}],lc[${NL}];uniform float time,flake,amt,night,lamps,px;varying vec2 t;varying vec4 k;
void main(){t=vec2(position.x+.5,position.y);vec3 B=mix(vec3(26.,13.,26.),vec3(22.,11.,22.),flake),v=mix(vec3(1.3,-10.5-seed.w*2.,.7),vec3(.9,-1.25-seed.w*.7,.45),flake);vec3 p=seed.xyz*B+v*time;p+=flake*vec3(sin(time*1.3+seed.w*40.),0.,cos(time*1.1+seed.x*40.))*.32;
p=eye+mod(p-eye,B)-B*.5;vec3 c=(modelMatrix*vec4(p,1.)).xyz;vec3 e=vec3(modelMatrix*vec4(eye,1.));bool in1=abs(c.x)<2.35&&abs(c.z)<1.02&&c.y<1.42;
vec3 rel=(v-vel)*mix(.034,.0052,flake);vec4 a=viewMatrix*vec4(c,1.),b=viewMatrix*vec4((modelMatrix*vec4(p-rel,1.)).xyz,1.);float d=max(-a.z,.05);
vec3 ax=b.xyz-a.xyz;if(flake>.5){float r=.011+.013*seed.w;vec3 dr=length(ax)>1e-4?normalize(ax):vec3(0.,1.,0.);b.xyz+=dr*r;a.xyz-=dr*r;ax=b.xyz-a.xyz;}
vec3 sd=normalize(cross(a.xyz,ax)+vec3(1e-6,0.,0.));float w=mix(.0050+.0040*seed.w,.022+.026*seed.w,flake);w=max(w,px*d);vec3 q=mix(a.xyz,b.xyz,position.y)+sd*position.x*w;
float R=length(c-e),f=smoothstep(.35,1.4,R)*smoothstep(B.x*.5,B.x*.32,R);
vec3 L=mix(skyH*.95+.22,vec3(.035,.042,.06),night);for(int i=0;i<4;i++){vec3 l=lp[i]-p;L+=lc[i]*night*9./(dot(l,l)+5.);}vec3 h=c-vec3(2.,.6,0.);if(h.x>.3){float y=abs(h.z)/h.x,z=h.y/h.x;L+=vec3(1.,.96,.88)*lamps*exp(-y*y*9.)*exp(-z*z*70.)*2.2/(1.+h.x*h.x*.02)*mix(.10,1.,night);}
k=vec4(L,f*amt*mix(.62,.92,flake)*step(seed.y,amt+.01));gl_Position=(in1||d<.12)?vec4(2.,2.,2.,1.):projectionMatrix*vec4(q,1.);}`, fragmentShader: `varying vec2 t;varying vec4 k;uniform float flake;void main(){float a=flake>.5?smoothstep(1.,.25,length((t-.5)*2.)):(1.-pow(abs(t.x*2.-1.),2.))*smoothstep(0.,.25,t.y)*smoothstep(1.,.55,t.y);gl_FragColor=vec4(k.rgb,k.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; this.o.matrixAutoUpdate = false;
    // parabrezza: velo di gocce che il tergicristallo pulisce
    this.gu = { ...U, amt: this.u.amt, flake: this.u.flake, T: { value: 0 }, sp: { value: 0 } }; this.w = 2.3;
    this.gm = new THREE.ShaderMaterial({ uniforms: this.gu, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 t;varying vec3 n;void main(){t=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 t;varying vec3 n;uniform float T,sp,amt,flake,night;uniform vec3 skyH,lc[${NL}];float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
const float A=1.22,W=${this.w.toFixed(2)};
float since(vec2 p){vec2 q=vec2(p.x*.62,(p.y+.16)*.74);float r=length(q),a=atan(q.x,q.y);if(r>.80||r<.10||abs(a)>A)return 9.;float c=acos(clamp(a/A,-1.,1.));return min(mod(W*T-c,6.28318),mod(W*T+c,6.28318))/W;}
void main(){float e=since(t),fill=clamp(e*.50,0.,1.)*amt*.74;vec2 q=vec2(t.x*.62,t.y*.74);vec4 o=vec4(0.);for(int i=0;i<3;i++){float s=i==0?26.:i==1?44.:78.;vec2 g=q*s+float(i)*7.3;g.y-=sp*T*(.4+.5*float(2-i))*step(0.,float(1-i));vec2 c=floor(g),f=fract(g)-.5;float r=h(c+float(i)*3.),life=fract(r*7.+T*(.16+.2*r));f-=(vec2(h(c+5.),h(c+9.))-.5)*.5;f.y*=mix(1.,.62,clamp(sp,0.,1.));float R=(.10+.24*r)*smoothstep(0.,.12,life)*smoothstep(1.,.8,life);if(r>fill*(i==2?1.:.72))continue;float d=length(f)/max(R,.001);if(d<1.){float z=sqrt(1.-d*d);vec3 m=vec3(f/max(R,.001),z);float up=m.y;vec3 day=mix(skyH*1.05,vec3(.05,.055,.06),smoothstep(-.55,.75,up));vec3 ni=vec3(.012,.015,.022)+lc[0]*.55*smoothstep(.80,.97,dot(m,normalize(vec3(.4,-.6,.6))))+lc[1]*.4*smoothstep(.84,.98,dot(m,normalize(vec3(-.5,-.3,.7))));vec3 cl=mix(day,ni,night)+vec3(.9)*smoothstep(.93,.985,dot(m,normalize(vec3(-.35,.55,.75))))*mix(.9,.25,night);if(flake>.5)cl=mix(cl,vec3(.86,.90,.96)*mix(1.,.10,night),.75);o=vec4(cl,(.30+.55*smoothstep(.35,1.,d))*smoothstep(1.,.86,d)+.10);}}
float edge=smoothstep(.16,.0,e)*step(e,8.)*amt*.10;o=o.a>edge?o:vec4(mix(skyH,vec3(.03),night),edge);if(o.a<.01)discard;gl_FragColor=o;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), this.gm); this.glass.renderOrder = 5; this.glass.visible = false; this.arm = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: .5, side: THREE.DoubleSide })); this.arm.visible = false; this.arm.frustumCulled = false;
  }
  // superficie del parabrezza del modello montato
  fit(cab, W) {
    const at = (a, b, off) => { const u = .060 + b * .258, v = 1 - Math.abs(a) * .49, p = cab.at(u, v), n = cab.normal(u, v); return W(p[0] + n[0] * off, p[1] + n[1] * off, (p[2] + n[2] * off) * (a < 0 ? -1 : 1)); }; this.at = at; const P = [], T = [], I = [], X = 44, Y = 22; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const a = -1 + 2 * i / X, b = j / Y; P.push(...at(a, b, .003)); T.push(a, b); if (i < X && j < Y) { const k = j * (X + 1) + i; I.push(k, k + 1, k + X + 1, k + 1, k + X + 2, k + X + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); this.glass.geometry.dispose(); this.glass.geometry = g; const S = this.S = 18, a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((S + 1) * 6), 3)); const ix = []; for (let i = 0; i < S; i++) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } a.setIndex(ix); this.arm.geometry.dispose(); this.arm.geometry = a; this.wipe();
  }
  wipe() { const th = 1.22 * Math.cos(this.w * this.gu.T.value), P = this.arm.geometry.attributes.position, S = this.S, dx = Math.cos(th), dy = -Math.sin(th); let r1 = .80; for (let r = .1; r < .80; r += .02) { const a = Math.sin(th) * r / .62, b = Math.cos(th) * r / .74 - .16; if (Math.abs(a) > .97 || b > .97) { r1 = r; break; } } for (let i = 0; i <= S; i++) { const r = .13 + (r1 - .13) * i / S, w = i < 6 ? .006 + .004 * (6 - i) / 6 : .010; for (const s of [0, 1]) { const o = (s ? 1 : -1) * w, x = Math.sin(th) * r + dx * o, y = Math.cos(th) * r + dy * o; P.setXYZ(i * 2 + s, ...this.at(Math.max(-1, Math.min(1, x / .62)), Math.max(-.12, Math.min(1, y / .74 - .16)), .010)); } } P.needsUpdate = true; this.arm.geometry.computeVertexNormals(); }
  // amt 0-1, flake: neve; car: velocità nel mondo
  update(dt, amt, flake, c, px) { const v = amt > .01; this.o.visible = this.glass.visible = this.arm.visible = v; if (!v) return; this.u.amt.value = amt; this.u.flake.value = flake; this.u.px.value = px; const s = Math.sin(c.psi), k = Math.cos(c.psi); this.u.vel.value.set(c.u * k - c.v * s, c.vy || 0, -c.u * s - c.v * k); this.gu.T.value += dt; this.gu.sp.value = Math.min(1.6, Math.abs(c.u) / 24); this.wipe(); }
}
