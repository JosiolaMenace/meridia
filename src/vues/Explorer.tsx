import {useState} from 'react';
import {CarteMonde,ChampPays,estTerritoire} from '../ui/base';
import {Fiche} from '../ui/Fiche';
import {CONTINENTS,PAYS,FICHES,P} from '../lib/donnees';
import {reconnaitre} from '../lib/texte';
import type {Aller} from '../App';
export function Explorer({aller,depart}:{aller:Aller;depart?:string}){
  const [id,setId]=useState<string|null>(depart??null);const [globe,setGlobe]=useState(false);const [cont,setC]=useState('');const [caps,setCaps]=useState(false);
  const cadre=id&&!estTerritoire(id)?[id]:cont?PAYS.filter(p=>p.cont===cont).map(p=>p.id):null;
  const pts=caps?PAYS.filter(p=>!cont||p.cont===cont).map(p=>({c:p.cap,t:FICHES[p.id].cap})):undefined;
  return <section className="plein"><CarteMonde territoires globe={globe} cadre={cadre} rotation={cont==='Océanie'||id&&P[id]?.cont==='Océanie'?-160:-11} marge={{d:id?400:0,h:60}} marques={id?{[id]:'cible'}:undefined} points={id&&P[id]?[{c:P[id].cap,t:FICHES[id].cap}]:cont?pts:undefined} surClic={setId}/>
    <div className={'barre'+(id?' reduite':'')}><ChampPays valider={setId} libre={reconnaitre} placeholder="Chercher un pays ou une capitale" auto={false} texte=""/>
      <select aria-label="Continent" value={cont} onChange={e=>{setC(e.target.value);setId(null)}}><option value="">Monde entier</option>{CONTINENTS.map(c=><option key={c}>{c}</option>)}</select>
      {cont&&<label className="coche"><input type="checkbox" checked={caps} onChange={e=>setCaps(e.target.checked)}/>Capitales</label>}
      <div className="bascule" role="group" aria-label="Type de carte"><button aria-pressed={!globe} onClick={()=>setGlobe(false)}>Carte</button><button aria-pressed={globe} onClick={()=>setGlobe(true)}>Globe</button></div>
      <button className="btn second" onClick={()=>setId(PAYS[Math.floor(Math.random()*PAYS.length)].id)}>Au hasard</button></div>
    {id&&<Fiche id={id} fermer={()=>setId(null)} aller={aller} choisir={setId}/>}</section>}
