// The scores: a heavy rolling counter, re-shot and re-lit for each result.
import { THREE, clamp, lerp, ss, outExpo, inExpo, key, drift, canvas, tex, cam, aim, NOISE } from './core.js';
export const STATS = [
  { t0: 27, t1: 31, from: '55', to: '65', roll: 29.35, land: 30.15, label: 'General intelligence', src: 'AA Intelligence Index v5.1', bg: [.50, .115, .042], drum: [.80, .62, .45], ink: [.035, .018, .012] },
  { t0: 31, t1: 34, from: '27.0', to: '63.0', roll: 32.55, land: 33.3, label: 'Business workflows', src: 'AutomationBench 1.5', pct: true, bg: [.80, .69, .55], drum: [.045, .036, .032], ink: [.92, .80, .66] },
  { t0: 34, t1: 37.5, from: '65.3', to: '91.4', roll: 35.9, land: 36.7, label: 'Visual reasoning', src: 'BenchCAD 2.1, with tools', pct: true, bg: [.012, .034, .044], drum: [.74, .19, .06], ink: [1, .87, .72] }];
export function drumScene() {
  const scene = new THREE.Scene(), camera = cam(30);
  const CW = 512, CH = 5120, [c, x] = canvas(CW, CH); x.fillStyle = '#000'; x.fillRect(0, 0, CW, CH); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 560px Serif4'; x.fontVariantNumeric = 'lining-nums';
  for (let i = 0; i < 10; i++) { const m = x.measureText('' + i); x.fillText('' + i, 256, CH - (i + .5) * 512 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  const map = tex(c, { wrapT: THREE.RepeatWrapping, anisotropy: 1 });
  const RAD = 3.1, WID = 2.0, U = { map: { value: map }, bg: { value: new THREE.Vector3() }, drum: { value: new THREE.Vector3() }, ink: { value: new THREE.Vector3() }, lx: { value: 0 }, hit: { value: 0 } };
  const ENV = `uniform vec3 bg,drum,ink;uniform float lx,hit;
   float strip(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}
   vec3 env(vec3 r){float k=strip(r,vec3(-.55+lx,.75,.5),.80,.93)*1.0+smoothstep(.10,.03,abs(r.y-.62))*smoothstep(.9,.2,abs(r.x))*step(0.,r.z)*1.6;float s=smoothstep(.16,.05,abs(r.x-.86))*.9;return vec3(1.,.95,.88)*(k*1.5+s)+bg*(.55+.45*r.y);}`;
  const cyl = new THREE.CylinderGeometry(RAD, RAD, WID, 160, 1, true).rotateZ(Math.PI / 2), drums = [];
  const mk = () => new THREE.ShaderMaterial({ uniforms: { ...U, rot: { value: 0 }, dot: { value: 0 }, blur: { value: 0 } }, vertexShader: `varying vec3 w,o,n;void main(){o=position;n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float rot;varying vec3 w,o,n;${ENV}${NOISE}
    void main(){float a=atan(o.y,o.z)/6.2831853;float v=a+rot+.05;vec2 uv=vec2(o.x/${WID.toFixed(1)}+.5,v);vec2 uvg=uv;
      float vv=fract(v+1.);vec2 dx=vec2(dFdx(uv.x),0.),dy=vec2(0.,length(vec2(dFdx(o.y),dFdy(o.y)))*.06);
      float m=textureGrad(map,vec2(uv.x,vv),dx,vec2(0.,max(dy.y,.0004))).r;
      float e=.004,ey=.0004;float gx=textureGrad(map,vec2(uv.x+e,vv),dx,vec2(0.,.0005)).r-textureGrad(map,vec2(uv.x-e,vv),dx,vec2(0.,.0005)).r,gy=textureGrad(map,vec2(uv.x,vv+ey),dx,vec2(0.,.0005)).r-textureGrad(map,vec2(uv.x,vv-ey),dx,vec2(0.,.0005)).r;
      vec3 N=normalize(n);vec3 T=normalize(vec3(0.,N.z,-N.y));N=normalize(N+vec3(1.,0.,0.)*gx*.35+T*gy*.35);
      vec3 V=normalize(cameraPosition-w);float f=.045+.955*pow(1.-max(dot(N,V),0.),5.);vec3 L=normalize(vec3(-.5+lx,.8,.75));
      float edge=smoothstep(.5,.485,abs(uv.x-.5));float gr=h21(floor(vec2(uv.x*40.,vv*3000.)))*.03;
      vec3 al=mix(drum,ink,m)+gr*.4;float d=max(dot(N,L),0.);float ao=smoothstep(-.25,.75,n.z);
      vec3 c=al*(d*1.05+.20)*mix(.25,1.,ao)+env(reflect(-V,N))*(f+.03)*mix(1.,.6,m)*ao;c*=edge;c+=al*vec3(1.,.5,.25)*hit*.6;gl_FragColor=vec4(c,1.);}` });
  const rimM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 w,n;void main(){n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: `varying vec3 w,n;${ENV}void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float f=pow(1.-max(dot(N,V),0.),4.);vec3 c=env(reflect(-V,N))*(.32+.6*f)*vec3(1.,.90,.80);gl_FragColor=vec4(c,1.);}` });
  const rimG = new THREE.CylinderGeometry(RAD + .1, RAD + .1, .15, 160, 1).rotateZ(Math.PI / 2);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(), m = new THREE.Mesh(cyl, mk()); g.add(m); for (const s of [-1, 1]) { const r = new THREE.Mesh(rimG, rimM); r.position.x = s * (WID / 2 + .06); g.add(r); } g.userData.m = m; scene.add(g); drums.push(g); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 60, 60).rotateZ(Math.PI / 2), rimM); scene.add(axle);
  const point = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform vec3 ink,drum;void main(){gl_FragColor=vec4(mix(ink,vec3(.9,.22,.06),step(.7,drum.r)*0.+step(drum.r,.2)),1.);}` })); scene.add(point);
  const back = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 w;${ENV}void main(){vec3 d=normalize(w);gl_FragColor=vec4(bg*(.55+.75*exp(-dot(d.xy-vec2(.05,.06),d.xy-vec2(.05,.06))*5.)),1.);}` })); scene.add(back);
  return { scene, camera, update(t) {
    const k = t < 31 ? 0 : t < 34 ? 1 : 2, S = STATS[k], F = S.from.replace('.', ''), T = S.to.replace('.', ''), n = F.length, gap = WID + .42, dec = S.from.includes('.');
    U.bg.value.set(...S.bg); U.drum.value.set(...S.drum); U.ink.value.set(...S.ink);
    const pos = i => (i - (n - 1) / 2) * gap + (dec ? (i === n - 1 ? .28 : -.28) : 0);
    drums.forEach((g, i) => { g.visible = i < n; if (i >= n) return; g.position.x = pos(i); const a = +F[i], b = +T[i], e0 = S.roll + i * .06, e1 = S.land + i * .07;
      const turns = 1 + i; let q = clamp((t - e0) / (e1 - e0)); q = q < .25 ? q * q * 1.2 : lerp(.075, 1, 1 - Math.pow(1 - (q - .25) / .75, 2.2)); const ov = t > e1 ? Math.sin((t - e1) * 34) * Math.exp(-(t - e1) * 11) * .22 : 0; const wind = -.18 * ss(e0 - .3, e0, t) * (t < e0 ? 1 : Math.max(0, 1 - (t - e0) * 14));
      const dig = lerp(a, b + turns * 10, q) + ov + wind; g.userData.m.material.uniforms.rot.value = dig / 10; });
    point.visible = dec; if (dec) point.position.set((pos(n - 2) + pos(n - 1)) / 2, -.72, RAD + .02);
    const L = S.land + .1, a = t - L, u = t - S.t0, D = S.t1 - S.t0; U.hit.value = a > 0 ? Math.exp(-a * 7) : 0; U.lx.value = Math.sin(t * .8) * .35 + (a > 0 ? .25 : 0);
    let p, l, r = 0, f = 30; const roll = t > S.roll - .02;
    if (k === 0) { if (t < 29.3) { p = [lerp(-8.5, -5.8, u / 2.3), lerp(-1.9, -1.3, u / 2.3), lerp(11.5, 12.6, u / 2.3)]; l = [.0, -.55, 1.6]; r = -.05; f = 32; } else { const e = clamp((t - 29.3) / 1.7); p = [lerp(1.6, .5, e), .5, lerp(17, 15.6, e)]; l = [0, -.72, 0]; f = 32; } }
    else if (k === 1) { if (t < 32.5) { p = [lerp(6.6, 5.2, u / 1.5), lerp(5.6, 4.4, u / 1.5), 12.8]; l = [-.1, -.35, 1.4]; r = .06; f = 38; } else { const e = clamp((t - 32.5) / 1.5); p = [lerp(-1.3, 0, e), .3, lerp(18.6, 17.2, e)]; l = [0, -.72, 0]; f = 32; } }
    else { if (t < 35.8) { p = [lerp(-9.5, -6.5, u / 1.8), .6, lerp(9.4, 12.4, u / 1.8)]; l = [lerp(-1.4, -.3, u / 1.8), -.6, 1.8]; r = .04; f = 36; } else { const e = clamp((t - 35.8) / 1.7); p = [0, lerp(-.9, .2, e), lerp(18.4, 16.4, e * e)]; l = [0, -.72, 0]; f = 32; } }
    const e0 = outExpo(u / .5); p[2] += (1 - e0) * (k % 2 ? -5 : 6); r += (1 - e0) * .12 * (k % 2 ? 1 : -1);
    if (a > 0) { p[2] -= .9 * Math.exp(-a * 6); r += Math.sin(a * 60) * .012 * Math.exp(-a * 7); }
    const [dx, dy] = drift(t, .07); aim(camera, [p[0] + dx, p[1] + dy, p[2]], l, r); camera.fov = f; camera.updateProjectionMatrix(); this.focus = Math.hypot(...p) - RAD; this.ap = roll ? .06 : .13; } };
}
