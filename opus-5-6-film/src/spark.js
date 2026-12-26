// The spark, the black water, and the title it becomes. Used for the opening and the finale.
import { THREE, RNG, clamp, lerp, ss, outExpo, inExpo, key, drift, canvas, tex, cam, aim, NOISE } from './core.js';
const TW = 15, TY = 2.15;                       // title width / height above water in world units
function titleCanvas(lines) {
  const [c, x] = canvas(3000, 700); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = '400 440px Serif4'; x.letterSpacing = '-10px'; x.fillText(lines, 1500, 480); return [c, x];
}
export function sparkScene() {
  const TUrf = { value: 1 }; const scene = new THREE.Scene(), camera = cam(32), R = RNG(56);
  const [c, x] = titleCanvas('Claude Opus 5.6');
  const d = x.getImageData(0, 0, 3000, 700).data, pts = [];
  for (let j = 0; j < 700; j += 2) for (let i = 0; i < 3000; i += 2) if (d[(j * 3000 + i) * 4 + 3] > 128) pts.push([i, j]);
  const N = 52000, tgt = new Float32Array(N * 3), rnd = new Float32Array(N * 4), dir = new Float32Array(N * 3);
  const w2x = i => (i / 3000 - .5) * TW, h2y = j => TY + (.5 - j / 700) * TW * 700 / 3000;
  for (let i = 0; i < N; i++) {
    const p = pts[Math.floor(R() * pts.length)];
    tgt.set([w2x(p[0] + R() * 2), h2y(p[1] + R() * 2), (R() - .5) * .12], i * 3);
    rnd.set([R(), R(), R(), R()], i * 4);
    const th = R() * 6.283, ph = Math.acos(R() * 1.15 - .15), sp = Math.pow(R(), .6);
    dir.set([Math.sin(ph) * Math.cos(th) * sp * 1.7, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(tgt, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4)); g.setAttribute('dir', new THREE.BufferAttribute(dir, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const U = { rf: TUrf, t: { value: 0 }, form: { value: 0 }, scat: { value: 0 }, on: { value: 0 }, mir: { value: 0 }, px: { value: 1 }, cz: { value: 0 } };
  const pm = m => new THREE.ShaderMaterial({
    uniforms: { ...U, mir: { value: m } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 rnd;attribute vec3 dir;uniform float t,form,scat,mir,rf;varying vec3 vc;varying float va;${NOISE}
    void main(){ float d=rnd.x*.45; float f=clamp((form-d)/(1.-.45),0.,1.); f=f*f*f*(f*(f*6.-15.)+10.);
      float e=1.-exp(-t*2.6); vec3 b=vec3(0.,.3,0.)+dir*e*(9.+rnd.y*4.); b.y=abs(b.y-t*t*.35*rnd.z)+.02;
      float a=t*(1.1+rnd.y)+rnd.z*6.; b+=vec3(sin(a+b.y),cos(a*.8+b.x)*.5,sin(a*.7+b.z))*.55*min(t,1.5);
      vec3 p=mix(b,position,f); p+=vec3(sin(t*2.+rnd.w*40.),cos(t*1.7+rnd.y*40.),0.)*.012*f;
      p+=normalize(dir+vec3(0.,0.,1.2))*scat*(3.+rnd.y*9.);
      if(mir>.5){p.y=-p.y;p.x+=sin(p.y*9.+t*3.)*.05*(1.+abs(p.y)*.4);p.y+=sin(p.x*7.+t*2.)*.03;}
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      float s=mix(.028+.05*rnd.w*rnd.w*rnd.w,.017,f); float ps=s*1400./max(-mv.z,.3); gl_PointSize=clamp(ps,1.2,60.);
      float cov=min(1.,ps*ps/1.44); float hot=exp(-t*1.4);
      vc=mix(mix(vec3(1.,.30,.09),vec3(1.,.62,.30),rnd.y),vec3(1.,.80,.60),f*.8)*(1.+hot*5.);
      va=cov*mix(.55,.42,f)*mix(1.,.28*rf,mir)*(.7+.3*sin(t*6.+rnd.w*50.))*(ps>60.?.2:1.); }`,
    fragmentShader: `varying vec3 vc;varying float va;uniform float on;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r);gl_FragColor=vec4(vc*a*va*on,1.);}`
  });
  const p1 = new THREE.Points(g, pm(0)), p2 = new THREE.Points(g, pm(1));
  // solid letterforms with a travelling light
  const tt = tex(c), TU = { map: { value: tt }, a: { value: 0 }, sweep: { value: -1 }, rf: TUrf, mir: { value: 0 }, t: U.t };
  const tm = m => new THREE.ShaderMaterial({
    uniforms: { ...TU, mir: { value: m } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float a,sweep,mir,t,rf;varying vec2 v;void main(){vec2 u=v;if(mir>.5){u.x+=sin(v.y*60.+t*3.)*.0022*(1.+(1.-v.y)*2.);}
      float m=texture2D(map,u,mir*2.).a; float s=exp(-pow((v.x+v.y*.12-sweep)*7.,2.));
      vec3 c=mix(vec3(.92,.80,.68),vec3(1.,.52,.27),smoothstep(.75,.3,v.y)*.55)*.95+vec3(1.,.72,.45)*s*2.6;
      gl_FragColor=vec4(c*m*a*mix(1.,.16*v.y*rf,mir),1.);}`
  });
  const pg = new THREE.PlaneGeometry(TW, TW * 700 / 3000);
  const s1 = new THREE.Mesh(pg, tm(0)); s1.position.y = TY; const s2 = new THREE.Mesh(pg, tm(1)); s2.position.y = -TY; s2.scale.y = -1;
  // water
  const WU = { t: { value: 0 }, sp: { value: new THREE.Vector3() }, si: { value: 1 }, ring: { value: -1 }, ta: { value: 0 } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: WU, vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t,si,ring,ta;uniform vec3 sp;varying vec3 w;${NOISE}
    float hh(vec2 p){float r=length(p-sp.xz);float q=vn(p*1.7+t*.35)*.05+vn(p*4.3-t*.5)*.02+vn(p*11.+t*.6)*.006;
      if(ring>0.){float k=r-ring*7.;q+=sin(k*5.)*exp(-k*k*.5)*.16*exp(-ring*.7);} q+=sin(r*9.-t*5.)*.006*exp(-r*.8)*step(ring,0.); return q;}
    void main(){vec2 e=vec2(.03,0.);float h=hh(w.xz);vec3 n=normalize(vec3(h-hh(w.xz+e.xy),.03,h-hh(w.xz+e.yx)));
      vec3 V=normalize(cameraPosition-w),L=sp-w;float d=length(L);L/=d;vec3 Hv=normalize(V+L);
      float s=pow(max(dot(n,Hv),0.),420.)*9.+pow(max(dot(n,Hv),0.),50.)*.35; float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.);
      vec3 c=vec3(1.,.36,.13)*si*(s*(.3+fr)+max(dot(n,L),0.)*.035/(1.+d*d*.25));
      if(ring>0.){float k=length(w.xz-sp.xz)-ring*7.;c+=vec3(1.,.4,.16)*exp(-k*k*3.)*exp(-ring*1.6)*1.1*abs(n.x+n.z)*6.;}
      c+=vec3(1.,.5,.26)*ta*fr*.10*exp(-w.x*w.x*.012-w.z*w.z*.02)*(.6+n.x*6.);
      float far=exp(-length(w.xz)*.05);c+=vec3(.012,.013,.016)*fr*1.1;c*=mix(far,1.,.0); gl_FragColor=vec4(c,1.);}`
  })); 
  // ember core + dust
  const spr = (sz, k, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.ShaderMaterial({ uniforms: { i: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}`, fragmentShader: `uniform float i;varying vec2 v;void main(){float r=length(v);float a=pow(max(1.-r,0.),${k.toFixed(1)});gl_FragColor=vec4(vec3(${col})*a*i,1.);}` })); return m; };
  const core = spr(.34, 5, '14.,6.5,2.6'), halo = spr(3.4, 4, '.55,.17,.05'), coreR = spr(.34, 4, '3.,1.1,.4');
  const DN = 900, dp = new Float32Array(DN * 3), dr = new Float32Array(DN); for (let i = 0; i < DN; i++) { dp.set([(R() - .5) * 26, R() * 9, (R() - .5) * 22], i * 3); dr[i] = R(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('r', new THREE.BufferAttribute(dr, 1));
  const DU = { t: WU.t, sp: WU.sp, si: WU.si, ta: WU.ta };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: DU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float r;uniform float t,si,ta;uniform vec3 sp;varying float b;void main(){vec3 p=position;p.y=mod(p.y+t*(.12+r*.25),9.);p.x+=sin(t*.5+r*40.)*.4;float d=length(p-sp);b=si*.5/(1.+d*d*.6)+ta*.16*r;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(38.*(.3+r)/max(-m.z,.4),1.5,30.);}`,
    fragmentShader: `varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.5,.24)*b*smoothstep(1.,.4,r),1.);}` }));
  dust.frustumCulled = false;
  scene.add(water, p2, s2, coreR, dust, halo, core, p1, s1);
  scene.background = new THREE.Color(0);
  // mode 'open' (0-9s) | 'price' (37.5-41) | 'end' (41-45)
  return { scene, camera, update(t, mode) {
    let hit = mode === 'open' ? 5 : 41, a = t - hit, before = a < 0, sp;
    WU.t.value = t;
    if (mode === 'open') sp = [Math.sin(t * 1.3) * .12 * ss(5, 3, t), key([[0, 3.6], [2.6, 1.5], [4.1, 1.25], [5, .02]], t), 0];
    else sp = [Math.sin(t * 1.1) * .05, key([[37.5, 1.15], [40.4, 1.05], [41, .02]], t), 0];
    const flick = .86 + .1 * Math.sin(t * 17) + .07 * Math.sin(t * 29.3 + 1);
    const I = mode === 'open' ? ss(.35, 1.5, t) * flick : flick * ss(37.5, 38, t);
    WU.sp.value.set(sp[0], before ? sp[1] : .5, 0); WU.si.value = before ? I : 7 * Math.exp(-a * 2.4) + .15 * (mode === 'open' ? 1 : 1 - ss(42.3, 43, t)); WU.ring.value = before ? -1 : a; 
    core.position.set(...sp); halo.position.set(...sp); coreR.position.set(sp[0], -sp[1], 0);
    core.visible = halo.visible = coreR.visible = before;
    for (const [m, k] of [[core, I], [halo, I], [coreR, I * .8]]) m.material.uniforms.i.value = k;
    p1.visible = p2.visible = s1.visible = s2.visible = !before;
    U.t.value = Math.max(a, 0); U.on.value = before ? 0 : 1;
    const form = mode === 'open' ? clamp((a - .35) / 1.75) : clamp((a - .1) / 1.1);
    U.form.value = form; const sol = mode === 'open' ? ss(1.45, 2.3, a) : ss(.75, 1.35, a);
    const ex = mode === 'open' ? inExpo((t - 8.05) / .95) : 0; U.scat.value = ex * 1.2;
    TU.a.value = sol * (1 - ss(8.75, 8.98, mode === 'open' ? t : 0)); TU.sweep.value = mode === 'open' ? lerp(-.25, 1.35, (a - 1.7) / 1.5) : lerp(-.25, 1.35, (a - .9) / 1.6); WU.ta.value = sol; TU.rf.value = mode === 'open' ? 1 : 1 - .85 * ss(42.6, 43.2, t);
    const [dx, dy] = drift(t, .05); let p, l, r = 0;
    if (mode === 'open') {
      if (t < 5) { const k = key([[0, [.9, .55, 4.6]], [3, [.35, .42, 3.7]], [5, [0, .5, 4.6]]], t); p = k; l = key([[0, [0, 2.2, 0]], [2.6, [0, 1.05, 0]], [5, [0, .55, 0]]], t); }
      else { const e = outExpo(a / 1.6); const z = lerp(4.6, 17.5, e) - a * .35; p = [lerp(0, -1.2, e) + a * .3, lerp(.5, 1.25, e), z]; l = [0, lerp(.55, 1.75, e), 0];
        if (t > 8.05) { const q = inExpo((t - 8.05) / .95); p = [lerp(p[0], 3.55, q), lerp(p[1], 2.02, q), lerp(p[2], .1, q)]; l = [lerp(0, 3.55, q), lerp(1.75, 2.02, q), -3 * q]; r = q * .12; } }
    } else if (before) { const k = (t - 37.5) / 3.5; p = [1.3 - k * .2, .5, 6.4 - k * .9]; l = [1.5 - k * .2, .95, 0]; if (t > 40.6) { p[2] -= inExpo((t - 40.6) / .4) * .8; } }
    else { const e = outExpo(a / 1.3); p = [lerp(-1, .9, e) - a * .28, lerp(.5, 1.05, e), lerp(5, 19.2, e) - a * .28]; l = [0, lerp(1, 1.35, e), 0]; }
    p[0] += dx; p[1] = Math.max(.12, p[1] + dy); aim(camera, p, l, r);
    const shake = before ? 0 : Math.exp(-a * 5) * .06; camera.rotateZ(Math.sin(a * 70) * shake * .3); camera.rotateX(Math.sin(a * 90) * shake * .3); camera.updateMatrixWorld();
    this.focus = p[2]; this.ap = .02; } };
}
