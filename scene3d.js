/* Komodo Season Trip — 3D ringan (WebGL2 murni, tanpa pustaka).
   Hero: laut & pulau 3D mengikuti scroll/miring HP. Rute: kamera terbang antar destinasi.
   Dilewati otomatis jika: reduced-motion, hemat data, RAM <=2GB, atau tanpa WebGL2 (foto hero tetap tampil). */
(()=>{'use strict';
const N=navigator;
if(matchMedia('(prefers-reduced-motion:reduce)').matches||(N.connection&&N.connection.saveData)||(N.deviceMemory&&N.deviceMemory<=2))return;
const $=s=>document.querySelector(s),cl=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=x=>x*x*(3-2*x);
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2),d=n-r;return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/d,-1,0,0,2*r*n/d,0])};
const look=(e,c)=>{let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l=Math.hypot(...z);z=z.map(v=>v/l);let x=[z[2],0,-z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2],z[2]*x[0]-z[0]*x[2],-z[1]*x[0]];return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1])};
const model=(x,y,z,r,sx,sy,sz)=>{const c=Math.cos(r),s=Math.sin(r);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1])};

const VS=`#version 300 es
uniform mat4 uVP;uniform vec2 uOff;uniform float uT;in vec2 aP;out vec3 vW;
float wv(vec2 p){return .32*sin(p.x*.30+uT*1.1)+.22*sin(p.y*.45-uT*1.3)+.12*sin((p.x+p.y)*.9+uT*2.1);}
void main(){vec2 p=aP+uOff;vec3 w=vec3(p.x,wv(p),p.y);vW=w;gl_Position=uVP*vec4(w,1.);}`;
const FS=`#version 300 es
precision mediump float;in vec3 vW;uniform vec3 uCam,uSun;uniform float uFog;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;vec3 v=normalize(uCam-vW);
float fr=pow(1.-max(dot(n,v),0.),3.);
vec3 c=mix(vec3(.04,.29,.33),vec3(.10,.65,.66),clamp(fr+.25*n.x+.25,0.,1.));
c=mix(c,vec3(.98,.80,.50),fr*.55);
c+=vec3(1.,.85,.55)*pow(max(dot(reflect(-uSun,n),v),0.),48.)*.8;
float f=1.-exp(-length(uCam-vW)*uFog);o=vec4(c*(1.-f),1.-f);}`;
const VM=`#version 300 es
uniform mat4 uVP,uM;in vec3 aP;out vec3 vW;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;gl_Position=uVP*w;}`;
const FM=`#version 300 es
precision mediump float;in vec3 vW;uniform vec3 uC,uC2,uCam,uSun;uniform float uFog;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,uCam-vW)<0.)n=-n;
float d=max(dot(n,uSun),0.)*.55+(n.y*.5+.5)*.5+.1;vec3 c=mix(uC2,uC,smoothstep(.2,1.8,vW.y))*d;
float f=1.-exp(-length(uCam-vW)*uFog);o=vec4(c*(1.-f),1.-f);}`;

/* Destinasi rute sehari: x, z, radius, tinggi, warna puncak, warna pantai, seed */
const ISL=[
 [-18,-40,14,9,[.62,.66,.30],[.93,.84,.62],1],   /* Padar */
 [6,-28,9,3.5,[.45,.55,.30],[.95,.62,.60],2],    /* Pink Beach */
 [30,-52,16,7.5,[.38,.55,.28],[.9,.8,.6],3],     /* Komodo */
 [52,-28,0,0,0,0,0],                              /* Manta Point (laut terbuka) */
 [70,-40,7,1.5,[.96,.9,.74],[.96,.9,.74],4],     /* Taka Makassar */
 [88,-22,11,4,[.3,.5,.3],[.9,.82,.62],5],        /* Siaba */
 [-46,-88,26,9,[.2,.42,.34],[.8,.75,.6],6],
 [14,-96,30,12,[.2,.42,.34],[.8,.75,.6],7],
 [76,-100,34,11,[.2,.42,.34],[.8,.75,.6],8]
];
const W=ISL.slice(0,6).map(a=>[a[0],a[1]]);

