import * as THREE from 'three';
import { gltf, patch } from './gfx.js';
// Uçak tanımları. Kendi P-51 modelini takmak için assets/P51_LOD0.glb ve P51_LOD1.glb dosyalarını
// değiştirmen yeterli. Burun +Z (Blender'da -Y); kemik adları: propeller, aileron_L/R, elevator, rudder, flap_L/R.
export const SPEC = {
  f4u: { name: 'F4U-1D Corsair', sub: 'Güçlü motor, altı ağır makineli; uçak gemisinin avcısı', hi: 'assets/F4U_LOD0.glb', lo: 'assets/F4U_LOD1.glb', eye: [0, .985, -2.30], wr: .41, tw: [-6.02, -.42, .135], m: 5400, S: 29.2, P: 1190e3, cd: .0198, k: .064, as: .285, roll: 1.95, vr: 150, hp: 150, vne: 225, rpm: 2700, blades: 3, pr: 2.0, pz: 2.62,
    guns: [{ n: '12,7 mm', x: [2.8, 3.02, 3.24], y: -.93, z: .32, sym: 1, rate: 13, v: 880, d: 8.5, ammo: 2350, c: [1, .62, .25], w: 1 }] },
  p51: { name: 'P-51D Mustang', sub: 'Hızlı ve dayanıklı; dalışta üstün, dar dönüşte zayıf', hi: 'assets/P51_LOD0.glb', lo: 'assets/P51_LOD1.glb', eye: [0, .86, -1.42], wr: .35, tw: [-5.32, -.58, .16], m: 4200, S: 21.9, P: 985e3, cd: .0185, k: .070, as: .265, roll: 1.75, vr: 165, hp: 135, vne: 235, rpm: 3000, blades: 4, pr: 1.7, pz: 2.62,
    guns: [{ n: '12,7 mm', x: [2.2, 2.42, 2.64], y: -.30, z: .35, sym: 1, rate: 13, v: 880, d: 8.5, ammo: 1880, c: [1, .62, .25], w: 1 }] },
  zero: { name: 'A6M2 Zero', sub: 'Çok çevik; dar dönüşte rakipsiz, hafif ve kırılgan', hi: 'assets/A6M2_Zero_grey_LOD0.glb', lo: 'assets/A6M2_Zero_green_LOD1.glb', eye: [0, .80, -.95], wr: .30, tw: [-5.24, -.36, .095], m: 2410, S: 22.4, P: 575e3, cd: .0212, k: .060, as: .32, roll: 2.0, vr: 105, hp: 90, vne: 185, rpm: 2400, blades: 3, pr: 1.45, pz: 2.58,
    guns: [{ n: '20 mm', x: [2.32], y: -.27, z: 1.0, sym: 1, rate: 8.7, v: 640, d: 26, ammo: 240, c: [1, .85, .45], w: 1.7, b: 2 }, { n: '7,7 mm', x: [.135], y: .53, z: 1.9, sym: 1, rate: 15, v: 760, d: 3.6, ammo: 1200, c: [1, .7, .35], w: .8, b: 1 }] },
};
const cache = {}, Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion();
let discM;
export async function load(id, hi, onp) {
  const s = SPEC[id], url = hi ? s.hi : s.lo; if (cache[url]) return cache[url]; const g = await gltf(url, onp), root = g.scene, seen = new Set();
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = !/glass/i.test(o.name); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); patch(m); for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t]) m[t].anisotropy = 8; if (m.transparent || /GLASS/.test(m.name)) { m.transparent = true; m.depthWrite = false; m.envMapIntensity = 1.6; o.castShadow = false; } else { m.side = THREE.DoubleSide; m.envMapIntensity = 1.0; } } });
  root.userData.clip = g.animations.find(a => /Gear_Retract/.test(a.name));
  root.updateMatrixWorld(true); const w = root.getObjectByName('gear_wheel_L'); if (w && !s.sit) { const p = w.getWorldPosition(new THREE.Vector3()), f = a => { const Y = (y, z) => y * Math.cos(a) + z * Math.sin(a); return (Y(p.y, p.z) - s.wr) - (Y(s.tw[1], s.tw[0]) - s.tw[2]); }; let lo = 0, hi = .45; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } s.sit = { a: lo, y: p.y, z: p.z, r: s.wr }; }
  return cache[url] = root;
}
export function make(id, hi) { // çizilebilir kopya
  const s = SPEC[id], g = new THREE.Group(), src = cache[hi ? s.hi : s.lo], m = src.clone(true); g.add(m); g.updateMatrixWorld(true); const b = {};
  m.traverse(o => { if (/^(propeller|aileron_[LR]|elevator|rudder|flap_[LR]|stick|throttle)$/.test(o.name)) { o.getWorldQuaternion(q); v.set(0, 1, 0).applyQuaternion(q); const te = v.clone().cross(new THREE.Vector3(0, 0, -1)); b[o.name] = { o, q0: o.quaternion.clone(), s: o.name === 'rudder' ? (te.x < 0 ? 1 : -1) : o.name === 'propeller' ? (v.z > 0 ? 1 : -1) : (te.y < 0 ? 1 : -1) }; } if (/blade/i.test(o.name) && o.isMesh) (b.bl ??= []).push(o); });
  if (!discM) discM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, n: { value: 3 } }, vertexShader: `varying vec2 u; varying float vb; attribute float nb; void main(){ u=position.xy; vb=nb; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 u; varying float vb; uniform float t; void main(){ float r=length(u),a=atan(u.y,u.x); float k=.5+.5*cos(a*vb+t*7.); float al=smoothstep(1.,.97,r)*smoothstep(.15,.3,r)*(.035+.12*pow(k,5.)); vec3 c=mix(vec3(.10),vec3(.75,.55,.15),smoothstep(.88,.90,r)*smoothstep(.99,.96,r)*.45); gl_FragColor=vec4(c,al); }` });
  const dg = new THREE.CircleGeometry(1, 48); dg.setAttribute('nb', new THREE.BufferAttribute(new Float32Array(dg.attributes.position.count).fill(s.blades), 1)); const d = new THREE.Mesh(dg, discM); d.scale.setScalar(s.pr); d.position.z = s.pz; d.renderOrder = 5; g.add(d); g.userData = { b, d, a: 0, gt: -1 }; if (src.userData.clip) { const mx = new THREE.AnimationMixer(m), a = mx.clipAction(src.userData.clip); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); g.userData.mx = mx; g.userData.du = src.userData.clip.duration; } return g;
}
// tekerlekler yerdeyken gövde merkezinin zemine yüksekliği (a: burun yukarı açısı)
export const sitY = (s, a) => s.sit ? -(s.sit.y * Math.cos(a) + s.sit.z * Math.sin(a) - s.sit.r) : 1.8;
export function pose(g, c, dt, thr, dead, gear = 1) {
  const ud = g.userData; if (ud.mx && Math.abs(ud.gt - gear) > .0005) { ud.gt = gear; ud.mx.setTime(Math.min(.9999, gear) * ud.du); }
  const { b, d } = g.userData, set = (n, a) => { const k = b[n]; if (k) k.o.quaternion.copy(k.q0).multiply(q.setFromAxisAngle(Y, a * k.s)); };
  set('aileron_L', .35 * c.r); set('aileron_R', -.35 * c.r); set('elevator', -.42 * c.p); set('rudder', .45 * c.y); set('flap_L', c.f * .6); set('flap_R', c.f * .6); const w = dead ? .6 : c.off ? 0 : 7 + thr * 26; g.userData.a += w * dt * (dead ? 1 : 1); set('propeller', g.userData.a); const blur = !dead && dt > 0 && !c.off; d.visible = blur; if (b.bl) for (const o of b.bl) o.visible = !blur; discM.uniforms.t.value += dt * .13;
}
