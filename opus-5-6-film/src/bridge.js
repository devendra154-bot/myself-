// The slabs become towers: ink drafting -> solid bridge -> dawn to night in one shot -> into the beacon.
import { THREE, RNG, clamp, lerp, ss, outExpo, inExpo, inOut, key, drift, cam, aim, NOISE, ASPECT, W, VH } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const SPAN = 230, HT = 66, DECK = 17, TX = 6.2, SAG = 44;
const Bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export function bridgeScene() {
  const scene = new THREE.Scene(), camera = cam(36), R = RNG(4);
  const solid = [], line = [];
  const L = (a, b) => line.push(...a, ...b);
  const cy = z => { const u = (z + SPAN) / SPAN; if (z <= 0 && z >= -SPAN) return HT - 1 - SAG * 4 * u * (1 - u); const k = z > 0 ? z : -SPAN - z; return Math.max(DECK + 1, HT - 1 - k * .5 + k * k * .0009); };
  for (const tz of [0, -SPAN]) {
    for (const s of [-1, 1]) { const parts = [[4.2, 0, 14], [3.6, 14, 34], [3.0, 34, 52], [2.4, 52, HT]]; for (const [w, a, b] of parts) { solid.push(Bx(w, b - a, w * 1.35, s * TX, (a + b) / 2, tz), Bx(w * .5, b - a, w * 1.35 + .7, s * TX, (a + b) / 2, tz)); }
      solid.push(Bx(1.4, 2, 2, s * TX, HT + 1, tz)); }
    for (const [y, h] of [[13, 3], [30, 3.4], [44, 3], [56, 2.8], [64, 3]]) solid.push(Bx(TX * 2, h, 2, 0, y, tz), Bx(TX * 2, h * .4, 2.6, 0, y, tz));
    solid.push(Bx(20, 5, 14, 0, 0, tz));
  }
  solid.push(Bx(11.4, .7, SPAN + 700, 0, DECK, -SPAN / 2)); for (const s of [-1, 1]) solid.push(Bx(.5, 2.2, SPAN + 700, s * 5.6, DECK - .4, -SPAN / 2), Bx(.12, .12, SPAN + 700, s * 5.6, DECK + 1.7, -SPAN / 2));
  for (let z = 160; z > -SPAN - 160; z -= 6) { solid.push(Bx(11, .5, .5, 0, DECK - 1.6, z)); }
  for (const s of [-1, 1]) {
    const cp = []; for (let z = 110; z >= -SPAN - 110; z -= 4) cp.push(new THREE.Vector3(s * TX, cy(z), z)); solid.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 160, .42, 7).toNonIndexed());
    for (let z = 104; z > -SPAN - 104; z -= 5) { if (cy(z) > DECK + 2) solid.push(Bx(.13, cy(z) - DECK, .13, s * TX, (cy(z) + DECK) / 2, z)); }
  }
  const geo = mergeGeometries(solid.map(g => { const n = g.index ? g.toNonIndexed() : g; return n; }));
  { const e = new THREE.EdgesGeometry(geo, 30); line.push(...e.attributes.position.array); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
  const U = { t: { value: 0 }, draw: { value: 0 }, build: { value: 0 }, night: { value: 0 }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, amb: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, zen: { value: new THREE.Color() }, paper: { value: 1 }, fogk: { value: 1 }, refl: { value: null }, res: { value: new THREE.Vector2(W, VH) }, clipY: { value: -1 }, tm: { value: new THREE.Matrix4() } };
  const SKY = `${NOISE}
  vec3 skyc(vec3 d){float h=max(d.y,0.);float sd=max(dot(d,sun),0.);vec3 c=mix(hor,zen,pow(h,.45));c+=sunC*(pow(sd,900.)*14.+pow(sd,60.)*.35+pow(sd,7.)*.22);
    vec2 q=d.xz/(d.y+.12)*1.1+vec2(t*.10,t*.03);float cl=smoothstep(.46,.82,fbm(q))*smoothstep(.0,.16,d.y);c=mix(c,hor*.75+sunC*.35*(.35+pow(sd,4.)),cl*.62*(1.-night*.6));
    if(night>.02){vec2 g=vec2(atan(d.x,-d.z)*150.,d.y*150.);vec2 ip=floor(g);float r=h21(ip);vec2 o=vec2(h21(ip+3.),h21(ip+7.))*.6+.2;float s=smoothstep(.16,.0,length(fract(g)-o))*step(.968,r);c+=vec3(.9,.95,1.1)*s*night*(1.-cl)*1.1*smoothstep(.02,.25,d.y)*(r-.955)*16.;}
    return c;}
  vec3 fg(vec3 w,vec3 c){vec3 d=w-cameraPosition;float l=length(d);d/=l;float f=1.-exp(-l*.0021*fogk);f=max(f,(1.-exp(-l*.006*fogk))*exp(-max(w.y,0.)*.07));vec3 s=hor+sunC*pow(max(dot(d,sun),0.),6.)*.4;return mix(c,s,clamp(f,0.,1.));}`;
  const UN = `uniform float t,draw,build,night,paper,fogk,clipY;uniform vec3 sun,sunC,amb,hor,zen;uniform vec2 res;uniform sampler2D refl;`;
  const V = `varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  const PAPER = `vec3(.93,.83,.69)`;
  const bridge = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: `${UN}varying vec3 w,n;${SKY}
    void main(){ if(w.y<clipY)discard; float dd=length(vec3(w.x,w.y*.9,w.z*.55)); float fr=build*230.-dd+ (vn(w.xy*.6+w.zz*.4)-.5)*9.; if(fr<0.)discard;
      vec3 N=normalize(n);vec3 al=vec3(.60,.135,.055);if(w.y>16.8&&abs(w.x)<5.4&&N.y>.5&&w.y<18.)al=vec3(.10);if(w.y<3.)al=vec3(.35,.31,.27);
      float dif=max(dot(N,sun),0.);vec3 V=normalize(cameraPosition-w),Hh=normalize(V+sun);
      vec3 c=al*(amb*(.65+.35*N.y)+sunC*dif*1.5)+sunC*pow(max(dot(N,Hh),0.),40.)*.12; c+=al*hor*.25*max(-N.y,0.);
      float lamp=0.; if(night>.0){float lz=mod(w.z+7.5,15.)-7.5;float y=w.y-18.;lamp=exp(-lz*lz*.05-y*y*.10)*step(abs(w.x),7.5);c+=al*vec3(3.4,1.7,.7)*lamp*night*1.3+(w.y<18.&&N.y>.5?vec3(.35,.17,.07)*lamp*night:vec3(0.)); 
        float up=exp(-(w.y-18.)*.045)*step(18.,w.y)*step(abs(mod(w.z+115.,230.)-115.+0.),6.);c+=al*vec3(2.8,1.35,.6)*up*night*.75;}
      c=fg(w,c); c+=vec3(2.4,.7,.2)*exp(-fr*.45)*(1.-smoothstep(.85,1.,build)); gl_FragColor=vec4(c,1.);}`, side: THREE.DoubleSide }));
  const lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: V.replace('n=normal;', 'n=vec3(0.);'), fragmentShader: `${UN}varying vec3 w,n;${NOISE}void main(){float dd=length(vec3(w.x,w.y-20.,w.z*.55));float fr=draw*175.-dd;if(fr<0.||w.y<clipY)discard;float l=length(w-cameraPosition);
      float gone=1.-smoothstep(-2.,14.,build*230.-length(vec3(w.x,w.y*.9,w.z*.55)));vec3 c=mix(vec3(.05,.028,.02),vec3(1.1,.24,.06),exp(-fr*.12));gl_FragColor=vec4(c,min(1.,1.15*exp(-l*.0030))*gone);}` }));
  // lamps + beacon
  const lp = []; for (let z = 150; z > -SPAN - 150; z -= 15) for (const s of [-1, 1]) lp.push(s * 5.2, DECK + 5, z); const nLamp = lp.length / 3; const BEACON = [TX, HT + 3, 0]; lp.push(...BEACON, -TX, HT + 3, 0, TX, HT + 3, -SPAN, -TX, HT + 3, -SPAN);
  // the far skyline
  const cityB = [], cl = []; for (let i = 0; i < 240; i++) { const a = R(), x = (a - .5) * 1100 + (R() - .5) * 60, z = -640 - R() * 160, cen = Math.exp(-Math.pow((x - 170) / 150, 2)) + .55 * Math.exp(-Math.pow((x + 240) / 120, 2)), h = 12 + R() * 26 + cen * (30 + R() * 90), w = 12 + R() * 16; cityB.push(Bx(w, h, w, x, h / 2, z).toNonIndexed()); }
  const cg = mergeGeometries(cityB);
  const city = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: `${UN}varying vec3 w,n;${SKY}void main(){if(w.y<clipY)discard;vec3 N=normalize(n);vec3 c=vec3(.33,.30,.29)*(amb+sunC*max(dot(N,sun),0.));vec2 q=vec2(abs(N.x)>.5?w.z:w.x,w.y)/vec2(2.6,3.2);vec2 i=floor(q),f=fract(q);float on=step(.70,h21(i+floor(w.z*.01)));float wn=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.75)*step(abs(N.y),.5);c=fg(w,c);c+=mix(vec3(1.,.55,.22),vec3(1.,.7,.42),h21(i+9.))*wn*on*night*.8*(.4+h21(i+2.));gl_FragColor=vec4(c,1.);}` }));
  // hills
  const hill = (cx, cz, rx, rz, h, sd) => { const g = new THREE.PlaneGeometry(2, 2, 90, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); const nn = Math.sin(x * 7 + sd) * .12 + Math.sin(z * 9 + sd * 2) * .1 + Math.sin((x + z) * 15 + sd) * .05 + Math.sin(x * 31 + z * 23) * .02; p.setXYZ(i, cx + x * rx, Math.max(-3, (Math.exp(-r * r * 2.6) * (1 + nn) - .09) * h), cz + z * rz); } g.computeVertexNormals(); return g; };
  const hills = new THREE.Mesh(mergeGeometries([hill(-300, -330, 300, 260, 110, 1), hill(330, -260, 260, 260, 80, 3), hill(-560, -700, 380, 240, 170, 5), hill(620, -760, 420, 240, 150, 8)]), new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: `${UN}varying vec3 w,n;${SKY}void main(){if(w.y<max(clipY,-1.))discard;vec3 N=normalize(n);float k=fbm(w.xz*.05);vec3 al=mix(vec3(.10,.10,.055),vec3(.24,.17,.09),k);vec3 c=al*(amb+sunC*max(dot(N,sun),0.)*1.3);gl_FragColor=vec4(fg(w,c),1.);}` }));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, fragmentShader: `${UN}varying vec3 w;${SKY}void main(){vec3 d=normalize(w);gl_FragColor=vec4(skyc(d),1.);}` }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: `${UN}varying vec3 w,n;${SKY}
    void main(){vec3 d=cameraPosition-w;float l=length(d);vec3 V=d/l;float a=1./(1.+l*.006);vec2 p=w.xz;float e=.12;
      #define HW(q) (vn((q)*.22+t*.9)*.9+vn((q)*vec2(.7,.5)-t*1.2)*.35+vn((q)*1.9+t*1.5)*.12)
      float h0=HW(p);vec3 N=normalize(vec3((h0-HW(p+vec2(e,0.)))*a,e*2.4,(h0-HW(p+vec2(0.,e)))*a));
      vec2 uv=gl_FragCoord.xy/res;vec3 r=texture2D(refl,clamp(vec2(uv.x,uv.y)+vec2(N.x*.12,-abs(N.z)*.25),.002,.998)).rgb;
      float F=.04+.96*pow(1.-max(dot(N,V),0.),4.);vec3 deep=zen*.12+vec3(.004,.012,.014);vec3 c=mix(deep+hor*.05,r,clamp(F*1.1+.12,0.,1.));
      vec3 H=normalize(V+sun);c+=sunC*pow(max(dot(N,H),0.),260.)*3.*step(0.,sun.y+.05);gl_FragColor=vec4(fg(w,c),1.);}` }));
  const lgm = new THREE.BufferGeometry(); lgm.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); const idx = new Float32Array(lp.length / 3).map((_, i) => i); lgm.setAttribute('id', new THREE.BufferAttribute(idx, 1));
  const lamps = new THREE.Points(lgm, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float id;uniform float night;varying float b;varying vec3 c;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;bool bc=id>${(nLamp - .5).toFixed(1)};float on=smoothstep(0.,.35,night-fract(id*.137)*.55);gl_PointSize=clamp((bc?2600.:1500.)/-m.z,3.,900.);b=on*(bc?1.6:.75);c=bc?vec3(1.,.27,.09):vec3(1.,.56,.24);}`, fragmentShader: `varying float b;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*b*(pow(max(1.-r,0.),6.)*9.+pow(max(1.-r,0.),2.)*.12),1.);}` }));
  lamps.frustumCulled = false;
  scene.add(sky, hills, city, bridge, lines, water, lamps);
  const rt = new THREE.WebGLRenderTarget(W / 2, VH / 2, { type: THREE.HalfFloatType, samples: 0 }); U.refl.value = rt.texture; const mc = cam(36);
  // time-of-day palette: paper, dawn, day, sunset, dusk, night
  const P = { tod: [0, .2, .42, .64, .8, 1],
    hor: [[1.30, 1.10, .84], [1.05, .56, .34], [.62, .72, .82], [1.25, .42, .14], [.42, .16, .20], [.040, .040, .075]],
    zen: [[1.30, 1.10, .84], [.26, .34, .50], [.09, .22, .48], [.20, .15, .30], [.045, .05, .14], [.004, .007, .022]],
    sc: [[.2, .1, .05], [1.5, .72, .34], [1.35, 1.22, 1.0], [2.0, .72, .22], [.5, .14, .08], [.05, .07, .13]],
    am: [[.7, .62, .52], [.42, .34, .34], [.42, .47, .55], [.40, .27, .27], [.13, .10, .16], [.035, .04, .075]] };
  const pal = (k, v) => key(P.tod.map((q, i) => [q, P[k][i]]), v);
  return { scene, camera, update(t) {
    const u = t - 15; U.t.value = t * .9;
    U.draw.value = Math.pow(clamp(u / 2.9), 1.25) * 1.9 + .32; U.build.value = clamp((t - 17.85) / 1.45);
    const tod = window.TOD ?? key([[17.5, 0], [18.7, .2], [19.7, .42], [20.7, .64], [21.35, .82], [22.1, 1]], t);
    U.hor.value.setRGB(...pal('hor', tod)); U.zen.value.setRGB(...pal('zen', tod)); U.sunC.value.setRGB(...pal('sc', tod)); U.amb.value.setRGB(...pal('am', tod));
    U.night.value = ss(.70, .98, tod); U.fogk.value = key([[17.6, 9], [18.6, 1.5], [20, .75], [22, .8]], t); U.paper.value = 0;
    const sa = lerp(.10, Math.PI - .02, clamp((tod - .16) / .56)), th = tod > .8 ? .6 : 0; // sun crosses behind the bridge, left to right
    U.sun.value.set(-Math.cos(sa) * .75, tod > .86 ? .55 : Math.sin(sa) * .46 + .035 - ss(.64, .8, tod) * .14, -.72).normalize(); if (tod > .86) U.sun.value.set(-.5, .55, .3).normalize();
    // match cut: the first frame repeats the city's last framing (towers ±6.2 wide, 98 ahead)
    let p = key([[0, [0, 27, 98]], [1.1, [0, 27, 92]], [2.4, [-46, 18, 108]], [3.6, [-80, 9, 104]], [5.2, [-92, 12, 112]], [6.6, [-74, 28, 100]]], u), l = key([[0, [0, 29, 0]], [1.1, [0, 29, 0]], [2.4, [6, 30, -50]], [3.6, [18, 31, -90]], [5.2, [26, 33, -100]], [6.6, [12, 42, -40]]], u), roll = key([[0, 0], [1.4, 0], [2.6, .05], [3.8, 0], [7, -.02]], u);
    if (t > 21.4) { const q = Math.pow(clamp((t - 21.4) / 1.46), 1.7), bz = new THREE.Vector3(...BEACON); p = p.map((v, i) => lerp(v, BEACON[i] + [-.4, .1, .8][i], q)); l = l.map((v, i) => lerp(v, BEACON[i], ss(21.4, 22.3, t))); }
    const [dx, dy] = drift(t, .25 * ss(0, 1.5, u)); aim(camera, [p[0] + dx, p[1] + dy, p[2]], l, roll); camera.fov = key([[0, 36], [2.4, 40], [5, 42], [7, 40]], u); camera.updateProjectionMatrix();
    this.focus = 110; this.ap = .02; water.visible = U.build.value > 0.02; hills.visible = city.visible = t > 17.9; lamps.visible = U.night.value > 0; lines.visible = U.build.value < 1;
  }, pre(renderer) { if (!water.visible) return; const c = camera; mc.copy(c); mc.fov = c.fov; mc.projectionMatrix.copy(c.projectionMatrix);
      // planar mirror: reflect the view across y=0; the image is flipped in x by rendering with a mirrored projection
      const refl = new THREE.Matrix4().makeScale(1, -1, 1); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false; mc.matrixWorld.multiplyMatrices(refl, c.matrixWorld); mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
      water.visible = false; U.clipY.value = 0; const cull = []; scene.traverse(o => { if (o.material && o.material.side === THREE.FrontSide) { cull.push(o); o.material.side = THREE.DoubleSide; } }); const wasBack = sky.material.side; sky.material.side = THREE.DoubleSide;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mc); sky.material.side = wasBack; cull.forEach(o => o.material.side = THREE.FrontSide); U.clipY.value = -5; water.visible = true; } };
}
