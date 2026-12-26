// A city whose buildings are made of code. Ivory haze, ink text, one clay scan.
import { THREE, RNG, clamp, lerp, ss, outExpo, inExpo, key, drift, canvas, tex, cam, aim, NOISE } from './core.js';
const SRC = `export async function solve(task) {
  const plan = await think(task, { depth: 'high' });
  for (const step of plan.steps) {
    const draft = await write(step);
    const report = await check(draft);
    if (!report.passed) {
      await revise(draft, report.errors);
      continue;
    }
    commit(draft);
  }
  return verify(plan);
}

class Lattice {
  constructor(a, b, c) {
    this.cell = [a, b, c];
    this.atoms = new Map();
  }
  relax(steps = 512) {
    for (let i = 0; i < steps; i++) {
      const f = this.forces();
      if (norm(f) < 1e-6) break;
      this.integrate(f, 0.01);
    }
    return this.energy();
  }
}

const cable = (x) => {
  const u = x / SPAN;
  return SAG * 4 * u * (u - 1) + TOP;
};

test('deck holds under load', () => {
  const bridge = build({ span: 1280 });
  expect(bridge.stress()).toBeLessThan(LIMIT);
  expect(bridge.sway(WIND)).toBeCloseTo(0, 2);
});

function render(scene, camera) {
  const rays = camera.rays();
  return rays.map((r) => {
    const hit = scene.trace(r);
    return hit ? shade(hit) : sky(r);
  });
}`.split('\n');
export const CITY = { towerX: 6.2, gateZ: -240 };
export function cityScene() {
  const scene = new THREE.Scene(), camera = cam(38), R = RNG(9);
  const CW = 1024, CH = 2048, [c, x] = canvas(CW, CH); x.fillStyle = '#000'; x.fillRect(0, 0, CW, CH); x.font = '600 31px Mono'; x.textBaseline = 'top';
  // R = ink, G = accent token
  const LH = 40, rows = Math.floor(CH / LH);
  for (let i = 0; i < rows; i++) { const ln = SRC[i % SRC.length]; let px = 34; for (const tk of ln.split(/(\s+|[(){}\[\];,.=<>]+)/)) { if (!tk) continue; const kw = /^(export|async|function|const|await|for|of|if|return|class|constructor|new|this|let|test|expect|continue|break)$/.test(tk); x.fillStyle = kw ? '#ff0' : '#f00'; x.fillText(tk, px, i * LH + 4); px += x.measureText(tk).width; } }
  const map = tex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), M = [];
  for (let z = 14; z > -176; z -= 0) { const d = 9 + R() * 9; for (const s of [-1, 1]) { const w = 8 + R() * 6, h = 14 + Math.pow(R(), 1.6) * 52, off = 6.4 + R() * 2.2; M.push([s * (off + w / 2), z - d / 2, w, h, d - .9 - R(), R()]);
      const w2 = 10 + R() * 10; M.push([s * (off + w + 5 + w2 / 2), z - d / 2 + R() * 4, w2, 26 + R() * 70, d, R()]); } z -= d; }
  // the two slabs that become the bridge towers
  for (const s of [-1, 1]) M.push([s * CITY.towerX, CITY.gateZ - 30, 3.4, 66, 5, .5]);
  const g = new THREE.InstancedBufferGeometry(); g.index = box.index; for (const k in box.attributes) g.setAttribute(k, box.attributes[k]);
  const A = new Float32Array(M.length * 3), B = new Float32Array(M.length * 3); M.forEach((m, i) => { A.set([m[0], m[1], m[5]], i * 3); B.set([m[2], m[3], m[4]], i * 3); });
  g.setAttribute('ip', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('is', new THREE.InstancedBufferAttribute(B, 3)); g.instanceCount = M.length;
  const U = { map: { value: map }, t: { value: 0 }, cz: { value: 0 }, scan: { value: 50 }, fog: { value: new THREE.Color(1.30, 1.10, .84) }, sun: { value: new THREE.Vector3(.62, .55, -.62).normalize() } };
  const FOG = `vec3 fogc(vec3 w,vec3 c){vec3 d=w-cameraPosition;float l=length(d);d/=l;float f=1.-exp(-pow(l*.0078,2.1));float s=pow(max(dot(d,sun),0.),5.);vec3 fc=fog+vec3(.55,.36,.16)*s;return mix(c,fc,f);}`;
  const mat = new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec3 ip,is;uniform float t,cz;varying vec3 w,n,l;varying vec4 id;void main(){
      float dist=cz-ip.y; float rise=smoothstep(150.+ip.z*60.,70.+ip.z*50.,dist); rise=ip.y<-250.?1.:1.-pow(1.-rise,3.); vec3 s=is;
      vec3 p=position*s; p.x+=ip.x;p.z+=ip.y;p.y-=(1.-rise)*s.y; w=p;n=normal;l=position*is;id=vec4(ip.z,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float t,cz,scan;uniform vec3 fog,sun;varying vec3 w,n,l;varying vec4 id;${NOISE}${FOG}
    void main(){vec3 N=normalize(n);vec2 q=abs(N.x)>.5?vec2(l.z*-sign(N.x),l.y):vec2(l.x*sign(N.z),l.y);
      float sc=11.5; vec2 uv=q/vec2(sc,sc*2.)+vec2(floor(id.x*7.)*.5,id.x*3.7);
      float row=floor(uv.y*51.2)/51.2; float top=id.z-2.; 
      float type=step(0.,(t-9.)*60.-(top-q.y)*1.-id.x*20.+(1.-fract(uv.x))*4.+60.);
      vec4 m=texture2D(map,uv); float ink=m.r*type*step(abs(N.y),.5);
      float lam=max(dot(N,sun),0.); vec3 base=vec3(1.12,.93,.72); vec3 c=base*(.26+1.35*lam+.22*max(N.y,0.)+.16*max(-N.x*.0+N.z,0.));
      c*=.45+.55*smoothstep(0.,16.,w.y); c*=.92+.12*vn(q*.6);
      vec2 ed=min(q+vec2(abs(N.x)>.5?id.w*.5:id.y*.5,0.),vec2(abs(N.x)>.5?id.w*.5:id.y*.5,1e3)-q); c*=mix(.75,1.,smoothstep(0.,.12,ed.x));
      float pass=smoothstep(-1.,1.,w.z-scan); vec3 inkc=mix(vec3(.05,.035,.03),vec3(.62,.13,.04),m.g); inkc=mix(inkc,vec3(.80,.17,.045),pass*.0);
      c=mix(c,inkc,min(1.,ink*1.5)); float beam=exp(-pow((w.z-scan)*.55,2.)); c+=vec3(1.5,.42,.12)*beam*(.9+ink*3.); c=mix(c,vec3(1.5,.30,.05),min(1.,ink*1.4)*pass*exp(-(w.z-scan)*.012));
      gl_FragColor=vec4(fogc(w,c),1.);}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 900).rotateX(-Math.PI / 2).translate(0, 0, -250), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t,scan;uniform vec3 fog,sun;varying vec3 w;${NOISE}${FOG}void main(){vec3 c=vec3(.40,.32,.25)*(.55+.2*vn(w.xz*.5));float s=smoothstep(3.6,2.,abs(w.x));c+=s*vec3(.16,.11,.07);c*=mix(.6,1.,smoothstep(9.,3.,abs(w.x)));float b=exp(-pow((w.z-scan)*.5,2.));c+=vec3(1.4,.36,.1)*b;gl_FragColor=vec4(fogc(w,c),1.);}` }));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, fragmentShader: `uniform vec3 fog,sun;varying vec3 w;void main(){vec3 d=normalize(w);float s=pow(max(dot(d,sun),0.),5.);vec3 c=mix(fog,vec3(1.0,.95,.86),smoothstep(0.,.8,d.y)*.7)+vec3(.55,.36,.16)*s;gl_FragColor=vec4(c,1.);}` }));
  // loose glyph-paper drifting in the canyon
  scene.add(sky, road, mesh);
  return { scene, camera, update(t) {
    const u = t - 9; // speed-ramped flight
    const z = key([[0, 12], [.7, -10], [1.6, -28], [2.6, -48], [3.7, -92], [4.9, -152], [5.6, -170], [6.4, -174]], u);
    const x_ = key([[0, 0], [1.2, -1.7], [2.6, 1.8], [3.8, -.6], [4.8, 0], [6, 0]], u), y = key([[0, 3], [1.2, 5], [2.4, 2.2], [3.7, 9], [4.9, 24], [5.6, 27], [6.4, 27]], u);
    const lx = key([[0, 0], [1.2, 1], [2.6, -1.2], [3.8, 0], [6, 0]], u), ly = key([[0, 7], [1.2, 9], [2.4, 6], [3.7, 11], [4.9, 26], [5.6, 29], [6.4, 29]], u);
    const roll = key([[0, .12], [1.2, -.13], [2.6, .14], [3.9, -.05], [4.8, 0], [6, 0]], u);
    const [dx, dy] = drift(t * 1.4, .12); aim(camera, [x_ + dx, y + dy, z], [lx, ly, z - 40], roll);
    camera.fov = key([[0, 62], [1, 46], [3, 44], [4.8, 38], [6, 36]], u); camera.updateProjectionMatrix();
    U.t.value = t; U.cz.value = z; U.scan.value = t < 11.4 ? 60 : lerp(z + 4, z - 150, Math.pow((t - 11.4) / 1.7, 1.5)); if (t > 13.4) U.scan.value = -900;
    this.focus = 34; this.ap = .025; } };
}
