(() => {
'use strict';
const $=id=>document.getElementById(id);
const map=$('map'), dlg=$('result'), angleInput=$('angle');
const bone='四肢骨科', axial='脊柱骨科', ent='耳鼻咽喉科', gut='消化内科', uro='泌尿外科', lung='呼吸与危重症医学科';
const injury='严重外伤、明显变形或大量出血，请立即就医。';
const stroke='若突发剧烈头痛、口角歪斜、说话困难或一侧肢体无力，请立即联系当地急救服务。';
const breathing='若有突发胸痛或明显呼吸困难，请立即联系当地急救服务。';
const abdominal='突发剧烈腹痛、呕血或便血伴头晕，请立即就医。';
const spine='若出现新发双腿无力或大小便控制困难，请立即就医。';
const swelling='单腿突然肿痛请尽快就医；若同时出现胸痛或呼吸困难，请立即联系当地急救服务。';
const sets=[
 ['头面 / 颈部',[
  ['head','头顶 / 前额','神经内科',stroke],['occ','后脑勺','神经内科',stroke],
  ['eye','眼部','眼科','突然视力丧失，请立即就医。'],['ear','耳部',ent],
  ['temple','太阳穴','神经内科',stroke],['jaw','下颌 / 下颌关节','口腔科',injury],['nose','鼻部',ent],['mouth','口腔 / 牙齿','口腔科'],['throat','咽喉',ent,breathing],
  ['nape','后颈',axial,spine]]],
 ['胸腹 / 背腰',[
  ['chest','胸口','心血管内科｜'+lung,breathing],['ribs','肋缘 / 胸侧',lung,breathing],
  ['upper','上腹部',gut,abdominal],['navel','肚脐周围',gut,abdominal],
  ['lower','下腹部','妇科｜泌尿外科｜消化内科',abdominal],
  ['collar','锁骨',bone,injury],['scapula','肩胛骨',bone,injury],['back','肩胛间 / 上背',axial,breathing],['midback','中背',axial,spine],
  ['waist','后腰',axial,spine],['flank','腰侧',axial+'｜'+uro],
  ['glute','臀部',bone,injury],['hip','髋部',bone,injury]]],
 ['肩 / 手臂 / 手',[
  ['shoulder','肩部',bone,injury],['upperarm','上臂',bone,injury],['elbow','肘部',bone,injury],
  ['forearm','前臂',bone,injury],['wrist','手腕',bone,injury],['hand','手掌',bone,injury],['handback','手背',bone,injury],['fingers','手指',bone,injury]]],
 ['腿 / 脚',[
  ['thigh','大腿',bone,injury],['knee','膝盖',bone,injury],['kneeback','膝后窝',bone,swelling],
  ['shin','小腿前侧',bone,swelling],['calf','小腿后侧',bone,swelling],['ankle','脚踝',bone,injury],
  ['achilles','跟腱',bone,injury],['heel','脚跟',bone,injury],['foot','脚背 / 脚趾',bone,injury],['sole','脚底 / 足弓',bone,injury]]],
 ['其他',[
  ['skin','皮肤','皮肤科','若皮疹伴呼吸困难、喉咙紧或嘴唇舌头突然肿胀，请立即求助。'],
  ['child','儿童不适','儿科','若出现呼吸困难、抽搐或意识异常，请立即联系当地急救服务。'],
  ['maternity','孕期不适','产科','若孕期腹痛伴阴道出血，请立即就医。'],['general','说不清部位','内科']]]
];
const info=new Map(sets.flatMap(([,entries])=>entries.map(([k,n,d,w])=>[k,{n,depts:d.split('｜'),w}])));
const anatomy=window.ClinicAnatomy;
const detailRegions=anatomy.extra.flatMap(([,r])=>r), detailByKey=new Map(detailRegions.map(row=>[row[0],row]));
for(const [key,label,parent,structures] of detailRegions)info.set(key,{...info.get(parent),n:label,structures:structures.split(' ')});
const allLists=sets.concat(anatomy.extra.map(([group,rows])=>[group,rows.map(r=>[r[0],r[1]])]));
const english={
 '四肢骨科':'Limb Orthopedics','脊柱骨科':'Spine Orthopedics','耳鼻咽喉科':'Otolaryngology (ENT)','消化内科':'Gastroenterology','泌尿外科':'Urology',
 '神经内科':'Neurology','眼科':'Ophthalmology','口腔科':'Dentistry','心血管内科':'Cardiology','呼吸与危重症医学科':'Pulmonary and Critical Care Medicine',
 '妇科':'Gynecology','皮肤科':'Dermatology','儿科':'Pediatrics','产科':'Obstetrics','内科':'Internal Medicine'
};
const list=$('parts');
allLists.forEach(([name,entries],i)=>{
 const dd=document.createElement('details'); if(i===0)dd.open=true;
 const sum=document.createElement('summary'); sum.textContent=name;dd.append(sum);
 const row=document.createElement('div');row.className='parts';dd.append(row);
 entries.forEach(([key,label])=>{const b=document.createElement('button');b.type='button';b.dataset.part=key;b.textContent=label;row.append(b);});
 list.append(dd);
});
// Cross-sections in model space: [height, center x, width radius, depth radius, center depth].
const slices=[], coarse=[], markers=[], relief=[];
const N=48, tau=Math.PI*2;
// Monotone cubic cross-sections round the silhouette without overshooting a joint.
function smoothRows(src){
 const all=[], layers=[];
 const val=(rows,i,k)=>rows[i][k]??0;
 const slope=(i,k)=>(val(src,i+1,k)-val(src,i,k))/(src[i+1][0]-src[i][0]);
 function tangent(i,k){
  if(i===0)return slope(0,k);if(i===src.length-1)return slope(i-1,k);
  const l=slope(i-1,k), r=slope(i,k);return l*r>0?2*l*r/(l+r):0;
 }
 for(let i=0;i<src.length-1;i++){
   const h=src[i+1][0]-src[i][0], kmax=Math.max(2,Math.ceil(h/8));
   for(let j=0;j<kmax;j++){
    const t=j/kmax,t2=t*t,t3=t2*t;
    all.push([src[i][0]+t*h,...[1,2,3,4].map(k=>(2*t3-3*t2+1)*val(src,i,k)+(t3-2*t2+t)*h*tangent(i,k)+(-2*t3+3*t2)*val(src,i+1,k)+(t3-t2)*h*tangent(i+1,k))]); layers.push(i);
   }
 }
 all.push(src[src.length-1]);return [all,layers];
}
function tube(rows,bands,side=0,form=''){
 const [detail,mapping]=smoothRows(rows);
 function generate(input,src,n,output){
  const rings=input.map(([y,x,rx,rz,z=0])=>Array.from({length:n},(_,i)=>{
   const a=i*tau/n, ca=Math.cos(a), sa=Math.sin(a);
   let depth=z+rz*sa;
   if(form==='head'&&sa>0){
    const center=Math.max(0,1-Math.abs(ca)*2.6);
    const nose=Math.max(0,1-((y-54)/13)**2)*6.4;
    const cheek=Math.max(0,1-Math.abs(y-52)/19)*Math.max(0,1-Math.abs(Math.abs(ca)-.45)*3);
    depth+=center*center*nose+cheek*1.4;
   }
   return [x+rx*ca,y,depth];
  }));
  for(let j=0;j<input.length-1;j++)for(let i=0;i<n;i++){
   const k=(i+1)%n,a=(i+.5)*tau/n,nx=Math.cos(a),nz=Math.sin(a),band=bands[src?src[j]:j];
   const key=typeof band==='function'?band(nx,nz):band;
   if(key)output.push({ring:[rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k]],key,nx,nz,side});
  }
 }
 generate(detail,mapping,N,slices); generate(rows,null,20,coarse);
}
const frontBack=(f,b)=>(x,z)=>z>=0?f:b;
const trunk1=(x,z)=>Math.abs(x)>.68?'ribs':z>=0?'chest':'back';
const trunk2=(x,z)=>Math.abs(x)>.71?'flank':z>=0?'navel':'waist';
tube([[10,0,1,2,-1],[12,0,9,10,-1],[16,0,15,14,-1],[22,0,20,17,-1],[30,0,22,19,-1],[39,0,22,19,-1],[46,0,21,18,0],[55,0,20,17,1],[62,0,18,16,2],[68,0,15,14,3],[73,0,10,10,4],[76,0,5,6,4]],
 Array.from({length:11},(_,i)=>i<5?frontBack('head','occ'):(x,z)=>Math.abs(x)>.91?'ear':z<0?'occ':i<7?'eye':i<9?'nose':'mouth'),0,'head');
function line(points,normal,color,width,opacity=1){relief.push({points,normal,color,width,opacity});}
for(const t of [-1,1]){
 const mirrored=ps=>ps.map(([x,y,z])=>[x*t,y,z]);
 const front=[t*.21,1];
 tube([[42,t*20.4,.8,1,-1],[46,t*22.3,2.8,3,0],[52,t*22.2,2.4,3,0],[57,t*20.5,1,1.8,0]],['ear','ear','ear']);
 line(mirrored([[4.5,40,19.2],[8.2,38.7,18.4],[12,38.6,16.6],[15.5,40.1,14.7]]),front,'#794937',.86,.78);
 line(mirrored([[4.7,46.2,19.8],[7.4,44.6,19.0],[11,44.9,17.7],[14.1,46.3,15.4],[10.7,46.8,17.6],[7.6,46.7,19.0],[4.7,46.2,19.8]]),front,'#734638',.66,.82);
 line(mirrored([[9.4,45.5,19.5],[9.4,46.4,19.5]]),front,'#4e3b32',1.28,.94);
 line(mirrored([[1.2,56.2,24.7],[2.6,57.2,23],[4.8,56.8,21.7]]),front,'#8c5546',.63,.78);
 line(mirrored([[22.7,47.4,2],[23.9,50,2.1],[22.7,53.8,2.1]]),[t,.25],'#a26753',.75,.78);
 line(mirrored([[6,107,19.7],[15,104,18.6],[28,105,15.3],[39,108,11.7]]),front,'#ab7860',1.0,.42);
 line(mirrored([[9,112,-22.4],[19,119,-21],[26,129,-18.6],[19,138,-17.8]]),[t*.13,-1],'#a7775c',1.05,.43);
 for(const k of [-2.5,0,2.6]){
  line(mirrored([[81.5+k,249,7.2],[82.5+k*.83,254,6.5],[83+k*.53,260,4.5]]),front,'#ac7760',.67,.59);
  line(mirrored([[29+k*1.52,412,28],[29+k*1.5,416,27]]),front,'#ac7760',.70,.64);
 }
}
line([[-6,64,18.8],[-2.4,63.5,20.1],[0,63.9,20.9],[2.4,63.5,20.1],[6,64,18.8]],[0,1],'#9e5f55',.89,.78);
line([[0,113,-23],[0,135,-21.8],[0,161,-19.3],[0,182,-18.5]],[0,-1],'#ad785f',.86,.40);
line([[-1.2,192,18.8],[0,193,19.2],[1.2,192,18.8]],[0,1],'#9a6350',.88,.57);
tube([[67,0,10,10],[82,0,11,10],[94,0,17,12]],[frontBack('throat','nape'),frontBack('throat','nape')]);
tube([[89,0,15,12],[98,0,39,18],[112,0,46,22],[147,0,38,19],[163,0,33,17],[185,0,30,17],[208,0,38,20],[229,0,41,23],[249,0,38,18],[259,0,27,12],[264,0,15,7]],
 [trunk1,trunk1,trunk1,trunk1,frontBack('upper','midback'),trunk2,(x,z)=>Math.abs(x)>.70?'hip':z>=0?'lower':'waist',(x,z)=>Math.abs(x)>.70?'hip':z>=0?'lower':'glute',frontBack('lower','glute'),frontBack('lower','glute')]);
for(const side of [-1,1]){
 const sym=rows=>rows.map(([y,x,a,b,z])=>[y,x*side,a,b,z]);
 tube(sym([[95,38,2,4],[102,42,11,12],[118,47,13,13],[133,52,10,12],[153,58,8,10],[172,63,8,10],[183,65,8,10],[206,72,7,9],[222,76,5.8,7],[232,78,5.6,7],[246,81,8,8],[256,82,7,7],[269,83,2,3]]),
  ['shoulder','shoulder','shoulder','upperarm','upperarm','elbow','forearm','forearm','wrist','hand','hand','fingers'],side);
 tube(sym([[235,19,16,13],[248,23,20,19],[273,23,18,16],[296,24,15,13],[314,25,12,12],[325,25,12,12],[342,26,14,12],[370,27,9,8],[388,27,7,7],[398,27,7,7]]),
  ['hip','thigh','thigh','thigh',frontBack('knee','kneeback'),frontBack('shin','calf'),frontBack('shin','calf'),frontBack('shin','calf'),'ankle'],side);
 tube(sym([[388,27,6,6],[398,27,9,9,1],[405,28,11,16,7],[416,29,12,19,9],[420,29,10,15,9]]),
  ['ankle',frontBack('foot','heel'),frontBack('foot','heel'),frontBack('foot','heel')],side);
 const limb=[
  ['shoulder',48,113,15],['upperarm',56,147,12],['elbow',64,177,12],
  ['forearm',70,203,11],['wrist',77,226,8],['hand',81,244,10],['fingers',83,262,6],
  ['hip',33,238,19],['thigh',24,280,18],['knee',25,320,14],
  ['shin',26,354,12],['ankle',27,392,9],['foot',29,411,29]];
 for(const [k,x,y,z] of limb){
  markers.push({key:k,p:[side*x,y,z],nx:side*.22,nz:1,side});
  const rear={knee:'kneeback',shin:'calf',foot:'heel',hand:'handback'}[k]||k;
  markers.push({key:rear,p:[side*x,y,k==='foot'?-11:-Math.min(z,19)],nx:side*.22,nz:-1,side});
 }
 markers.push({key:'ear',p:[side*23,49,2],nx:side,nz:.5,side:0,fine:true},{key:'eye',p:[side*9,43,19],nx:side*.24,nz:1,side:0,fine:true});
 markers.push(
  {key:'temple',p:[side*19,32,11],nx:side*.72,nz:.72,side,fine:true},
  {key:'jaw',p:[side*14,66,14.5],nx:side*.56,nz:.82,side,fine:true},
  {key:'collar',p:[side*18,104,21],nx:side*.12,nz:1,side},
  {key:'scapula',p:[side*22,126,-21],nx:side*.25,nz:-1,side},
  {key:'achilles',p:[side*27,387,-9],nx:side*.3,nz:-1,side},
  {key:'sole',p:[side*43,414,13],nx:side,nz:.09,side});
 for(const [key,x,y,z] of [['shoulder',59,112,1],['elbow',73,177,2],['wrist',84,226,2],['knee',38,321,4],['ankle',35,393,1]])markers.push({key,p:[side*x,y,z],nx:side,nz:0,side,sideOnly:true});
 markers.push({key:'ribs' ,p:[side*39,153,9],nx:side*.85,nz:.5,side},{key:'flank',p:[side*33,193,9],nx:side*.85,nz:.5,side});
}
for(const [key,y,z,fine=false] of [['head',29,20],['occ',33,-21],['nose',54,26,true],['mouth',65,21,true],['throat',84,13],['nape',84,-13],['chest',131,24],['upper',173,19],['navel',196,18],['lower',223,24],['back',127,-24],['midback',171,-19],['waist',205,-22],['glute',239,-25]])markers.push({key,p:[0,y,z],nx:0,nz:Math.sign(z),side:0,fine});
const crops={body:[0,0,300,437],head:[98,7,104,110],torso:[53,82,194,187],legs:[75,231,150,201],feet:[86,377,128,50],leftHand:[187,179,68,72],rightHand:[45,179,68,72]};
const handZoom=()=>zoom==='leftHand'||zoom==='rightHand';
function crop(){
 if(!handZoom())return crops[zoom];
 const side=zoom==='leftHand'?1:-1,r=yaw*Math.PI/180;
 return [150+side*69*Math.cos(r)+6*Math.sin(r)-34,179,68,72];
}
const organCanvas=$('organCanvas'), structureCanvas=$('structureCanvas'), shell=map.parentElement;
let organMesh=null,atlasMode=false,organSelected=null, detailAngle=15, atlasToken=0, atlasPending=null, previewActive=null,previewDrag=null;
function applyAtlas(){
 shell.classList.toggle('atlas-on',atlasMode&&!!organMesh);
 organCanvas.classList.toggle('ready',atlasMode&&!!organMesh);
 $('atlasHint').hidden=!atlasMode;
 $('atlasHint').textContent=organMesh?'显示部分主要器官；位置为教学示意。也可点圆点查看对应结构。':'正在加载器官图谱…';
 $('skinMode').setAttribute('aria-pressed',String(!atlasMode));
 $('atlasMode').setAttribute('aria-pressed',String(atlasMode));
}
function setAtlas(on){
 atlasMode=on;applyAtlas();paint();
 if(!on||organMesh||atlasPending)return;
 atlasPending=window.ClinicAtlas.get('organ').then(mesh=>{organMesh=mesh;applyAtlas();paint();}).catch(()=>{if(atlasMode)$('atlasHint').textContent='器官图谱暂时无法加载，仍可点部位查看名称。';}).finally(()=>{atlasPending=null;});
}
$('skinMode').onclick=()=>setAtlas(false);
$('atlasMode').onclick=()=>setAtlas(true);
function showStructure(code){
 const row=anatomy.structure[code];if(!row)return;
 const [cn,en,id]=row; const serial=++atlasToken;
 for(const b of $('structureChips').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.structure===code));
 organSelected=id===undefined||id>=7?null:id;
 if(atlasMode)paint();
 $('structureViewer').hidden=true;previewActive=null;
 $('structureDesc').textContent=id===undefined?'此结构提供名称定位，未附独立 3D 网格。':'正在加载教学图谱…';
 if(id===undefined)return;
 const type=id<7?'organ':'bone';
 window.ClinicAtlas.get(type).then(mesh=>{
   if(serial!==atlasToken)return;
   if(!mesh.buckets.has(id))throw Error('Structure unavailable');
   previewActive={mesh,id};detailAngle=15;$('structureAngle').value='15';$('structureViewer').hidden=false;
   $('structureCaption').textContent=cn+' · '+en;
   const subset={9:'此图仅示肱骨，不含完整肘关节。',23:'此图仅示患区相关掌骨样本。',0:'脑部仅显示源图谱中的部分结构。',6:'仅显示源图谱中的小肠节段。',12:'此图仅示髌骨，不含半月板。',15:'此图仅示距骨，不含韧带。',19:'此图示骶尾部骨性结构。',22:'此图仅示下颌骨。',24:'此图仅示跖骨。',25:'此图示部分肋骨，不含肌肉。',26:'此图示部分腕骨。',27:'此图示右手指骨样本。',28:'此图示右足趾骨样本。'};
   $('structureDesc').textContent=subset[id]||(id<7?'图谱仅供学习，不是个人影像。':'骨骼图谱仅显示该区域的骨性结构，不含软组织。');
   requestAnimationFrame(renderPreview);
 }).catch(()=>{if(serial===atlasToken){$('structureViewer').hidden=true;$('structureDesc').textContent='此结构的 3D 图谱暂不可用。';}});
}
function renderPreview(){
 if(!previewActive||$('structureViewer').hidden||!dlg.open)return;
 window.ClinicAtlas.render(structureCanvas,previewActive.mesh,{only:previewActive.id,angle:detailAngle,moving:!!previewDrag});
}
$('structureAngle').oninput=e=>{detailAngle=Number(e.target.value);renderPreview();};
structureCanvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;previewDrag={x:e.clientX,angle:detailAngle,id:e.pointerId};structureCanvas.setPointerCapture(e.pointerId);};
structureCanvas.onpointermove=e=>{if(previewDrag?.id!==e.pointerId)return;detailAngle=((previewDrag.angle+(e.clientX-previewDrag.x)*1.75)%360+360)%360;$('structureAngle').value=String(Math.round(detailAngle));renderPreview();};
structureCanvas.onpointerup=structureCanvas.onpointercancel=()=>{previewDrag=null;renderPreview();};
function showStructures(key){
 const structures=(info.get(key)?.structures||anatomy.base[key]?.split(' ')||[]).filter(id=>anatomy.structure[id]);
 const host=$('structureChips');host.replaceChildren();
 $('structurePanel').hidden=!structures.length;
 organSelected=null;previewActive=null;atlasToken++;$('structureViewer').hidden=true;
 for(const code of structures){
  const [cn,en]=anatomy.structure[code],btn=document.createElement('button'),name=document.createElement('b'),sub=document.createElement('span');
  btn.type='button';btn.dataset.structure=code;btn.setAttribute('aria-pressed','false');name.textContent=cn;sub.textContent=en;sub.lang='en';btn.append(name,sub);host.append(btn);
  btn.onclick=()=>showStructure(code);
 }
 if(structures.length)showStructure(structures.find(k=>anatomy.structure[k][2]!==undefined)||structures[0]);
}
let yaw=0, zoom='body', selected=null,selectedSide=0,last=null,selectedMarker=null, camFrame=0, dragFrame=0, rangeFrame=0, gesture=null, suppressUntil=0, endAt360=false;
let activeDots=[], human=null, glow=null, openTick=0, chosenAnchor=null;
const focusState=$('focusState');
function glowFor(key,side,desired){
 if(!human||!key)return null;
 const candidates=(detailByKey.has(key)?getDetailedMarkers():human.markers).filter(m=>m.key===key&&(!side||m.side===side));
 if(!candidates.length)return null;
 const r=yaw*Math.PI/180,c=Math.cos(r),n=Math.sin(r);
 const rank=m=>-m.nx*n+m.nz*c;
 const p=(desired||candidates.sort((a,b)=>rank(b)-rank(a))[0]).p;
 const radius=detailByKey.get(key)?.[4]==='hands'?6.8:['eye','nose','mouth','temple','jaw','ear','fingers','sole','wrist','ankle'].includes(key)?10.5:['head','occ','throat','nape','elbow','knee','kneeback'].includes(key)?16:22;
 return [p[0],p[1],p[2],radius];
} const canvas=$('humanCanvas');
const norm=a=>((a%360)+360)%360;
function view(raw=norm(yaw)){return raw<=25||raw>=335?'正面':raw>=155&&raw<=205?'背面':raw<180?'右侧':'左侧';}
const caption=$('caption'), scopes=$('scopes');
let detailCache=null;
function getDetailedMarkers(){
 if(detailCache)return detailCache;
 const real=human?.markers||markers, result=[];
 const handKeys=['thumb','index','middle','ring','little'];
 for(const [key,label,parent,struct,scope,p,pair] of detailRegions){
  if(p){
   const [x,y,z,facing]=p;
   for(const side of pair?[-1,1]:[0])result.push({key,p:[side?Math.abs(x)*side:x,y,z],nx:side*.2,nz:facing,side,scope,detail:true});
   continue;
  }
  const facing=['upperArmBack','elbowBack','forearmBack','wristBack'].includes(key)?-1:1;
  if(handKeys.includes(key)||['bigToe','otherToes'].includes(key)){
   const actual=real.filter(m=>m.key===key);
   if(actual.length){result.push(...actual.map(p=>({...p,scope,detail:true})));continue;}
   const j=handKeys.indexOf(key);if(j<0)continue;
   for(const side of [-1,1]){
    const anchor=real.find(m=>m.key==='fingers'&&m.side===side&&m.nz===1);if(!anchor)continue;
    const [x,y,z]=anchor.p;
    result.push({key,p:[x+side*[-11,-6,-1,3.4,7.6][j],y+[-17,-7,-3,-5,-10][j],z+3],nx:side*.17,nz:1,side,scope,detail:true});
   }
   continue;
  }
  if(['upperArmFront','upperArmBack','elbowFront','elbowBack','forearmFront','forearmBack','wristPalm','wristBack','innerAnkle','outerAnkle','instep','bigToe','otherToes','ball'].includes(key)){
   for(const m of real.filter(m=>m.key===parent&&m.nz===facing&&m.side)){
    const [x,y,z]=m.p, shift=key==='innerAnkle'?-7:key==='outerAnkle'?7:key==='bigToe'?-7:key==='otherToes'?6:0;
    const down=key==='bigToe'||key==='otherToes'?2:key==='instep'?-7:0;
    result.push({...m,key,p:[x+shift*m.side,y+down,z+.8*facing],scope,detail:true});
   }
  }
 }
 detailCache=result;return result;
}
function paint(moving=false){
 const rad=yaw*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),box=crop();
 const cv=box.join(' ');if(map.getAttribute('viewBox')!==cv)map.setAttribute('viewBox',cv);
 const project=([x,y,z])=>[150+x*c+z*s,y,-x*s+z*c];
 const faces=[];
 if(!human)for(const f of moving?coarse:slices){
  const normal=-f.nx*s+f.nz*c;
  if(normal<-.24)continue;
  const q=f.ring.map(project);
  const depth=q.reduce((acc,p)=>acc+p[2],0)/4;
  const h=f.key===selected&&(selectedSide===0||f.side===selectedSide);
  const light=Math.max(0,normal*.53+(f.nx*c+f.nz*s)*-.30),v=Math.max(0,Math.min(.88,light));
  const smooth=Math.pow(v,.74);
  const cloth=f.ring.every(p=>p[1]>=207&&p[1]<=269)&&['lower','glute','hip','waist','thigh'].includes(f.key);
  const rgb=h?[36+24*smooth,166+32*smooth,208+32*smooth]:cloth?[28+20*smooth,42+24*smooth,64+28*smooth]:[174+90*smooth,112+102*smooth,88+99*smooth];
  const color='rgb('+rgb.map(n=>Math.round(n)).join(',')+')';
  faces.push({depth, html:'<polygon data-part="'+f.key+'" '+(f.side?'data-side="'+f.side+'" ':'')+'fill="'+color+'" stroke="'+color+'" stroke-width=".82" points="'+q.map(v=>v[0].toFixed(1)+','+v[1].toFixed(1)).join(' ')+'"/>'});
 }
 if(!human&&!moving)for(const f of relief){
  const visible=-f.normal[0]*s+f.normal[1]*c;
  if(visible<.26)continue;
  const points=f.points.map(project), depth=Math.max(...points.map(p=>p[2]))+.9;
  const op=f.opacity*Math.min(1,(visible-.26)*2.8);
  faces.push({depth,html:'<polyline pointer-events="none" fill="none" stroke="'+f.color+'" stroke-width="'+f.width+'" stroke-opacity="'+op.toFixed(2)+'" stroke-linecap="round" stroke-linejoin="round" points="'+points.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ')+'"/>'});
 }
 if(human)human.draw(yaw,box,moving,glow);
 if(atlasMode&&organMesh)window.ClinicAtlas.render(organCanvas,organMesh,{angle:yaw,box,moving,highlight:organSelected});
 const spotList=[];
 const activeScope=handZoom()?'hands':zoom;
 const refinements=getDetailedMarkers().filter(m=>m.scope===activeScope || (zoom==='body'&&atlasMode&&['ruq','luq','riliac','liliac','kidneyBack'].includes(m.key)));
 let visibleSet=(human?human.markers:markers).filter(m=>!detailByKey.has(m.key));
 if(zoom==='torso')visibleSet=visibleSet.filter(m=>!['chest','upper','navel','lower','flank'].includes(m.key));
 if(handZoom())visibleSet=visibleSet.filter(m=>m.key!=='fingers'&&m.side===(zoom==='leftHand'?1:-1));
 for(const m of visibleSet.concat(refinements)){
  if(zoom!=='head'&&m.fine)continue;
  if(handZoom()&&m.side!==(zoom==='leftHand'?1:-1))continue;
  if(m.sideOnly ? Math.abs(c)>.37 : (Math.abs(c)<=.37&&['shoulder','elbow','wrist','knee','ankle'].includes(m.key)))continue;
  const vis=-m.nx*s+m.nz*c;
  const [left,top,width,height]=box;
  if(vis<.39 || m.p[1]<top+4 || m.p[1]>top+height-4)continue;
  if(zoom==='body' && ['hand','handback','navel','achilles'].includes(m.key))continue;
  const [x,y,z]=project(m.p);
  if(x<left+1||x>left+width-1)continue;
  spotList.push({m,x,y,z});
 }
 // Nearby markers shrink visually but retain an invisible, larger touch target.
 const compact=handZoom()?1.6:zoom==='head'?1.72:zoom==='body'?4.3:zoom==='feet'?2.0:2.75;
 activeDots=spotList;
 for(const {m,x,y,z} of spotList){
  const side=m.side>0?'左侧':m.side<0?'右侧':'';
  const picked=m.key===selected&&(!selectedSide||m.side===selectedSide);
  const pos=x.toFixed(1)+' '+y.toFixed(1), raw=info.get(m.key).n;
  faces.push({depth:z+2.5,html:'<g class="mark" role="button" tabindex="0" aria-label="'+side+raw+'" aria-pressed="'+picked+'" data-marker="'+m.key+'-'+m.side+'" data-part="'+m.key+'" data-side="'+m.side+'" transform="translate('+pos+')"><circle r="'+(compact+(handZoom()?1.1:3))+'" fill="transparent"/><circle class="visible-dot" r="'+compact+'"/>'+(picked?'<circle class="selected-halo" r="'+(compact+2.0)+'" fill="none"/><circle r="'+(compact*.37)+'" fill="#112c47" pointer-events="none"/>':'')+'</g>'});
 }
 faces.sort((a,b)=>a.depth-b.depth);
 map.innerHTML=(zoom!=='body'?'':'<g aria-hidden="true" pointer-events="none"><ellipse cx="150" cy="426" rx="73" ry="8" fill="#17425a" stroke="#599cbb" stroke-width=".7"/><ellipse cx="150" cy="426" rx="87" ry="10" fill="none" stroke="#72b9d6" stroke-opacity=".65" stroke-width=".8" stroke-dasharray="2 5"/></g>')+faces.map(f=>f.html).join('');
}
function sync(){
 const a=norm(yaw), n=view(a), degrees=endAt360&&yaw===360?360:Math.round(a)%360;
 angleInput.value=String(degrees);
 angleInput.setAttribute('aria-valuetext',n+'，'+degrees+'度');
 $('degrees').textContent=degrees+'°';
 $('ring').style.setProperty('--sweep',degrees+'deg');
 map.setAttribute('aria-label','人体'+n+'，点选不适部位');
 $('front').setAttribute('aria-pressed',String(n==='正面'));
 $('side').setAttribute('aria-pressed',String(n==='右侧'));
 $('left').setAttribute('aria-pressed',String(n==='左侧'));
 $('back').setAttribute('aria-pressed',String(n==='背面'));
 caption.textContent=n+' · 左右拖动旋转，轻点选择部位';
}
function draw(moving=false){paint(moving);sync();}
function rotateTo(to){
 endAt360=false;cancelAnimationFrame(camFrame);const start=yaw,diff=((to-norm(start)+540)%360)-180;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){yaw=start+diff;draw();return;}
 const begin=performance.now();
 function step(t){const f=Math.min(1,(t-begin)/270);yaw=start+diff*(1-(1-f)**3);draw(f<1);if(f<1)camFrame=requestAnimationFrame(step);}
 camFrame=requestAnimationFrame(step);
}
$('front').onclick=()=>rotateTo(0);$('side').onclick=()=>rotateTo(90);$('back').onclick=()=>rotateTo(180);$('left').onclick=()=>rotateTo(270);
angleInput.oninput=()=>{
 cancelAnimationFrame(camFrame);yaw=Number(angleInput.value);endAt360=yaw===360;
 if(!rangeFrame)rangeFrame=requestAnimationFrame(()=>{rangeFrame=0;draw(true);if(yaw===360)angleInput.value='360';});
};
angleInput.onchange=()=>{cancelAnimationFrame(rangeFrame);rangeFrame=0;draw();};
function useScope(key){
 if(!crops[key])return;
 zoom=key;
 for(const z of scopes.querySelectorAll('[data-zoom]'))z.setAttribute('aria-pressed',String(z.dataset.zoom===zoom));
 $('detailZoom').value=['leftHand','rightHand','feet'].includes(key)?key:'';
 draw();
}
scopes.addEventListener('click',e=>{const button=e.target.closest('[data-zoom]');if(button)useScope(button.dataset.zoom);});
$('detailZoom').onchange=e=>{if(e.target.value)useScope(e.target.value);};
map.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 cancelAnimationFrame(camFrame);
 suppressUntil=0;endAt360=false;
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,start:yaw,drag:false};
});
map.addEventListener('pointermove',e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
 if(!gesture.drag){
  if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){gesture=null;return;}
  if(Math.abs(dx)<7)return;
  gesture.drag=true;map.setPointerCapture(e.pointerId);map.classList.add('dragging');
 }
 yaw=norm(gesture.start+dx*(360/Math.max(220,map.getBoundingClientRect().width)));
 if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;draw(true);});
});
function stop(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 if(gesture.drag){suppressUntil=performance.now()+390;cancelAnimationFrame(dragFrame);dragFrame=0;draw();}
 gesture=null;map.classList.remove('dragging');
}
map.addEventListener('pointerup',stop);map.addEventListener('pointercancel',stop);map.addEventListener('lostpointercapture',stop);map.addEventListener('pointerleave',e=>{if(gesture&&!gesture.drag&&e.pointerType==='mouse')stop(e);});
function choose(el,anchor=null,preferredStructure=null){
 const key=el?.dataset.part,entry=info.get(key);
 if(!entry)return;
 selected=key;selectedSide=Number(el.dataset.side||0);last=el;selectedMarker=el.dataset.marker;
 chosenAnchor=anchor||activeDots.find(x=>x.m.key===key&&(!selectedSide||x.m.side===selectedSide))?.m;
 glow=glowFor(selected,selectedSide,chosenAnchor);
 const later=++openTick;
 const prefix=selectedSide>0?'左侧':selectedSide<0?'右侧':'';
 $('part-title').textContent=prefix+entry.n;
 focusState.textContent='已选：'+prefix+entry.n;focusState.classList.add('on');
 $('dept').replaceChildren(...entry.depts.map(n=>{const li=document.createElement('li');li.textContent=n;const en=document.createElement('span');en.className='dept-en';en.lang='en';en.textContent=english[n]||'';if(en.textContent)li.append(en);return li;}));
 $('warning').textContent=entry.w||'';$('warning').hidden=!entry.w;
 paint();showStructures(key);if(preferredStructure)showStructure(preferredStructure);
 if(!dlg.open)window.setTimeout(()=>{if(later===openTick&&!dlg.open){dlg.showModal();$('close').focus();renderPreview();}},120);
}
map.addEventListener('click',e=>{
 if(performance.now()<suppressUntil)return;
 const exact=e.target.closest('[data-part]');
 if(exact){choose(exact);return;}
 // Forgive a small miss outside the silhouette, but never override a precise body hit.
 const matrix=map.getScreenCTM();if(!matrix||!e.detail)return;
 let nearest=null,limit=(e.pointerType==='touch'?18:12)**2;
 for(const point of activeDots){
  const p=new DOMPoint(point.x,point.y).matrixTransform(matrix);
  const d=(p.x-e.clientX)**2+(p.y-e.clientY)**2;
  if(d<limit){nearest=point;limit=d;}
 }
 if(nearest){choose(map.querySelector('[data-marker="'+nearest.m.key+'-'+nearest.m.side+'"]'));return;}
 if(atlasMode&&organMesh){
  const hit=window.ClinicAtlas.hit(organCanvas,e.clientX,e.clientY);
  const target=[['head','brain'],['lungChest','lungs'],['sternal','heart'],['ruq','liver'],['epigastric','stomach'],['kidneyBack','kidneys'],['umbilical','intestines']][hit];
  if(target){choose({dataset:{part:target[0],side:'0'}},null,target[1]);return;}
 }
 if(human){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()), m=human.pick(p.x,p.y,yaw);
  if(m)choose({dataset:{part:m.key,side:String(m.side||0)}},m);
 }
});
map.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(!e.target.closest('[data-part]'))return;e.preventDefault();choose(e.target.closest('[data-part]'));}});
list.addEventListener('click',e=>choose(e.target.closest('[data-part]')));
$('return').onclick=$('close').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{if(last?.isConnected){last.focus();return;}const focus=selectedMarker&&map.querySelector('[data-marker="'+selectedMarker+'"]');(focus||$('front')).focus();});
draw();
canvas.addEventListener('model-redraw',()=>{if(human)human.draw(yaw,crop(),false,glow);if(atlasMode&&organMesh)window.ClinicAtlas.render(organCanvas,organMesh,{angle:yaw,box:crop(),highlight:organSelected});});
canvas.addEventListener('model-fallback',()=>{human=null;canvas.classList.remove('ready');draw();});
if(window.loadClinicHuman)window.loadClinicHuman(canvas,map).then(model=>{human=model;detailCache=null;if(selected)glow=glowFor(selected,selectedSide,null);canvas.classList.add('ready');draw();}).catch(error=>{canvas.dataset.renderNote=String(error.message||error).slice(0,300);});
})();
