// The Wingman figure that moves down the page with you.
// The app's 3D athlete and its skeleton (assets/athlete-skin.js, packed by pack_skin.py from the app's
// athlete.wfig and athlete.wrig) posed with the app's own exercise keyframes (FigureMovement.swift).
// Where it stands comes from "slots" in the page: the hero stage, the pinned lift story, a spot off to the
// right while the rest of the page reads, and the closing section. Scrolling moves it from slot to slot,
// and inside the lift story the scroll drives each rep.
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv=$('#figLayer'),shadow=$('#figShadow');
const gl=cv&&cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});
const fail=e=>{document.body.classList.add('nogl');if(e)console.warn('figure',e)};
if(!gl){fail();return}

// ---------- poses (the app's FigurePose and FigureMovement, ported) ----------
// Degrees about x, then y, then z, in the parent's frame. The figure faces +Z with its left at +X.
class Pose{constructor(t,pl){this.t=Object.assign({},t||{});this.pl=pl||0}
  plant(){const p=new Pose(this.t,1);return p}
  set(j,v){const p=new Pose(this.t,this.pl);p.t[j]=v;return p}
  both(j,v){const p=new Pose(this.t,this.pl);p.t[j+'L']=v;p.t[j+'R']=[v[0],-v[1],-v[2]];return p}
  grip(){return this.both('finger1',[0,0,-50]).both('finger2',[0,0,-70]).both('finger3',[0,0,-45]).both('thumb1',[0,0,-20]).both('thumb2',[0,0,-35])}}
const mix=(a,b,t)=>{const o={};for(const k of new Set([...Object.keys(a.t),...Object.keys(b.t)])){const x=a.t[k]||[0,0,0],y=b.t[k]||[0,0,0];o[k]=[x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t,x[2]+(y[2]-x[2])*t]}return new Pose(o,a.pl+(b.pl-a.pl)*t)};
const stand=new Pose();
const stride=(l,t,arms,bent)=>{let p=stand.grip().set('hip'+l,[-28,0,0]).set('knee'+l,[8,0,0]).set('ankle'+l,[-8,0,0])
  .set('hip'+t,[18,0,0]).set('knee'+t,[22,0,0]).set('ankle'+t,[15,0,0]).set('toes'+t,[-20,0,0]);
  p=p.set('shoulder'+l,[arms,0,l==='L'?6:-6]).set('shoulder'+t,[-arms,0,t==='L'?6:-6]);return bent?p.both('elbow',[-85,0,0]):p};
