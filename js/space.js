// Космос на WebGL2: настоящие звёзды на своих местах, Млечный Путь, звезда вблизи и Земля.
// Единица длины — световой год, Солнце в начале координат.
import { hue, xyz, R } from "./astro.js";

const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const FULL = `#version 300 es
in vec2 q;out vec2 v;void main(){v=q;gl_Position=vec4(q,0,1);}`;
// Млечный Путь заранее рисуется в текстуру в галактических координатах.
const BAKE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;${NOISE}
void main(){float l=v.x*3.14159265,b=v.y*1.5707963;vec3 d=vec3(cos(b)*cos(l),cos(b)*sin(l),sin(b));
 float core=exp(-l*l*.55),w=mix(.13,.24,core);
 float n=fbm(d*4.+3.),m=fbm(d*11.);
 float band=exp(-pow(abs(b+.05*(n-.5))/w,1.5))*(.34+.66*core)*(.45+1.1*n)*(.7+.6*m);
 float rift=smoothstep(.42,.66,fbm(d*6.5+vec3(9.,2.,5.)))*exp(-pow(b/.075,2.))*(.5+.5*exp(-l*l*.35));
 band*=1.-.8*rift;
 vec3 c=mix(vec3(.45,.52,.78),vec3(1.,.8,.62),clamp(core*.9+.25*m,0.,1.));
 o=vec4(c*band*.62,clamp((fbm(d*2.3+20.)-.28)*1.7,0.,1.));}`;
const MILKY = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform mat3 cam;uniform vec2 tanf;uniform sampler2D tex;uniform float k;uniform vec3 tint;
const mat3 G=mat3(-.0548755604,.4941094279,-.8676661490,-.8734370902,-.4448296300,-.1980763734,-.4838350155,.7469822445,.4559837762);
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 d=normalize(cam*vec3(v*tanf,-1.)),g=G*d;float l=atan(g.y,g.x),b=asin(clamp(g.z,-1.,1.));
 vec4 m=textureLod(tex,vec2(l/6.2831853+.5,b/3.14159265+.5),0.);vec3 c=m.rgb*k+tint*(.35+m.a)*k;
 o=vec4(c+(h2(gl_FragCoord.xy)-.5)/180.,1.);}`;
const STAR_V = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in float M;layout(location=2) in vec3 c;
uniform vec3 eye,own;uniform mat3 cam;uniform vec2 tanf;uniform float unit,gain;out vec3 col;out float a,big;
void main(){vec3 r=p-eye;float d=max(length(r),1e-6);vec3 q=transpose(cam)*(r/d);
 float m=M+5.*log(d/32.6156)/2.302585;float f=pow(10.,-.4*(m-5.2))*gain;
 float s=clamp(1.7+1.75*pow(f,.3),1.8,30.);a=clamp(.16+.85*pow(f,.36),0.,1.);if(m>9.5)a*=clamp(1.-(m-9.5)*.5,0.,1.);
 a*=smoothstep(.02,.5,length(p-own));big=smoothstep(4.5,12.,s);col=c;gl_Position=vec4(q.xy/tanf,-q.z*.5,-q.z);gl_PointSize=s*unit*(1.+big*2.4);if(q.z>-1e-3)gl_Position=vec4(2,2,2,1);}`;
const STAR_F = `#version 300 es
precision highp float;in vec3 col;in float a,big;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
 float core=smoothstep(1.,.0,r*mix(1.,3.2,big)),halo=big*exp(-r*r*5.)*.32;
 float k=core*core+halo;o=vec4(mix(col,vec3(1.),core*core*.75)*k*a,1.);}`;
// Звезда вблизи: кипящая поверхность, потемнение к краю, корона.
const SUN_F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 ctr,asp;uniform float rad,t,cool,k;uniform vec3 col;${NOISE}
void main(){vec2 p=(v*asp-ctr)/rad;float r=length(p);if(r>9.){o=vec4(0);return;}
 float ang=atan(p.y,p.x);vec3 deep=col*vec3(.62,.30,.20),hot=mix(col,vec3(1.),.72),c=vec3(0);float w=2.5/max(rad*900.,1.);
 float disk=1.-smoothstep(1.-w,1.+w,r);
 if(disk>0.){float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);float s=sin(t*.05),q=cos(t*.05);n=vec3(n.x*q+n.z*s,n.y,n.z*q-n.x*s);
  vec3 warp=vec3(fbm(n*2.6+t*.02),fbm(n*2.6+5.),fbm(n*2.6-t*.015));
  float g=fbm(n*5.5+warp*2.3+vec3(0,0,t*.05)),fine=fbm(n*19.+warp*3.-vec3(t*.07));
  float h=clamp(.30+.95*(g-.27)+.42*(fine-.5),0.,1.);
  float spot=smoothstep(.64,.80,fbm(n*3.3+warp*1.2+31.)+.12*(fine-.5))*mix(.2,.7,cool);
  c=mix(deep,mix(col,hot,smoothstep(.45,.85,h)),smoothstep(.02,.62,h));c=mix(c,deep*.55+c*.18,spot);
  c*=mix(.42,1.16,pow(z,.55));c+=col*.35*pow(1.-z,3.);c*=disk;}
 float e=max(r-1.,0.);
 float ray=fbm(vec3(cos(ang)*2.4,sin(ang)*2.4,t*.05+e*.35)),thin=fbm(vec3(cos(ang)*8.,sin(ang)*8.,t*.04-e*.5));
 float cor=exp(-e*2.5)*(.30+.85*ray*ray*1.6+.25*thin)+.10*exp(-e*.75)*(.5+ray);
 cor*=smoothstep(9.,4.,r);
 c+=mix(col,vec3(1.),.18*exp(-e*6.))*cor*(1.-disk);
 o=vec4(c*k,disk*k);}`;
