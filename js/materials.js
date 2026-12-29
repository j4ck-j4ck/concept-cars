import * as THREE from 'three';

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

// studio fotografico: pannelli luminosi che si riflettono sulla vernice
export function studio(renderer, night) {
  const s = new THREE.Scene(), P = new THREE.PMREMGenerator(renderer), k = night ? .34 : 1;
  const soft = 'varying vec2 t;uniform vec3 c;void main(){vec2 e=smoothstep(vec2(0.),vec2(.10,.16),t)*smoothstep(vec2(0.),vec2(.10,.16),1.-t);float w=1.-.35*length(t-.5);gl_FragColor=vec4(c*w,e.x*e.y);}';
  const add = (g, c, i, x, y, z) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(i * 1.25) } }, vertexShader: 'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: soft })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { k: { value: k } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float k;void main(){float y=p.y;vec3 c=mix(vec3(.62,.65,.70),vec3(.34,.36,.40),smoothstep(0.,.7,y));c=mix(vec3(.10,.105,.12),c,smoothstep(-.02,.10,y));c=mix(vec3(.26,.265,.28),c,smoothstep(-.6,-.02,y));gl_FragColor=vec4(c*k,1.);}' })); s.add(sky);
  const B = (w, h) => new THREE.PlaneGeometry(w, h);
  add(B(15, 5), '#fff', night ? 2.8 : 7.5, 0, 12, 0);
  add(B(16, 1.7), '#fff', night ? 3.2 : 5, 0, 5.5, 12); add(B(16, 1.7), '#fff', night ? 3.2 : 5, 0, 5.5, -12);
  add(B(2.2, 5), '#f4f8ff', night ? 1.8 : 4, 14, 5, 5); add(B(2.2, 5), '#fff4e6', night ? 1.8 : 4, -14, 5, -5);
  add(B(3, .5), '#fff', night ? 1.6 : 3, 13, 2.2, -5); add(B(3, .5), '#fff', night ? 1.6 : 3, -13, 2.2, 5);
  const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 60, rt); cc.update(renderer, s); const t = P.fromCubemap(rt.texture).texture; rt.dispose(); P.dispose(); return t;
}

