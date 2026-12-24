import {useSyncExternalStore} from 'react';
import {PAYS,GROUPES,CONTINENTS} from './donnees';
export type Savoir='lieu'|'cap'|'drap';
export interface Carte{i:number;e:number;d:number;n:number;r:number}
/** Une partie terminée. `m` : type de quiz ; `z` : continents choisis ('' = monde) ; `s` : secondes de réflexion ; `l` : limite par question (0 = libre) ;
 *  `c` : par continent, [questions, justes, secondes]. */
export interface Partie{t:number;m:string;z:string;n:number;ok:number;s:number;l:number;b:number;c:Record<string,[number,number,number]>}
export interface Prefs{zones:string[];n:number;limite:number;drapeaux:'temps'|'pieges'|'tous';/** Proposer une visite guidée à la première ouverture d'une page. */visites:boolean}
const PREFS:Prefs={zones:[],n:10,limite:0,drapeaux:'temps',visites:true};export const MAX_PARTIES=600;
/** `nom` et `fav` (pays emblème) forment le profil ; `tutos` : visites déjà vues, avec leur date. */
export interface Etat{v:1;nom:string;fav:string;tutos:Record<string,number>;parties:Partie[];prefs:Prefs;cartes:Record<string,Carte>;xp:number;jours:Record<string,number>;astuces:Record<string,string>;lecons:Record<string,number>;records:Record<string,number>;badges:Record<string,number>;detective:Record<string,number>;son:boolean;theme:'auto'|'clair'|'sombre'}
const CLE='meridia.v1';const JOUR=864e5;
export const propreNom=(s:unknown)=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,24):'';
export const vide=():Etat=>({v:1,nom:'',fav:'',tutos:{},cartes:{},xp:0,jours:{},astuces:{},lecons:{},records:{},badges:{},detective:{},parties:[],prefs:PREFS,son:true,theme:'auto'});
export const jourCle=(t=Date.now())=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/** Répétition espacée : 1 j, 3 j, puis l'intervalle grandit selon la facilité. Une erreur ramène la carte à 10 minutes. */
export function planifier(c:Carte|undefined,juste:boolean,t=Date.now(),rapide=false):Carte{
  const x=c??{i:0,e:2.3,d:0,n:0,r:0};
  if(!juste)return{i:0,e:Math.max(1.4,x.e-.2),d:t+6e5,n:x.n+1,r:x.r+1};
  // Répondre juste avant l'échéance ne doit pas gonfler l'intervalle.
  if(c&&x.i>=1&&t<x.d-JOUR/2)return{...x,n:x.n+1};
  const e=Math.min(3,x.e+(rapide?.1:.02));const i=x.i<1?1:x.i<3?3:Math.min(365,Math.round(x.i*e));
  return{i,e,d:t+i*JOUR,n:x.n+1,r:x.r};
}
export const niveauCarte=(c?:Carte)=>!c?0:c.i<1?1:c.i<3?2:c.i<7?3:c.i<21?4:5;
const abonnes=new Set<()=>void>();
/** Une sauvegarde illisible est mise de côté, jamais écrasée. */
export function lire():Etat{let s:string|null=null;try{s=localStorage.getItem(CLE);if(s)return valider(JSON.parse(s))}catch(e){console.error('Sauvegarde illisible',e);try{if(s)localStorage.setItem(CLE+'.illisible',s)}catch{}}return vide()}
const obj=(o:any)=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const nombres=(o:any)=>Object.fromEntries(Object.entries(obj(o)).filter(([,v])=>typeof v==='number'&&isFinite(v))) as Record<string,number>;
const partie=(p:any):Partie|null=>p&&typeof p.m==='string'&&typeof p.z==='string'&&['t','n','ok','s'].every(k=>typeof p[k]==='number'&&isFinite(p[k])&&p[k]>=0)&&p.ok<=p.n?{t:p.t,m:p.m,z:p.z,n:p.n,ok:p.ok,s:p.s,l:+p.l||0,b:+p.b||0,
  c:Object.fromEntries(Object.entries(obj(p.c)).filter(([k,v])=>CONTINENTS.includes(k)&&Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='number'&&isFinite(x)))) as Partie['c']}:null;