const EARTH_F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 ctr,asp;uniform float rad,t,k;uniform mat3 rot;uniform vec3 sun;uniform sampler2D tex;${NOISE}
void main(){vec2 p=(v*asp-ctr)/rad;float r=length(p);if(r>1.9){o=vec4(0);return;}
 float w=2./max(rad*900.,1.),disk=1.-smoothstep(1.-w,1.+w,r);vec3 c=vec3(0);float z=sqrt(max(0.,1.-min(r*r,1.)));vec3 n=vec3(p,z);
 float day=smoothstep(-.12,.35,dot(n,sun));
 if(disk>0.){vec3 g=rot*n;vec2 uv=vec2(atan(g.y,g.x)/6.2831853+.5,.5-asin(clamp(g.z,-1.,1.))/3.14159265);
  vec4 m=textureLod(tex,uv,0.);float land=smoothstep(.35,.65,m.r+.18*(fbm(g*22.)-.5));
  float dry=fbm(g*5.+2.);vec3 soil=mix(vec3(.13,.24,.10),vec3(.46,.37,.22),smoothstep(.4,.62,dry-.25*abs(g.z)+.12));
  soil=mix(soil,vec3(.86,.9,.95),smoothstep(.86,.95,abs(g.z)+.1*dry));
  vec3 sea=mix(vec3(.012,.05,.14),vec3(.03,.14,.27),z);
  float cl=smoothstep(.50,.74,fbm(g*4.2+vec3(fbm(g*3.+t*.01)*2.2))+.12*(fbm(g*16.)-.5));
  c=mix(sea,soil,land);c=mix(c,vec3(.95),cl*.85);c*=day*1.15;
  vec3 night=mix(vec3(.010,.016,.040),vec3(.022,.028,.050),land)+vec3(.05)*cl*.18;
  c+=night*(1.-day)+vec3(1.,.70,.36)*pow(m.g,1.25)*1.5*(1.-day)*(1.-cl*.55);
  c+=vec3(.25,.5,1.)*pow(1.-z,3.2)*(.10+.95*day);c*=disk;}
 float e=max(r-1.,0.);c+=vec3(.28,.55,1.)*exp(-e*16.)*(1.-disk)*(.10+.9*smoothstep(-.35,.6,dot(normalize(vec3(p,.15)),sun)));
 o=vec4(c*k,disk*k);}`;
const GLOW_F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 ctr,asp;uniform float rad,k;uniform vec3 col;
void main(){vec2 p=(v*asp-ctr)/rad;float r=length(p);float c=exp(-r*r*60.),h=.05/(r*r*11.+.075)*smoothstep(1.,.05,r);
 float sp=(exp(-abs(p.x)*90.)*exp(-abs(p.y)*4.4)+exp(-abs(p.y)*90.)*exp(-abs(p.x)*4.4))*.55;
 o=vec4((mix(col,vec3(1.),clamp(c*1.4,0.,1.))*(c*1.25+h)+col*sp)*k,0.);}`;
