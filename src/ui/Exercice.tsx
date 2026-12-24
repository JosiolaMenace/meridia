import {useEffect,useMemo,useRef,useState} from 'react';
import {CarteMonde,Drapeau,son} from './base';
import {Globe} from './Globe';
import {geoMercator,geoPath,geoCentroid} from 'd3-geo';
import {GEO,P,FICHES,PAYS,chargerEpoque,chargerDetail,distanceKm,direction,nb,vers,type Geo} from '../lib/donnees';
import {Carte} from './Carte';
import {lireEtat,repondre} from '../lib/progres';
import type {Question} from '../lib/quiz';
export const teinteNom=(s:string)=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h%6};
export function Silhouette({id,t=230}:{id:string;t?:number}){const d=useMemo(()=>{const f=GEO[id];const c=geoCentroid(f as any);const big=f.geometry.coordinates.slice().sort((a,b)=>b[0].length-a[0].length)[0];
  // Les longs archipels et l'outre-mer rendraient la forme illisible : on garde ce qui est proche du plus grand morceau.
  const c0=P[id].ce;const ps=f.geometry.coordinates.filter(p=>p===big||Math.hypot(((p[0][0][0]-c0[0]+540)%360-180)*Math.cos(c0[1]*Math.PI/180),p[0][0][1]-c0[1])<(P[id].sup>5e6?45:P[id].sup>3e5?16:9));
  const g={type:'MultiPolygon',coordinates:ps} as any;return geoPath(geoMercator().rotate([-(c0[0]||c[0]),0]).fitExtent([[12,12],[t-12,t-12]],g))(g)??''},[id,t]);
  return <svg className="silhouette" viewBox={`0 0 ${t} ${t}`} width={t} aria-label="Silhouette du pays à deviner"><path d={d}/></svg>}
const VIDE:Geo[]=[];
export function CarteEpoque({ep,...p}:{ep:string}&Partial<Parameters<typeof Carte>[0]>){const [c,setC]=useState<Geo[]>(VIDE);useEffect(()=>{let v=true;chargerEpoque(ep).then(x=>v&&setC(x));return()=>{v=false}},[ep]);
  const detail=useMemo(()=>()=>chargerDetail(ep),[ep]);
  return <Carte couche={c} detail={detail} cle={f=>f.properties.n||''} teinte={f=>f.properties.n?teinteNom(f.properties.s||f.properties.n):null} nom={f=>f.properties.n||''} {...p}/>}
/** Réponse donnée d'office quand le temps est écoulé. */
const ECOULE='—';
function Minuteur({limite,arrete,fin}:{limite:number;arrete:boolean;fin:()=>void}){const [r,setR]=useState(limite);const t0=useRef(performance.now());const f=useRef(fin);f.current=fin;
  useEffect(()=>{if(arrete)return;const i=setInterval(()=>{const x=Math.max(0,limite-(performance.now()-t0.current)/1000);setR(x);if(!x){clearInterval(i);f.current()}},50);return()=>clearInterval(i)},[arrete]);
  return <div className={'minuteur'+(r<Math.min(4,limite*.4)?' urgent':'')} role="timer" aria-label={`${Math.ceil(r)} secondes`}><i style={{transform:`scaleX(${r/limite})`}}/><b>{Math.ceil(r)}</b></div>}
