import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {CarteMonde,Drapeau,son} from './base';
import {Globe} from './Globe';
import {FICHES,P,drapeau} from '../lib/donnees';
import {question} from '../lib/quiz';
import {maj,propreNom,useEtat} from '../lib/progres';
import type {Aller,Vue} from '../App';
/** Une étape montre un endroit de l'écran (`cible`). Avec `fait`, elle attend que l'utilisateur agisse pour de vrai. */
interface Etape{cible?:string;t:string;x:string;fait?:()=>boolean}
const voit=(s:string)=>!!document.querySelector(s);
const presse=(s:string,t:string)=>[...document.querySelectorAll(s)].some(b=>b.textContent!.startsWith(t)&&(b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'));
export type NomVisite=Vue['v'];
export const VISITES:Record<NomVisite,{nom:string;d:string;l:Etape[]}>={
  accueil:{nom:'Le tableau de bord',d:'Où trouver quoi, et par quoi commencer.',l:[
    {cible:'.panneau.accueil',t:'Ton point de départ',x:'Ici, je te propose la prochaine leçon, tes révisions et le pays du jour. Rien n’est obligatoire : fais dans l’ordre que tu veux.'},
    {cible:'.menu .liens',t:'Tout est ouvert',x:'Chaque rubrique est accessible dès maintenant. Aucune n’attend un niveau ou une leçon terminée.'},
    {cible:'.pied',t:'C’est toi',x:'Ton nom, ton niveau et ta série de jours. Clique dessus pour changer de nom ou d’emblème.'},
    {cible:'.aide-menu',t:'Je reste là',x:'Clique ici quand tu veux revoir une visite guidée.'}]},
  explorer:{nom:'Explorer la carte',d:'Ouvrir une fiche, chercher, passer au globe.',l:[
    {cible:'.carte',t:'Clique sur un pays',x:'N’importe lequel. La molette zoome, et tu peux faire glisser la carte.',fait:()=>voit('.fiche')},
    {cible:'.fiche .onglets',t:'Ouvre l’onglet Histoire',x:'Chaque fiche a trois onglets : l’essentiel, l’histoire et des astuces pour retenir.',fait:()=>!voit('.fiche')||presse('.fiche .onglets button','Histoire')},
    {cible:'.barre .bascule',t:'Passe au globe',x:'Clique sur « Globe », puis fais-le tourner à la souris.',fait:()=>presse('.barre .bascule button','Globe')},
    {cible:'.barre .champ',t:'Ou cherche directement',x:'Tape un pays ou une capitale. « Au hasard » t’emmène où tu ne t’attends pas.'}]},
  apprendre:{nom:'Apprendre avec les histoires',d:'Leçons libres : histoire, pays, parcours, exercices.',l:[
    {cible:'.groupes',t:'Choisis une leçon',x:'Clique sur le groupe qui te tente. Tu n’as pas à suivre l’ordre.',fait:()=>voit('.lecon-onglets')},
    {cible:'.lecon-onglets',t:'Quatre onglets, tous ouverts',x:'L’histoire, les pays un par un, le parcours sur la carte, puis les exercices. Clique sur « Pays ».',fait:()=>!voit('.lecon-onglets')||presse('.lecon-onglets button','Pays')},
    {cible:'.panneau .pas',t:'Avance à ton rythme',x:'Passe d’un pays à l’autre, ou change d’onglet à tout moment : ta place est gardée tant que tu restes dans la leçon.'}]},
  quiz:{nom:'Préparer un quiz',d:'Continents, chrono, défis et statistiques.',l:[
    {cible:'.zones',t:'Choisis un continent',x:'Clique sur un ou plusieurs continents. « Monde entier » revient à tout.',fait:()=>[...document.querySelectorAll('.zones button')].slice(1).some(b=>b.getAttribute('aria-pressed')==='true')},
    {cible:'.preparer .reglages',t:'Règle la difficulté',x:'Le nombre de questions, et un chrono si tu veux du piment.'},
    {cible:'.familles',t:'Lance-toi',x:'Clique sur une carte pour démarrer. Plus bas, les défis se jouent d’une traite.'},
    {cible:'.entete .bascule',t:'Suis tes progrès',x:'Ta réussite et ta vitesse, par quiz et par continent, sont dans « Mes statistiques ».'}]},
  epoques:{nom:'Voyager dans le temps',d:'Changer d’époque et interroger un territoire.',l:[
    {cible:'.frise-temps',t:'Change d’époque',x:'Clique sur 1492, ou sur une autre date. Les flèches du clavier marchent aussi.',fait:()=>!presseEpoque('1914')},
    {cible:'.carte',t:'Interroge un territoire',x:'Clique sur un empire ou un royaume pour savoir ce qu’il est devenu.',fait:()=>voit('.infos-entite')},
    {cible:'.commandes .rond',t:'Fais défiler l’histoire',x:'Ce bouton enchaîne les époques. Zoome quand tu veux : les frontières se précisent.'}]},
  drapeaux:{nom:'Découvrir les drapeaux',d:'À travers le temps, pièges et drapeaux actuels.',l:[
    {cible:'.entete .bascule',t:'Trois façons de regarder',x:'Clique sur « À ne pas confondre » pour voir les drapeaux qui se ressemblent.',fait:()=>presse('.entete .bascule button','À ne pas')},
    {cible:'.entete .bascule',t:'Et tous les autres',x:'« Les 197 » les montre par continent. Un clic sur un drapeau ouvre sa fiche. L’onglet choisi est gardé en mémoire.'}]},
  progres:{nom:'Suivre sa progression',d:'Carte de maîtrise, badges, profil et sauvegarde.',l:[
    {cible:'.carte-progres',t:'Ta carte du monde',x:'Plus un pays est foncé, mieux tu le connais.'},
    {cible:'.profil',t:'Ton profil',x:'Ton nom et ton emblème se changent ici.'},
    {cible:'.reglages.bas',t:'Garde une copie',x:'« Exporter » crée un fichier de sauvegarde, à importer sur un autre ordinateur.'}]}};
function presseEpoque(a:string){return document.querySelector('.frise-temps [aria-current=true]')?.textContent===a}
export const terminee=(v:NomVisite)=>maj(e=>({tutos:{...e.tutos,[v]:Date.now()}}));
/** Visite guidée : un halo sur l'élément, une bulle à côté. On peut cliquer partout pendant ce temps. */
export function Visite({v,propose,fermer}:{v:NomVisite;propose:boolean;fermer:()=>void}){
  const V=VISITES[v];const [i,setI]=useState(propose?-1:0);const [r,setR]=useState<DOMRect|null>(null);const [bravo,setB]=useState(false);const bulle=useRef<HTMLDivElement>(null);const [pos,setPos]=useState({left:-9999,top:0});const E=i<0?null:V.l[i];
  const finir=()=>{terminee(v);fermer()};const suite=()=>{setB(false);if(i>=V.l.length-1){son('fin');finir()}else setI(i+1)};
  useEffect(()=>{if(!E)return;let ok=false,t=0,arme=!E.fait?.();
    if(E.cible)document.querySelector(E.cible)?.scrollIntoView({block:'nearest'});
    const pas=()=>{const el=E.cible?document.querySelector(E.cible):null;const b=el?.getBoundingClientRect();const n=b&&b.width?b:null;setR(a=>a&&n&&a.x===n.x&&a.y===n.y&&a.width===n.width&&a.height===n.height?a:n);
      // Si l'action était déjà faite avant l'étape, on n'enchaîne pas tout seul : un bouton Suivant s'affiche.
      if(E.fait&&arme&&!ok&&E.fait()){ok=true;setB(true);son('ok');t=window.setTimeout(suite,1100)}};
    setLibre(!arme);pas();const h=setInterval(pas,120);return()=>{clearInterval(h);clearTimeout(t)}},[i]);
  const [libre,setLibre]=useState(false);
  useEffect(()=>{const f=(k:KeyboardEvent)=>{if(k.key==='Escape')finir()};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)});
  useEffect(()=>{if(!E?.fait)bulle.current?.querySelector<HTMLElement>('.btn')?.focus({preventScroll:true})},[i]);
  // La bulle se place du côté où il reste le plus de place ; sur une grande cible, elle se pose dedans, en bas.
  useLayoutEffect(()=>{const b=bulle.current;if(!b)return;const w=b.offsetWidth,h=b.offsetHeight,W=innerWidth,H=innerHeight,m=18;const borne=(x:number,a:number,z:number)=>Math.max(a,Math.min(z,x));
    if(!r){setPos({left:W-w-24,top:H-h-24});return}const cx=r.left+r.width/2-w/2,cy=r.top+r.height/2-h/2;
    const c=[[r.right+m,cy,W-r.right-w-2*m],[r.left-w-m,cy,r.left-w-2*m],[cx,r.bottom+m,H-r.bottom-h-2*m],[cx,r.top-h-m,r.top-h-2*m]].filter(x=>x[2]>=0).sort((a,z)=>z[2]-a[2])[0];
    setPos(c?{left:borne(c[0],m,W-w-m),top:borne(c[1],m,H-h-m)}:{left:borne(r.left+m,m,W-w-m),top:borne(Math.min(r.bottom,H)-h-m,m,H-h-m)})},[r,i,bravo]);
  return <>{E&&r&&<div className="halo" style={{left:r.left-6,top:r.top-6,width:r.width+12,height:r.height+12}}/>}
    <div className="visite" ref={bulle} role="dialog" aria-label={`Visite : ${V.nom}`} style={pos}><Globe t={62} humeur={bravo?'joie':E?.fait?'curieux':'calme'}/><div aria-live="polite">
      {E?<><h2>{bravo?'Voilà !':E.t}</h2>{!bravo&&<p>{E.x}</p>}<div className="pas-visite"><span className="points" aria-label={`Étape ${i+1} sur ${V.l.length}`}>{V.l.map((_,j)=><i key={j} className={j<=i?'fait':''}/>)}</span>{!bravo&&(E.fait&&!libre?<button className="lien" onClick={suite}>Passer</button>:<button className="btn" onClick={suite}>{i===V.l.length-1?'C’est compris':'Suivant'}</button>)}{i<V.l.length-1&&!bravo&&<button className="lien doux" onClick={finir}>Arrêter</button>}</div></>
      :<><h2>Première fois ici ?</h2><p>{V.d} Je te montre en {V.l.length} étapes.</p><div className="pas-visite"><button className="btn" onClick={()=>setI(0)}>Montre-moi</button><button className="lien" onClick={finir}>Je me débrouille</button></div></>}</div></div></>}
/** Premier lancement : faire connaissance, choisir un pays, répondre à une question, puis choisir où aller. */
export function Bienvenue({aller,fermer}:{aller:Aller;fermer:(visite?:NomVisite)=>void}){
  const e=useEtat();const [i,setI]=useState(0);const [nom,setNom]=useState(e.nom);const [fav,setFav]=useState(e.fav);const [rep,setRep]=useState<string|null>(null);const q=useMemo(()=>fav?question('cap',fav):null,[fav]);const bon=!!q&&rep===q.juste;
  const n=propreNom(nom);const finir=(v:Vue)=>{maj(x=>({nom:n,fav,tutos:{...x.tutos,bienvenue:Date.now()}}));aller(v);fermer(v.v)};
  const choisir=(id:string)=>{if(!P[id])return;setFav(id);setRep(null);son('ok')};
  const bulle=[n?`Enchanté, ${n} !`:'Bonjour, je suis Méri.',fav?`${P[fav].nom}, très bon choix.`:'Montre-moi un pays que tu aimes.',rep===null?'Petite question, pour voir.':bon?'Bravo, tu démarres fort !':'Pas grave, on apprend pour ça.',n?`On commence par quoi, ${n} ?`:'On commence par quoi ?'][i];
  return <div className="bienvenue" role="dialog" aria-modal="true" aria-label="Bienvenue dans Méridia"><button className="lien passer" onClick={()=>finir({v:'accueil'})}>Passer l’accueil</button>
    <div className={'scene s'+i}><div className="parole"><Globe t={i===0?210:104} humeur={i===2&&rep?bon?'joie':'oups':i===1&&!fav||i===2?'curieux':i===3||fav&&i===1?'joie':'calme'} titre="Méri, le globe"/><h1 aria-live="polite">{bulle}</h1></div>
    {i===0&&<form onSubmit={x=>{x.preventDefault();setI(1)}}><p>Je t’accompagne pour apprendre les pays, leurs drapeaux et leur histoire. Comment t’appelles-tu ?</p><div className="ligne"><input autoFocus value={nom} maxLength={24} onChange={x=>setNom(x.target.value)} placeholder="Ton prénom ou un surnom" aria-label="Ton nom de profil"/><button className="btn large">{n?'Continuer':'Rester anonyme'}</button></div><small>Il reste sur cet ordinateur. Tu pourras le changer.</small></form>}
    {i===1&&<><div className="carte-accueil"><CarteMonde cadre={null} etiquettes="aucune" marques={fav?{[fav]:'cible'}:undefined} surClic={choisir}/></div><div className="ligne">{fav?<><Drapeau id={fav} l={52}/><p>{FICHES[fav].acc}</p></>:<p>Clique dessus sur la carte. Il deviendra ton emblème. La molette zoome.</p>}<button className="btn large" disabled={!fav} onClick={()=>setI(2)}>Continuer</button>{!fav&&<button className="lien" onClick={()=>setI(3)}>Sans emblème</button>}</div></>}
    {i===2&&q&&<><p className="demande">Quelle est la capitale du pays suivant : <b>{P[fav].nom}</b> ?</p><div className="choix">{q.choix!.map(c=><button key={c.v} disabled={rep!==null} className={rep===null?'':c.v===q.juste?'ok':c.v===rep?'non':'pale'} onClick={()=>{setRep(c.v);son(c.v===q.juste?'ok':'non')}}>{c.t}</button>)}</div>{rep!==null&&<div className="ligne"><p><b>{FICHES[fav].cap}.</b> Pour la retenir : <span className="mnemo">{FICHES[fav].mcap}</span></p><button className="btn large" autoFocus onClick={()=>setI(3)}>Continuer</button></div>}</>}
    {i===3&&<><div className="departs">{([['apprendre','Apprendre','Des histoires à visualiser pour retenir les pays.'],['explorer','Explorer','Une carte, un globe et 197 fiches.'],['quiz','Jouer','Des quiz par continent, avec ou sans chrono.'],['epoques','Remonter le temps','Les frontières de −500 à aujourd’hui.']] as [Vue['v'],string,string][]).map(([v,t,x])=><button key={v} onClick={()=>finir({v} as Vue)}><b>{t}</b><span>{x}</span></button>)}</div><p className="demande">Tout reste ouvert ensuite, dans l’ordre que tu veux.</p></>}
    </div><span className="points" aria-hidden>{[0,1,2,3].map(j=><i key={j} className={j<=i?'fait':''}/>)}</span></div>}
/** Centre d'aide : toutes les visites, à la demande. */
export function Aide({lancer,accueil,fermer}:{lancer:(v:NomVisite)=>void;accueil:()=>void;fermer:()=>void}){const e=useEtat();const d=useRef<HTMLDialogElement>(null);useEffect(()=>{d.current?.showModal()},[]);
  return <dialog className="aide" ref={d} onClose={fermer} onClick={x=>{if(x.target===d.current)d.current!.close()}} aria-label="Visites guidées"><div><header><Globe t={70} humeur="calme"/><div><h2>Qu’est-ce que je te montre ?</h2><p>Chaque visite dure moins d’une minute et se passe sur le vrai écran.</p></div><button className="fermer" aria-label="Fermer" onClick={()=>d.current!.close()}>×</button></header>
    <ul>{(Object.keys(VISITES) as NomVisite[]).map(v=><li key={v}><button onClick={()=>lancer(v)}><b>{VISITES[v].nom}</b><span>{VISITES[v].d}</span>{e.tutos[v]>1&&<small>Déjà vue</small>}</button></li>)}</ul>
    <footer><button className="btn second" onClick={accueil}>Revoir l’accueil</button><label className="coche"><input type="checkbox" checked={e.prefs.visites} onChange={x=>{const c=x.target.checked;maj(s=>({prefs:{...s.prefs,visites:c}}))}}/>Proposer une visite sur chaque nouvelle page</label></footer></div></dialog>}
/** Nom et emblème, modifiables à tout moment. */
export function Profil(){const e=useEtat();const [ouvert,setO]=useState(false);const [nom,setNom]=useState(e.nom);
  return <div className="profil">{e.fav?<img src={drapeau(e.fav)} alt={`Emblème : ${P[e.fav].nom}`}/>:<Globe t={62} humeur="calme"/>}<label>Nom de profil<input value={nom} maxLength={24} placeholder="Voyageur sans nom" onChange={x=>{setNom(x.target.value);maj(()=>({nom:propreNom(x.target.value)}))}}/></label><button className="btn second" aria-expanded={ouvert} onClick={()=>setO(!ouvert)}>{e.fav?'Changer d’emblème':'Choisir un emblème'}</button>{e.fav&&<button className="lien" onClick={()=>maj(()=>({fav:''}))}>Retirer</button>}
    {ouvert&&<div className="emblemes">{Object.values(P).slice().sort((a,b)=>a.nom.localeCompare(b.nom,'fr')).map(p=><button key={p.id} title={p.nom} aria-label={p.nom} aria-pressed={e.fav===p.id} onClick={()=>{maj(()=>({fav:p.id}));setO(false)}}><img src={drapeau(p.id)} alt="" loading="lazy"/></button>)}</div>}</div>}
