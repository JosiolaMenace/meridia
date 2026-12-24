import {useEffect,useState} from 'react';
import {Accueil} from './vues/Accueil';
import {Explorer} from './vues/Explorer';
import {Apprendre} from './vues/Apprendre';
import {Quiz} from './vues/Quiz';
import {Epoques} from './vues/Epoques';
import {Drapeaux} from './vues/Drapeaux';
import {Progres} from './vues/Progres';
import {annonces,dues,niveau,serie,titre,useEtat,type Badge} from './lib/progres';
import {son} from './ui/base';
import {Globe} from './ui/Globe';
import {Aide,Bienvenue,Visite,type NomVisite} from './ui/Guide';
import {P,drapeau} from './lib/donnees';
import type {Mode} from './lib/quiz';
export type Onglet='histoire'|'pays'|'route'|'exos';
export type Vue={v:'accueil'}|{v:'explorer';pays?:string}|{v:'apprendre';lecon?:string;onglet?:Onglet;revision?:boolean}|{v:'quiz';mode?:Mode|'detective'|'jour'|'chrono'}|{v:'epoques';ep?:string;pays?:string}|{v:'drapeaux'}|{v:'progres'};
export type Aller=(v:Vue)=>void;
const NAV:[Vue['v'],string,string][]=[['accueil','Aujourd’hui','M2 8 9 2l7 6v8H2z'],['explorer','Explorer','M9 1a8 8 0 1 0 0 16A8 8 0 0 0 9 1zM1 9h16M9 1c5 5 5 11 0 16M9 1C4 6 4 12 9 17'],['apprendre','Apprendre','M2 3h5l2 2 2-2h5v12h-5l-2 1-2-1H2zM9 5v11'],['quiz','Quiz','M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM12.5 12.5 17 17'],['epoques','Époques','M9 1a8 8 0 1 0 0 16A8 8 0 0 0 9 1zM9 4v5l4 2'],['drapeaux','Drapeaux','M3 17V1M3 2h12l-3 4 3 4H3'],['progres','Progrès','M2 16V9M7 16V5M12 16v-5M17 16V2']];
export function App(){
  const [vue,setVue]=useState<Vue>({v:'accueil'});const [n,setN]=useState(0);const e=useEtat();const [toast,setToast]=useState<Badge|null>(null);
  const aller:Aller=v=>{setVue(v);setN(x=>x+1)};
  useEffect(()=>{const f=(b:Badge)=>{setToast(b);son('fin');setTimeout(()=>setToast(null),4200)};annonces.add(f);return()=>{annonces.delete(f)}},[]);
  useEffect(()=>{const r=document.documentElement;if(e.theme==='auto')delete r.dataset.theme;else r.dataset.theme=e.theme==='sombre'?'sombre':'clair'},[e.theme]);
  useEffect(()=>{const f=(k:KeyboardEvent)=>{if((k.metaKey||k.ctrlKey)&&k.key>='1'&&k.key<='7'){k.preventDefault();aller({v:NAV[+k.key-1][0]} as Vue)}};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[]);
  const [aide,setAide]=useState(false);const [accueil,setAcc]=useState(()=>!e.tutos.bienvenue);const [visite,setVisite]=useState<{v:NomVisite;propose:boolean}|null>(null);
  // À la première ouverture d'une page, on propose la visite sans l'imposer. Jamais au milieu d'une leçon ou d'une partie.
  useEffect(()=>{setVisite(x=>x&&x.v===vue.v?x:null);if(accueil||!e.prefs.visites||e.tutos[vue.v]||Object.values(vue).filter(Boolean).length>1)return;const t=setTimeout(()=>setVisite(x=>x??{v:vue.v,propose:true}),700);return()=>clearTimeout(t)},[vue,n,accueil]);
  const lancer=(v:NomVisite)=>{setAide(false);aller({v} as Vue);setVisite({v,propose:false})};
  const d=dues(e).length,nv=niveau(e.xp),s=serie(e);
  return <div className="app"><nav className="menu" aria-label="Navigation principale"><div className="marque"><Globe t={38}/>Méridia</div>
    <div className="liens">{NAV.map(([v,t,p])=><button key={v} aria-current={vue.v===v?'page':undefined} onClick={()=>aller({v} as Vue)}><svg viewBox="0 0 18 18" width="18" aria-hidden><path d={p} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg><span>{t}</span>{v==='apprendre'&&d>0&&<em aria-label={`${d} cartes à revoir`}>{d>99?'99+':d}</em>}</button>)}</div>
    <button className="aide-menu" onClick={()=>setAide(true)}><Globe t={24} humeur="calme"/><span>Visites guidées</span></button>
    <button className="pied" aria-label="Mon profil" onClick={()=>aller({v:'progres'})}><div>{e.fav&&<img src={drapeau(e.fav)} alt={P[e.fav].nom}/>}<b>{e.nom||titre(nv.n)}</b><span>niveau {nv.n}</span></div><span className="jauge"><i style={{width:`${(e.xp-nv.bas)/(nv.haut-nv.bas)*100}%`}}/></span><small>{s?`${s} jour${s>1?'s':''} de suite`:'Joue aujourd’hui pour lancer ta série'}</small></button></nav>
    <main key={vue.v+n}>{vue.v==='accueil'?<Accueil aller={aller}/>:vue.v==='explorer'?<Explorer aller={aller} depart={vue.pays}/>:vue.v==='apprendre'?<Apprendre aller={aller} lecon={vue.lecon} onglet={vue.onglet} revision={vue.revision}/>:vue.v==='quiz'?<Quiz aller={aller} mode={vue.mode}/>:vue.v==='epoques'?<Epoques aller={aller} ep={vue.ep} pays={vue.pays}/>:vue.v==='drapeaux'?<Drapeaux aller={aller}/>:<Progres aller={aller}/>}</main>
    {visite&&!accueil&&<Visite key={visite.v+visite.propose} {...visite} fermer={()=>setVisite(null)}/>}
    {aide&&<Aide lancer={lancer} accueil={()=>{setAide(false);setVisite(null);setAcc(true)}} fermer={()=>setAide(false)}/>}
    {accueil&&<Bienvenue aller={aller} fermer={()=>setAcc(false)}/>}
    {toast&&<div className="toast" role="status"><Globe t={46} humeur="joie"/><b>Badge obtenu : {toast.nom}</b><span>{toast.txt}</span></div>}</div>}