export function materials() {
  const carbon = canvas(64, 64, (c) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = ((x + y) >> 1) % 2, g = c.createLinearGradient(x * 8, y * 8, a ? x * 8 + 8 : x * 8, a ? y * 8 : y * 8 + 8); g.addColorStop(0, a ? '#1a1b1d' : '#0d0e0f'); g.addColorStop(.5, a ? '#2b2d30' : '#17181a'); g.addColorStop(1, a ? '#1a1b1d' : '#0d0e0f'); c.fillStyle = g; c.fillRect(x * 8, y * 8, 8, 8); } });
  const hex = canvas(64, 56, (c, w, h) => { c.fillStyle = '#050506'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a3c40'; c.lineWidth = 5; for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { const X = i * 48, Y = j * 56 + (i & 1 ? 28 : 0); c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(X + 32 * Math.cos(a), Y + 32 * Math.sin(a)); } c.closePath(); c.stroke(); } });
  const quilt = canvas(128, 128, (c, w) => { const d = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = Math.abs(((x + y) / w * 2) % 1 - .5) * 2, b = Math.abs((((x - y) / w * 2) % 1 + 1) % 1 - .5) * 2, m = Math.min(1 - a, 1 - b), v = Math.min(1, Math.max(0, m * 1.5)) ** .5 * 215 + (m < .06 ? 0 : 25); d.data.set([v, v, v, 255], (y * w + x) * 4); } c.putImageData(d, 0, 0); });
  const grain = canvas(128, 128, (c, w) => { const d = c.createImageData(w, w); let s = 7; for (let i = 0; i < w * w; i++) { s = (s * 16807) % 2147483647; const v = 110 + s % 90; d.data.set([v, v, v, 255], i * 4); } c.putImageData(d, 0, 0); });
  const walnut = canvas(256, 256, (c, w) => { c.fillStyle = '#3a2214'; c.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${i % 3 ? '20,10,5' : '130,82,48'},${.12 + (i * 7 % 10) / 40})`; c.lineWidth = 1 + i % 4; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, i * 3 + Math.sin(x / 40 + i * .13) * 9 + Math.sin(x / 13 + i) * 1.5); c.stroke(); } });
  const weave = canvas(32, 32, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 4 < 2 ? '#aaa' : '#666'; c.fillRect(x * 8, y * 8, 8, 8); } });
  const P = o => new THREE.MeshPhysicalMaterial(o), D = THREE.DoubleSide;
  const gold = { color: '#d0a866', metalness: 1, roughness: .24 };
  return {
    stripe: P({ color: '#0c0d0e', roughness: .34, metalness: .2, clearcoat: 1, clearcoatRoughness: .03, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    lip: P({ color: '#d0a866', metalness: 1, roughness: .2 }), line: new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: .75, visible: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    paint: P({ color: '#123b31', metalness: .55, roughness: .36, clearcoat: 1, clearcoatRoughness: .025}),
    gold: P(gold), goldDS: P({ ...gold, roughness: .3, side: D }), rim: P({ ...gold, clearcoat: .5, clearcoatRoughness: .1, side: D }), rimIn: P({ color: '#5a4522', metalness: 1, roughness: .42, side: D }), nut: P({ color: '#1b1c1e', metalness: .8, roughness: .3, clearcoat: 1, side: D, flatShading: true }), disc: P({ color: '#a3a6aa', metalness: 1, roughness: .28, side: D }),
    gloss: P({ color: '#08090a', roughness: .16, clearcoat: 1, clearcoatRoughness: .03, side: D }),
    black: P({ color: '#0a0a0b', roughness: .8, side: D }), blackDS: P({ color: '#08080a', roughness: .5, side: D }), wall: P({ color: '#08080a', roughness: .6, side: D, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), liner: P({ color: '#060607', roughness: .95, side: D, envMapIntensity: .3 }),
    void: new THREE.MeshBasicMaterial({ color: '#020202' }), carpet: P({ color: '#15130f', roughness: 1, side: THREE.BackSide }),
    carbon: P({ map: tex(carbon, 14, 14), roughness: .38, clearcoat: 1, clearcoatRoughness: .06, side: D }), mesh: P({ map: tex(hex, 34, 38), roughness: .5, metalness: .4, side: D }),
    glass: P({ color: '#0c1114', roughness: .02, transparent: true, opacity: .42, clearcoat: 1, side: THREE.FrontSide, depthWrite: false }), glassIn: P({ color: '#10181c', roughness: .05, transparent: true, opacity: .05, depthWrite: false }),
    clear: P({ color: '#dfe8ee', roughness: .02, transparent: true, opacity: .16, clearcoat: 1, depthWrite: false }), mirror: P({ color: '#c9d2d8', metalness: 1, roughness: .03 }),
    drl: new THREE.MeshStandardMaterial({ color: '#cfd8de', emissive: '#eaf4ff', emissiveIntensity: .5, side: D }), lens: P({ color: '#9fb0bb', metalness: .7, roughness: .08, emissive: '#f2f7ff', emissiveIntensity: 0, side: D }),
    tail: new THREE.MeshStandardMaterial({ color: '#6d0508', emissive: '#ff1a12', emissiveIntensity: .35, roughness: .3, side: D }),
    tailDim: P({ color: '#3a0306', emissive: '#ff1408', emissiveIntensity: .08, roughness: .12, metalness: .4, clearcoat: 1, side: D }),
    satin: P({ color: '#9a9da2', metalness: 1, roughness: .36, side: D }), key: P({ color: '#141517', roughness: .42, clearcoat: .6 }), redKey: P({ color: '#a51612', roughness: .3, clearcoat: 1 }), thread: P({ color: '#d9b36a', roughness: .8 }),
    glove: P({ color: '#ffffff', vertexColors: true, roughness: .60, bumpMap: tex(grain, 55, 55, false), bumpScale: .45, side: D }), shoe: P({ color: '#17181a', roughness: .7, bumpMap: tex(grain, 30, 30, false), bumpScale: .5, side: D }), suit: P({ color: '#ffffff', vertexColors: true, roughness: .92, bumpMap: tex(weave, 90, 90, false), bumpScale: .9, side: D }), strap: P({ color: '#8a5a34', roughness: .6, side: D }),
    rubber: P({ color: '#101011', roughness: .82, side: D }), steel: P({ color: '#8d9196', metalness: 1, roughness: .32, side: D }), dark: P({ color: '#2a2c30', metalness: .9, roughness: .4, side: D }), caliper: P({ color: '#b01c1c', roughness: .3, clearcoat: 1 }),
    leather: P({ color: '#7c4a2b', roughness: .62, bumpMap: tex(grain, 22, 22, false), bumpScale: .35, side: D }), leatherDark: P({ color: '#17130f', roughness: .66, bumpMap: tex(grain, 22, 22, false), bumpScale: .35, side: D }),
    quilt: P({ color: '#7c4a2b', roughness: .58, bumpMap: tex(quilt, 11, 11, false), bumpScale: 5, side: D }), wood: P({ map: tex(walnut, 2, 3), roughness: .35, clearcoat: 1, clearcoatRoughness: .05, side: D }),
    headliner: P({ color: '#0f1013', roughness: 1, side: D }), ambient: new THREE.MeshBasicMaterial({ color: '#ffb35c', side: D, toneMapped: false }), rug: P({ color: '#1c1814', roughness: 1, bumpMap: tex(grain, 14, 14, false), bumpScale: 2 }),
  };
}
