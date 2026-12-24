import {CONTINENTS,P,PAYS} from './donnees';
import type {Partie} from './progres';
/** Le détective et le « tout nommer » n'ont pas de temps par question comparable aux autres quiz. */
const AVEC_TEMPS=(p:Partie)=>p.m!=='tout'&&p.m!=='detective';
export interface Resume{parties:number;q:number;ok:number;taux:number;moy:number|null}
export function resume(l:Partie[]):Resume{const q=l.reduce((a,p)=>a+p.n,0),ok=l.reduce((a,p)=>a+p.ok,0);const t=l.filter(AVEC_TEMPS),qt=t.reduce((a,p)=>a+p.n,0);
  return{parties:l.length,q,ok,taux:q?ok/q:0,moy:qt?t.reduce((a,p)=>a+p.s,0)/qt:null}}
export const parMode=(l:Partie[])=>[...new Set(l.map(p=>p.m))].map(m=>({m,...resume(l.filter(p=>p.m===m))})).sort((a,b)=>b.parties-a.parties);
export const parContinent=(l:Partie[])=>CONTINENTS.map(c=>{let q=0,ok=0,qt=0,s=0;for(const p of l){const x=p.c[c];if(!x)continue;q+=x[0];ok+=x[1];if(AVEC_TEMPS(p)){qt+=x[0];s+=x[2]}}return{c,q,ok,taux:q?ok/q:0,moy:qt?s/qt:null}});
/** Écart de réussite entre les dix dernières parties et toutes les précédentes ; null s'il est trop tôt pour comparer. */
export function progression(l:Partie[]):number|null{if(l.length<15)return null;return resume(l.slice(-10)).taux-resume(l.slice(0,-10)).taux}
export interface Reponse{id:string;juste:boolean;ms:number}
/** Bilan d'une série de réponses, prêt à enregistrer. */
export function bilan(r:Reponse[]){const c:Partie['c']={};let b=0,x=0;for(const a of r){x=a.juste?x+1:0;b=Math.max(b,x);const k=P[a.id]?.cont;if(k){const q=c[k]??=[0,0,0];q[0]++;q[1]+=+a.juste;q[2]+=a.ms/1000}}
  for(const k in c)c[k][2]=Math.round(c[k][2]*10)/10;
  const s=r.reduce((a,y)=>a+y.ms,0)/1000;const justes=r.filter(a=>a.juste).map(a=>a.ms/1000);return{n:r.length,ok:justes.length,s:Math.round(s*10)/10,b,c,vite:justes.length?Math.min(...justes):null}}
/** Clé d'une zone : continents dans l'ordre, '' pour le monde entier. */
export const cleZone=(zones:string[])=>{const z=CONTINENTS.filter(c=>zones.includes(c));return z.length===CONTINENTS.length?'':z.join(' + ')};
export const paysDeZone=(zones:string[])=>{const k=cleZone(zones);return k?PAYS.filter(p=>zones.includes(p.cont)):PAYS};
export const secondes=(s:number)=>s<10?`${s.toFixed(1).replace('.',',')} s`:s<60?`${Math.round(s)} s`:`${Math.floor(s/60)} min ${String(Math.round(s%60)%60).padStart(2,'0')}`;
