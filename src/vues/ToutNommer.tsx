import {useEffect,useMemo,useRef,useState} from 'react';
import {CarteMonde,Jauge,son} from '../ui/base';
import {P} from '../lib/donnees';
import {exact,reconnaitre} from '../lib/texte';
import {gagner,noter,record,useEtat} from '../lib/progres';
const mmss=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
/** Écrire de mémoire tous les pays d'une région ; chaque pays trouvé s'allume sur la carte. */
export function ToutNommer({ids,region,quitter,rejouer}:{ids:string[];region:string;quitter:()=>void;rejouer:()=>void}){
  const total=ids.length*5;const cle='tout:'+(region||'monde');const e=useEtat();
  const [t,setT]=useState(total);const [trouves,setTr]=useState<string[]>([]);const [s,setS]=useState('');const [msg,setMsg]=useState('');const [fini,setFini]=useState(false);const [neuf,setNeuf]=useState(false);
  const fin=useRef(Date.now()+total*1000);const n=useRef(0);const clos=useRef(false);const champ=useRef<HTMLInputElement>(null);const dans=useMemo(()=>new Set(ids),[ids]);
  const clore=()=>{if(clos.current)return;clos.current=true;setFini(true);setMsg('');son('fin');gagner(n.current*3);setNeuf(n.current>0&&record(cle,n.current));const s=Math.round(total-Math.max(0,(fin.current-Date.now())/1000));
    const c:Record<string,[number,number,number]>={};for(const x of ids){const q=c[P[x].cont]??=[0,0,0];q[0]++;if(vus.current.has(x))q[1]++}for(const k in c)c[k][2]=Math.round(s*c[k][0]/ids.length);noter({m:'tout',z:region,n:ids.length,ok:n.current,s,l:0,b:0,c})};const vus=useRef(new Set<string>());
  useEffect(()=>{const i=setInterval(()=>{if(clos.current)return;const r=Math.max(0,(fin.current-Date.now())/1000);setT(r);if(!r)clore()},250);return()=>clearInterval(i)},[]);
  const prendre=(id:string)=>{setS('');if(!dans.has(id)){setMsg(`${P[id].nom} : hors de la région`);return}if(trouves.includes(id)){setMsg(`${P[id].nom} : déjà trouvé`);return}
    const l=[...trouves,id];n.current=l.length;vus.current=new Set(l);setTr(l);setMsg(P[id].nom);son('ok');if(l.length===ids.length)clore()};
  const ecrire=(v:string)=>{setS(v);const x=exact(v);if(x&&!x.suite&&!trouves.includes(x.id))prendre(x.id)};
  const marques=useMemo(()=>{const m:Record<string,string>=Object.fromEntries(trouves.map(x=>[x,'ok']));if(fini)for(const x of ids)m[x]??='non';return m},[trouves,fini,ids]);
  const manques=ids.filter(x=>!trouves.includes(x)).sort((a,b)=>P[a].nom.localeCompare(P[b].nom,'fr'));
  return <section className="plein seance"><div className="barre-seance"><div className="etapes"><span className={'chrono'+(t<20&&!fini?' urgent':'')}>{mmss(t)}</span><span>{trouves.length} / {ids.length}</span><span>Record : {e.records[cle]??0}</span><button className="lien" onClick={quitter}>Quitter</button></div><Jauge v={trouves.length/ids.length}/></div>
    <CarteMonde cadre={region?ids:null} rotation={region==='Océanie'?-170:-11} marge={{h:70,b:fini?0:100,d:fini?400:0}} marques={marques} etiquettes={fini?'pays':'aucune'} bulle={fini}/>
    {!fini?<form className="saisie-tout" onSubmit={x=>{x.preventDefault();const id=reconnaitre(s);if(id)prendre(id);else if(s.trim()){setMsg('Je ne reconnais pas ce nom');son('non')}}}>
      <input ref={champ} autoFocus value={s} onChange={x=>ecrire(x.target.value)} placeholder="Écris un pays…" aria-label="Écris un pays" autoComplete="off" spellCheck={false}/><button type="button" className="btn second" onClick={clore}>J’ai fini</button><p role="status">{msg||'Le nom est pris dès qu’il est complet. Entrée accepte les petites fautes.'}</p></form>
    :<aside className="panneau large bilan"><h1>{trouves.length} sur {ids.length}</h1><p>{manques.length?`Il te reste ${manques.length} pays à retenir.`:`Tous trouvés avec ${mmss(t)} d’avance.`}{neuf?' Nouveau record !':''}</p>{manques.length>0&&<><h3>Oubliés</h3><p>{manques.map(x=>P[x].nom).join(', ')}.</p></>}<div className="actions"><button className="btn large" onClick={rejouer}>Rejouer</button><button className="btn second" onClick={quitter}>Autres quiz</button></div></aside>}</section>}
