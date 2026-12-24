import {useState} from 'react';
import {P,FICHES,CHRONO,EPOQUES,ANCIENS,GROUPES,nb,popTxt,anTxt,ancien,groupeDe,TERR} from '../lib/donnees';
import {useEtat,maj,maitrise,type Etat} from '../lib/progres';
import {Drapeau,Jauge} from './base';
import type {Aller} from '../App';
export function chronologie(id:string){const c=CHRONO[id]??{};const r:{n:string;s?:string;de:string;a:string;ep:string}[]=[];
  for(const e of EPOQUES){if(e.id==='2025')continue;const v=c[e.id];if(!v)continue;const[n,s]=Array.isArray(v)?v:[v,undefined];const d=r[r.length-1];if(d&&d.n===n)d.a=e.id;else r.push({n,s,de:e.id,a:e.id,ep:e.id})}return r}
const an=(id:string)=>anTxt(EPOQUES.find(e=>e.id===id)!.an);
export function Astuce({id}:{id:string}){const e=useEtat();return <label className="astuce"><span>Mon astuce</span><textarea rows={2} maxLength={400} value={e.astuces[id]??''} placeholder="Une image, un jeu de mots… Ce que tu inventes se retient mieux." onChange={x=>{const v=x.target.value;maj(s=>({astuces:{...s.astuces,[id]:v}}))}}/></label>}
export function Fiche({id,fermer,aller,choisir}:{id:string;fermer:()=>void;aller:Aller;choisir:(id:string)=>void}){
  const e:Etat=useEtat();const [o,setO]=useState<'essentiel'|'histoire'|'memoire'>('essentiel');
  if(TERR[id])return <aside className="fiche"><header><div><h2>{TERR[id]}</h2><p>{id==='ESH'?'Territoire au statut disputé entre le Maroc et le Front Polisario.':id==='ATA'?'Continent régi par un traité international, sans pays ni capitale.':'Territoire dépendant : il ne fait pas partie des 197 pays à apprendre.'}</p></div><button className="fermer" aria-label="Fermer" onClick={fermer}>×</button></header></aside>;
  const p=P[id],f=FICHES[id];if(!p)return null;const g=groupeDe(id);const ch=chronologie(id);const dr=ANCIENS.filter(a=>a.p===id);
  return <aside className="fiche" key={id}><header><img className="grand-drapeau" src={`./flags/${id}.svg`} alt={`Drapeau : ${p.nom}`}/><div><h2>{p.nom}</h2><p>{f.acc}</p></div><button className="fermer" aria-label="Fermer la fiche" onClick={fermer}>×</button></header>
    <nav className="onglets" role="tablist">{([['essentiel','Essentiel'],['histoire','Histoire'],['memoire','Mémoire']] as const).map(([k,t])=><button key={k} role="tab" aria-selected={o===k} onClick={()=>setO(k)}>{t}</button>)}</nav>
    <div className="corps">
    {o==='essentiel'&&<><dl><dt>Capitale</dt><dd><b>{f.cap}</b></dd><dt>Population</dt><dd>{popTxt(p.pop)} <small>({p.popA})</small></dd><dt>Superficie</dt><dd>{nb(p.sup<1?.44:Math.round(p.sup))} km²</dd><dt>Densité</dt><dd>{nb(Math.round(p.pop/Math.max(p.sup,.44)*10)/10)} hab./km²</dd><dt>Langues</dt><dd>{p.lang.slice(0,5).join(', ')}{p.lang.length>5&&` et ${p.lang.length-5} autres`}</dd><dt>Monnaie</dt><dd>{p.mon.join(', ')||'—'}</dd><dt>Accès à la mer</dt><dd>{p.mer?'oui':'non'}</dd></dl>
      <h3>{p.vois.length?'Pays voisins':'Aucun voisin terrestre'}</h3><div className="puces">{p.vois.map(v=><button key={v} onClick={()=>choisir(v)}><Drapeau id={v} l={20}/>{P[v].nom}</button>)}</div>
      <h3>Personnages</h3><ul className="persos">{f.per.map(([n,d,r])=><li key={n}><b>{n}</b> <small>{d}</small><br/>{r}</li>)}</ul></>}
    {o==='histoire'&&<><h3>Événements marquants</h3><ol className="frise">{f.ev.map(([a,t])=><li key={a+t}><b>{anTxt(a)}</b><span>{t}</span></li>)}</ol>
      {ch.length>0&&<><h3>Qui contrôlait ce lieu ?</h3><p className="note">À l'emplacement de {f.cap}, d'après des cartes historiques approximatives. Clique pour voir l'époque.</p><ol className="regne">{ch.map(c=><li key={c.de}><button onClick={()=>aller({v:'epoques',ep:c.ep,pays:id})}><span>{c.de===c.a?an(c.de):`${an(c.de)} – ${an(c.a)}`}</span><b>{c.n}</b>{c.s&&c.s!==c.n&&<small>{c.s}</small>}</button></li>)}</ol></>}
      {dr.length>0&&<><h3>Anciens drapeaux</h3><div className="anciens">{dr.map(a=><figure key={a.img}><img src={ancien(a.img)} alt={a.n}/><figcaption><b>{a.n}</b> {a.d}–{a.f}<br/>{a.t}</figcaption></figure>)}</div></>}</>}
    {o==='memoire'&&<><h3>Le situer</h3><p className="mnemo">{f.loc}</p><h3>Sa capitale</h3><p className="mnemo">{f.mcap}</p><Astuce id={id}/>
      <h3>Ta maîtrise</h3><Jauge v={maitrise(e,id)}/><p className="note">{GROUPES.findIndex(x=>x.id===g.id)+1}. {g.nom} : « {g.titre} »</p><button className="btn" onClick={()=>aller({v:'apprendre',lecon:g.id})}>Apprendre ce groupe</button></>}
    </div></aside>}