// Hands: on top of the app's keyframes, each bar lift turns the forearm and sets the wrist so the fingers wrap
// the bar (worked out with a small solver from the skeleton), and the squat's arms hold a bar across the upper back.
const over=p=>p.both('forearm',[0,-88,0]).both('wrist',[-4,0,-2]);
const sqArms=p=>p.both('shoulder',[78,110,95]).both('elbow',[-123,0,0]).both('forearm',[0,-8,0]).both('wrist',[-30,0,-7]);
// Solved paths (solve_paths.js), top of the rep to the bottom (the press: shoulders to overhead), nine steps each:
// the squat keeps its feet where they are with the knees out over the toes; the deadlift and curl keep the bar
// just in front of the legs; the press keeps the hands in one place on the bar as it goes up past the face.
const PATHS={"squat":[{"pelvis":[0,0,0],"spine1":[0,0,0],"spine2":[0,0,0],"neck":[0,0,0],"head":[0,0,0],"hip*":[-14.4,27.5,4.8],"knee*":[26.9,0,0],"ankle*":[-10.2,-20.1,0.3]},{"pelvis":[3.75,0,0],"spine1":[0.625,0,0],"spine2":[0.625,0,0],"neck":[-1.75,0,0],"head":[-1,0,0],"hip*":[-30.2,20.9,3],"knee*":[47.5,0,0],"ankle*":[-20.1,-14.5,0]},{"pelvis":[7.5,0,0],"spine1":[1.25,0,0],"spine2":[1.25,0,0],"neck":[-3.5,0,0],"head":[-2,0,0],"hip*":[-43.1,17.8,1.7],"knee*":[62.1,0,0],"ankle*":[-25.8,-11.6,0.5]},{"pelvis":[11.25,0,0],"spine1":[1.875,0,0],"spine2":[1.875,0,0],"neck":[-5.25,0,0],"head":[-3,0,0],"hip*":[-54.9,16.1,0.6],"knee*":[73.7,0,0],"ankle*":[-30.6,-9.7,4.9]},{"pelvis":[15,0,0],"spine1":[2.5,0,0],"spine2":[2.5,0,0],"neck":[-7,0,0],"head":[-4,0,0],"hip*":[-66.2,15,-0.4],"knee*":[83.6,0,0],"ankle*":[-32.3,-9,0.5]},{"pelvis":[18.75,0,0],"spine1":[3.125,0,0],"spine2":[3.125,0,0],"neck":[-8.75,0,0],"head":[-5,0,0],"hip*":[-77.2,14.3,-1.4],"knee*":[92.3,0,0],"ankle*":[-33.6,-8.6,-0.9]},{"pelvis":[22.5,0,0],"spine1":[3.75,0,0],"spine2":[3.75,0,0],"neck":[-10.5,0,0],"head":[-6,0,0],"hip*":[-88.3,13.6,-2.4],"knee*":[100.1,0,0],"ankle*":[-33.6,-8.6,-4.9]},{"pelvis":[26.25,0,0],"spine1":[4.375,0,0],"spine2":[4.375,0,0],"neck":[-12.25,0,0],"head":[-7,0,0],"hip*":[-99.4,13,-3.4],"knee*":[107,0,0],"ankle*":[-35.1,-6.1,9.4]},{"pelvis":[30,0,0],"spine1":[5,0,0],"spine2":[5,0,0],"neck":[-14,0,0],"head":[-8,0,0],"hip*":[-110.8,12.4,-4.5],"knee*":[113.1,0,0],"ankle*":[-32.8,-7,2.1]}],"deadlift":[{"pelvis":[0,0,0],"spine1":[0,0,0],"spine2":[0,0,0],"neck":[0,0,0],"hip*":[0,0,6],"knee*":[0,0,0],"ankle*":[0,0,0],"shoulder*":[-13,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[6,0,0],"spine1":[0.5,0,0],"spine2":[0.5,0,0],"neck":[-3.1,0,0],"hip*":[-12.2,0,6],"knee*":[8.8,0,0],"ankle*":[-2.5,0,0],"shoulder*":[-14.5,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[12,0,0],"spine1":[1,0,0],"spine2":[1,0,0],"neck":[-6.2,0,0],"hip*":[-24.5,0,6],"knee*":[17.5,0,0],"ankle*":[-5,0,0],"shoulder*":[-17,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[18,0,0],"spine1":[1.5,0,0],"spine2":[1.5,0,0],"neck":[-9.4,0,0],"hip*":[-36.7,0,6],"knee*":[26.3,0,0],"ankle*":[-7.5,0,0],"shoulder*":[-20,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[24,0,0],"spine1":[2,0,0],"spine2":[2,0,0],"neck":[-12.5,0,0],"hip*":[-49,0,6],"knee*":[35,0,0],"ankle*":[-10,0,0],"shoulder*":[-24,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[30,0,0],"spine1":[2.5,0,0],"spine2":[2.5,0,0],"neck":[-15.6,0,0],"hip*":[-61.2,0,6],"knee*":[43.8,0,0],"ankle*":[-12.5,0,0],"shoulder*":[-31,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[36,0,0],"spine1":[3,0,0],"spine2":[3,0,0],"neck":[-18.7,0,0],"hip*":[-73.5,0,6],"knee*":[52.5,0,0],"ankle*":[-15,0,0],"shoulder*":[-38,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[42,0,0],"spine1":[3.5,0,0],"spine2":[3.5,0,0],"neck":[-21.9,0,0],"hip*":[-85.7,0,6],"knee*":[61.3,0,0],"ankle*":[-17.5,0,0],"shoulder*":[-45,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]},{"pelvis":[48,0,0],"spine1":[4,0,0],"spine2":[4,0,0],"neck":[-25,0,0],"hip*":[-98,0,6],"knee*":[70,0,0],"ankle*":[-20,0,0],"shoulder*":[-53,0,6],"forearm*":[0,-88,0],"wrist*":[-4,0,-2]}],"curl":[{"shoulder*":[-11,0,6],"elbow*":[-6,0,0],"forearm*":[0,90,0],"wrist*":[5,0,6]},{"shoulder*":[-5.5,0,6],"elbow*":[-22.7,0,0],"forearm*":[0,90,0],"wrist*":[3.8,0,3.3]},{"shoulder*":[-6.5,0,6],"elbow*":[-39.5,0,0],"forearm*":[0,90,0],"wrist*":[2.5,0,0.5]},{"shoulder*":[-7.5,0,6],"elbow*":[-56.2,0,0],"forearm*":[0,90,0],"wrist*":[1.3,0,-2.2]},{"shoulder*":[-9,0,6],"elbow*":[-73,0,0],"forearm*":[0,90,0],"wrist*":[0,0,-5]},{"shoulder*":[-10,0,6],"elbow*":[-89.7,0,0],"forearm*":[0,90,0],"wrist*":[-1.2,0,-7.7]},{"shoulder*":[-11.5,0,6],"elbow*":[-106.5,0,0],"forearm*":[0,90,0],"wrist*":[-2.5,0,-10.5]},{"shoulder*":[-12.5,0,6],"elbow*":[-123.2,0,0],"forearm*":[0,90,0],"wrist*":[-3.7,0,-13.2]},{"shoulder*":[-14,0,6],"elbow*":[-140,0,0],"forearm*":[0,90,0],"wrist*":[-5,0,-16]}],"press":[{"clavicle*":[0,0,0],"neck":[0,0,0],"shoulder*":[-26.5,30,30],"elbow*":[-121.9,0,0],"forearm*":[0,-46.3,0],"wrist*":[8.3,0,-28.6]},{"clavicle*":[0,0,0],"neck":[-2.7,0,0],"shoulder*":[-35.8,30,30],"elbow*":[-114.5,0,0],"forearm*":[0,-52.1,0],"wrist*":[9.6,0,0.1]},{"clavicle*":[0,0,0],"neck":[-4.9,0,0],"shoulder*":[-49.3,30,30],"elbow*":[-101.7,0,0],"forearm*":[0,-58.6,0],"wrist*":[14.7,0,27.4]},{"clavicle*":[0,0,0.7],"neck":[-6.5,0,0],"shoulder*":[-62.5,34.1,30],"elbow*":[-90.7,0,0],"forearm*":[0,-56,0],"wrist*":[17.5,0,30]},{"clavicle*":[0,0,4.4],"neck":[-7,0,0],"shoulder*":[-70.5,40.5,30],"elbow*":[-80.7,0,0],"forearm*":[0,-48.9,0],"wrist*":[17.2,0,30]},{"clavicle*":[0,0,9.8],"neck":[-6.5,0,0],"shoulder*":[-74.5,51,30],"elbow*":[-74.3,0,0],"forearm*":[0,-38.7,0],"wrist*":[17.4,0,30]},{"clavicle*":[0,0,15.6],"neck":[-4.9,0,0],"shoulder*":[-77.1,63.2,30],"elbow*":[-65.3,0,0],"forearm*":[0,-25.9,0],"wrist*":[13.8,0,30]},{"clavicle*":[0,0,20.1],"neck":[-2.7,0,0],"shoulder*":[-82.3,72.7,30],"elbow*":[-48.4,0,0],"forearm*":[0,-12.6,0],"wrist*":[3.1,0,30]},{"clavicle*":[0,0,22],"neck":[0,0,0],"shoulder*":[-89.9,76.9,36.3],"elbow*":[-16.8,0,0],"forearm*":[0,1.1,0],"wrist*":[-15.6,0,30]}],"lunge":[{"pelvis":[4,0,0],"hipL":[-36.1,1.7,-2.7],"kneeL":[24.8,0,0],"ankleL":[7.2,2.2,-5.2],"hipR":[14.2,5.9,3.9],"kneeR":[2.2,0,0],"ankleR":[-16.3,-5.2,-12.4]},{"pelvis":[4,0,0],"hipL":[-43.1,0.7,-2.4],"kneeL":[37.9,0,0],"ankleL":[0.6,5.5,-11.3],"hipR":[3.8,-3.6,0.8],"kneeR":[23.6,0,0],"ankleR":[-31.6,3.2,-1.9]},{"pelvis":[4,0,0],"hipL":[-48.2,-0.2,-2.1],"kneeL":[47.4,0,0],"ankleL":[-3.1,-0.3,2.8],"hipR":[-2,-1.2,1.7],"kneeR":[36.8,0,0],"ankleR":[-38.9,0.8,1.1]},{"pelvis":[4,0,0],"hipL":[-52.7,-0.6,-2.1],"kneeL":[55.2,0,0],"ankleL":[-6.7,2.7,-3.8],"hipR":[-5.8,-1.1,1.8],"kneeR":[46.2,0,0],"ankleR":[-44.4,-0.4,-2.5]},{"pelvis":[4,0,0],"hipL":[-56.7,-0.6,-2.2],"kneeL":[62.1,0,0],"ankleL":[-9.3,0.5,2.8],"hipR":[-8.9,-1.1,1.9],"kneeR":[54,0,0],"ankleR":[-49,-1.8,-5.2]},{"pelvis":[4,0,0],"hipL":[-60.5,-0.7,-2.2],"kneeL":[68.4,0,0],"ankleL":[-11.9,2.2,-3],"hipR":[-11.3,-1,2],"kneeR":[60.7,0,0],"ankleR":[-53.3,1.6,3.1]},{"pelvis":[4,0,0],"hipL":[-64,-0.7,-2.3],"kneeL":[74.1,0,0],"ankleL":[-14.2,2.3,-3.8],"hipR":[-13.5,-1.1,2],"kneeR":[66.8,0,0],"ankleR":[-57.3,0.2,-0.2]},{"pelvis":[4,0,0],"hipL":[-67.4,-0.8,-2.3],"kneeL":[79.5,0,0],"ankleL":[-16,1.6,0],"hipR":[-15.2,-1.1,2.1],"kneeR":[72.3,0,0],"ankleR":[-61.2,-2,-3.2]},{"pelvis":[4,0,0],"hipL":[-70.8,-0.9,-2.4],"kneeL":[84.5,0,0],"ankleL":[-17.8,1.8,-1.4],"hipR":[-16.8,-1.3,2.1],"kneeR":[77.5,0,0],"ankleR":[-64.8,0.2,-0.4]}]};
const fromPath=(o,pl)=>{let p=new Pose({},pl).grip();for(const k in o)p=k.endsWith('*')?p.both(k.slice(0,-1),o[k]):p.set(k,o[k]);return p};
const MV={
 squat:{path:PATHS.squat.map(o=>sqArms(fromPath(o,1))),b:[1.6,1.1]},
 deadlift:{path:PATHS.deadlift.map(o=>fromPath(o,1)),b:[1.5,1.2]},
 press:{path:PATHS.press.map(o=>fromPath(o,0)),b:[1.3,1.6]},
 curl:{path:PATHS.curl.map(o=>fromPath(o,0)),b:[1.1,1.5]},
 row:{k:[stand.set('pelvis',[45,0,0]).set('neck',[-25,0,0]).both('hip',[-60,0,4]).both('knee',[25,0,0]).both('ankle',[-10,0,0]).grip().both('shoulder',[-45,0,6]).both('forearm',[0,-86,0]).both('wrist',[-4,0,0]),
   stand.set('pelvis',[45,0,0]).set('neck',[-25,0,0]).both('hip',[-60,0,4]).both('knee',[25,0,0]).both('ankle',[-10,0,0]).grip().both('shoulder',[8,0,14]).both('elbow',[-55,0,0]).both('forearm',[0,-75,0]).both('wrist',[-9,0,25])],b:[1,1.4]},
 lunge:{path:PATHS.lunge.map(o=>new Pose(o,1)),b:[1.4,1.1]},
 run:{k:[stride('L','R',40,1).set('pelvis',[8,0,0]).set('hipL',[-50,0,0]).set('kneeL',[60,0,0]).set('hipR',[25,0,0]).set('kneeR',[90,0,0]),
   stride('R','L',40,1).set('pelvis',[8,0,0]).set('hipR',[-50,0,0]).set('kneeR',[60,0,0]).set('hipL',[25,0,0]).set('kneeL',[90,0,0])],b:[.38,.38]},
 walk:{k:[stride('L','R',18,0),stride('R','L',18,0)],b:[.55,.55]}};
const cycle=m=>m.b.reduce((a,b)=>a+b,0);
const ease=u=>u*u*(3-2*u);
const poseAt=(m,time)=>{let t=((time%cycle(m))+cycle(m))%cycle(m);
  if(m.path){const u=t<m.b[0]?ease(t/m.b[0]):1-ease((t-m.b[0])/m.b[1]),x=Math.min(.9999,Math.max(0,u))*(m.path.length-1),i=Math.floor(x);return mix(m.path[i],m.path[i+1],x-i)}
  for(let i=0;i<m.b.length;i++){if(t<=m.b[i]||i===m.b.length-1){const u=Math.min(1,t/m.b[i]),e=u*u*(3-2*u);return mix(m.k[i],m.k[(i+1)%m.k.length],e)}t-=m.b[i]}return m.k[0]};
const cheer=stand.both('clavicle',[0,0,22]).both('shoulder',[0,90,133]).both('elbow',[-8,0,0]);

// muscles: 1 traps 2 shoulders 3 chest 4 biceps 5 triceps 6 forearms 7 abs 8 obliques 9 back 10 lower back 11 glutes 12 quads 13 hamstrings 14 calves
const HERO=[
 ['Bench press, set 3','190 lb','Chest, shoulders, triceps',{3:1,2:.5,5:.5}],
 ['Barbell row, set 2','155 lb','Back, biceps, rear shoulders',{9:1,1:.6,4:.5,10:.35,6:.3}],
 ['Back squat, set 4','245 lb','Quads, glutes, hamstrings',{12:1,11:.7,13:.4,10:.3}],
 ['Romanian deadlift, set 1','205 lb','Hamstrings, glutes, lower back',{13:1,11:.8,10:.6}],
 ['Dumbbell curl, set 2','35 lb','Biceps, forearms',{4:1,6:.55}],
 ['Overhead press, set 3','95 lb','Shoulders, triceps, traps',{2:1,5:.5,1:.5}],
 ['Cable crunch, set 1','70 lb','Abs, obliques',{7:1,8:.6}],
 ['Standing calf raise, set 2','180 lb','Calves',{14:1}]];
// The lift story, one chapter per pane: movement, view (degrees, positive shows the figure's left side),
// reps across the chapter, lit muscles, and the bar's plates (radius, count) if it holds one.
const CH=[
 {m:'squat',view:42,reps:2,glow:{12:1,11:.75,13:.4,10:.3},bar:{r:.225,n:2}},
 {m:'deadlift',view:68,reps:2,glow:{13:1,11:.9,10:.8,9:.5,1:.4,6:.35,12:.35},bar:{r:.215,n:3}},
 {m:'row',view:62,reps:2,glow:{9:1,1:.6,4:.55,10:.35,6:.3},bar:{r:.2,n:1}},
 {m:'press',view:24,reps:2,rest:1,glow:{2:1,5:.6,1:.55,3:.2},bar:{r:.17,n:1}},
 {m:'curl',view:52,reps:2,glow:{4:1,6:.6},bar:{r:.13,n:1}},
 {m:'lunge',view:66,reps:2,glow:{12:1,11:.85,13:.45,14:.3}},
 {m:'run',view:68,reps:0,glow:{12:.8,13:.85,14:1,11:.6,7:.25}}];

// ---------- the figure ----------
new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='assets/athlete-skin.js';
  sc.onload=()=>{const t=atob(window.WM_SKIN),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);delete window.WM_SKIN;ok(u.buffer)};
  sc.onerror=no;document.body.appendChild(sc)}).then(start).catch(fail);

const NAMES=['pelvis','spine1','spine2','chest','neck','head','clavicleL','shoulderL','elbowL','forearmL','wristL','finger1L','finger2L','finger3L','thumb1L','thumb2L','hipL','kneeL','ankleL','toesL','clavicleR','shoulderR','elbowR','forearmR','wristR','finger1R','finger2R','finger3R','thumb1R','thumb2R','hipR','kneeR','ankleR','toesR'];

function start(buf){
  const dv=new DataView(buf),nv=dv.getUint32(4,true),nf=dv.getUint32(8,true),nj=dv.getUint32(12,true);
  const lo=[0,1,2].map(i=>dv.getFloat32(16+i*4,true)),hi=[0,1,2].map(i=>dv.getFloat32(28+i*4,true));
  let o=40;const par=[],rest=[];
  for(let j=0;j<nj;j++){par.push(dv.getInt32(o,true));rest.push([dv.getFloat32(o+4,true),dv.getFloat32(o+8,true),dv.getFloat32(o+12,true)]);o+=16}
  const q=new Uint16Array(buf.slice(o,o+nv*6));o+=nv*6;
  const mu=new Uint8Array(buf,o,nv*4);o+=nv*4;
  const bi=new Uint8Array(buf,o,nv*4);o+=nv*4;
  const bw=new Uint8Array(buf,o,nv*4);o+=nv*4;
  const big=nv>65535;if(big&&!gl.getExtension('OES_element_index_uint'))return fail('no uint index');
  const F=big?new Uint32Array(buf.slice(o,o+nf*12)):new Uint16Array(buf.slice(o,o+nf*6));
  const RP=new Float32Array(nv*3),RN=new Float32Array(nv*3);
  for(let i=0;i<nv*3;i++){const k=i%3;RP[i]=lo[k]+q[i]/65535*(hi[k]-lo[k])}
  for(let f=0;f<nf*3;f+=3){const a=F[f]*3,b=F[f+1]*3,c=F[f+2]*3;
    const ux=RP[b]-RP[a],uy=RP[b+1]-RP[a+1],uz=RP[b+2]-RP[a+2],wx=RP[c]-RP[a],wy=RP[c+1]-RP[a+1],wz=RP[c+2]-RP[a+2];
    const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;for(const v of[a,b,c]){RN[v]+=nx;RN[v+1]+=ny;RN[v+2]+=nz}}
  for(let i=0;i<nv*3;i+=3){const l=Math.hypot(RN[i],RN[i+1],RN[i+2])||1;RN[i]/=l;RN[i+1]/=l;RN[i+2]/=l}
  // The drawn look needs two sets of surface directions: the fine shape, and the broad forms. Where they part
  // ways is a crease, and the shader draws a line along it (as the app's neon figure does).
  const nb=Array.from({length:nv},()=>[]);
  for(let f=0;f<nf*3;f+=3){const a=F[f],b=F[f+1],c=F[f+2];nb[a].push(b,c);nb[b].push(a,c);nb[c].push(a,b)}
  const smooth=(src,passes)=>{let cur=src;for(let p=0;p<passes;p++){const out=new Float32Array(nv*3);
    for(let i=0;i<nv;i++){let x=cur[i*3],y=cur[i*3+1],z=cur[i*3+2];const l=nb[i];for(let k=0;k<l.length;k++){const j=l[k]*3;x+=cur[j]*.5;y+=cur[j+1]*.5;z+=cur[j+2]*.5}
      const d=Math.hypot(x,y,z)||1;out[i*3]=x/d;out[i*3+1]=y/d;out[i*3+2]=z/d}cur=out}return cur};
  const RF=smooth(RN,2),RB=smooth(RF,10);
  // calm the head: fewer lines on the face and hair
  for(let i=0;i<nv;i++){const hd=Math.min(1,Math.max(0,(RP[i*3+1]-1.5)/.05))*.6;if(!hd)continue;
    let x=RF[i*3]+(RB[i*3]-RF[i*3])*hd,y=RF[i*3+1]+(RB[i*3+1]-RF[i*3+1])*hd,z=RF[i*3+2]+(RB[i*3+2]-RF[i*3+2])*hd;const d=Math.hypot(x,y,z)||1;RF[i*3]=x/d;RF[i*3+1]=y/d;RF[i*3+2]=z/d}
  const floorY=Math.min(...rest.map(r=>r[1]));
  const J=n=>NAMES.indexOf(n);

  // --- skeleton maths: rotation matrices (row-major 3x3) and bone transforms ---
  const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  const qax=(ang,x,y,z)=>{const s=Math.sin(ang/2);return[x*s,y*s,z*s,Math.cos(ang/2)]};
  const D=Math.PI/180;
  const turn=d=>{const qq=qmul(qmul(qax(d[2]*D,0,0,1),qax(d[1]*D,0,1,0)),qax(d[0]*D,1,0,0));const[x,y,z,w]=qq;
    return[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w), 2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w), 2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]};
  const mm=(a,b)=>[a[0]*b[0]+a[1]*b[3]+a[2]*b[6],a[0]*b[1]+a[1]*b[4]+a[2]*b[7],a[0]*b[2]+a[1]*b[5]+a[2]*b[8],
    a[3]*b[0]+a[4]*b[3]+a[5]*b[6],a[3]*b[1]+a[4]*b[4]+a[5]*b[7],a[3]*b[2]+a[4]*b[5]+a[5]*b[8],
    a[6]*b[0]+a[7]*b[3]+a[8]*b[6],a[6]*b[1]+a[7]*b[4]+a[8]*b[7],a[6]*b[2]+a[7]*b[5]+a[8]*b[8]];
  const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
  const S=new Float32Array(nj*12),GR=[],GT=[];
  // Poses the bones and sets the feet on the floor; fills S with each bone's skinning transform.
  function pose(p){
    for(let j=0;j<nj;j++){const R=turn(p.t[NAMES[j]]||[0,0,0]),pj=par[j];
      if(pj<0){GR[j]=R;GT[j]=rest[j].slice()}
      else{GR[j]=mm(GR[pj],R);const d=mv(GR[pj],[rest[j][0]-rest[pj][0],rest[j][1]-rest[pj][1],rest[j][2]-rest[pj][2]]);GT[j]=[GT[pj][0]+d[0],GT[pj][1]+d[1],GT[pj][2]+d[2]]}}
    let low=Infinity;for(let j=0;j<nj;j++)low=Math.min(low,GT[j][1]);
    const rise=floorY-low;let sx=0,sz=0;
    if(p.pl){const a=J('ankleL'),b=J('ankleR');sx=((rest[a][0]+rest[b][0])-(GT[a][0]+GT[b][0]))/2*p.pl;sz=((rest[a][2]+rest[b][2])-(GT[a][2]+GT[b][2]))/2*p.pl}
    for(let j=0;j<nj;j++){const R=GR[j],r=mv(R,rest[j]),k=j*12;
      S.set(R,k);S[k+9]=GT[j][0]-r[0]+sx;S[k+10]=GT[j][1]-r[1]+rise;S[k+11]=GT[j][2]-r[2]+sz;GT[j][0]+=sx;GT[j][1]+=rise;GT[j][2]+=sz}}
  const PP=new Float32Array(nv*3),PN=new Float32Array(nv*3),PB=new Float32Array(nv*3);
  function skin(){
    for(let v=0;v<nv;v++){const x=RP[v*3],y=RP[v*3+1],z=RP[v*3+2],a=RF[v*3],b=RF[v*3+1],c=RF[v*3+2],a2=RB[v*3],b2=RB[v*3+1],c2=RB[v*3+2];
      let px=0,py=0,pz=0,nx=0,ny=0,nz=0,ex=0,ey=0,ez=0;
      for(let k=0;k<4;k++){const w=bw[v*4+k];if(!w)continue;const s=w/255,m=bi[v*4+k]*12;
        px+=s*(S[m]*x+S[m+1]*y+S[m+2]*z+S[m+9]);py+=s*(S[m+3]*x+S[m+4]*y+S[m+5]*z+S[m+10]);pz+=s*(S[m+6]*x+S[m+7]*y+S[m+8]*z+S[m+11]);
        nx+=s*(S[m]*a+S[m+1]*b+S[m+2]*c);ny+=s*(S[m+3]*a+S[m+4]*b+S[m+5]*c);nz+=s*(S[m+6]*a+S[m+7]*b+S[m+8]*c);
        ex+=s*(S[m]*a2+S[m+1]*b2+S[m+2]*c2);ey+=s*(S[m+3]*a2+S[m+4]*b2+S[m+5]*c2);ez+=s*(S[m+6]*a2+S[m+7]*b2+S[m+8]*c2)}
      PP[v*3]=px;PP[v*3+1]=py;PP[v*3+2]=pz;PN[v*3]=nx;PN[v*3+1]=ny;PN[v*3+2]=nz;PB[v*3]=ex;PB[v*3+1]=ey;PB[v*3+2]=ez}}

  // --- the bar: a steel bar through both hands, with plates ---
  // where the bar sits in a hand: just inside the knuckles, on the palm's side
  const grip=s=>{const k=GT[J('finger1'+s)],o=mv(GR[J('wrist'+s)],[s==='L'?-.022:.022,-.012,0]);return[k[0]+o[0],k[1]+o[1],k[2]+o[2]]};
  function barMesh(bar){
    const L=grip('L'),R=grip('R');let C=[(L[0]+R[0])/2,(L[1]+R[1])/2,(L[2]+R[2])/2];
    let d=[L[0]-R[0],L[1]-R[1],L[2]-R[2]];const n=Math.hypot(...d)||1;d=d.map(x=>x/n);
    // a side vector not along the bar, for the round sections
    let u=Math.abs(d[1])<.9?[0,1,0]:[1,0,0];const dot=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];u=[u[0]-dot*d[0],u[1]-dot*d[1],u[2]-dot*d[2]];
    const ul=Math.hypot(...u);u=u.map(x=>x/ul);const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const pos=[],nrm=[],col=[];const at=(s,a,r)=>[C[0]+d[0]*s+(u[0]*Math.cos(a)+w[0]*Math.sin(a))*r,C[1]+d[1]*s+(u[1]*Math.cos(a)+w[1]*Math.sin(a))*r,C[2]+d[2]*s+(u[2]*Math.cos(a)+w[2]*Math.sin(a))*r];
    const rad=a=>[u[0]*Math.cos(a)+w[0]*Math.sin(a),u[1]*Math.cos(a)+w[1]*Math.sin(a),u[2]*Math.cos(a)+w[2]*Math.sin(a)];
    const tri=(p,n,c)=>{pos.push(...p);nrm.push(...n);col.push(...c)};
    const cyl=(s0,s1,r,c,seg)=>{for(let i=0;i<seg;i++){const a0=i/seg*2*Math.PI,a1=(i+1)/seg*2*Math.PI,n0=rad(a0),n1=rad(a1);
      const p00=at(s0,a0,r),p01=at(s0,a1,r),p10=at(s1,a0,r),p11=at(s1,a1,r);
      tri(p00,n0,c);tri(p10,n0,c);tri(p11,n1,c);tri(p00,n0,c);tri(p11,n1,c);tri(p01,n1,c);
      const e0=at(s0,0,0),e1=at(s1,0,0),m=d.map(x=>-x);
      tri(e0,m,c);tri(p01,m,c);tri(p00,m,c);tri(e1,d,c);tri(p10,d,c);tri(p11,d,c)}};
    const steel=[.03,.006,.027],sleeve=[.04,.008,.035],plate=[.007,.002,.0065];
    cyl(-1.1,1.1,.0145,steel,10);
    for(const sg of[1,-1]){cyl(sg>0?.66:-1.08,sg>0?1.08:-.66,.025,sleeve,12);
      for(let i=0;i<bar.n;i++){const a=.68+i*.058,b=a+.05;cyl(sg>0?a:-b,sg>0?b:-a,bar.r,plate,30);cyl(sg>0?a-.006:-b-.006,sg>0?a:-b,bar.r*.36,sleeve,16)}}
    return{pos:new Float32Array(pos),nrm:new Float32Array(nrm),col:new Float32Array(col)}}

  // --- WebGL ---
  const deriv=!!gl.getExtension('OES_standard_derivatives');
  const VS=`attribute vec3 p,n,nb2,col;attribute vec4 m;uniform float c,s,prop;uniform vec4 box;uniform mat4 proj;uniform float hot[15];
  varying vec3 vn,vb,vq,vc;varying float vh,vp;
  void main(){vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vq=q;vn=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vb=vec3(c*nb2.x+s*nb2.z,nb2.y,-s*nb2.x+c*nb2.z);vc=col;vp=prop;
   vh=prop>.5?0.:hot[int(m.x+.5)]*m.y/255.+hot[int(m.z+.5)]*m.w/255.;
   vec4 g=proj*vec4(q,1.);g.xy=g.xy*box.zw+box.xy*g.w;gl_Position=g;}`;
  // The app's neon drawing (FigureStyle.neonLines): no light, a dark body drawn in glowing lines, pale at the
  // core and magenta around, with lit muscles filled with their own light.
  const FS=(deriv?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;varying vec3 vn,vb,vq,vc;varying float vh,vp;uniform float pulse;
  void main(){float h=clamp(vh,0.,1.),lit=smoothstep(.06,.4,h),working=smoothstep(.45,.9,h);
   vec3 tint=vp>.5?vc:mix(vec3(.20,.022,.17),vec3(.76,.03,.58),working)*lit;
   vec3 toEye=normalize(vec3(0.,.9,4.4)-vq),fine=normalize(vn),broad=normalize(vb);
   if(dot(fine,toEye)<0.)fine=-fine;if(dot(broad,toEye)<0.)broad=-broad;
   float facing=dot(fine,toEye);
   ${deriv?`float pixel=max(length(dFdx(vq.xy)),length(dFdy(vq.xy)));
   float slope=max(length(vec2(dFdx(facing),dFdy(facing))),.0001),away=facing/slope*pixel;
   float width=max(.0045,1.6*pixel),edge=1.-smoothstep(width-pixel,width+pixel,away);
   vec2 lean=fine.xy-broad.xy,lX=vec2(dFdx(lean.x),dFdy(lean.x)),lY=vec2(dFdx(lean.y),dFdy(lean.y));
   float inner=.7*width;
   float aX=1.-smoothstep(inner-pixel,inner+pixel,abs(lean.x)/max(length(lX),.00001)*pixel);
   float aY=1.-smoothstep(inner-pixel,inner+pixel,abs(lean.y)/max(length(lY),.00001)*pixel);
   float hX=smoothstep(8.,26.,-lX.x/pixel),hY=smoothstep(8.,26.,-lY.y/pixel);
   float groove=vp>.5?0.:max(aX*hX,aY*hY)*smoothstep(.2,.45,facing)*.85;
   float line=max(edge,groove);`:`float line=1.-smoothstep(.12,.3,facing);`}
   float bloom=1.-smoothstep(0.,.55,facing);
   vec3 magenta=vec3(.74,.07,.56),pale=vec3(1.,.66,.93);
   vec3 stroke=mix(magenta,pale,line)*line+magenta*bloom*bloom*.12;
   float P=.55*(.33+1.67*pulse);
   vec3 fill=tint*(.35+.65*facing*facing)*(vp>.5?1.:.5+working*P);
   vec3 colr=vec3(.010,.011,.017)+fill*(1.-.7*line)+stroke*(1.+.5*working*P);
   gl_FragColor=vec4(pow(colr,vec3(1./2.2)),1.);}`;
  const sh=(t,src)=>{const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw gl.getProgramInfoLog(pr);gl.useProgram(pr);
  const A=n=>gl.getAttribLocation(pr,n),aP=A('p'),aN=A('n'),aB=A('nb2'),aM=A('m'),aC=A('col');
  const buf3=(data,usage)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage);return b};
  const bP=buf3(PP,gl.DYNAMIC_DRAW),bN=buf3(PN,gl.DYNAMIC_DRAW),bB=buf3(PB,gl.DYNAMIC_DRAW),bM=buf3(new Float32Array(mu),gl.STATIC_DRAW);
  const xP=gl.createBuffer(),xN=gl.createBuffer(),xC=gl.createBuffer();
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,F,gl.STATIC_DRAW);
  const U=n=>gl.getUniformLocation(pr,n),uProj=U('proj'),uC=U('c'),uS=U('s'),uH=U('hot'),uPu=U('pulse'),uBox=U('box'),uProp=U('prop');
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  // camera 4.4 m away, looking at hip height; the frame shows about 2.24 m top to bottom
  {const f=1/Math.tan(.25),nr=.5,fr=10,a=(fr+nr)/(nr-fr),b=2*fr*nr/(nr-fr),z=-4.4,ty=-.9;
   gl.uniformMatrix4fv(uProj,false,new Float32Array([f,0,0,0, 0,f,0,0, 0,0,a,-1, 0,f*ty,a*z+b,-z]))}
  const HALF=4.4*Math.tan(.25);
  let W=0,H=0,dpr=1;
  const size=()=>{dpr=Math.min(devicePixelRatio||1,1.75);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);gl.viewport(0,0,cv.width,cv.height);dirty=true};
  let dirty=true;addEventListener('resize',size);size();

  // ---------- where the figure is: slots in the page ----------
  const stage=$('.hero .stage'),story=$('#story'),sSlot=$('#slotStory'),cSlot=$('#slotClose'),panes=$$('#story .pane'),marks=$$('#story .rail i'),fillEl=$('#story .rail b');
  const awayOut=$('#awayOut'),awayIn=$('#awayIn'),chip=$('#chip');
  const mob=()=>W<760;
  const boxOf=(el,dx)=>{const r=el.getBoundingClientRect();return{cx:r.left+r.width*(dx==null?.5:dx),cy:r.top+r.height/2,h:r.height}};
  const glowOf=g=>{const a=new Float32Array(15);for(const k in g)a[k]=g[k];return a};
  const t0=performance.now();let heroShown=-1;
  const runTime=()=>scrollY/280*.38; // one stride per 280 px of scroll
  function heroState(now){
    const t=(now-t0)/1000,PER=6,gi=Math.floor(RM?t/4:(t+PER/2)/PER)%HERO.length;
    if(gi!==heroShown&&chip){heroShown=gi;chip.classList.add('fade');setTimeout(()=>{$('#chEx').textContent=HERO[gi][0];$('#chW').textContent=HERO[gi][1];$('#chM').textContent=HERO[gi][2];chip.classList.remove('fade')},380)}
    return{box:boxOf(stage,mob()?.4:.5),pose:stand,yaw:RM?0:t/(PER*2)*Math.PI*2,glow:glowOf(HERO[gi][3]),op:1,bar:null}}
  let storyP=0;
  function storyState(){
    const r=story.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-H)));storyP=p;
    const n=CH.length,c=Math.min(n-.0001,p*n),k=Math.floor(c),f=c-k,ch=CH[k],m=MV[ch.m];
    let time,yaw=-ch.view*D;
    if(ch.reps){const u=Math.min(1,Math.max(0,(f-.1)/.72));time=RM?m.b[0]*.999:u*ch.reps*cycle(m)}else time=RM?m.b[0]*.5:runTime();
    if(!RM)yaw+=(f-.5)*.2;
    let ps=poseAt(m,time),glow=glowOf(ch.glow),bar=ch.bar||null;
    // the last bit of each chapter turns and sets up for the next lift
    if(!RM&&k<n-1&&f>.82){const s=(f-.82)/.18,e=s*s*(3-2*s),nx=CH[k+1];
      ps=mix(ps,nx.reps?poseAt(MV[nx.m],0):poseAt(MV[nx.m],runTime()),e);yaw=yaw+(-nx.view*D-.1-yaw)*e;
      const g2=glowOf(nx.glow);for(let i=0;i<15;i++)glow[i]+=(g2[i]-glow[i])*e;
      if(e>.5)bar=nx.bar?Object.assign({},nx.bar):null;}
    // panes, course line and the live numbers
    const on=Math.min(n-1,Math.floor(c+.12));
    panes.forEach((el,i)=>el.classList.toggle('on',i===on));marks.forEach((el,i)=>el.classList.toggle('on',i<=on));
    if(fillEl)fillEl.style.transform=`scaleY(${Math.min(1,p*1.02)})`;
    if(ch.rest){const u=Math.min(1,Math.max(0,(f-.1)/.72)),sec=Math.round(90*(1-u)),el=$('#storyRest');if(el)el.textContent=sec>0?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'Go'}
    return{box:boxOf(sSlot),pose:ps,yaw,glow,op:1,bar}}
  function awayOutState(){const b=boxOf(sSlot);return{box:{cx:W+b.h*.45,cy:b.cy,h:b.h},pose:poseAt(MV.run,runTime()),yaw:-68*D,glow:glowOf(CH[CH.length-1].glow),op:1,bar:null}}
  function closeBox(){return W<1000?null:boxOf(cSlot)}
  function awayInState(){const b=closeBox();if(!b)return{box:{cx:W*1.3,cy:H/2,h:H*.7},pose:stand,yaw:0,glow:glowOf({}),op:0,bar:null};
    return{box:{cx:W+b.h*.4,cy:b.cy,h:b.h},pose:poseAt(MV.walk,scrollY/220*.55),yaw:-80*D,glow:glowOf({12:.5,13:.5,14:.6}),op:1,bar:null}}
  function closeState(now){const b=closeBox();if(!b)return{box:{cx:W*1.3,cy:H/2,h:H*.7},pose:stand,yaw:0,glow:glowOf({}),op:0,bar:null};
    const t=(now-t0)/1000;return{box:b,pose:cheer,yaw:RM?-.35:-.35+Math.sin(t*.5)*.25,glow:glowOf({2:.9,3:.7,4:.6,7:.6,12:.7,11:.5,14:.5}),op:1,bar:null}}
  const SL=[{el:stage,f:heroState},{el:sSlot,f:storyState},{el:awayOut,f:awayOutState},{el:awayIn,f:awayInState},{el:cSlot,f:closeState}];
  const anchorY=el=>{const r=el.getBoundingClientRect();return r.top+r.height/2};
  const angDiff=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};

  const DBG=/#fig=/.test(location.hash)?location.hash.slice(5).split(',').map(Number):null;
  const cur=new Float32Array(15);let lastKey='',barData=null,lastBar=null;
  function frame(now){requestAnimationFrame(frame);
    const vc=H/2,ys=SL.map(s=>anchorY(s.el));
    let i=0;while(i<SL.length-2&&ys[i+1]<=vc)i++;
    let t=(vc-ys[i])/((ys[i+1]-ys[i])||1);t=Math.min(1,Math.max(0,t));
    if(RM)t=t<.5?0:1;
    const e=t*t*(3-2*t);
    // the story always updates its panes, even when the figure is elsewhere
    const st=storyState();
    const sa=i===1?st:SL[i].f(now),sb=i+1===1?st:SL[i+1].f(now);
    let s;
    if(e<=0)s=sa;else if(e>=1)s=sb;else s={box:{cx:sa.box.cx+(sb.box.cx-sa.box.cx)*e,cy:sa.box.cy+(sb.box.cy-sa.box.cy)*e,h:sa.box.h+(sb.box.h-sa.box.h)*e},
      pose:mix(sa.pose,sb.pose,e),yaw:sa.yaw+angDiff(sa.yaw,sb.yaw)*e,glow:sa.glow.map((g,j)=>g+(sb.glow[j]-g)*e),
      op:sa.op+(sb.op-sa.op)*e,bar:e<.5?sa.bar:sb.bar};
    if(DBG){const ch=CH[DBG[0]],m=MV[ch.m];s={box:{cx:W/2,cy:H/2,h:H*(DBG[3]||1)},pose:poseAt(m,DBG[1]*cycle(m)),yaw:-DBG[2]*D,glow:glowOf(ch.glow),op:1,bar:ch.bar||null};if(DBG[4])s.box.cy+=DBG[4]*H}
    const visible=s.op>.01&&s.box.cx>-s.box.h*.4&&s.box.cx<W+s.box.h*.4&&s.box.cy>-s.box.h*.6&&s.box.cy<H+s.box.h*.6;
    cv.style.opacity=visible?Math.min(1,s.op).toFixed(3):'0';
    if(shadow){shadow.style.opacity=visible?(s.op*.9).toFixed(3):'0';
      if(visible){const sw=s.box.h*.5;shadow.style.width=sw+'px';shadow.style.height=sw*.24+'px';
        shadow.style.transform=`translate(${(s.box.cx-sw/2).toFixed(1)}px,${(s.box.cy+s.box.h/2*(.9/HALF)-sw*.12).toFixed(1)}px)`}}
    if(!visible)return;
    for(let j=0;j<15;j++)cur[j]+=(s.glow[j]-cur[j])*(RM?1:.12);
    const key=JSON.stringify(s.pose.t)+s.pose.pl;
    if(key!==lastKey){lastKey=key;pose(s.pose);skin();
      gl.bindBuffer(gl.ARRAY_BUFFER,bP);gl.bufferSubData(gl.ARRAY_BUFFER,0,PP);gl.bindBuffer(gl.ARRAY_BUFFER,bN);gl.bufferSubData(gl.ARRAY_BUFFER,0,PN);gl.bindBuffer(gl.ARRAY_BUFFER,bB);gl.bufferSubData(gl.ARRAY_BUFFER,0,PB);lastBar=0}
    const sbar=s.bar||null;if(sbar!==lastBar){lastBar=sbar;barData=sbar?barMesh(sbar):null;
      if(barData){for(const[b,d]of[[xP,barData.pos],[xN,barData.nrm],[xC,barData.col]]){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)}}}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(uBox,2*s.box.cx/W-1,1-2*s.box.cy/H,s.box.h/W,s.box.h/H);
    gl.uniform1f(uC,Math.cos(s.yaw));gl.uniform1f(uS,Math.sin(s.yaw));gl.uniform1fv(uH,cur);gl.uniform1f(uPu,RM?.5:.5+.5*Math.sin(now/1000*2.4));
    const bind=(b,l,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
    gl.uniform1f(uProp,0);bind(bP,aP,3);bind(bN,aN,3);bind(bB,aB,3);bind(bM,aM,4);if(aC>=0){gl.disableVertexAttribArray(aC);gl.vertexAttrib3f(aC,0,0,0)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.drawElements(gl.TRIANGLES,nf*3,big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);
    if(barData){gl.uniform1f(uProp,1);bind(xP,aP,3);bind(xN,aN,3);bind(xN,aB,3);bind(xC,aC,3);gl.disableVertexAttribArray(aM);gl.vertexAttrib4f(aM,0,0,0,0);
      gl.drawArrays(gl.TRIANGLES,0,barData.pos.length/3)}}
  requestAnimationFrame(frame);document.body.classList.add('figlive');
}
})();
