// Tournage de la vidéo de démo : la vraie application joue dans un cadre, une souris simulée suit un minutage fixe de 90 secondes.
// Se lance avec `npm run demo` (serveur de développement ouvert).
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import type {ReactNode} from 'react';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import {Globe} from '../src/ui/Globe';
const $=<T extends Element=HTMLElement>(s:string)=>document.querySelector(s) as unknown as T;
const app=$<HTMLIFrameElement>('#app'),mots=$('#mots'),carton=$('#carton'),souris=$('#souris'),onde=$('#onde');const racine=createRoot(carton);
const Z=1.2,GX=120*Z,GY=122*Z;const w=(ms:number)=>new Promise(r=>setTimeout(r,ms));
let t0=0;const dire=(o:object)=>console.log('DEMO '+JSON.stringify(o));const t=()=>(performance.now()-t0)/1000;
/** Attend la seconde `s` de la vidéo. Un retard est signalé : il fausserait le minutage. */
const a=async(s:number)=>{const d=s-t();if(d<-.25)dire({retard:-d,s});if(d>0)await w(d*1000)};
const fen=()=>app.contentWindow as any,doc=()=>app.contentDocument!;
const q=(s:string)=>doc().querySelector(s) as HTMLElement;const bouton=(x:string,s='button')=>[...doc().querySelectorAll(s)].find(b=>b.textContent!.includes(x)) as HTMLElement;
const montrer=(n:ReactNode)=>{flushSync(()=>racine.render(n));carton.classList.remove('hors')};
const legende=async(s:string)=>{mots.classList.add('hors');await w(260);mots.textContent=s;mots.classList.remove('hors')};
let px=960,py=700;const place=(x:number,y:number)=>{px=x;py=y;souris.style.transform=`translate(${x-8}px,${y-4}px)`};place(px,py);
async function vers(x:number,y:number,ms=520){const x0=px,y0=py,d=performance.now();for(;;){const k=Math.min(1,(performance.now()-d)/ms),e=k<.5?4*k**3:1-(-2*k+2)**3/2;place(x0+(x-x0)*e,y0+(y-y0)*e-Math.sin(Math.PI*k)*18);if(k>=1)return;await new Promise(requestAnimationFrame)}}
function clic(){onde.style.left=px+'px';onde.style.top=py+'px';onde.animate([{opacity:.95,transform:'scale(.2)'},{opacity:0,transform:'scale(1)'}],{duration:480});dire({son:'clic',t:t()})}
const evt=(el:Element,n:string,x:number,y:number,plus={})=>{const W=fen();el.dispatchEvent(new (n[0]==='p'?W.PointerEvent:n==='wheel'?W.WheelEvent:W.MouseEvent)(n,{clientX:x,clientY:y,bubbles:true,cancelable:true,view:W,pointerId:1,...plus}))};
async function touche(el:HTMLElement){if(!el){dire({manque:t()});return}const r=el.getBoundingClientRect();await vers(GX+(r.left+r.width/2)*Z,GY+(r.top+r.height/2)*Z);clic();el.click()}
const toile=()=>{const c=q('.bienvenue canvas')??q('canvas');if(c)(c as any).setPointerCapture=()=>{};return c};
/** Clique sur un pays de la carte affichée. */
async function pays(id:string){const p=fen().__ecran(id);if(!p){dire({manque:id});return}await vers(GX+p[0]*Z,GY+p[1]*Z,430);clic();for(const n of ['pointermove','pointerdown','mousedown','pointerup','mouseup','click'])evt(toile(),n,p[0],p[1]);await w(350);const c=toile();if(c)evt(c,'pointerout',p[0],p[1],{relatedTarget:null})}
async function molette(x:number,y:number,pas:number,d=-32){const r=toile().getBoundingClientRect(),X=r.left+r.width*x,Y=r.top+r.height*y;await vers(GX+X*Z,GY+Y*Z);for(let i=0;i<pas;i++){evt(toile(),'wheel',X,Y,{deltaY:d});await w(26)}}
/** Glissement : le globe écoute les événements « pointer », la carte plate les événements « mouse ». */
async function glisser(fx:number,fy:number,dx:number,dy:number,ms:number){const c=toile(),r=c.getBoundingClientRect(),X=r.left+r.width*fx,Y=r.top+r.height*fy;await vers(GX+X*Z,GY+Y*Z);const b={buttons:1,button:0};evt(c,'pointerdown',X,Y,b);evt(c,'mousedown',X,Y,b);const d=performance.now();let x=X,y=Y;
  for(let k=0;k<1;){await new Promise(requestAnimationFrame);k=Math.min(1,(performance.now()-d)/ms);const e=k<.5?2*k*k:1-(-2*k+2)**2/2;x=X+dx*e;y=Y+dy*e;evt(c,'pointermove',x,y,b);evt(fen(),'mousemove',x,y,b);place(GX+x*Z,GY+y*Z)}evt(c,'pointerup',x,y);evt(fen(),'mouseup',x,y);evt(c,'pointerout',x,y,{relatedTarget:null})}
