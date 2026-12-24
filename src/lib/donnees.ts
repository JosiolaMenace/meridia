import {feature} from 'topojson-client';
import type {Feature,MultiPolygon} from 'geojson';
import {geoDistance} from 'd3-geo';
import paysJ from '../data/pays.json';
import fichesJ from '../data/fiches.json';
import groupesJ from '../data/groupes.json';
import epoquesJ from '../data/epoques.json';
import drapeauxJ from '../data/drapeaux.json';
import piegesJ from '../data/pieges.json';
import chronoJ from '../data/chrono.json';
import mondeJ from '../data/monde.json';

export interface Pays{id:string;iso:string;nom:string;off:string;cont:string;ce:[number,number];cap:[number,number];sup:number;pop:number;popA:number;vois:string[];lang:string[];mon:string[];mer:boolean;col:number}
export interface Fiche{cap:string;acc:string;loc:string;mcap:string;ev:[number,string][];per:[string,string,string][];ind:string[]}
export interface Groupe{id:string;nom:string;cont:string;pays:string[];titre:string;hist:string;aide:string}
export interface Epoque{id:string;an:number;lib:string;titre:string;txt:string}
export interface AncienDrapeau{p:string;d:number;f:number;n:string;t:string;img:string}
export type Geo=Feature<MultiPolygon,{id?:string;n?:string;s?:string;a?:number}>;

export const PAYS=(paysJ as any).pays as Pays[];
export const TERR=(paysJ as any).terr as Record<string,string>;
export const P:Record<string,Pays>=Object.fromEntries(PAYS.map(p=>[p.id,p]));
export const FICHES=fichesJ as unknown as Record<string,Fiche>;
export const GROUPES=groupesJ as Groupe[];
export const EPOQUES=epoquesJ as Epoque[];
export const ANCIENS=drapeauxJ as AncienDrapeau[];
export const PIEGES=piegesJ as {t:string;pays:string[];x:string}[];
export const CHRONO=chronoJ as unknown as Record<string,Record<string,string|[string,string]>>;
export const groupeDe=(id:string)=>GROUPES.find(g=>g.pays.includes(id))!;
export const MONDE:Geo[]=(feature(mondeJ as any,(mondeJ as any).objects.c) as any).features;
let leger:Geo[]|null=null;
/** Le monde avec moins de points (0,12° d'écart, moins d'un pixel sur le globe entier), pour tourner sans à-coups.
 *  On allège les arcs, pas les pays : deux voisins gardent donc exactement la même frontière. */
export function mondeLeger():Geo[]{if(leger)return leger;const t=mondeJ as any,{scale:[a,b],translate:[c,d]}=t.transform;const E=.12;
  const arcs=t.arcs.map((arc:number[][])=>{let x=0,y=0;const l=arc.map(([u,v])=>[(x+=u)*a+c,(y+=v)*b+d]);let der=l[0];const r=l.filter((p,i)=>{if(!i||i===l.length-1)return true;if(Math.hypot((p[0]-der[0])*Math.cos(p[1]*Math.PI/180),p[1]-der[1])<E)return false;der=p;return true});return r.length<5?l:r});
  return leger=(feature({type:'Topology',objects:t.objects,arcs} as any,t.objects.c) as any).features as Geo[]}
export const GEO:Record<string,Geo>=Object.fromEntries(MONDE.map(f=>[f.id as string,f]));
export const CONTINENTS=['Europe','Afrique','Asie','Amérique du Nord et centrale','Caraïbes','Amérique du Sud','Océanie'];
export const drapeau=(id:string)=>`./flags/${id}.svg`;
export const ancien=(img:string)=>`./oldflags/${encodeURIComponent(img)}.svg`;
export const nomDe=(id:string)=>P[id]?.nom??TERR[id]??id;

const cache:Record<string,Promise<Geo[]>>={};
const mods=import.meta.glob('../data/epoques/*.json',{import:'default'});
export function chargerEpoque(id:string):Promise<Geo[]>{
  if(id==='2025')return Promise.resolve(MONDE);
  return cache[id]??=mods[`../data/epoques/${id}.json`]().then((t:any)=>(feature(t,t.objects.c) as any).features);
}
/** Contours détaillés d'une époque, lus seulement quand on zoome. */
export async function chargerDetail(id:string):Promise<Geo[]>{const r=await fetch(`./epoques-fin/${id}.json`);if(!r.ok)throw new Error(`Contours ${id} : ${r.status}`);const t=await r.json();return(feature(t,t.objects.c) as any).features}
export const distanceKm=(a:string,b:string)=>Math.round(geoDistance(P[a].ce,P[b].ce)*6371);
const CAPS=['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'];
export const FLECHES=['↑','↗','→','↘','↓','↙','←','↖'];
export function direction(de:string,vers:string){
  const r=Math.PI/180,[l1,f1]=P[de].ce.map(v=>v*r),[l2,f2]=P[vers].ce.map(v=>v*r);
  const y=Math.sin(l2-l1)*Math.cos(f2),x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(l2-l1);
  const i=Math.round(((Math.atan2(y,x)/r+360)%360)/45)%8;return{i,nom:CAPS[i],fleche:FLECHES[i]};
}
const nf=new Intl.NumberFormat('fr-FR');
export const nb=(n:number)=>nf.format(n);
export function popTxt(n:number){return n>=1e9?`${(n/1e9).toFixed(2).replace('.',',')} milliard${n>=2e9?'s':''}`:n>=1e6?`${(n/1e6).toFixed(n<1e7?1:0).replace('.',',')} million${n>=2e6?'s':''}`:nb(Math.round(n/100)*100)}
export const anTxt=(a:number)=>a<0?`${nb(-a).replace(/\s/g,a<-9999?' ':'')} av. J.-C.`:String(a);
export const vers=(nom:string)=>/^(est|ouest)$/.test(nom)?`à l’${nom}`:`au ${nom}`;
const COURTS:Record<string,string>={COD:'RD Congo',COG:'Congo',CAF:'Centrafrique',MMR:'Birmanie',ARE:'Émirats',PNG:'Papouasie',GNQ:'Guinée éq.',BIH:'Bosnie'};
/** Nom abrégé, pour la carte seulement. */
export const nomCarte=(id:string)=>COURTS[id]??nomDe(id);