const prefs=(o:any):Prefs=>{const p=obj(o);return{zones:Array.isArray(p.zones)?CONTINENTS.filter(c=>p.zones.includes(c)):[],n:[5,10,20,40].includes(p.n)?p.n:PREFS.n,limite:[0,5,10,20].includes(p.limite)?p.limite:0,drapeaux:['temps','pieges','tous'].includes(p.drapeaux)?p.drapeaux:'temps',visites:p.visites!==false}};
export function valider(o:any):Etat{if(!o||o.v!==1)throw new Error("Ce fichier n'est pas une sauvegarde Méridia.");
  const b=vide();const cartes:Record<string,Carte>={};
  for(const[k,c]of Object.entries(obj(o.cartes)) as [string,any][])if(/^[A-Z]{3}:(lieu|cap|drap)$/.test(k)&&c&&['i','e','d','n','r'].every(q=>typeof c[q]==='number'&&isFinite(c[q])))cartes[k]={i:c.i,e:c.e,d:c.d,n:c.n,r:c.r};
  // Une ancienne sauvegarde déjà entamée n'a pas à repasser par l'accueil ni par les propositions de visite.
  const tutos=o.tutos?nombres(o.tutos):Object.keys(cartes).length||o.xp>0?Object.fromEntries(['bienvenue','accueil','explorer','apprendre','quiz','epoques','drapeaux','progres'].map(k=>[k,1])):{};
  return{...b,nom:propreNom(o.nom),fav:PAYS.some(p=>p.id===o.fav)?o.fav:'',tutos,cartes,xp:typeof o.xp==='number'&&o.xp>=0?o.xp:0,jours:nombres(o.jours),lecons:nombres(o.lecons),records:nombres(o.records),badges:nombres(o.badges),detective:nombres(o.detective),parties:(Array.isArray(o.parties)?o.parties:[]).map(partie).filter((p:Partie|null):p is Partie=>!!p).slice(-MAX_PARTIES),prefs:prefs(o.prefs),
    astuces:Object.fromEntries(Object.entries(obj(o.astuces)).filter(([,v])=>typeof v==='string').map(([k,v])=>[k,(v as string).slice(0,400)])),son:o.son!==false,theme:['auto','clair','sombre'].includes(o.theme)?o.theme:'auto'}}
// À garder après `obj`, `nombres` et `valider` : `lire` s'en sert dès le chargement du module.
let etat:Etat=lire();
export function maj(f:(e:Etat)=>Partial<Etat>){etat={...etat,...f(etat)};const nv=nouveauxBadges(etat);if(nv.length){etat={...etat,badges:{...etat.badges,...Object.fromEntries(nv.map(b=>[b.id,Date.now()]))}};nv.forEach(b=>annonces.forEach(a=>a(b)))}
  try{localStorage.setItem(CLE,JSON.stringify(etat))}catch{}abonnes.forEach(a=>a())}
