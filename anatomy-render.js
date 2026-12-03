(() => {
'use strict';
const colors=[
 [207,137,181],[215,128,115],[220,82,107],[176,109,75],[217,154,120],[191,88,99],[210,152,120]
];
const cache={};
async function get(key){
 if(cache[key])return cache[key];
 cache[key]=fetch(key+'-atlas.mesh').then(async r=>{
  if(!r.ok)throw Error('Atlas geometry not available.');
  const b=await r.arrayBuffer(),[count,nidx]=new Uint32Array(b,0,2);
  const v=new Float32Array(b,8,count*7),faces=new Uint16Array(b,8+count*28,nidx);
  const buckets=new Map(),limits=new Map(),all=Array.from({length:count},(_,i)=>i);
  for(let i=0;i<faces.length;i+=3){
   const k=v[faces[i]*7+6];if(!buckets.has(k))buckets.set(k,{faces:[],vertices:new Set()});
   const bag=buckets.get(k); for(let j=0;j<3;j++){bag.faces.push(faces[i+j]);bag.vertices.add(faces[i+j]);}
  }
  for(const [k,b] of buckets){
   const lo=[1e5,1e5,1e5],hi=[-1e5,-1e5,-1e5];
   for(const id of b.vertices)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[id*7+j]);hi[j]=Math.max(hi[j],v[id*7+j]);}
   limits.set(k,[lo,hi]);
  }
  return {count,v,faces,buckets,limits,all};
 }).catch(e=>{delete cache[key];throw e;});
 return cache[key];
}
function render(canvas,mesh,{angle=0,box=null,only=null,highlight=null,moving=false}={}){
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)return false;
 const {width,height}=canvas.getBoundingClientRect();
 if(width<1||height<1)return false;
 const dpr=Math.min(1.45,(moving?280:510)/Math.max(width,height)),W=Math.max(1,Math.round(width*dpr)),H=Math.max(1,Math.round(height*dpr));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 let memo=canvas.__anatomy;
 if(!memo||memo.w!==W||memo.h!==H||memo.n!==mesh.count){
  memo={w:W,h:H,n:mesh.count,pixel:ctx.createImageData(W,H),depth:new Float32Array(W*H),owner:new Int16Array(W*H),x:new Float32Array(mesh.count),y:new Float32Array(mesh.count),z:new Float32Array(mesh.count),light:new Float32Array(mesh.count)};
  canvas.__anatomy=memo;
 }
 const single=only===null?null:mesh.buckets.get(only);
 if(only!==null&&!single)return false;
 const {v}=mesh,faces=single?single.faces:mesh.faces,verts=single?single.vertices:mesh.all;
 const out=memo.pixel.data,depth=memo.depth,px=memo.x,py=memo.y,pz=memo.z,light=memo.light;
 out.fill(0);depth.fill(-1e5);memo.owner.fill(-1);
 let cx=0,cy=0,cz=0,project,ox=0,oy=0;
 if(box){
  project=Math.min(W/box[2],H/box[3]);ox=(W-box[2]*project)/2+(150-box[0])*project;oy=(H-box[3]*project)/2-box[1]*project;
 }else{
  const [lo,hi]=mesh.limits.get(only);
  cx=(lo[0]+hi[0])/2;cy=(lo[1]+hi[1])/2;cz=(lo[2]+hi[2])/2;
  const span=Math.max(Math.hypot(hi[0]-lo[0],hi[2]-lo[2]),1);
  project=.81*Math.min(W/span,H/Math.max(1,hi[1]-lo[1]));ox=W/2;oy=H/2;
 }
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 for(const i of verts){
  const k=i*7,x=v[k]-cx,y=v[k+1]-cy,z=v[k+2]-cz;
  px[i]=ox+(x*c+z*s)*project;py[i]=oy+y*project;pz[i]=-x*s+z*c;
  const nx=v[k+3]*c+v[k+5]*s,ny=v[k+4],nz=-v[k+3]*s+v[k+5]*c;
  light[i]=.56+.49*Math.max(0,-nx*.44-ny*.52+nz*.73)+.20*Math.max(0,nx*.78+ny*.22+nz*.36);
 }
 for(let i=0;i<faces.length;i+=3){
  const p=faces[i],q=faces[i+1],r=faces[i+2],xx=px[p],yy=py[p];
  const ax=px[q]-xx,ay=py[q]-yy,bx=px[r]-xx,by=py[r]-yy,det=ax*by-bx*ay;
  if(Math.abs(det)<.00005)continue;
  const loX=Math.max(0,Math.floor(Math.min(xx,px[q],px[r]))),hiX=Math.min(W-1,Math.ceil(Math.max(xx,px[q],px[r])));
  const loY=Math.max(0,Math.floor(Math.min(yy,py[q],py[r]))),hiY=Math.min(H-1,Math.ceil(Math.max(yy,py[q],py[r])));
  const tag=v[p*7+6],orig=colors[tag]||[229,215,185],sel=highlight===tag;
  const opacity=highlight===null||sel?255:168;
  const zk=pz[p],za=pz[q]-zk,zb=pz[r]-zk,k=light[p],ka=light[q]-k,kb=light[r]-k;
  const cr=sel?Math.min(orig[0]+25,255):orig[0],cg=sel?Math.min(orig[1]+28,255):orig[1],cb=sel?Math.min(orig[2]+30,255):orig[2];
  for(let y=loY;y<=hiY;y++){
   const dy=y+.5-yy;
   for(let x=loX;x<=hiX;x++){
    const dx=x+.5-xx,u=(dx*by-bx*dy)/det,w=(ax*dy-dx*ay)/det;
    if(u<0||w<0||u+w>1)continue;
    const z=zk+u*za+w*zb, t=y*W+x;
    if(z<=depth[t])continue;depth[t]=z;memo.owner[t]=tag;
    const shade=k+u*ka+w*kb,i0=t*4;
    out[i0]=cr*shade;out[i0+1]=cg*shade;out[i0+2]=cb*shade;out[i0+3]=opacity;
   }
  }
 }
 ctx.putImageData(memo.pixel,0,0);return true;
}
function hit(canvas,x,y){
 const m=canvas.__anatomy;if(!m)return -1;
 const r=canvas.getBoundingClientRect();
 const xx=Math.floor((x-r.left)*m.w/r.width),yy=Math.floor((y-r.top)*m.h/r.height);
 if(xx<0||yy<0||xx>=m.w||yy>=m.h)return -1;
 return m.owner[yy*m.w+xx];
}
window.ClinicAtlas={get,render,hit};
})();
