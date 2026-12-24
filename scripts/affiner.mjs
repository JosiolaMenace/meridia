// Recale une carte historique approchée sur des contours détaillés (côtes et provinces Natural Earth).
// Là où un tracé ancien suit à moins de ~12 km une vraie limite, il la prend ; ailleurs il reste tel quel.
import fs from 'node:fs';
import {geoArea,geoLength} from 'd3-geo';
import mapshaper from 'mapshaper';
import {proprietaires} from './iles.mjs';
import os from 'node:os';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
// Écart toléré, en km : serré entre deux territoires (la bande de Memel fait 19 km), plus large pour un littoral mal tracé.
const R=6371,LARGE=12,VIDE=25;
const sens=r=>{const p={type:'Polygon',coordinates:[r]};return geoArea(p)<2*Math.PI?r:r.slice().reverse()};
const dansAnneau=(r,x,y)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)k=!k}return k};
const boite=r=>r.reduce((q,[x,y])=>[Math.min(q[0],x),Math.min(q[1],y),Math.max(q[2],x),Math.max(q[3],y)],[1e9,1e9,-1e9,-1e9]);
let lacs;
/** Le morceau est-il surtout un lac ? Sondage sur une grille de points. */
function enEau(m){lacs??=JSON.parse(fs.readFileSync('raw/ne/lacs-10m.geojson','utf8')).features.filter(f=>f.geometry&&f.properties.scalerank<=3).flatMap(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(c=>({r:c[0],b:boite(c[0])})));
  const b=boite(m.c[0]),l=lacs.filter(q=>q.b[0]<b[2]&&q.b[2]>b[0]&&q.b[1]<b[3]&&q.b[3]>b[1]);if(!l.length)return false;let n=0,e=0;
  for(let i=.5;i<16;i++)for(let j=.5;j<16;j++){const x=b[0]+(b[2]-b[0])*i/16,y=b[1]+(b[3]-b[1])*j/16;if(!dansAnneau(m.c[0],x,y))continue;n++;if(l.some(q=>dansAnneau(q.r,x,y)))e++}return n>0&&e/n>.5}