export const lireEtat=()=>etat;
export function remplacer(e:Etat){etat=e;maj(()=>({}))}
export const useEtat=()=>useSyncExternalStore(f=>{abonnes.add(f);return()=>{abonnes.delete(f)}},()=>etat);
export function repondre(id:string,s:Savoir,juste:boolean,rapide=false){maj(e=>({cartes:{...e.cartes,[`${id}:${s}`]:planifier(e.cartes[`${id}:${s}`],juste,Date.now(),rapide)}}));if(juste)gagner(rapide?12:10);else gagner(1)}
export function gagner(n:number){maj(e=>({xp:e.xp+n,jours:{...e.jours,[jourCle()]:(e.jours[jourCle()]??0)+n}}))}
export function record(cle:string,n:number){if(n>(etat.records[cle]??0)){maj(e=>({records:{...e.records,[cle]:n}}));return true}return false}
export const regler=(p:Partial<Prefs>)=>maj(e=>({prefs:{...e.prefs,...p}}));
export const noter=(p:Omit<Partie,'t'>)=>maj(e=>({parties:[...e.parties,{...p,t:Date.now()}].slice(-MAX_PARTIES)}));
export const dues=(e:Etat,t=Date.now())=>Object.entries(e.cartes).filter(([,c])=>c.d<=t).sort((a,b)=>a[1].d-b[1].d).map(([k])=>k.split(':') as [string,Savoir]);
/** Maîtrise de 0 à 1 : la place sur la carte compte pour moitié. */
export function maitrise(e:Etat,id:string){const n=(s:Savoir)=>niveauCarte(e.cartes[`${id}:${s}`])/5;return n('lieu')*.5+n('cap')*.25+n('drap')*.25}
export const moyenne=(e:Etat,ids:string[])=>ids.reduce((s,i)=>s+maitrise(e,i),0)/ids.length;
export function serie(e:Etat,t=Date.now()){let n=0;const d=new Date(t);if(!e.jours[jourCle(+d)])d.setDate(d.getDate()-1);while(e.jours[jourCle(+d)]){n++;d.setDate(d.getDate()-1)}return n}
export const niveau=(xp:number)=>{const n=Math.floor(Math.sqrt(xp/60))+1;return{n,bas:60*(n-1)**2,haut:60*n**2}};
export const TITRES=['Voyageur','Randonneur','Éclaireur','Marin','Arpenteur','Navigateur','Cartographe','Explorateur','Géographe','Maître des atlas'];
export const titre=(n:number)=>TITRES[Math.min(TITRES.length-1,Math.floor((n-1)/3))];
export interface Badge{id:string;nom:string;txt:string;ok:(e:Etat)=>boolean}
const connus=(e:Etat)=>PAYS.filter(p=>(e.cartes[p.id+':lieu']?.i??0)>=1).length;
export const BADGES:Badge[]=[
  {id:'pas',nom:'Premier pas',txt:'Terminer une première leçon',ok:e=>Object.keys(e.lecons).length>0},
  {id:'caraibes',nom:'Pirate des Caraïbes',txt:'Terminer les deux leçons des Antilles',ok:e=>!!e.lecons['grandes-antilles']&&!!e.lecons['petites-antilles']},
  {id:'p25',nom:'25 pays',txt:'Savoir placer 25 pays',ok:e=>connus(e)>=25},
  {id:'p50',nom:'50 pays',txt:'Savoir placer 50 pays',ok:e=>connus(e)>=50},
  {id:'p100',nom:'100 pays',txt:'Savoir placer 100 pays',ok:e=>connus(e)>=100},
  {id:'p197',nom:'Le monde entier',txt:'Savoir placer les 197 pays',ok:e=>connus(e)>=197},
  {id:'s3',nom:'Trois jours de suite',txt:'Jouer trois jours de suite',ok:e=>serie(e)>=3},
  {id:'s7',nom:'Une semaine',txt:'Jouer sept jours de suite',ok:e=>serie(e)>=7},
  {id:'s30',nom:'Un mois',txt:'Jouer trente jours de suite',ok:e=>serie(e)>=30},
  {id:'sherlock',nom:'Sherlock',txt:'Trouver un pays dès le premier indice',ok:e=>(e.records['indice1']??0)>0},
  {id:'chrono',nom:'Chronomètre',txt:'20 bonnes réponses en une minute',ok:e=>(e.records['chrono']??0)>=20},
  {id:'historien',nom:'Historien',txt:'8 sur 10 au quiz des époques',ok:e=>(e.records['epoque']??0)>=8},
  {id:'vexi',nom:'Vexillologue',txt:'8 sur 10 aux anciens drapeaux',ok:e=>(e.records['ancien']??0)>=8},
  {id:'astuce',nom:'Inventeur',txt:'Écrire cinq astuces personnelles',ok:e=>Object.values(e.astuces).filter(a=>a.trim()).length>=5},
  ...CONTINENTS.map(c=>({id:'c-'+c,nom:c,txt:`Savoir placer tous les pays : ${c}`,ok:(e:Etat)=>PAYS.filter(p=>p.cont===c).every(p=>(e.cartes[p.id+':lieu']?.i??0)>=1)}))];
const nouveauxBadges=(e:Etat)=>BADGES.filter(b=>!e.badges[b.id]&&b.ok(e));
export const annonces=new Set<(b:Badge)=>void>();
export const prochaineLecon=(e:Etat)=>GROUPES.find(g=>!e.lecons[g.id]);
