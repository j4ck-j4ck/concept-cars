// Qualità da studio: quando l'auto è ferma somma molti fotogrammi con luce e pixel leggermente spostati
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const jitter = i => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5, halton(i + 1, 5) * 2 - 1, halton(i + 1, 7) * 2 - 1];

export class Refiner {
  constructor(r) {
    this.r = r; this.n = 0; const full = r.extensions.has('EXT_color_buffer_float') && !matchMedia('(pointer: coarse)').matches; this.type = full ? THREE.FloatType : THREE.HalfFloatType;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 t;void main(){t=uv;gl_Position=vec4(position.xy,0.,1.);}', o = { vertexShader: vs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false };
    this.mix = new THREE.ShaderMaterial({ ...o, uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, fragmentShader: 'varying vec2 t;uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=k>=1.?texture2D(b,t):mix(texture2D(a,t),texture2D(b,t),k);}' });
    this.out = new THREE.ShaderMaterial({ ...o, uniforms: { a: { value: null } }, fragmentShader: 'varying vec2 t;uniform sampler2D a;void main(){vec4 c=texture2D(a,t);float h=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=c+vec4(vec3(h/255.),0.)*step(.004,c.a);}' });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mix); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
  }
  size() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); if (this.rt && this.w === s.x && this.h === s.y) return; this.free(); this.w = s.x; this.h = s.y; this.shot = new THREE.FramebufferTexture(s.x, s.y); this.rt = [0, 1].map(() => new THREE.WebGLRenderTarget(s.x, s.y, { type: this.type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })); this.n = 0; }
  free() { this.rt?.forEach(t => t.dispose()); this.shot?.dispose(); this.rt = null; }
  add(draw) {
    this.size(); const { r } = this; draw(); r.copyFramebufferToTexture(this.shot); const A = this.rt[this.n % 2], B = this.rt[(this.n + 1) % 2]; this.n++;
    this.mix.uniforms.a.value = A.texture; this.mix.uniforms.b.value = this.shot; this.mix.uniforms.k.value = 1 / this.n; this.quad.material = this.mix; r.setRenderTarget(B); r.render(this.sc, this.cam); r.setRenderTarget(null);
    this.out.uniforms.a.value = B.texture; this.quad.material = this.out; r.render(this.sc, this.cam);
  }
}

// pavimento lucido che sfuma allontanandosi dall'auto
export function glossyFloor(size) {
  const f = new Reflector(new THREE.PlaneGeometry(11, 7), { textureWidth: size * 2, textureHeight: size, multisample: 4, clipBias: .001, shader: {
    name: 'floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, power: { value: .3 }, seed: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 q;varying vec2 p;void main(){q=textureMatrix*vec4(position,1.);p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float power,seed;varying vec4 q;varying vec2 p;
      void main(){vec2 u=q.xy/q.w;vec4 c=vec4(0.);for(int i=0;i<8;i++){float a=float(i)*2.399+seed;c+=texture2D(tDiffuse,u+vec2(cos(a),sin(a)*1.6)*.0024*sqrt(float(i)+.3));}c/=8.;
      vec3 k=c.rgb/max(c.a,.001);float f=power*c.a*(1.-smoothstep(.55,1.,length(p/vec2(5.2,3.2))));gl_FragColor=vec4(k,f);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` } });
  f.material.transparent = true; f.material.depthWrite = false; f.rotation.x = -Math.PI / 2; f.position.y = .0006; f.renderOrder = -2; return f;
}