let prov;
export const provinces=()=>prov??=mapshaper.applyCommands(`-i in.json -filter 'adm0_a3!="ATA"' -each 'p=this.id,g=adm0_a3,v=name' -filter-fields p,g,v -simplify interval=600 keep-shapes -clean -o out.json format=geojson`,{'in.json':fs.readFileSync('raw/ne/provinces-10m.geojson')}).then(o=>o['out.json']);
/** `fe` : entités {n,s}. Rend une FeatureCollection {n,s} aux contours fins, et un bilan. */
export async function affiner(fe,regle,y){
  const P=await provinces();
  const pre=await mapshaper.applyCommands(`-i h.json -clean overlap-rule=${regle} -dissolve2 n,s -each 'h=this.id' -o h2.json format=geojson`,{'h.json':JSON.stringify({type:'FeatureCollection',features:fe})});
  const hist=JSON.parse(pre['h2.json']).features;const props=hist.map(f=>({n:f.properties.n||null,s:f.properties.s||null}));
  const o=await mapshaper.applyCommands(`-i h.json p.json combine-files -filter-fields h target=h -union target=h,p name=u -explode target=u -o u.json format=geojson target=u`,{'h.json':JSON.stringify({type:'FeatureCollection',features:hist}),'p.json':P});
  const mor=[];for(const f of JSON.parse(o['u.json']).features){if(!f.geometry)continue;const cs=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const c of cs){const a=c.reduce((s,r,i)=>s+(i?-1:1)*geoArea({type:'Polygon',coordinates:[sens(r)]}),0)*R*R;const l=geoLength({type:'MultiLineString',coordinates:c})*R;
      mor.push({h:f.properties.h??null,p:f.properties.p??null,g:f.properties.g,v:f.properties.v,c,a,w:l?2*a/l:0})}}
  const parP=new Map();for(const m of mor)if(m.p!=null)(parP.get(m.p)??parP.set(m.p,[]).get(m.p)).push(m);
  for(const ms of parP.values()){const t={},g={};for(const m of ms){t[m.h]=(t[m.h]??0)+m.a;if(m.w>=LARGE)g[m.h]=(g[m.h]??0)+m.a}
    const max=q=>{let k=null,v=0;for(const x in q)if(x!=='null'&&q[x]>v){v=q[x];k=+x}return k};
    const d=max(g)??max(t);
    for(const m of ms)m.k=d!=null&&m.h!==d&&m.w<(m.h==null?VIDE:LARGE)&&!(m.h!=null&&g.null>t[d])?d:m.h}
  // Terres sans maître dans la source : les grands lacs redeviennent de l'eau, les îles vont à leur puissance (content/iles-epoques.txt).
  const chez=proprietaires(y,props);let eau=0,iles=0;
  for(const m of mor){if(m.p==null||m.k!=null&&props[m.k].n||m.a>12e4&&!enEau(m))continue;if(m.a>800&&enEau(m)){m.eau=true;eau++;continue}
    const q=chez(m.g,m.v,m.c[0][0]);if(!q)continue;let i=props.findIndex(x=>x.n===q.n&&x.s===q.s);if(i<0)i=props.push(q)-1;m.k=i;iles++}
  // Îlot côtier oublié par la source : il suit la côte d'en face si elle est à moins de 30 km et dans le même pays actuel.
  const connus=Map.groupBy(mor.filter(m=>m.p!=null&&m.k!=null&&props[m.k].n),m=>m.g);let ilots=0;
  for(const m of mor){if(m.p==null||m.eau||m.k!=null||m.h!=null||m.a>5000)continue;const b=m.c[0],cx=Math.cos(b[0][1]*Math.PI/180);let d=30/111.2,k=null;
    for(const v of connus.get(m.g)??[]){v.b??=v.c[0].reduce((q,[x,y])=>[Math.min(q[0],x),Math.min(q[1],y),Math.max(q[2],x),Math.max(q[3],y)],[1e9,1e9,-1e9,-1e9]);
      if((v.b[0]-b[0][0])*cx>2||(b[0][0]-v.b[2])*cx>2||v.b[1]-b[0][1]>2||b[0][1]-v.b[3]>2)continue;
      for(const [x,y] of v.c[0])for(let i=0;i<b.length;i+=1+(b.length>>5)){const e=Math.hypot((x-b[i][0])*cx,y-b[i][1]);if(e<d){d=e;k=v.k}}}
    if(k!=null){m.k2=k;ilots++}}
  for(const m of mor)if(m.k2!=null)m.k=m.k2;
  // Une cité-État ou un petit royaume avalé par une province retrouve ses morceaux d'origine.
  const av={},ap={};for(const m of mor)if(m.p!=null){if(m.h!=null)av[m.h]=(av[m.h]??0)+m.a;if(m.k!=null)ap[m.k]=(ap[m.k]??0)+m.a}
  const sauves=new Set(Object.keys(av).filter(h=>props[h].n&&(ap[h]??0)<av[h]*.8).map(Number));
  // Une entité absente des contours détaillés (atoll) garde son tracé d'origine.
  const hors=new Set(props.map((_,h)=>h).filter(h=>!av[h]));
  const out=[];let recale=0,mer=0,vide=0;
  for(const m of mor){let k=m.p==null?(hors.has(m.h)?m.h:m.c[0][0][1]<-60?null:undefined):m.eau?undefined:sauves.has(m.h)?m.h:m.k;
    if(k===undefined){mer+=m.a;continue}if(k!==m.h&&m.h!=null&&m.p!=null)recale+=m.a;if(k==null)vide+=m.a;
    out.push({type:'Feature',properties:k==null?{n:null,s:null}:props[k],geometry:{type:'Polygon',coordinates:m.c}})}
  const fin=await mapshaper.applyCommands(`-i u.json -snap interval=0.00001 -dissolve2 n,s -clean -o out.json format=geojson`,{'u.json':JSON.stringify({type:'FeatureCollection',features:out})});
  return{fc:JSON.parse(fin['out.json']),bilan:{eau,iles,manque:[...chez.manque],recale:Math.round(recale),ilots,mer:Math.round(mer),vide:Math.round(vide),sauves:[...sauves].map(h=>props[h].n),hors:[...hors].map(h=>props[h].n)}}
}

// Chaque époque est indépendante : on les répartit sur quelques fils d'exécution.
if(!isMainThread)parentPort.on('message',async m=>{try{parentPort.postMessage({r:await affiner(m.fe,m.regle,m.y)})}catch(e){parentPort.postMessage({e:String(e?.stack??e)})}});
const file=[],fils=[];const MAX=Math.max(1,Math.min(6,os.availableParallelism()-2));
const suivant=()=>{while(file.length){let w=fils.find(f=>!f.t);if(!w){if(fils.length>=MAX)return;w={w:new Worker(new URL(import.meta.url)),t:null};const f=w;
    f.w.on('message',m=>{const t=f.t;f.t=null;m.e?t.non(new Error(m.e)):t.oui(m.r);suivant()});f.w.on('error',e=>f.t?.non(e));fils.push(f)}
  w.t=file.shift();w.w.postMessage(w.t.m)}};
export const affinerEnParallele=(fe,regle,y)=>new Promise((oui,non)=>{file.push({m:{fe,regle,y},oui,non});suivant()});
export const fermer=()=>Promise.all(fils.map(f=>f.w.terminate()));
