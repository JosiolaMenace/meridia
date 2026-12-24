import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Carte,type CarteProps,type CarteRef} from './Carte';
import {MONDE,mondeLeger,P,TERR,nomCarte,drapeau,FICHES,type Geo} from '../lib/donnees';
import {chercher} from '../lib/texte';
import {lireEtat,useEtat} from '../lib/progres';

const cle=(f:Geo)=>P[f.id as string]?f.id as string:'';
const teinte=(f:Geo)=>P[f.id as string]?.col??null;
const nom=(f:Geo)=>P[f.id as string]?nomCarte(f.id as string):'';
const nomT=(f:Geo)=>nomCarte(f.id as string);
const cleT=(f:Geo)=>f.id as string;
/** Carte des pays d'aujourd'hui, avec boutons de zoom. */
export function CarteMonde({territoires,outils=true,...p}:Partial<CarteProps>&{territoires?:boolean;outils?:boolean}){
  const r=useRef<CarteRef>(null);const e=useEtat();
  return <><Carte ref={r} couche={MONDE} legere={p.globe?mondeLeger():undefined} cle={territoires?cleT:cle} teinte={teinte} nom={territoires?nomT:nom} theme={e.theme} {...p}/>{outils&&<Zoom r={r} cadre={p.cadre} d={p.marge?.d}/>}</>}
export function Zoom({r,cadre,d=0}:{r:React.RefObject<CarteRef|null>;cadre?:string[]|null;d?:number}){return <div className="zoom" style={{right:d+16}}>
  <button aria-label="Zoomer" onClick={()=>r.current?.zoomer(1.7)}>+</button><button aria-label="Dézoomer" onClick={()=>r.current?.zoomer(1/1.7)}>−</button><button aria-label="Recentrer" title="Recentrer" onClick={()=>r.current?.cadrer(cadre??null)}><svg viewBox="0 0 16 16" width="15"><path d="M1 6V1h5M10 1h5v5M15 10v5h-5M6 15H1v-5" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg></button></div>}
export const estTerritoire=(id:string)=>!!TERR[id];
export const Drapeau=({id,l=28}:{id:string;l?:number})=><img className="drapeau" src={drapeau(id)} alt="" style={{width:l,height:l*.75}} draggable={false}/>;

/** Saisie d'un pays avec suggestions, au clavier ou à la souris. */
export function ChampPays({valider,placeholder='Écris un pays…',auto=true,texte='Proposer',libre}:{valider:(id:string)=>void;placeholder?:string;auto?:boolean;texte?:string;libre?:(s:string)=>string|null}){
  const [s,setS]=useState('');const [i,setI]=useState(0);const [ouvert,setO]=useState(false);const l=useMemo(()=>chercher(s),[s]);const ref=useRef<HTMLInputElement>(null);
  useEffect(()=>{if(auto)ref.current?.focus()},[]);
  const ok=(id?:string|null)=>{if(!id)return;valider(id);setS('');setI(0);setO(false)};
  return <form className="champ" onSubmit={e=>{e.preventDefault();ok(ouvert&&l[i]||libre?.(s)||l[0])}}>
    <input ref={ref} value={s} placeholder={placeholder} aria-label={placeholder} role="combobox" aria-expanded={ouvert&&l.length>0} aria-controls="sugg" autoComplete="off" spellCheck={false} onChange={e=>{setS(e.target.value);setI(0);setO(true)}} onBlur={()=>setTimeout(()=>setO(false),150)}
      onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setI(Math.min(l.length-1,i+1))}if(e.key==='ArrowUp'){e.preventDefault();setI(Math.max(0,i-1))}if(e.key==='Escape')setO(false)}}/>
    {texte&&<button className="btn" disabled={!l.length}>{texte}</button>}
    {ouvert&&l.length>0&&<ul id="sugg" role="listbox">{l.map((id,j)=><li key={id} role="option" aria-selected={i===j} onPointerDown={e=>{e.preventDefault();ok(id)}}>{P[id].nom}</li>)}</ul>}</form>}

let ac:AudioContext|null=null;
export function son(t:'ok'|'non'|'fin'){if(!lireEtat().son)return;try{ac??=new AudioContext();const n=t==='ok'?[660,880]:t==='non'?[220,185]:[523,659,784,1047];n.forEach((f,i)=>{const o=ac!.createOscillator(),g=ac!.createGain();const a=ac!.currentTime+i*.09;o.type=t==='non'?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.09,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+.2);o.connect(g).connect(ac!.destination);o.start(a);o.stop(a+.22)})}catch{}}
export const Jauge=({v,c}:{v:number;c?:string})=><span className="jauge" role="progressbar" aria-valuenow={Math.round(v*100)} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${Math.round(v*100)}%`,background:c}}/></span>;
/** Met en valeur les mots entre *étoiles* dans les histoires. */
export const Histoire=({t}:{t:string}):ReactNode=>t.split(/\*([^*]+)\*/).map((x,i)=>i%2?<mark key={i}>{x}</mark>:x);
export const capitale=(id:string)=>FICHES[id].cap;