/** Une question, son retour et son explication. `suite` reçoit le résultat quand on passe à la suivante. */
export function Exercice({q,suite,zone,rapide,compte=true,limite=0,surReponse}:{limite?:number;surReponse?:(juste:boolean,ms:number)=>void;q:Question;suite:(juste:boolean)=>void;zone?:string[]|null;rapide?:boolean;compte?:boolean}){
  const [rep,setRep]=useState<string|null>(null);const t0=useRef(Date.now());const juste=rep===q.juste;const carte=q.type==='lieu'||q.type==='nom';
  if(import.meta.env.DEV)(window as any).__q=q;
  const fait=useRef(false);const passer=()=>{if(fait.current||rep===null)return;fait.current=true;suite(juste)};
  function donner(v:string){if(rep!==null)return;const ok=v===q.juste;setRep(v);son(ok?'ok':'non');const ms=Date.now()-t0.current;surReponse?.(ok,limite?Math.min(ms,limite*1000):ms);if(q.savoir&&compte)repondre(q.id,q.savoir,ok,Date.now()-t0.current<4000)}
  useEffect(()=>{if(rep===null)return;const d=rapide?(juste?350:1100):(juste?1100:0);if(!d)return;const t=setTimeout(passer,d);return()=>clearTimeout(t)},[rep]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLInputElement)return;if(rep!==null&&(e.key==='Enter'||e.key===' ')){e.preventDefault();passer()}else if(rep===null&&q.choix&&+e.key>=1&&+e.key<=q.choix.length)donner(q.choix[+e.key-1].v)};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)});
  const marques=useMemo(()=>{const m:Record<string,string>={};if(q.type==='nom')m[q.id]=rep===null?'cible':'ok';if(q.type==='lieu'&&rep){if(rep!==q.juste)m[rep]='non';m[q.juste]='ok'}return m},[q,rep]);
  const pacif=P[q.id]?.cont==='Océanie';const reg=useMemo(()=>q.type==='nom'?PAYS.filter(p=>p.id===q.id||distanceKm(p.id,q.id)<(P[q.id].sup>1e6?3200:1500)).map(p=>p.id):zone??null,[q,zone]);
  const astuce=lireEtat().astuces[q.id]?.trim();
  const tard=rep===ECOULE;
  return <div className={'exo '+(carte||q.epoque?'avec-carte':'sans-carte')}>
    {carte&&<CarteMonde cadre={rep&&q.type==='lieu'&&!juste&&P[rep]?(distanceKm(rep,q.juste)<4500?[rep,q.juste]:[...(zone??[]),q.juste]):reg} rotation={pacif?-170:-11} marge={{h:120,b:rep&&!juste?150:q.choix?90:30}} marques={marques} etiquettes={rep?'pays':'aucune'} bulle={rep!==null} surClic={q.type==='lieu'&&rep===null?donner:undefined}/>}
    {q.epoque&&<CarteEpoque ep={q.epoque} cadre={null} marge={{h:110,b:100}} etiquettes="pays"/>}
    {limite>0&&<Minuteur limite={limite} arrete={rep!==null} fin={()=>donner(ECOULE)}/>}
    <div className="enonce"><h2>{q.titre}</h2>{q.sous&&<p>{q.sous}</p>}</div>
    {q.img&&<img className="image-q" src={q.img} alt="Drapeau à identifier"/>}{q.type==='forme'&&<Silhouette id={q.id}/>}
    <div className="reponses">{q.choix&&<div className={'choix n'+q.choix.length+(q.choix[0].img?' images':'')}>{q.choix.map((c,i)=><button key={c.v} disabled={rep!==null} className={rep===null?'':c.v===q.juste?'ok':c.v===rep?'non':'pale'} onClick={()=>donner(c.v)}>{c.img?<img src={c.img} alt=""/>:<kbd>{i+1}</kbd>}{c.t}</button>)}</div>}
      {rep!==null&&!rapide&&<div className={'retour '+(juste?'ok':'non')} role="status"><Globe t={58} humeur={juste?'joie':'oups'}/><div><b>{juste?'Exact':tard?'Temps écoulé':q.type==='lieu'?`Tu as cliqué sur : ${P[rep]?.nom??'un territoire'}`:'Pas tout à fait'}</b>{!juste&&q.type==='lieu'&&P[rep]&&<span> ({nb(distanceKm(rep,q.juste))} km, le bon pays est {vers(direction(rep,q.juste).nom)})</span>}
        {!juste&&q.type==='drap'&&<p>C’est le drapeau du pays suivant : <b>{P[q.juste].nom}</b>.</p>}{(!juste||!q.savoir)&&q.expl&&<p>{q.expl}</p>}{!juste&&astuce&&<p>Ton astuce : {astuce}</p>}</div>{!juste&&<button className="btn" autoFocus onClick={passer}>Continuer</button>}</div>}</div></div>}