function make(cv){
 const gl=cv.getContext('webgl2',{antialias:true,premultipliedAlpha:true});if(!gl)return null;
 const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'aP');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw 0;const u={};return{p,u:n=>u[n]||(u[n]=gl.getUniformLocation(p,n))}};
 const ps=prog(VS,FS),pm=prog(VM,FM);
 const mesh=(pos,idx,dim)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pos),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,dim,gl.FLOAT,false,0,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);return{v,n:idx.length}};
 const grid=(n,fn,dim)=>{const pos=[],idx=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)pos.push(...fn(i/n,j/n));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;idx.push(a,c,b,b,c,d)}return mesh(pos,idx,dim)};
 const sea=grid(80,(u,v)=>[(u-.5)*200,(v-.5)*200],2);
 const isl=ISL.map(a=>a[2]?grid(26,(u,v)=>{const x=u*2-1,z=v*2-1,r=Math.hypot(x,z),s=a[6],n=Math.sin(x*5.1+s)*.5+Math.sin(z*4.3-s*1.7)*.35+Math.sin((x-z)*9+s*2.3)*.2;return[x,r>=1?-3:Math.pow(1-r,1.3)*(1+.5*n)-.06,z]},3):null);
 const cube=mesh([-.5,-.5,-.5,.5,-.5,-.5,.5,.5,-.5,-.5,.5,-.5,-.5,-.5,.5,.5,-.5,.5,.5,.5,.5,-.5,.5,.5],[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2],3);
 const sun=[.5,.45,-.75],sl=Math.hypot(...sun);sun.forEach((v,i)=>sun[i]=v/sl);
 let sx=0,sz=0;
 return(t,eye,ctr,fog,boat,act)=>{
  const d=Math.min(devicePixelRatio||1,1.5),w=cv.clientWidth*d|0,h=cv.clientHeight*d|0;if(!w||!h)return;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const asp=w/h,vp=mul(persp(asp<1?1.15:.9,asp,.5,400),look(eye,ctr));
  gl.useProgram(ps.p);
  sx=Math.round(eye[0]/2.5)*2.5;sz=Math.round(eye[2]/2.5)*2.5;
  gl.uniformMatrix4fv(ps.u('uVP'),false,vp);gl.uniform2f(ps.u('uOff'),sx,sz);gl.uniform1f(ps.u('uT'),t);
  gl.uniform3fv(ps.u('uCam'),eye);gl.uniform3fv(ps.u('uSun'),sun);gl.uniform1f(ps.u('uFog'),fog);
  gl.bindVertexArray(sea.v);gl.drawElements(gl.TRIANGLES,sea.n,gl.UNSIGNED_SHORT,0);
  gl.useProgram(pm.p);
  gl.uniformMatrix4fv(pm.u('uVP'),false,vp);gl.uniform3fv(pm.u('uCam'),eye);gl.uniform3fv(pm.u('uSun'),sun);gl.uniform1f(pm.u('uFog'),fog);
  const draw=(m,M,c1,c2)=>{gl.uniformMatrix4fv(pm.u('uM'),false,M);gl.uniform3fv(pm.u('uC'),c1);gl.uniform3fv(pm.u('uC2'),c2||c1);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)};
  ISL.forEach((a,i)=>{if(isl[i])draw(isl[i],model(a[0],0,a[1],0,a[2],a[3],a[2]),a[4],a[5])});
  const bob=Math.sin(t*1.6)*.12,r=boat[2],c=Math.sin(r),k=Math.cos(r);
  draw(cube,model(boat[0],.15+bob,boat[1],r,1.3,.55,3.4),[.97,.97,.95]);
  draw(cube,model(boat[0]+c*.3,.7+bob,boat[1]+k*.3,r,.9,.55,1.2),[.85,.27,.12]);
  if(act>=0)W.forEach((p,i)=>{const a=ISL[i],y=(a[2]?a[3]:0)+2,s=i===act?1.5:.8;draw(cube,model(p[0],y+Math.sin(t*2+i)*.25,p[1],t*.8,s*.7,s*1.4,s*.7),i===act?[.85,.27,.12]:[.91,.69,.29])});
 };
}

const H=$('.hero'),S=$('.route-slides');
let hg,rg,hc,rc,hv=0,rv=0,raf=0,tg=0,tilt=0,last='';
const tryMake=cv=>{try{return make(cv)}catch(e){return null}};
if(H){const c=document.createElement('canvas');c.className='k3d-hero';c.setAttribute('aria-hidden','true');H.prepend(c);hg=tryMake(c);if(hg){hc=c;H.classList.add('k3d')}else c.remove()}
if(S){const w=document.createElement('div');w.className='k3d-route';w.innerHTML='<canvas aria-hidden="true"></canvas><div class="k3d-cap"><b></b><span></span></div>';S.parentNode.insertBefore(w,S);rg=tryMake(w.firstChild);if(rg)rc=w;else w.remove()}
if(!hg&&!rg)return;

const kick=()=>{if(!raf&&!document.hidden&&(hv||rv))raf=requestAnimationFrame(tick)};
const sync=()=>{if(rc){rc.hidden=S.querySelector('.route-slide:not([hidden])')!==S.querySelector('.route-slide');kick()}};
function tick(ms){raf=0;const t=ms/1000;tilt+=(tg-tilt)*.08;
 if(hv&&hg){const s=Math.min(scrollY,900)/900,dir=Math.cos(t*.12)>0?1.57:-1.57;
  hg(t,[14+Math.sin(t*.15)*3+tilt*8,6+s*4,24-s*18],[14+tilt*4,3,-40],.012,[16+Math.sin(t*.12)*5,6,dir],-1)}
 if(rv&&rg&&!rc.hidden){const r=S.getBoundingClientRect(),p=cl((innerHeight*.45-r.top)/Math.max(1,r.height-innerHeight*.5),0,1),q=p*5,i=Math.min(4,q|0),f=sm(q-i),a=W[i],b=W[i+1],x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,k=Math.round(q);
  rg(t,[x-12+Math.sin(p*6)*4,8,z+17],[x,2.5,z],.014,[x+3,z+7,Math.atan2(b[0]-a[0],b[1]-a[1])],k);
  const n=document.querySelectorAll('.route-slide:not([hidden]) .route-stops h3,.route-slide:not([hidden]) .stops h3'),h3=n[Math.min(n.length-1,k)],txt=h3?h3.textContent:'';
  if(txt+k!==last){last=txt+k;rc.querySelector('b').textContent='0'+(Math.min(n.length-1,k)+1);rc.querySelector('span').textContent=txt}}
 if(hv||rv)raf=requestAnimationFrame(tick)}
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.target===hc)hv=e.isIntersecting;else rv=e.isIntersecting});kick()});
hc&&io.observe(hc);rc&&io.observe(rc);
if(rc){new MutationObserver(sync).observe(S,{attributes:true,subtree:true,attributeFilter:['hidden']});sync()}
addEventListener('deviceorientation',e=>{if(e.gamma!=null)tg=cl(e.gamma/25,-1,1)});
H&&H.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')tg=(e.clientX/innerWidth-.5)*2});
document.addEventListener('visibilitychange',kick);
})();