const LINE_V = `#version 300 es
layout(location=0) in vec3 p;uniform mat3 cam;uniform vec2 tanf;void main(){vec3 q=transpose(cam)*p;gl_Position=vec4(q.xy/tanf,0,-q.z);if(q.z>-.05)gl_Position=vec4(0,0,0,-1);}`;
const LINE_F = `#version 300 es
precision mediump float;out vec4 o;uniform vec4 col;void main(){o=col;}`;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
export const vec = { cross, dot, norm };

// Камера: столбцы матрицы — вправо, вверх, назад.
export function look(forward, up) {
  const f = norm(forward), r = norm(cross(f, up)), u = cross(r, f);
  return { f, r, u, m: [...r, ...u, -f[0], -f[1], -f[2]] };
}

export class Space {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
    if (!gl) throw new Error("Нет WebGL2");
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const at = {};
      return { p, u: (n) => at[n] ?? (at[n] = gl.getUniformLocation(p, n)) };
    };
    this.P = { milky: prog(FULL, MILKY), stars: prog(STAR_V, STAR_F), sun: prog(FULL, SUN_F), earth: prog(FULL, EARTH_F), glow: prog(FULL, GLOW_F), line: prog(LINE_V, LINE_F) };
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    for (const q of [prog(FULL, BAKE), ...["milky", "sun", "earth", "glow"].map((k) => this.P[k])]) { const l = gl.getAttribLocation(q.p, "q"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); if (!this.bake) this.bake = q; }
    this.milky = this.texture(2048, 1024); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.milky, 0);
    gl.viewport(0, 0, 2048, 1024); gl.useProgram(this.bake.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.earthTex = this.texture(1, 1);
    this.starCount = 0; this.lineCount = 0; this.tint = [0.030, 0.022, 0.058]; this.own = [1e6, 0, 0];
  }
  texture(w, h, src) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  // near: [ra, dec, d, mag, цвет]; sky: [ra, dec, mag, цвет, расстояние]
  load(near, sky, lines, earth, deep = []) {
    const gl = this.gl, rows = [];
    const add = (ra, dec, d, m, c) => { const M = m - 5 * Math.log10(d / 32.6156), h = hue(c); rows.push(...xyz(ra, dec, d), M, h[0] / 255, h[1] / 255, h[2] / 255); };
    for (const s of near) add(s[0], s[1], s[2], s[3], s[4]);
    for (const s of [...sky, ...deep]) if (s[4] > 101) add(s[0], s[1], s[4], s[2], s[3] * 1.15);
    this.starCount = rows.length / 7;
    this.starVao = gl.createVertexArray(); gl.bindVertexArray(this.starVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows), gl.STATIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 1, 12], [2, 3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); }
    const seg = []; this.lineAt = {};
    for (const [id, parts] of lines) { const from = seg.length / 3; for (const part of parts) for (let i = 1; i < part.length; i++) seg.push(...xyz(...part[i - 1]), ...xyz(...part[i])); const k = id.slice(0, 3); (this.lineAt[k] ||= []).push([from, seg.length / 3 - from]); }
    this.lineCount = seg.length / 3; this.lineVao = gl.createVertexArray(); gl.bindVertexArray(this.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    if (earth) this.earthTex = this.texture(0, 0, earth);
  }
  size(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  // Направление → точка экрана от −1 до 1 (или null, если сзади).
  project(dir) { const c = this.cam, z = dot(dir, c.f); return z < 1e-3 ? null : [dot(dir, c.r) / z / this.tan[0], dot(dir, c.u) / z / this.tan[1]]; }
  begin(cam, eye, fov, milky = 1, gain = 1) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height, short = Math.min(w, h), t = Math.tan((fov * R) / 2);
    this.cam = cam; this.eye = eye; this.tan = [(t * w) / short, (t * h) / short]; this.asp = [w / short, h / short]; this.unit = short / 900;
    gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    let p = this.P.milky; gl.useProgram(p.p); gl.bindVertexArray(this.quad); gl.uniformMatrix3fv(p.u("cam"), false, cam.m); gl.uniform2f(p.u("tanf"), ...this.tan); gl.uniform1f(p.u("k"), milky); gl.uniform3f(p.u("tint"), ...this.tint);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.milky); gl.uniform1i(p.u("tex"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (this.starCount && gain > 0) {
      p = this.P.stars; gl.useProgram(p.p); gl.bindVertexArray(this.starVao); gl.uniform3f(p.u("eye"), ...eye); gl.uniformMatrix3fv(p.u("cam"), false, cam.m); gl.uniform2f(p.u("tanf"), ...this.tan);
      gl.uniform1f(p.u("unit"), Math.max(this.unit, 0.75)); gl.uniform1f(p.u("gain"), gain); gl.uniform3f(p.u("own"), ...this.own); gl.drawArrays(gl.POINTS, 0, this.starCount);
    }
  }
  over(name, xy, rad, k, set, solid) { // круглый предмет поверх неба; xy — экранные −1…1, rad — в половинах короткой стороны
    const gl = this.gl, p = this.P[name]; if (rad <= 0 || k <= 0 || !xy) return;
    gl.useProgram(p.p); gl.bindVertexArray(this.quad); gl.blendFunc(gl.ONE, solid ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.uniform2f(p.u("asp"), ...this.asp); gl.uniform2f(p.u("ctr"), xy[0] * this.asp[0], xy[1] * this.asp[1]); gl.uniform1f(p.u("rad"), rad); gl.uniform1f(p.u("k"), k); set?.(gl, p.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendFunc(gl.ONE, gl.ONE);
  }
  sun(xy, rad, col, t, cool, k = 1) { this.over("sun", xy, rad, k, (gl, u) => { gl.uniform3f(u("col"), ...col.map((x) => x / 255)); gl.uniform1f(u("t"), t); gl.uniform1f(u("cool"), cool); }, true); }
  glow(xy, rad, col, k = 1) { this.over("glow", xy, rad, k, (gl, u) => gl.uniform3f(u("col"), ...col.map((x) => x / 255))); }
  // Где на круге Земли сейчас город: доли радиуса вправо и вверх.
  place(lat, lon) { const v = xyz(lon, lat); return this.face ? [dot(v, this.face[0]), dot(v, this.face[1]), dot(v, this.face[2])] : [0, 0, 1]; }
  earth(xy, rad, lat, lon, sun, t, k = 1) {
    const a = lat * R, b = lon * R, z = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)], x = [-Math.sin(b), Math.cos(b), 0], y = cross(z, x); this.face = [x, y, z];
    this.over("earth", xy, rad, k, (gl, u) => { gl.uniformMatrix3fv(u("rot"), false, [...x, ...y, ...z]); gl.uniform3f(u("sun"), ...norm(sun)); gl.uniform1f(u("t"), t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.earthTex); gl.uniform1i(u("tex"), 0); }, true);
  }
  lines(k, only, strong = 0) {
    const gl = this.gl, p = this.P.line; if (k <= 0 || !this.lineCount) return;
    gl.useProgram(p.p); gl.bindVertexArray(this.lineVao); gl.uniformMatrix3fv(p.u("cam"), false, this.cam.m); gl.uniform2f(p.u("tanf"), ...this.tan);
    gl.uniform4f(p.u("col"), 0.30 * k, 0.34 * k, 0.46 * k, 1); gl.drawArrays(gl.LINES, 0, this.lineCount);
    if (only && strong) { gl.uniform4f(p.u("col"), 0.55 * strong, 0.55 * strong, 0.6 * strong, 1); for (const [a, n] of this.lineAt[only] || []) gl.drawArrays(gl.LINES, a, n); }
  }
}