async function ecrire(s:string){const i=q('.scene input') as HTMLInputElement;for(let n=1;n<=s.length;n++){Object.getOwnPropertyDescriptor(fen().HTMLInputElement.prototype,'value')!.set!.call(i,s.slice(0,n));i.dispatchEvent(new (fen().Event)('input',{bubbles:true}));dire({son:'touche',t:t()});await w(210)}}
/** Répond à la question en cours, juste ou faux. */
async function repondre(juste:boolean){const Q=fen().__q;if(Q.type==='lieu'){await pays(juste?Q.juste:'ESP');return}const n=Q.choix.findIndex((c:any)=>(c.v===Q.juste)===juste);await touche(doc().querySelectorAll('.choix button')[n] as HTMLElement)}
const nav=(x:string)=>touche(bouton(x,'.liens button'));const scene=(o:boolean)=>{for(const e of [app,mots,souris])e.classList.toggle('hors',!o)};
async function jouer(){
  localStorage.setItem('meridia.v1',JSON.stringify({v:1,theme:'clair',prefs:{visites:false},tutos:{accueil:1}}));app.src='/';await new Promise(r=>app.onload=r);await document.fonts.ready;await w(2500);
  // Hasard fixe : chaque tournage donne les mêmes questions.
  let h=20;fen().Math.random=()=>{h=(h*16807)%2147483647;return h/2147483647};
  const O=fen().OscillatorNode.prototype,st=O.start;O.start=function(x:number){dire({son:'note',t:t()+Math.max(0,x-this.context.currentTime),f:this.frequency.value,o:this.type});return st.call(this,x)};
  montrer(<><Globe t={330} humeur="curieux"/><h1>Saurais-tu placer<br/>les 197 pays du monde ?</h1></>);await w(600);
  t0=performance.now();dire({debut:1});
  await a(3.4);carton.classList.add('hors');await a(3.9);montrer(<><Globe t={330} humeur="joie"/><h1>Méridia</h1><p>L’atlas qui se joue, sur Mac et Windows</p></>);
  await a(6.9);carton.classList.add('hors');await a(7.2);scene(true);legende('Méri, ton guide, fait connaissance');await a(8);await vers(GX+560*Z,GY+560*Z);clic();await ecrire('Maria');await a(9.8);await touche(bouton('Continuer'));
  await a(10.5);{const p=fen().__ecran('LBN'),r=toile().getBoundingClientRect();await molette((p[0]-r.left)/r.width,(p[1]-r.top)/r.height,22,-78)}await a(12.1);await pays('LBN');await a(13.4);await touche(bouton('Continuer'));await a(14.4);const cap=[...doc().querySelectorAll('.choix button')].find(b=>b.textContent!.includes('Beyrouth')) as HTMLElement;await touche(cap);await a(16.5);await touche(bouton('Continuer'));await a(17.6);await touche(bouton('Explorer','.departs button'));
  await a(18.6);legende('197 pays, une fiche pour chacun');await a(19.6);await pays('EGY');await a(22);await touche(bouton('Histoire','.onglets button'));await a(24.4);await touche(q('.fiche .fermer'));await a(25.2);await touche(bouton('Globe','.bascule button'));await a(26.4);await glisser(.66,.5,-330,40,1500);await glisser(.66,.55,-300,-60,1100);
  await a(30);legende('Des histoires pour ne plus oublier');await nav('Apprendre');await a(31.7);await touche(q('.entrer'));await a(37);await touche(bouton('Parcours','.lecon-onglets button'));await a(38.2);for(const[i,p]of ['CUB','JAM','HTI','DOM','BHS'].entries()){await a(38.2+i*.85);await pays(p)}
  await a(44.2);legende('25 époques, de −500 à aujourd’hui');await nav('Époques');for(const[s,d]of [[45.6,'−500'],[47.3,'1'],[49,'1279'],[50.7,'1492'],[52.4,'1815'],[54.1,'1914']] as [number,string][]){await a(s);await touche([...doc().querySelectorAll('.frise-temps button')].find(b=>b.textContent===d) as HTMLElement)}await a(55.2);await molette(.56,.2,27);await glisser(.6,.3,-70,190,650);
  await a(58.6);legende('Les drapeaux aussi ont une histoire');await nav('Drapeaux');await a(60);const f=[...doc().querySelectorAll('.evolutions article')].find(x=>x.textContent!.startsWith('France')) as HTMLElement,pg=q('.page');const y1=f.offsetTop-20,dd=performance.now();for(let k=0;k<1;){k=Math.min(1,(performance.now()-dd)/1500);pg.scrollTop=y1*(k<.5?4*k**3:1-(-2*k+2)**3/2);await new Promise(requestAnimationFrame)}await a(63.6);pg.scrollTo({top:0,behavior:'smooth'});await a(64.3);await touche(bouton('À ne pas confondre'));
  await a(66.8);legende('Joue par continent, avec ou sans chrono');await nav('Quiz');await a(68);await touche(bouton('Europe','.zones button'));await a(69);await touche(bouton('10 s'));await a(70);await touche(bouton('Lancer'));await a(71.3);await repondre(true);await a(73.6);await repondre(true);await a(75.9);await repondre(false);await a(79.2);await touche(q('.retour .btn'));await a(80.3);await repondre(true);
  await a(82.2);scene(false);await a(82.6);montrer(<><div style={{display:'flex',alignItems:'center',gap:40}}><Globe t={210} humeur="joie"/><h1>Méridia</h1></div><div className="chiffres"><div><b>197</b>pays</div><div><b>28</b>histoires</div><div><b>25</b>époques</div></div><p>Gratuit, sans compte, sans connexion</p><p style={{color:'#fff',fontWeight:700}}>github.com/JosiolaMenace/meridia</p></>);
  await a(90);dire({fin:1})}
jouer().catch(e=>dire({echec:String(e?.stack??e)}));
