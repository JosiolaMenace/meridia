import {useEffect,useMemo,useRef,useState} from 'react';
import {Carte,type CarteRef} from '../ui/Carte';
import {teinteNom} from '../ui/Exercice';
import {Drapeau,Zoom} from '../ui/base';
import {chronologie} from '../ui/Fiche';
import {EPOQUES,MONDE,P,FICHES,anTxt,chargerEpoque,chargerDetail,nb,type Geo} from '../lib/donnees';
import {heritiers} from '../lib/quiz';
import {useEtat} from '../lib/progres';
import type {Aller} from '../App';
export function Epoques({aller,ep,pays}:{aller:Aller;ep?:string;pays?:string}){
  const e=useEtat();const r=useRef<CarteRef>(null);const [i,setI]=useState(()=>Math.max(0,EPOQUES.findIndex(x=>x.id===(ep??'1914'))));const E=EPOQUES[i];const [c,setC]=useState<{id:string;g:Geo[]}>({id:'',g:[]});
  const [sel,setSel]=useState<string|null>(null);const [lect,setLect]=useState(false);const [cont,setCont]=useState(!!pays);const [suivi,setSuivi]=useState(pays??null);
  const auj=E.id==='2025';
  useEffect(()=>{let v=true;chargerEpoque(E.id).then(g=>v&&setC({id:E.id,g}));if(EPOQUES[i+1])chargerEpoque(EPOQUES[i+1].id);return()=>{v=false}},[E.id]);
  useEffect(()=>{if(!lect)return;if(i>=EPOQUES.length-1){setLect(false);return}const t=setTimeout(()=>{setI(i+1);setSel(null)},2600);return()=>clearTimeout(t)},[lect,i]);
  const mod=c.id==='2025';const nomF=(f:Geo)=>mod?P[f.id as string]?.nom??'':f.properties.n||'';
  const infos=useMemo(()=>{if(!sel||mod)return null;const f=c.g.filter(f=>f.properties.n===sel);const s=f[0]?.properties.s;return{s:s&&s!==sel?s:null,a:f.reduce((t,x)=>t+(x.properties.a??0),0),h:heritiers(c.id,sel)}},[sel,c]);
  const detail=useMemo(()=>c.id&&!mod?()=>chargerDetail(c.id):undefined,[c.id]);
  const lieu=suivi?chronologie(suivi).find(x=>EPOQUES.findIndex(y=>y.id===x.de)<=i&&i<=EPOQUES.findIndex(y=>y.id===x.a)):null;
  const bouger=(j:number)=>{setLect(false);setSel(null);setI(Math.max(0,Math.min(EPOQUES.length-1,j)))};
  const marques=useMemo(()=>sel?{[sel]:'cible'}:undefined,[sel]);const contour=useMemo(()=>cont&&!auj?MONDE.filter(f=>P[f.id as string]):undefined,[cont,auj]);
  useEffect(()=>{const f=(k:KeyboardEvent)=>{if((k.target as HTMLElement).tagName==='INPUT')return;if(k.key==='ArrowRight')bouger(i+1);if(k.key==='ArrowLeft')bouger(i-1)};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)});
  return <section className="plein epoques"><Carte ref={r} couche={c.g} detail={detail} cle={nomF} teinte={f=>mod?P[f.id as string]?.col??null:f.properties.n?teinteNom(f.properties.s||f.properties.n):null} nom={nomF} marques={marques} contour={contour} points={suivi?[{c:P[suivi].cap,t:FICHES[suivi].cap}]:undefined} cadre={null} marge={{b:150,g:180}} surClic={n=>setSel(n===sel?null:n)} theme={e.theme} aria={`Carte du monde, ${E.lib}`}/><Zoom r={r} cadre={null}/>
    <div className="legende-epoque"><p className="annee">{auj?'Aujourd’hui':anTxt(E.an)}</p><h1>{E.titre}</h1><p>{E.txt}</p>{suivi&&!auj&&<p className="suivi"><b>{P[suivi].nom}</b>, à l’emplacement de {FICHES[suivi].cap} : {lieu?lieu.n:'pas de donnée'}{lieu?.s&&lieu.s!==lieu.n?` (${lieu.s})`:''} <button className="lien" onClick={()=>setSuivi(null)}>Ne plus suivre</button></p>}</div>
    {sel&&infos&&<div className="infos-entite"><button className="fermer" aria-label="Fermer" onClick={()=>setSel(null)}>×</button><h2>{sel}</h2>{infos.s&&<p>Rattaché à : <b>{infos.s}</b></p>}{infos.a>0&&<p>Environ {nb(infos.a*1000)} km²</p>}{infos.h.length>0&&<><h3>On y trouve aujourd’hui la capitale de</h3><div className="puces">{infos.h.slice(0,24).map(p=><button key={p.id} onClick={()=>aller({v:'explorer',pays:p.id})}><Drapeau id={p.id} l={20}/>{p.nom}</button>)}</div>{infos.h.length>24&&<p>et {infos.h.length-24} autres pays</p>}</>}</div>}
    <div className="temps"><div className="commandes"><button className="btn rond" aria-label={lect?'Pause':'Lire la frise'} onClick={()=>{if(!lect&&i>=EPOQUES.length-1)setI(0);setSel(null);setLect(!lect)}}><svg viewBox="0 0 16 16" width="16"><path d={lect?'M4 2h3v12H4zM9 2h3v12H9z':'M4 2l10 6-10 6z'} fill="currentColor"/></svg></button><label className="coche"><input type="checkbox" checked={cont} disabled={auj} onChange={x=>setCont(x.target.checked)}/>Frontières actuelles en pointillé</label><button className="lien" onClick={()=>aller({v:'quiz'})}>Tester mes connaissances</button></div>
      <div className="frise-temps" role="group" aria-label="Époques">{EPOQUES.map((x,j)=><button key={x.id} aria-current={j===i} className={j<i?'passe':''} title={x.titre} onClick={()=>bouger(j)}><i/><span>{x.an<0?`−${-x.an}`:auj&&j===i||x.id==='2025'?'Auj.':x.an}</span></button>)}</div>
      <small>Cartes : projet historical-basemaps, côtes et limites affinées avec Natural Earth. Avant 1800 surtout, les frontières sont des approximations ; les peuples sans État y sont représentés par des aires.</small></div></section>}
