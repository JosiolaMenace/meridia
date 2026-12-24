import {useMemo} from 'react';
import {CarteMonde} from '../ui/base';
import {Globe} from '../ui/Globe';
import {PAYS,GROUPES} from '../lib/donnees';
import {dues,jourCle,moyenne,prochaineLecon,useEtat} from '../lib/progres';
import type {Aller} from '../App';
export const couleursMaitrise=(e:ReturnType<typeof useEtat>)=>Object.fromEntries(PAYS.filter(p=>!e.cartes[p.id+':lieu']&&!e.cartes[p.id+':cap']&&!e.cartes[p.id+':drap']).map(p=>[p.id,'pale']));
export function Accueil({aller}:{aller:Aller}){
  const e=useEtat();const d=dues(e).length;const l=prochaineLecon(e);const m=useMemo(()=>couleursMaitrise(e),[e.cartes]);const jour=e.detective[jourCle()];
  const vus=PAYS.length-Object.keys(m).length;const neuf=!Object.keys(e.cartes).length;
  return <section className="plein"><CarteMonde marques={m} etiquettes="aucune" cadre={null} marge={{d:380}} surClic={id=>aller({v:'explorer',pays:id})}/>
    <aside className="panneau accueil"><div className="salut"><Globe t={76} humeur={neuf?'curieux':d?'calme':'joie'}/><div>{e.nom&&<p>{new Date().getHours()<18?'Bonjour':'Bonsoir'} {e.nom}</p>}<h1>{neuf?'Le monde t’attend':d?`${d} carte${d>1?'s':''} à revoir`:'Tout est à jour'}</h1></div></div>
      <p>{neuf?'La carte est encore vide. Chaque pays que tu apprends prend sa couleur.':`${vus} pays colorié${vus>1?'s':''} sur 197. Les pays blancs t’attendent encore.`}</p>
      {d>0&&<button className="btn large" onClick={()=>aller({v:'apprendre',revision:true})}>Réviser maintenant</button>}
      {l&&<article className="tache"><h2>{l.nom}</h2><p>Leçon {GROUPES.indexOf(l)+1} sur {GROUPES.length} : « {l.titre} ». {l.pays.length} pays reliés par une histoire.</p><button className={'btn'+(d?' second':' large')} onClick={()=>aller({v:'apprendre',lecon:l.id})}>{neuf?'Commencer par les Caraïbes':'Apprendre ce groupe'}</button><button className="lien" onClick={()=>aller({v:'apprendre'})}>Choisir une autre leçon</button></article>}
      <article className="tache"><h2>Le pays du jour</h2><p>{jour!==undefined?`Enquête terminée : ${jour} points. Une nouvelle t’attend demain.`:'Six indices, du plus obscur au plus évident. Trouve-le le plus tôt possible.'}</p>{jour===undefined&&<button className="btn second" onClick={()=>aller({v:'quiz',mode:'jour'})}>Mener l’enquête</button>}</article>
      {!neuf&&<article className="tache"><h2>Le monde maîtrisé à {Math.round(moyenne(e,PAYS.map(p=>p.id))*100)} %</h2><button className="lien" onClick={()=>aller({v:'progres'})}>Voir mes progrès</button></article>}</aside></section>}
