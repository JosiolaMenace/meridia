import {PAYS,P,FICHES,ANCIENS,EPOQUES,CHRONO,distanceKm,popTxt,anTxt,type Pays} from './donnees';
import {revele} from './texte';
import type {Savoir} from './progres';
export type Mode='lieu'|'nom'|'cap'|'capinv'|'drap'|'forme'|'epoque'|'ancien'|'perso'|'event'|'duel'|'mix';
export interface Question{type:Exclude<Mode,'mix'>;id:string;titre:string;sous?:string;choix?:{v:string;t?:string;img?:string}[];juste:string;savoir?:Savoir;img?:string;epoque?:string;expl?:string}
export const melange=<T,>(a:T[],r=Math.random)=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
export const hasard=<T,>(a:T[],r=Math.random)=>a[Math.floor(r()*a.length)];
export function graine(s:string){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
/** Mauvaises réponses plausibles : les pays les plus proches, avec un peu de hasard. */
export function leurres(id:string,n=3,pool:string[]=PAYS.map(p=>p.id)):string[]{
  const pres=pool.filter(x=>x!==id).sort((a,b)=>distanceKm(id,a)-distanceKm(id,b)).slice(0,Math.max(n+1,9));
  return melange(pres).slice(0,n)}
/** Dans un quiz limité à une zone, les mauvaises réponses en viennent aussi : sinon l'intrus se verrait. */
const faux=(id:string,zone?:string[])=>leurres(id,3,zone&&zone.length>=4?zone:undefined);
const pays4=(id:string,zone?:string[])=>melange([id,...faux(id,zone)]).map(v=>({v,t:P[v].nom}));
export function question(type:Exclude<Mode,'mix'>,id:string,zone?:string[]):Question{
  const p=P[id],f=FICHES[id];
  switch(type){
    case'lieu':return{type,id,titre:p.nom,sous:'Clique sur ce pays',juste:id,savoir:'lieu',expl:f.loc};
    case'nom':return{type,id,titre:'Quel est ce pays ?',choix:pays4(id,zone),juste:id,savoir:'lieu',expl:f.loc};
    case'forme':return{type,id,titre:'À qui est cette silhouette ?',choix:pays4(id,zone),juste:id,expl:f.loc};
    case'cap':return{type,id,titre:p.nom,sous:'Quelle est sa capitale ?',choix:melange([id,...faux(id,zone)]).map(v=>({v,t:FICHES[v].cap})),juste:id,savoir:'cap',expl:f.mcap};
    case'capinv':return{type,id,titre:f.cap,sous:'De quel pays est-ce la capitale ?',choix:pays4(id,zone),juste:id,savoir:'cap',expl:f.mcap};
    case'drap':return{type,id,titre:'À quel pays appartient ce drapeau ?',img:`./flags/${id}.svg`,choix:pays4(id,zone),juste:id,savoir:'drap'};
    case'ancien':{const a=hasard(ANCIENS.filter(a=>a.p===id));const autres=melange([...new Set(ANCIENS.map(a=>a.p))].filter(x=>x!==id&&!P[id].vois.includes(x)&&!memeDrapeau(a,x))).sort((x,y)=>+(P[y].cont===p.cont)-+(P[x].cont===p.cont)).slice(0,3);
      return{type,id,titre:'Quel pays portait ce drapeau ?',sous:`De ${a.d} à ${a.f}`,img:`./oldflags/${encodeURIComponent(a.img)}.svg`,choix:melange([id,...autres]).map(v=>({v,t:P[v].nom})),juste:id,expl:`${a.n}. ${a.t}`}}
    case'perso':{const c=persoJouables(id);const[n,d,r]=hasard(c);return{type,id,titre:n,sous:`${r} (${d})`,choix:pays4(id,zone),juste:id,expl:f.acc}}
    case'event':{const c=evJouables(id);const[a,t]=hasard(c);return{type,id,titre:t,sous:`${anTxt(a)}. Dans quel pays ?`,choix:pays4(id,zone),juste:id,expl:f.acc}}
    case'duel':{const rivaux=PAYS.filter(x=>x.id!==id&&Math.max(x.pop,p.pop)/Math.min(x.pop,p.pop)>1.15&&Math.max(x.pop,p.pop)/Math.min(x.pop,p.pop)<12);const proches=rivaux.filter(x=>zone?.includes(x.id));const autre=hasard(proches.length?proches:rivaux);
      const g=autre.pop>p.pop?autre:p;return{type,id,titre:'Lequel est le plus peuplé ?',choix:melange([p,autre]).map(x=>({v:x.id,t:x.nom,img:`./flags/${x.id}.svg`})),juste:g.id,expl:`${p.nom} : ${popTxt(p.pop)} d'habitants. ${autre.nom} : ${popTxt(autre.pop)}.`}}
    case'epoque':throw new Error('utiliser questionEpoque')}
}
/** Yougoslavie, URSS… : un drapeau commun à plusieurs pays n'en départage aucun. */
const memeDrapeau=(a:{img:string;n:string},x:string)=>ANCIENS.some(b=>b.p===x&&(b.img===a.img||b.n===a.n));
/** Faits partagés par plusieurs voisins : bons pour une fiche, injustes dans un quiz. */
const AMBIGUS=new Set('KOR1392 BWA1885 GIN2014 SVN1918 SVN2004 BGR2007 SRB1389 UNK1389 LVA1989 CMR1919 TGO1919 PAK1947 BLR1569 MKD1912 BEN1894 CIV1893 LAO1975 LCA1650 LCA1814 DMA1763 STP1470 GNB1963 SYC1756 SYC1814 MUS1715 ARE1820 IDN1945 ECU1830 BDI1890 MNE1878 DNK1397 GRC-336 BGD1947 MLI2012 LKA1815'.split(' '));
const PARTAGES=new Set(['Mère Teresa','Abraham Lincoln','Simón Bolívar','Amílcar Cabral']);
const persoJouables=(id:string)=>FICHES[id].per.filter(h=>!PARTAGES.has(h[0].replace(/ \(.*/,''))&&!revele(h[0]+' '+h[2],id));
const evJouables=(id:string)=>FICHES[id].ev.filter(e=>!revele(e[1],id)&&e[1].length>28&&!GENERIQUE.test(e[1])&&!AMBIGUS.has(id+e[0]));
const GENERIQUE=/^(Indépendance|Colonie|Colonisation|Protectorat|Retour|Union|Annexion|Dictature|Conquête|Première indépendance|Domination|Fin de la)/;
export function questionEpoque(id:string):Question{const l=EPOQUES.filter(e=>e.id!=='2025');const i=l.findIndex(e=>e.id===id);
  const autres=melange(l.filter((_,j)=>j!==i&&Math.abs(j-i)<=6)).slice(0,3).map(e=>e.id);
  return{type:'epoque',id,titre:'De quand date cette carte ?',epoque:id,choix:[id,...autres].sort((a,b)=>l.findIndex(e=>e.id===a)-l.findIndex(e=>e.id===b)).map(v=>({v,t:anTxt(l.find(e=>e.id===v)!.an)})),juste:id,expl:`${l[i].titre}. ${l[i].txt}`}}
export function possibles(type:Exclude<Mode,'mix'>,pool:Pays[]):string[]{
  if(type==='ancien')return[...new Set(ANCIENS.map(a=>a.p))].filter(i=>pool.some(p=>p.id===i));
  if(type==='perso')return pool.filter(p=>persoJouables(p.id).length).map(p=>p.id);
  if(type==='event')return pool.filter(p=>evJouables(p.id).length).map(p=>p.id);
  return pool.map(p=>p.id)}
const MIX:Exclude<Mode,'mix'>[]=['lieu','nom','cap','drap','capinv','forme','perso','event'];
export function serieQuestions(mode:Mode,pool:Pays[],n:number):Question[]{
  if(mode==='epoque')return melange(EPOQUES.filter(e=>e.id!=='2025').map(e=>e.id)).slice(0,n).map(questionEpoque);
  const zone=pool.length<PAYS.length?pool.map(p=>p.id):undefined;
  if(mode==='mix'){const ids=melange(pool.map(p=>p.id));return Array.from({length:n},(_,i)=>{const id=ids[i%ids.length];const t=MIX[i%MIX.length];return question(possibles(t,[P[id]]).length?t:'cap',id,zone)}).sort(()=>Math.random()-.5)}
  const ids=melange(possibles(mode,pool));if(!ids.length)return[];return Array.from({length:mode==='ancien'?Math.min(n,ids.length):n},(_,i)=>question(mode,ids[i%ids.length],zone))}
export function indices(id:string):string[]{const p=P[id],f=FICHES[id];
  return[...f.ind,`${p.cont} : ${popTxt(p.pop)} d'habitants, ${p.vois.length?`${p.vois.length} voisin${p.vois.length>1?'s':''} terrestre${p.vois.length>1?'s':''}`:'aucune frontière terrestre'}.`,`Sa capitale est ${f.cap}${f.cap===p.nom?', comme le pays':''}.`]}
export const POINTS=[100,80,60,40,25,10];
/** Un pays par jour, sans répétition avant d'avoir fait le tour du monde. */
export function paysDuJour(cle:string){const j=Math.floor(Date.parse(cle+'T12:00:00Z')/864e5);const n=PAYS.length;const ordre=melange(PAYS.map(p=>p.id),graine('meridia'+Math.floor(j/n)));return ordre[j%n]}
/** Pays actuels dont la capitale se trouvait dans cette entité. */
export const heritiers=(ep:string,nom:string)=>PAYS.filter(p=>{const c=CHRONO[p.id]?.[ep];return c&&(Array.isArray(c)?c[0]===nom:c===nom)});
