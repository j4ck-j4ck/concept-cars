// Traiettoria ideale: un nastro trasparente sull'asfalto. Verde se la velocità va bene, giallo al limite, rosso se in quel punto arriverai troppo forte
import * as THREE from 'three';
import { profile } from './race.js';
export class Guide {
  constructor(world, mu) {
    const T = world.T, { line, v } = profile(T, mu), N = T.N, p = [], a = [], ix = [], W = 1.05; this.mu = mu; this.T = T;
    for (let i = 0; i <= N; i++) { const q = T.P[i % N], d = line[i % N]; for (const s of [-1, 1]) { const e = d + s * W; p.push(q.x - q.tz * e, q.y + .035, q.z + q.tx * e); a.push(i * T.ds, v[i % N], s); } if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    this.u = { car: { value: new THREE.Vector4(0, 0, 0, 7) }, L: { value: T.L }, k: { value: 1 }, night: world.U.night, al: { value: 1 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30,
      vertexShader: 'attribute vec3 a;varying vec3 q;void main(){q=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `precision highp float;varying vec3 q;uniform vec4 car;uniform float L,k,night,al;void main(){float d=mod(q.x-car.x+L*.5,L)-L*.5;if(d<3.||d>150.)discard;
float v=sqrt(max(car.y*car.y-2.*car.w*k*k*d,0.)),r=v/(q.y*k);vec3 g=vec3(.06,.62,.16),y=vec3(.95,.62,.03),e=vec3(.88,.05,.03);vec3 c=mix(mix(g,y,smoothstep(.97,1.03,r)),e,smoothstep(1.06,1.13,r));
float edge=1.-smoothstep(.55,1.,abs(q.z)),far=smoothstep(3.,9.,d)*(1.-smoothstep(80.,150.,d)),ch=.80+.20*smoothstep(.25,.75,abs(fract((q.x+abs(q.z)*1.2)/6.)-.5)*2.);
gl_FragColor=vec4(c*mix(1.,.55,night),edge*far*ch*al*mix(.48,.54,smoothstep(.97,1.1,r)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.matrixAutoUpdate = false; this.m.layers.set(2); world.group.add(this.m);
  }
  update(c, on, dt) { const u = this.u; u.al.value += ((on ? 1 : 0) - u.al.value) * Math.min(1, dt * 5); this.m.visible = u.al.value > .02; u.car.value.set(c.at.s, Math.hypot(c.u, c.v), 0, 7.2 * this.mu / .8); u.k.value = Math.sqrt(c.wx * (1 - .25 * Math.min(1, c.dm))); }
}
