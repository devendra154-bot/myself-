// Out of the beacon's light into a crystal: a perovskite cell repeated, flown through at atomic scale.
import { THREE, RNG, clamp, lerp, ss, outExpo, inExpo, key, drift, cam, aim, NOISE } from './core.js';
export function atomScene() {
  const scene = new THREE.Scene(), camera = cam(40), S = 6, NX = 6, NY = 4, NZ = 13, at = [], bd = [];
  for (let i = -NX; i <= NX; i++) for (let j = -NY; j <= NY; j++) for (let k = -NZ; k <= 2; k++) {
    const o = [i * S + S / 2, j * S + S / 2, k * S]; at.push([...o, 1.02, 0]);                      // B-site
    at.push([o[0] + S / 2, o[1], o[2], .5, 1], [o[0], o[1] + S / 2, o[2], .5, 1], [o[0], o[1], o[2] + S / 2, .5, 1]);   // anions
    if ((i + j + k) % 2 === 0) at.push([o[0] + S / 2, o[1] + S / 2, o[2] + S / 2, .8, 2]);           // A-site
    bd.push([o, 0], [o, 1], [o, 2]);
  }
  const inst = (geo, attrs, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(attrs[k][0]), attrs[k][1])); g.instanceCount = n; return g; };
  const U = { t: { value: 0 }, fogc: { value: new THREE.Color(.010, .030, .045) }, key: { value: 0 }, vib: { value: 0 } };
  const SH = `uniform float t,key;uniform vec3 fogc;
    vec3 env(vec3 r){float a=smoothstep(.55,.95,dot(r,normalize(vec3(-.5,.7,.35))));float b=smoothstep(.80,.98,dot(r,normalize(vec3(.9,.05,.2))));float z=pow(max(-r.z,0.),6.);return vec3(.75,.95,1.1)*a*1.9+vec3(1.,.36,.12)*b*2.2+vec3(1.,.42,.15)*z*1.0+mix(vec3(.004,.014,.022),vec3(.03,.09,.13),r.y*.5+.5);}
    vec3 fg(vec3 w,vec3 c){float l=length(w-cameraPosition);vec3 d=(w-cameraPosition)/l;vec3 f=fogc+vec3(1.1,.34,.10)*pow(max(-d.z,0.),40.)*.9;return mix(f,c,exp(-pow(l*.021,1.6)));}`;
  const am = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 ip;attribute float ty;uniform float t,vib;varying vec3 w,n;varying float k;void main(){vec3 o=ip.xyz+vec3(sin(t*7.+ip.y*9.+ip.z),cos(t*6.+ip.x*7.),sin(t*8.+ip.x*5.+ip.y))*.05*(1.+vib*3.);w=position*ip.w+o;n=normal;k=ty;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w,n;varying float k;${SH}void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float f=pow(1.-max(dot(N,V),0.),4.);vec3 al=k<.5?vec3(.86,.25,.08):k<1.5?vec3(.80,.86,.86):vec3(.02,.16,.23);
      vec3 L=normalize(vec3(-.5,.7,.5));float d=max(dot(N,L)*.6+.4,0.);d*=d;vec3 c=al*(d*.95+.05)+env(reflect(-V,N))*(.10+.9*f);if(k<.5)c+=vec3(1.,.24,.05)*(.10+.25*key)*pow(max(dot(N,V),0.),2.);gl_FragColor=vec4(fg(w,c),1.);}` });
  // near the flight path: fine spheres; further out: coarse ones
  const atoms = new THREE.Group(), near = a => Math.hypot(a[0] - 1.5, a[1] - 1.5) < 8.5;
  for (const [list, det] of [[at.filter(near), 5], [at.filter(a => !near(a)), 2]]) { const m = new THREE.Mesh(inst(new THREE.IcosahedronGeometry(1, det), { ip: [list.flatMap(a => a.slice(0, 4)), 4], ty: [list.map(a => a[4]), 1] }, list.length), am); m.frustumCulled = false; atoms.add(m); }
  const bm = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec3 ip;attribute float ax;varying vec3 w,n;void main(){vec3 p=position,q=normal;if(ax<.5){p=p.yxz;q=q.yxz;}else if(ax>1.5){p=p.xzy;q=q.xzy;}w=p+ip;n=q;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w,n;${SH}void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);if(dot(N,V)<0.)N=-N;float f=pow(1.-max(dot(N,V),0.),3.);vec3 c=vec3(.16,.22,.25)*(.15+.6*max(dot(N,normalize(vec3(-.5,.7,.5))),0.))+env(reflect(-V,N))*(.15+.6*f);gl_FragColor=vec4(fg(w,c),1.);}`, side: THREE.DoubleSide });
  const bonds = new THREE.Mesh(inst(new THREE.CylinderGeometry(.13, .13, S, 10, 1, true), { ip: [bd.flatMap(b => b[0]), 3], ax: [bd.map(b => b[1]), 1] }, bd.length), bm); bonds.frustumCulled = false;
  // electrons orbiting the hero atom
  const HERO = [S / 2, S / 2, -9 * S], EN = 2600, R = RNG(3), er = []; for (let i = 0; i < EN; i++) er.push(R(), R(), R(), R());
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EN * 3), 3)); eg.setAttribute('r', new THREE.Float32BufferAttribute(er, 4));
  const el = new THREE.Points(eg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 r;uniform float t;varying float b;void main(){float s=floor(r.x*4.);float a=t*(5.+s*1.3)+r.y*6.283;float R=1.75+s*.34+(r.w-.5)*.05;vec3 p=vec3(cos(a),sin(a),0.)*R;float i=s*1.05+.5,j=s*.8;p=vec3(p.x,p.y*cos(i),p.y*sin(i));p=vec3(p.x*cos(j)-p.y*sin(j),p.x*sin(j)+p.y*cos(j),p.z);p+=vec3(${HERO.map(v => v.toFixed(1)).join(',')});float tr=fract(r.y*3.);b=.25+pow(tr,6.)*3.;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(36./-m.z,1.5,14.);}`, fragmentShader: `varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.55,.26)*b*smoothstep(1.,.2,r),1.);}` })); el.frustumCulled = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 20, 14), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, fragmentShader: `uniform vec3 fogc;varying vec3 w;void main(){vec3 d=normalize(w);gl_FragColor=vec4(fogc+vec3(1.1,.34,.10)*pow(max(-d.z,0.),40.)*.9,1.);}` }));
  scene.add(sky, bonds, atoms, el);
  return { scene, camera, update(t) { const u = t - 22.8; U.t.value = t; U.key.value = ss(25.8, 27, t); U.vib.value = ss(26, 27, t);
    const z = key([[0, 34], [.5, 4], [1.2, -12], [2.4, -30], [3.3, -40]], u); let p = [key([[0, 0], [.9, .2], [2.2, -1.3], [3.4, .3]], u), key([[0, 0], [1.2, 1.1], [2.4, .8], [3.4, 1.4]], u), z];
    let l = [key([[0, 0], [1, .2], [2.4, 1.6], [3.4, 2.6]], u), key([[0, 0], [1.4, .4], [2.4, 1.8], [3.4, 2.8]], u), z - 16]; const q = inExpo((t - 25.95) / 1.05);
    p = p.map((v, i) => lerp(v, HERO[i] + [0, 0, 1.05][i], q)); const lq = ss(24.6, 26.2, t); l = l.map((v, i) => lerp(v, HERO[i], lq));
    aim(camera, p, l, key([[0, .7], [1, .18], [2.4, -.1], [4.2, .16]], u)); camera.fov = key([[0, 80], [.9, 48], [2.4, 38], [4.2, 44]], u); camera.updateProjectionMatrix();
    this.focus = Math.max(1.2, Math.hypot(...p.map((v, i) => v - HERO[i])) * lq + 13 * (1 - lq)); this.ap = .16; } };
}
