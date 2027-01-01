// Talking-photo engine: moves the lips, jaw, eyelids and head of one of the studio's invented people.
// Every frame is drawn from a single portrait in a WebGL shader, so preview and export match exactly.
// It only accepts the built-in synthetic cast; photos of real people are never animated.
const FRAG = `precision highp float;
varying vec2 v; uniform sampler2D img; uniform vec2 size;
uniform vec4 mouth;   // centre x, lip line y, half width, lip height
uniform vec4 jaw;     // chin y, face half width, nose base y, lip line bend
uniform vec4 eyeL, eyeR; // centre x,y, half width, half height
uniform float open, wide, blink, tilt, nod, sway; uniform vec3 pivot; // neck x,y, radius
uniform vec2 eyeTilt; uniform float mouthTilt;
vec2 rot(vec2 p, vec2 c, float a){ float s=sin(a),k=cos(a); p-=c; return c+vec2(k*p.x-s*p.y,s*p.x+k*p.y); }
vec4 tex(vec2 p){ return texture2D(img,p/size); }
float lineY(float x){ float u=(x-mouth.x)/mouth.z; return mouth.y+jaw.w*(1.-min(u*u,1.))+mouthTilt*(x-mouth.x); }
// The upper lid slides down over the eye. Its skin comes from just below the eye, where the portrait has no lashes or brow.
vec4 lid(vec4 c, vec2 p, vec4 e, float tl){
  vec2 q=rot(p,e.xy,-tl); float u=(q.x-e.x)/(e.z*1.1); if(blink<.01||abs(u)>=1.) return c;
  float arc=sqrt(1.-u*u), top=e.y-e.w*1.2*arc, bot=e.y+e.w*.72*arc, line=mix(top,bot,blink), y=q.y;
  vec4 skin=tex(rot(vec2(q.x,e.y+e.w*(2.1+.35*(y-e.y)/e.w)),e.xy,tl));
  float k=clamp((y-top)/max(1.,bot-top),0.,1.); skin.rgb*=.80+.13*sin(k*3.14);
  float in_=smoothstep(top-e.w*.12,top+e.w*.22,y)*(1.-smoothstep(line-.8,line+.8,y))*smoothstep(1.,.82,abs(u));
  c.rgb=mix(c.rgb,skin.rgb,in_);
  float lash=exp(-pow((y-line)/(e.w*.13),2.))*smoothstep(1.,.75,abs(u))*smoothstep(0.,.35,blink);
  c.rgb=mix(c.rgb,vec3(.09,.055,.05),lash*.8); return c;
}
void main(){
  vec2 p=vec2(v.x,v.y)*size;
  // head turns on the neck; shoulders stay put
  float hw=1.-smoothstep(jaw.x+pivot.z*.05,pivot.y+pivot.z*.35,p.y);
  p=mix(p,rot(p-vec2(sway,nod),pivot.xy,-tilt),hw);
  // a little depth: the middle of the face shifts more than its edge
  float fx=(p.x-mouth.x)/jaw.y, fy=(p.y-(jaw.z-jaw.y*.2))/(jaw.y*1.35), r=clamp(1.-fx*fx-fy*fy,0.,1.);
  p-=vec2(sway*.55,nod*.45)*r*hw;
  float hwid=mouth.z*(1.+.12*wide-.16*open), g0=open*mouth.w*1.25;
  float mx=(p.x-mouth.x), near=exp(-pow(mx/(mouth.z*1.75),2.)-pow((p.y-mouth.y)/(mouth.w*3.2),2.));
  p.x=mouth.x+mx/(1.+(.13*wide-.1*open)*near); mx=p.x-mouth.x;
  float u=mx/hwid, arch=sqrt(max(0.,1.-u*u)), gap=g0*pow(arch,1.7), ly=lineY(p.x), d=p.y-ly, upG=gap*.16, loG=gap*.84;
  vec4 c;
  if(gap>.6&&d>-upG&&d<loG){
    // inside the mouth: dark cavity, upper teeth, tongue
    float k=(d+upG)/gap, depth=smoothstep(0.,.25,k)*smoothstep(1.,.82,k);
    vec3 col=mix(vec3(.20,.06,.06),vec3(.075,.018,.022),depth);
    float th=min(mouth.w*.46,gap*.5), ty=d+upG-gap*.03, tw=1.-smoothstep(.45,.85,abs(u));
    float tooth=smoothstep(0.,1.2,ty)*(1.-smoothstep(th-1.4,th,ty+abs(u)*th*.3))*tw;
    float seam=abs(fract(mx/(mouth.z*.235)+.5)-.5); vec3 tc=vec3(.74,.69,.63)*(1.-.5*u*u)*(.86+.14*smoothstep(0.,.10,seam))*(.45+.55*smoothstep(0.,th*.75,ty));
    col=mix(col,tc,tooth*.94);
    float tg=smoothstep(.50,.78,k+u*u*.5)*smoothstep(.35,.7,open)*(1.-smoothstep(.55,.85,abs(u))); col=mix(col,vec3(.55,.22,.22),tg*.75*(1.-tooth));
    float e=min(d+upG,loG-d), a=smoothstep(0.,1.6,e);
    vec4 lip=tex(vec2(p.x,d<loG*.5?ly-1.:ly+1.5)); c=vec4(mix(lip.rgb*.72,col,a),lip.a);
  } else {
    if(d<=-upG){ float f=clamp((p.y-jaw.z)/max(1.,ly-jaw.z),0.,1.); p.y+=upG*f*f; }
    else {
      // lower lip follows the opening exactly, easing into the movement of the jaw
      float side=1.-smoothstep(.35,1.,abs(mx)/jaw.y), drop=g0*.62*side, h=jaw.x-mouth.y, q=d-loG, s=smoothstep(0.,mouth.w*1.9,q);
      float mv=mix(max(loG,drop*(1.-arch)*smoothstep(0.,mouth.w*1.2,d)),drop,s); mv*=1.-smoothstep(h*.95,h*1.55,d); p.y-=mv;
    }
    c=lid(lid(tex(p),p,eyeL,eyeTilt.x),p,eyeR,eyeTilt.y);
    // soft shade under the lower lip as the jaw drops
    c.rgb*=1.-.10*open*exp(-pow(mx/(mouth.z*.8),2.)-pow((d-loG-mouth.w*1.35)/(mouth.w*.5),2.));
  }
  gl_FragColor=vec4(c.rgb*c.a,c.a);
}`;
const VERT = "attribute vec2 a; varying vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }";
let gl, prog, loc, cv, lost = false; const tex = new Map();
function setup() {
  cv = document.createElement("canvas"); gl = cv.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return false;
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); cv.addEventListener("webglcontextrestored", () => { tex.clear(); build(); lost = false; });
  build(); return true;
}
function build() {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  loc = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(prog, k)) });
}
function texture(img) {
  if (tex.has(img)) return tex.get(img); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); tex.set(img, t); return t;
}
const bump = (x) => (x < 0 || x > 1 ? 0 : x < 0.35 ? x / 0.35 : x < 0.5 ? 1 : 1 - (x - 0.5) / 0.5);
// Draws the face into box x,y (bottom centre), height h.
export function drawFace(c, img, m, x, y, h, { t = 0, open = 0, wide = 0, talking = false, phase = 0 } = {}) {
  const w = h * (img.naturalWidth / img.naturalHeight), W = img.naturalWidth, H = img.naturalHeight;
  if ((!gl && !setup()) || lost) { c.drawImage(img, x - w / 2, y - h, w, h); return; }
  const k = Math.min(2, Math.max(0.35, (h * c.getTransform().a) / H)), cw = Math.round(W * k), ch = Math.round(H * k); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const T = t + phase, a = talking ? 1 : 0.35, s = W / 640, f = (...v) => v;
  const blink = Math.max(bump(((T + 1.1) % 3.9) / 0.26), bump(((T + 2.6) % 7.3) / 0.24));
  gl.viewport(0, 0, cw, ch); gl.useProgram(prog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(img)); gl.uniform1i(loc.img, 0); gl.uniform2f(loc.size, W, H);
  gl.uniform4f(loc.mouth, ...m.mouth); gl.uniform4f(loc.jaw, m.chin, m.half, m.nose, m.bend || 0); gl.uniform4f(loc.eyeL, ...m.eyes[0]); gl.uniform4f(loc.eyeR, ...m.eyes[1]); gl.uniform2f(loc.eyeTilt, ...(m.eyeTilt || f(0, 0))); gl.uniform1f(loc.mouthTilt, m.mouthTilt || 0);
  gl.uniform3f(loc.pivot, m.mouth[0], m.chin + m.half * 0.75, m.half); gl.uniform1f(loc.open, Math.min(0.9, open)); gl.uniform1f(loc.wide, wide); gl.uniform1f(loc.blink, blink);
  gl.uniform1f(loc.tilt, (Math.sin(T * 0.83) * 0.6 + Math.sin(T * 1.9 + 1) * 0.4 * a) * 0.022 * (0.5 + a * 0.6)); gl.uniform1f(loc.nod, (Math.sin(T * 1.3) * 1.4 + Math.sin(T * 3.3) * 2.2 * a + open * 1.5) * s); gl.uniform1f(loc.sway, (Math.sin(T * 0.71 + 2) * 3.4 + Math.sin(T * 2.2) * 1.6 * a) * s);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); c.drawImage(cv, x - w / 2, y - h, w, h);
}
// Lips can't jump between frames the way loudness does, so the movement is eased.
export function smoothEnv(env) { const o = new Float32Array(env.length); let v = 0; for (let i = 0; i < env.length; i++) { const x = Math.min(1, env[Math.min(env.length - 1, i + 2)]); v += (x - v) * (x > v ? 0.38 : 0.24); o[i] = v < 0.035 ? 0 : v; } return o; }
