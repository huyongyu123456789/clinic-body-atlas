(() => {
'use strict';
const vs=`
attribute vec3 position; attribute vec3 normal; attribute float type;
uniform vec2 rot; uniform vec4 box;
varying vec3 N,P; varying float T;
void main(){
 float c=rot.x,s=rot.y;
 vec3 q=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c);
 N=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
 P=position;T=type;
 gl_Position=vec4((q.x+150.0-box.x)*2.0/box.z-1.0,1.0-(q.y-box.y)*2.0/box.w,-q.z/160.0,1.0);
}`;
const fs=`
precision mediump float;
varying vec3 N,P; varying float T;
uniform vec4 selection;
void main(){
 vec3 n=normalize(N);
 float full=max(0.0,dot(n,normalize(vec3(-.49,-.56,.78))));
 float fill=max(0.0,dot(n,normalize(vec3(.76,.17,.38))));
 float rim=pow(1.0-max(0.0,n.z),2.1)*.13;
 vec3 skin=vec3(.81,.544,.419);
 float yw=(P.y-49.0)/12.0;float warm=exp(-yw*yw)*smoothstep(13.0,29.0,P.z);
 skin+=vec3(.04,-.020,-.015)*warm;
 float yl=(P.y-55.7)/1.55;float lips=exp(-yl*yl)*smoothstep(25.0,29.0,P.z)*(1.0-smoothstep(5.0,8.0,abs(P.x)));
 skin=mix(skin,vec3(.60,.318,.28),lips*.45);
 float yb=(P.y-35.8)/.72;float brow=exp(-yb*yb)*smoothstep(23.0,28.0,P.z)*smoothstep(3.8,5.6,abs(P.x))*(1.0-smoothstep(11.7,14.0,abs(P.x)));
 skin=mix(skin,vec3(.22,.115,.082),brow*.54);
 float hairline=29.0+15.0*(1.0-smoothstep(3.0,26.0,P.z))-1.2*cos(P.x*.19);
 float scalp=(1.0-smoothstep(hairline-.9,hairline+.6,P.y))*smoothstep(4.0,12.0,P.y);
 float hairgrain=sin(P.x*.85+P.y*.39+P.z*.47)*.014;
 skin=mix(skin,vec3(.145+hairgrain,.099+hairgrain,.078+hairgrain),scalp*.98);
 if(T>.5){
  float orbit=length(vec2(abs(P.x)-7.56,P.y-39.65));
  skin=mix(vec3(.91,.88,.81),vec3(.262,.163,.105),1.0-smoothstep(2.05,2.35,orbit));
  skin=mix(skin,vec3(.079,.048,.038),1.0-smoothstep(.83,1.17,orbit));
 }
 // Opaque, full coverage boxer briefs wrap the same mesh on the front, side and rear.
 float waist=182.5+1.05*cos(P.x*.11)+.035*P.z;
 float hem=263.0-2.4*cos(abs(P.x)*.065)+.029*P.z;
 float cloth=smoothstep(waist-.45,waist+.22,P.y)*(1.0-smoothstep(hem-.24,hem+.55,P.y))*(1.0-smoothstep(46.8,50.0,abs(P.x)));
 vec3 fabric=vec3(.104,.167,.233);
 float band=smoothstep(waist,waist+.7,P.y)*(1.0-smoothstep(waist+5.6,waist+6.4,P.y));
 fabric+=vec3(.073,.087,.101)*band;
 fabric+=vec3(.025,.032,.040)*(1.0-smoothstep(.24,1.15,abs(P.y-(hem-2.0))));
 fabric+=vec3(.012)*(.5+.5*sin(P.x*1.5))* (.5+.5*sin(P.y*1.7));
 skin=mix(skin,fabric,cloth);
 vec3 color=skin*(.65+full*.49+fill*.12)+vec3(.17,.29,.40)*rim;
 float picked=(1.0-smoothstep(selection.w*.34,selection.w*.96,length(P-selection.xyz)))*step(.5,selection.w);
 color=mix(color,vec3(.08,.86,.96)*(.81+full*.19),picked*.82);
 gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);
}`;
window.loadClinicHuman=async function(canvas,svg){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
 const ctx=gl?null:canvas.getContext('2d',{alpha:true});if(!gl&&!ctx)throw Error('Graphics unavailable');
 const [mesh,landmarks]=await Promise.all([fetch('human.mesh').then(r=>{if(!r.ok)throw Error('mesh');return r.arrayBuffer();}),fetch('human-landmarks.json?v=atlas2').then(r=>{if(!r.ok)throw Error('landmarks');return r.json();})]);
 const [count,length]=new Uint32Array(mesh,0,2), vert=new Float32Array(mesh,8,count*7), faces=new Uint16Array(mesh,8+count*28,length);
 let rotloc,boxloc,selLoc;
 if(gl){
 const shader=(k,src)=>{const sh=gl.createShader(k);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
 const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,vert,gl.STATIC_DRAW);
 for(const [name,num,offset] of [['position',3,0],['normal',3,12],['type',1,24]]){
  const a=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,num,gl.FLOAT,false,28,offset);
 }
 const idx=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 rotloc=gl.getUniformLocation(prog,'rot');boxloc=gl.getUniformLocation(prog,'box');selLoc=gl.getUniformLocation(prog,'selection');
 }
 const markers=landmarks.map(([key,p,nx,nz,side,fine,sideOnly])=>({key,p,nx,nz,side,fine,sideOnly}));
 let dims=null;
 function measure(key,box,moving){
   if(dims&&dims.key===key)return dims;
   const {width,height}=svg.getBoundingClientRect(), dpr=gl?Math.min(window.devicePixelRatio||1,2.25):Math.min(1.5,(moving?340:660)/Math.max(width,height));
   const w=Math.round(width*dpr),h=Math.round(height*dpr);
   if(w<1||h<1)return null;
   if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
   const s=Math.min(w/box[2],h/box[3]);
   const vw=Math.round(box[2]*s),vh=Math.round(box[3]*s);
   dims={key,w,h,vw,vh};return dims;
 }
 const sx=new Float32Array(count),sy=new Float32Array(count),sz=new Float32Array(count),light=new Float32Array(count);
 let pixel=null,depth=null;
 const clamp=(q,min=0,max=1)=>Math.max(min,Math.min(max,q));
 const sm=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u);};
 const tint=new Float32Array(count*3);
 if(ctx)for(let i=0;i<count;i++){
  const j=i*7,[x,y,z]=[vert[j],vert[j+1],vert[j+2]];
  const warm=Math.exp(-((y-49)**2)/144)*sm(13,29,z),lips=Math.exp(-((y-55.7)**2)/2.4)*sm(25,29,z)*(1-sm(5,8,Math.abs(x)))*.45;
  const brow=Math.exp(-((y-35.8)**2)/.52)*sm(23,28,z)*sm(3.8,5.6,Math.abs(x))*(1-sm(11.7,14,Math.abs(x)))*.54;
  const top=29+15*(1-sm(3,26,z))-1.2*Math.cos(x*.19);
  const scalp=(1-sm(top-.9,top+.6,y))*sm(4,12,y)*.98,g=Math.sin(x*.85+y*.39+z*.47)*.014;
  const mix=(a,b,t)=>a*(1-t)+b*t;
  let r=mix(mix(mix(.81+.04*warm,.60,lips),.22,brow),.145+g,scalp);
  let gr=mix(mix(mix(.544-.02*warm,.318,lips),.115,brow),.099+g,scalp);
  let b=mix(mix(mix(.419-.015*warm,.28,lips),.082,brow),.078+g,scalp);
  if(vert[j+6]>.5){
    const orbit=Math.hypot(Math.abs(x)-7.56,y-39.65), iris=1-sm(2.05,2.35,orbit), pupil=1-sm(.83,1.17,orbit);
    r=mix(mix(.91,.262,iris),.079,pupil);gr=mix(mix(.88,.163,iris),.048,pupil);b=mix(mix(.81,.105,iris),.038,pupil);
  }
  tint.set([r,gr,b],3*i);
 }
 function software(yaw,box,d,selection){
  const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),ox=(d.w-d.vw)/2,oy=(d.h-d.vh)/2,kx=d.vw/box[2],ky=d.vh/box[3];
  if(!pixel||pixel.width!==d.w||pixel.height!==d.h){pixel=ctx.createImageData(d.w,d.h);depth=new Float32Array(d.w*d.h);}
  const rgba=pixel.data;rgba.fill(0);depth.fill(-200);
  for(let i=0;i<count;i++){
   const j=i*7,x=vert[j],y=vert[j+1],z=vert[j+2],nx=vert[j+3]*c+vert[j+5]*s,ny=vert[j+4],nz=-vert[j+3]*s+vert[j+5]*c;
   sx[i]=ox+(150+x*c+z*s-box[0])*kx;sy[i]=oy+(y-box[1])*ky;sz[i]=-x*s+z*c;
   light[i]=.65+.49*Math.max(0,-.455*nx-.519*ny+.723*nz)+.12*Math.max(0,.88*nx+.197*ny+.44*nz);
  }
  for(let i=0;i<faces.length;i+=3){
   const p=faces[i],q=faces[i+1],r=faces[i+2],px=sx[p],py=sy[p],ax=sx[q]-px,ay=sy[q]-py,bx=sx[r]-px,by=sy[r]-py;
   const den=ax*by-bx*ay;if(Math.abs(den)<.0001)continue;
   const x0=Math.max(0,Math.floor(Math.min(px,sx[q],sx[r]))), x1=Math.min(d.w-1,Math.ceil(Math.max(px,sx[q],sx[r])));
   const y0=Math.max(0,Math.floor(Math.min(py,sy[q],sy[r]))), y1=Math.min(d.h-1,Math.ceil(Math.max(py,sy[q],sy[r])));
   const dp=sz[p],dq=sz[q]-dp,dr=sz[r]-dp,lp=light[p],lq=light[q]-lp,lr=light[r]-lp;
   const pr=p*3,qr=q*3,rr=r*3;
   for(let yy=y0;yy<=y1;yy++){
    const dy=yy+.5-py,wy=(yy+.5-oy)/ky+box[1];
    for(let xx=x0;xx<=x1;xx++){
     const dx=xx+.5-px,b=(dx*by-bx*dy)/den,e=(ax*dy-dx*ay)/den,w=1-b-e;
     if(b<-.0001||e<-.0001||w<-.0001)continue;
     const z=dp+b*dq+e*dr,k=yy*d.w+xx;if(z<depth[k])continue;depth[k]=z;
     const screenX=(xx+.5-ox)/kx+box[0]-150,X=screenX*c-z*s,Z=screenX*s+z*c;
     const lt=lp+b*lq+e*lr;let R=tint[pr]*w+tint[qr]*b+tint[rr]*e,G=tint[pr+1]*w+tint[qr+1]*b+tint[rr+1]*e,B=tint[pr+2]*w+tint[qr+2]*b+tint[rr+2]*e;
     if(wy>179&&wy<266&&Math.abs(X)<50){
      const waist=182.5+1.05*Math.cos(X*.11)+.035*Z,hem=263-2.4*Math.cos(Math.abs(X)*.065)+.029*Z;
      if(wy>=waist&&wy<=hem){
       const band=wy<waist+6.0, st=Math.abs(wy-(hem-2))<1.0,grain=.006+.006*Math.sin(X*1.5)*Math.sin(wy*1.7);
       R=.104+(band?.073:0)+(st?.025:0)+grain;G=.167+(band?.087:0)+(st?.032:0)+grain;B=.233+(band?.101:0)+(st?.04:0)+grain;
      }
     }
     const z0=k*4;
     const rr0=selection&&selection[3], qy=selection?Math.abs(wy-selection[1]):0;
     let picked=0;
     if(rr0&&qy<rr0&&Math.abs(X-selection[0])<rr0&&Math.abs(Z-selection[2])<rr0){
      const dist=Math.sqrt((X-selection[0])**2+qy*qy+(Z-selection[2])**2);
      picked=.82*(1-sm(rr0*.34,rr0*.96,dist));
     }
     rgba[z0]=(R*lt*(1-picked)+.08*picked)*255;rgba[z0+1]=(G*lt*(1-picked)+.81*picked)*255;
     rgba[z0+2]=(B*lt*(1-picked)+.93*picked)*255;rgba[z0+3]=255;
    }
   }
  }
  ctx.putImageData(pixel,0,0);
 }
 const api={
  markers,
  draw(yaw,box,moving=false,selection=null){
   if(gl?.isContextLost())return;
   const key=box.join(' ')+(gl?'':String(moving)),d=measure(key,box,moving);if(!d)return;
   if(!gl){software(yaw,box,d,selection);return;}
   const r=yaw*Math.PI/180;
   gl.viewport(0,0,d.w,d.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.viewport(Math.floor((d.w-d.vw)/2),Math.floor((d.h-d.vh)/2),d.vw,d.vh);
   gl.uniform2f(rotloc,Math.cos(r),Math.sin(r));gl.uniform4fv(boxloc,box);gl.uniform4fv(selLoc,selection||[0,0,0,0]);
   gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_SHORT,0);
  },
  pick(x,y,yaw){
   const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   const qx=new Float32Array(count),qz=new Float32Array(count);
   x-=150;
   for(let i=0;i<count;i++){const u=i*7;qx[i]=vert[u]*c+vert[u+2]*s;qz[i]=-vert[u]*s+vert[u+2]*c;}
   let best=-Infinity;
   for(let i=0;i<faces.length;i+=3){
    const u=faces[i],v=faces[i+1],w=faces[i+2],uy=vert[u*7+1],vy=vert[v*7+1],wy=vert[w*7+1];
    if((y<uy&&y<vy&&y<wy)||(y>uy&&y>vy&&y>wy)||(x<qx[u]&&x<qx[v]&&x<qx[w])||(x>qx[u]&&x>qx[v]&&x>qx[w]))continue;
    const ax=qx[v]-qx[u],ay=vy-uy,bx=qx[w]-qx[u],by=wy-uy, det=ax*by-bx*ay;
    if(Math.abs(det)<.00001)continue;
    const dx=x-qx[u],dy=y-uy,b=(dx*by-bx*dy)/det,e=(ax*dy-dx*ay)/det;
    if(b>=0&&e>=0&&b+e<=1)best=Math.max(best,qz[u]*(1-b-e)+qz[v]*b+qz[w]*e);
   }
   if(!Number.isFinite(best))return null;
   const X=x*c-best*s,Z=x*s+best*c;
   let score=Infinity,res=null;
   for(const marker of markers){
    const [mx,my,mz]=marker.p;
    const distance=(mx-X)**2+(my-y)**2+(mz-Z)**2*.66;
    if(distance<score){score=distance;res=marker;}
   }
   return res;
  }
 };
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.dispatchEvent(new Event('model-fallback'));});
 if('ResizeObserver'in window)new ResizeObserver(()=>{dims=null;canvas.dispatchEvent(new Event('model-redraw'));}).observe(svg);
 return api;
};
})();
