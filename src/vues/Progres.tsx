import {useMemo,useRef,useState} from 'react';
import {CarteMonde,Jauge} from '../ui/base';
import {CONTINENTS,PAYS,P} from '../lib/donnees';
import {BADGES,jourCle,lireEtat,maitrise,maj,moyenne,niveau,remplacer,serie,titre,useEtat,valider,vide} from '../lib/progres';
import {Entete} from '../ui/Globe';
import {Profil} from '../ui/Guide';
import credits from '../data/credits-drapeaux.json';
import type {Aller} from '../App';
export function Progres({aller}:{aller:Aller}){
  const e=useEtat();const nv=niveau(e.xp);const f=useRef<HTMLInputElement>(null);const [msg,setMsg]=useState('');const [sur,setSur]=useState(false);
  const marques=useMemo(()=>Object.fromEntries(PAYS.map(p=>{const m=maitrise(e,p.id);return[p.id,m?`color-mix(in oklab, var(--accent) ${Math.round(18+m*82)}%, var(--pale))`:'pale']})),[e.cartes]);
  // Le canevas ne lit pas les variables CSS : on fige les couleurs calculées.
  const fig=useMemo(()=>{const d=document.createElement('i');document.body.append(d);const r=Object.fromEntries(Object.entries(marques).map(([k,v])=>{if(v==='pale')return[k,v];d.style.color=v;return[k,getComputedStyle(d).color]}));d.remove();return r},[marques,e.theme]);
  const jours=useMemo(()=>Array.from({length:84},(_,i)=>{const d=new Date();d.setDate(d.getDate()-83+i);const k=jourCle(+d);return{k,n:e.jours[k]??0,t:d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}}),[e.jours]);
  const durs=Object.entries(e.cartes).filter(([,c])=>c.r>=2).sort((a,b)=>b[1].r-a[1].r).slice(0,8);
  function exporter(){const u=URL.createObjectURL(new Blob([JSON.stringify(lireEtat())],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=`meridia-${jourCle()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);setMsg('Sauvegarde exportée.')}
  async function importer(x?:File){if(!x)return;try{remplacer(valider(JSON.parse(await x.text())));setMsg('Sauvegarde restaurée.')}catch{setMsg('Ce fichier n’est pas une sauvegarde Méridia. Ta progression n’a pas changé.')}}
  return <section className="page"><Entete scene="progres" v={moyenne(e,PAYS.map(p=>p.id))} titre={`${e.nom||titre(nv.n)}, niveau ${nv.n}`} txt={<>{e.nom&&`${titre(nv.n)}. `}{e.xp} points. Encore {nv.haut-e.xp} avant le niveau suivant.{serie(e)>0&&` ${serie(e)} jour${serie(e)>1?'s':''} de suite.`}</>}/>
    <div className="carte-progres"><CarteMonde marques={fig} etiquettes="aucune" cadre={null} surClic={id=>aller({v:'explorer',pays:id})}/></div>
    <div className="deux"><div><h2 className="sec">Par continent</h2><table className="stats"><tbody>{CONTINENTS.map(c=>{const l=PAYS.filter(p=>p.cont===c);const m=moyenne(e,l.map(p=>p.id));const n=l.filter(p=>(e.cartes[p.id+':lieu']?.i??0)>=1).length;return <tr key={c}><th>{c}</th><td><Jauge v={m}/></td><td>{n} / {l.length} placés</td></tr>})}</tbody></table>
      <h2 className="sec">Douze dernières semaines</h2><div className="calendrier">{jours.map(j=><i key={j.k} title={`${j.t} : ${j.n} points`} data-n={j.n===0?0:j.n<100?1:j.n<300?2:3}/>)}</div>
      {durs.length>0&&<><h2 className="sec">Tes pays coriaces</h2><div className="puces">{durs.map(([k,c])=>{const[id,s]=k.split(':');return <button key={k} onClick={()=>aller({v:'explorer',pays:id})}>{P[id].nom} <small>{s==='lieu'?'position':s==='cap'?'capitale':'drapeau'}, {c.r} erreurs</small></button>})}</div></>}</div>
      <div><h2 className="sec">Badges</h2><ul className="badges">{BADGES.map(b=><li key={b.id} className={e.badges[b.id]?'eu':''}><b>{b.nom}</b><span>{b.txt}</span></li>)}</ul></div></div>
    <h2 className="sec">Mon profil</h2><Profil/>
    <h2 className="sec">Réglages</h2><div className="reglages bas"><label className="coche"><input type="checkbox" checked={e.son} onChange={x=>maj(()=>({son:x.target.checked}))}/>Sons</label><label>Apparence<select value={e.theme} onChange={x=>maj(()=>({theme:x.target.value as any}))}><option value="auto">Comme l’ordinateur</option><option value="clair">Claire</option><option value="sombre">Sombre</option></select></label>
      <button className="btn second" onClick={exporter}>Exporter ma progression</button><button className="btn second" onClick={()=>f.current?.click()}>Importer</button><input ref={f} type="file" accept="application/json,.json" hidden onChange={x=>{importer(x.target.files?.[0]);x.target.value=''}}/>
      {sur?<span className="confirme">Tout effacer ? <button className="btn danger" onClick={()=>{remplacer({...vide(),son:e.son,theme:e.theme,prefs:e.prefs,nom:e.nom,fav:e.fav,tutos:e.tutos});setSur(false);setMsg('Progression effacée.')}}>Effacer</button><button className="btn second" onClick={()=>setSur(false)}>Garder</button></span>:<button className="lien" onClick={()=>setSur(true)}>Effacer ma progression</button>}{msg&&<span role="status">{msg}</span>}</div>
    <details className="credits"><summary>Sources et crédits</summary><p>Frontières actuelles : Natural Earth (domaine public), via world-atlas. Pays : world-countries (ODbL). Population : Banque mondiale (CC BY 4.0), sauf Vatican et Taïwan (estimations). Frontières historiques : historical-basemaps, A. Ourednik (GPL-3.0). Drapeaux actuels : flag-icons (MIT). Anciens drapeaux : Wikimedia Commons, licences ci-dessous. Textes et moyens mnémotechniques rédigés pour Méridia.</p><p>Méridia est un logiciel libre sous licence GPL-3.0. Code source : <a href="https://github.com/JosiolaMenace/meridia" target="_blank" rel="noreferrer">github.com/JosiolaMenace/meridia</a></p><ul>{(credits as any[]).map(c=><li key={c.f}>{c.titre} ({c.auteur?`${c.auteur}, `:''}{c.licence})</li>)}</ul></details></section>}
