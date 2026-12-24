import {useEffect,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState,forwardRef} from 'react';
import {geoEqualEarth,geoOrthographic,geoPath,geoGraticule10,geoBounds,geoArea,geoInterpolate,geoDistance,geoContains,type GeoProjection} from 'd3-geo';
import {zoom,zoomIdentity,type ZoomTransform} from 'd3-zoom';
import {select} from 'd3-selection';
import 'd3-transition';
import type {Geo} from '../lib/donnees';

export type Etiquette='aucune'|'pays'|'tout';
export type Marque='cible'|'ok'|'non'|'choix'|'pale'|'proche'|string;
export interface CarteProps{
  couche:Geo[];/** Mêmes entités, contours plus fins : chargées au premier zoom. */detail?:()=>Promise<Geo[]>;/** Mêmes entités, contours allégés : pour le globe vu en entier. */legere?:Geo[];cle:(f:Geo)=>string;teinte:(f:Geo)=>number|null;nom:(f:Geo)=>string;
  marques?:Record<string,Marque>;etiquettes?:Etiquette;globe?:boolean;rotation?:number;
  route?:string[];points?:{c:[number,number];t:string}[];contour?:Geo[];
  cadre?:string[]|null;marge?:{d?:number;b?:number;g?:number;h?:number};
  surClic?:(id:string,f:Geo)=>void;surSurvol?:(id:string|null)=>void;bulle?:boolean;microFixe?:boolean;aria?:string;theme?:string;
}
export interface CarteRef{cadrer:(ids:string[]|null)=>void;zoomer:(k:number)=>void}
const MERS:[string,number,number,number][]=[['Océan Atlantique',-38,28,0],['Océan Atlantique',-15,-25,0],['Océan Pacifique',-140,5,0],['Océan Pacifique',165,28,0],['Océan Indien',78,-25,0],['Océan Austral',30,-60,1.6],['Océan Arctique',-10,81,1.6],['Mer Méditerranée',18.5,34.6,3],['Mer des Caraïbes',-75,14.8,3],['Mer Noire',34.5,43.2,5],['Mer Caspienne',50.6,41.5,6],['Mer Rouge',38,20.3,5],['Mer du Nord',3.5,56.5,5],['Mer Baltique',19.5,57,6],['Mer d’Arabie',63,14,2.5],['Golfe du Bengale',88,14,3],['Mer de Chine méridionale',114,14.5,3.5],['Mer du Japon',135,40,4],['Golfe du Mexique',-91,25,3],['Golfe de Guinée',2,1.5,3.5],['Mer de Corail',155,-16,3.5],['Mer de Tasman',160,-38,3],['Golfe Persique',51.3,27.2,8],['Mer de Béring',-177,58,3],['Baie d’Hudson',-86,59.5,3]];
interface Forme{f:Geo;id:string;p:Path2D;x:number;y:number;w:number;h:number;c:[number,number]|null;taille:number;aire:number}
interface Morceau{p:Path2D;x:number;y:number;w:number;h:number}
interface Mot{l:string[];x:number;y:number;px:number;eau?:boolean}
const cleGeo=(f:Geo)=>`${f.id??f.properties.n??''}|${f.properties.s??''}`;
const SEUIL_DETAIL=2.2,VOILE=.6,FONDU=280;
const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Trace chaque morceau à part, par petites tranches pour ne pas bloquer l'écran. */
async function tracerFin(fs:Geo[],proj:GeoProjection,actif:()=>boolean){const r=new Map<string,Morceau[]>();let t=performance.now();
  for(const f of fs){const l:Morceau[]=[];for(const c of f.geometry.coordinates){const p=new Path2D();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const v=(x:number,y:number)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
      geoPath(proj,{beginPath(){},closePath(){p.closePath()},moveTo(x:number,y:number){v(x,y);p.moveTo(x,y)},lineTo(x:number,y:number){v(x,y);p.lineTo(x,y)},arc(){}} as any)({type:'Polygon',coordinates:c});
      if(x1>=x0)l.push({p,x:x0,y:y0,w:x1-x0,h:y1-y0});if(performance.now()-t>7){await new Promise(o=>setTimeout(o));if(!actif())return null;t=performance.now()}}
    r.set(cleGeo(f),l)}return r}
const lireCouleurs=()=>{const s=getComputedStyle(document.documentElement);const g=(n:string)=>s.getPropertyValue(n).trim();return{mer:g('--mer'),grille:g('--grille'),terre:g('--terre'),neutre:g('--neutre'),trait:g('--trait'),encre:g('--encre'),halo:g('--halo'),eau:g('--eau'),t:[0,1,2,3,4,5].map(i=>g('--t'+i)),f:[0,1,2,3,4,5].map(i=>g('--f'+i)),cible:g('--cible'),ok:g('--ok'),non:g('--non'),choix:g('--accent'),pale:g('--pale'),proche:g('--proche')}};
const lon=(v:number)=>((v+540)%360)-180;
const centres=new WeakMap<Geo,[number,number]>();
function centre(f:Geo):[number,number]{let c=centres.get(f);if(c)return c;
  // Centre du plus grand morceau : la France reste en Europe, les États-Unis hors du Pacifique.
  const ps=f.geometry.coordinates;let m=ps[0],a=-1;for(const p of ps){const s=ps.length===1?1:geoArea({type:'Polygon',coordinates:p});if(s>a){a=s;m=p}}
  const pr=geoEqualEarth().rotate([-(m[0][0][0]),0]);const bord=m[0].map(q=>pr(q as [number,number])!);let [x,y]=geoPath(pr).centroid({type:'Polygon',coordinates:m});
  const dans=(u:number,v:number)=>{let k=false;for(let i=0,j=bord.length-1;i<bord.length;j=i++){const[a,b]=bord[i],[c,d]=bord[j];if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)k=!k}return k};
  const recul=(u:number,v:number)=>{let d=1e9;for(let i=1;i<bord.length;i++){const[a,b]=bord[i-1],[c,e]=bord[i];const l=(c-a)**2+(e-b)**2||1e-12;const t=Math.max(0,Math.min(1,((u-a)*(c-a)+(v-b)*(e-b))/l));d=Math.min(d,Math.hypot(u-a-t*(c-a),v-b-t*(e-b)))}return d};
  // Pays en croissant (Haïti, Croatie…) : le centre de gravité tombe dehors, on prend le point le plus à l'intérieur.
  if(isFinite(x)&&bord.length>4){const X=bord.map(q=>q[0]),Y=bord.map(q=>q[1]);const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
    if(!dans(x,y)||recul(x,y)<Math.min(x1-x0,y1-y0)*.07){let mieux=-1;const N=22,X0=x,Y0=y;for(let i=1;i<N;i++)for(let j=1;j<N;j++){const u=x0+(x1-x0)*i/N,v=y0+(y1-y0)*j/N;if(!dans(u,v))continue;const s=recul(u,v)-Math.hypot(u-X0,v-Y0)*.06;if(s>mieux){mieux=s;x=u;y=v}}}}
  const inv=isFinite(x)?pr.invert!([x,y]):null;
  c=(inv??m[0][0]) as [number,number];centres.set(f,c);return c}

const surfaces=new WeakMap<Geo,number>();
/** Côté apparent d'un pays sur un globe de rayon 1, vu depuis `o` : plus il est de biais, plus il paraît petit. */
function tailleGlobe(f:Geo,p:[number,number],o:[number,number]){let s=surfaces.get(f);if(s===undefined)surfaces.set(f,s=geoArea(f as any));return Math.sqrt(s*Math.max(0,Math.cos(geoDistance(p,o))))}

const cercles=new WeakMap<Geo,{c:[number,number];r:number}[]>();
/** Petit cercle qui entoure chaque morceau d'un pays : sert à écarter vite ce qui est loin. */
function cerclesDe(f:Geo){let l=cercles.get(f);if(!l)cercles.set(f,l=f.geometry.coordinates.map(p=>{const c=p[0][0] as [number,number];let r=0;for(const q of p[0])r=Math.max(r,geoDistance(c,q as [number,number]));return{c,r}}));return l}
const vecteurs=new WeakMap<Geo,Float64Array[][]>();
/** Sommets d'un pays en coordonnées 3D, calculés une fois ; les longs côtés sont coupés pour suivre la courbure. */
function vecteursDe(f:Geo){let r=vecteurs.get(f);if(r)return r;const R=Math.PI/180;
  r=f.geometry.coordinates.map(p=>p.map(a=>{const o:number[]=[];const v=(q:number[])=>{const c=Math.cos(q[1]*R);o.push(c*Math.cos(q[0]*R),c*Math.sin(q[0]*R),Math.sin(q[1]*R))};
    a.forEach((q,i)=>{if(i){const d=geoDistance(a[i-1] as any,q as any)/R;if(d>2){const g=geoInterpolate(a[i-1] as any,q as any),n=Math.ceil(d/2);for(let j=1;j<n;j++)v(g(j/n))}}v(q)});return Float64Array.from(o)}));
  vecteurs.set(f,r);return r}
/** Ajoute le pays au tracé en cours. Tracé direct s'il est tout entier face à nous ; d3 découpe seulement ce qui touche l'horizon. */
function tracerGlobe(x:CanvasRenderingContext2D,g:(o:any)=>unknown,f:Geo,o:[number,number],[tx,ty]:[number,number],R:number){const l=cerclesDe(f),V=vecteursDe(f);const k=Math.PI/180,sl=Math.sin(o[0]*k),cl=Math.cos(o[0]*k),sp=Math.sin(o[1]*k),cp=Math.cos(o[1]*k);let vu=false;
  for(let i=0;i<l.length;i++){const d=geoDistance(l[i].c,o);if(d-l[i].r>=Math.PI/2)continue;vu=true;if(d+l[i].r>=Math.PI/2-.01){g({type:'Polygon',coordinates:f.geometry.coordinates[i]});continue}
    for(const a of V[i]){for(let j=0;j<a.length;j+=3){const X=tx+R*(a[j+1]*cl-a[j]*sl),Y=ty-R*(a[j+2]*cp-sp*(a[j]*cl+a[j+1]*sl));if(j)x.lineTo(X,Y);else x.moveTo(X,Y)}x.closePath()}}
  return vu}

export const Carte=forwardRef<CarteRef,CarteProps>(function Carte(props,ref){
  const {couche,cle,teinte,nom,marques={},etiquettes='pays',globe=false,rotation=-11,route,points,contour,cadre,marge={},surClic,surSurvol,bulle=true,aria='Carte du monde',theme}=props;
  const boite=useRef<HTMLDivElement>(null),toile=useRef<HTMLCanvasElement>(null);
  const [dim,setDim]=useState({w:0,h:0});const [survol,setSurvol]=useState<{id:string;n:string;x:number;y:number}|null>(null);
  const tr=useRef<ZoomTransform>(zoomIdentity);const rot=useRef<[number,number,number]>([-10,-25,0]);const kGlobe=useRef(1);
  const bouge=useRef(false);const fini=useRef<number>(0);const raf=useRef(0);const zb=useRef<any>(null);const anim=useRef(0);const cadree=useRef(false);const neuve=useRef(false);
  const vifs=useRef(props);vifs.current=props;const survolRef=useRef<string|null>(null);

  useLayoutEffect(()=>{const r=boite.current!.getBoundingClientRect();if(r.width)setDim({w:Math.round(r.width),h:Math.round(r.height)})},[]);
  useEffect(()=>{const o=new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width),h=Math.round(e.contentRect.height);setDim(d=>d.w===w&&d.h===h?d:{w,h})});o.observe(boite.current!);return()=>o.disconnect()},[]);
  const dGlobe=globe?marge.d??0:0;const rGlobe=Math.max(60,Math.min(dim.w-dGlobe,dim.h)/2.15);
  const proj=useMemo<GeoProjection|null>(()=>{if(!dim.w||!dim.h)return null;
    if(globe){return geoOrthographic().translate([(dim.w-dGlobe)/2,dim.h/2]).scale(rGlobe).clipAngle(90).precision(.4)}
    return geoEqualEarth().rotate([rotation,0]).fitExtent([[8,8],[dim.w-8,dim.h-8]],{type:"MultiPoint",coordinates:[[lon(-rotation-179.5),0],[-rotation,83],[-rotation,-56],[lon(-rotation+179.5),0]]} as any).precision(.3)},[dim,globe,rotation,dGlobe,rGlobe]);

  const formes=useMemo<Forme[]>(()=>{if(!proj||globe)return[];const g=geoPath(proj);
    return couche.map(f=>{const c=proj(centre(f));let taille=0;
      const [[x0,y0],[x1,y1]]=g.bounds(f as any);const aire=g.area(f as any);taille=Math.sqrt(aire);
      return{f,id:cle(f),p:new Path2D(g(f as any)??''),x:x0,y:y0,w:x1-x0,h:y1-y0,c:c as any,taille,aire}})},[proj,couche,globe]);
  // Contours fins : demandés au premier zoom, puis utilisés tous ensemble pour que les frontières communes coïncident.
  const fin=useRef<{pour:Forme[]|null;m:Map<string,Morceau[]>|null}>({pour:null,m:null});
  const demanderFin=()=>{const d=vifs.current.detail;if(!d||!proj||globe||!formes.length||fin.current.pour===formes)return;const moi=fin.current={pour:formes,m:null as Map<string,Morceau[]>|null};const actif=()=>fin.current===moi;
    d().then(g=>actif()?tracerFin(g,proj,actif):null).then(m=>{if(m&&actif()){moi.m=m;dessiner()}}).catch(e=>console.error('Contours détaillés indisponibles',e))};
  useEffect(()=>()=>{fin.current={pour:null,m:null}},[formes]);
  const finDe=(f:Forme,k:number)=>k>=SEUIL_DETAIL&&fin.current.pour===formes?fin.current.m?.get(cleGeo(f.f)):undefined;
  const fond=useMemo(()=>{if(!proj||globe)return null;const g=geoPath(proj);return{s:new Path2D(g({type:'Sphere'})??''),g:new Path2D(g(geoGraticule10())??'')}},[proj,globe]);
  const trace=useMemo(()=>{if(!proj||globe||!contour)return null;const g=geoPath(proj);return contour.map(f=>new Path2D(g(f as any)??''))},[proj,globe,contour]);

  // Les rappels différés passent par cette référence, sinon ils redessineraient un état périmé (ou rien).
  const dernier=useRef<()=>void>(()=>{});const dessiner=()=>dernier.current();
  dernier.current=()=>{
    cancelAnimationFrame(raf.current);const peindre=()=>{const cv=toile.current;if(!cv||!proj)return;const x=cv.getContext('2d')!;const d=window.devicePixelRatio||1;
      const {marques={},etiquettes='pays',route,points}=vifs.current;const C=lireCouleurs();
      x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,dim.w,dim.h);
      if(globe){dessinGlobe(x,C);return}
      const {k,x:tx,y:ty}=tr.current;const vu=(f:Forme)=>f.x*k+tx<dim.w&&(f.x+f.w)*k+tx>0&&f.y*k+ty<dim.h&&(f.y+f.h)*k+ty>0;
      x.setTransform(d*k,0,0,d*k,d*tx,d*ty);x.lineJoin='round';
      x.fillStyle=C.mer;x.fill(fond!.s);x.strokeStyle=C.grille;x.lineWidth=.6/k;x.stroke(fond!.g);
      const visibles=formes.filter(vu);if(k>=SEUIL_DETAIL)demanderFin();
      const morceaux=new Map<Forme,Morceau[]>();for(const f of visibles)morceaux.set(f,(finDe(f,k)??[f]).filter(q=>vu(q as Forme)&&(q===f||Math.max(q.w,q.h)*k>.5)));
      for(const f of visibles){const m=marques[f.id],t=teinte(f.f);
        x.fillStyle=m&&m!=='pale'?((C as any)[m]??m):m==='pale'?C.pale:t==null?C.neutre:C.f[t];const l=morceaux.get(f)!;for(const q of l)x.fill(q.p);
        // Liseré intérieur coloré, comme sur les cartes murales d'école
        if(t!=null&&!m&&f.taille*k>9)for(const q of l){if(q!==f&&Math.max(q.w,q.h)*k<5)continue;x.save();x.clip(q.p);x.strokeStyle=C.t[t];x.lineWidth=Math.min(11,3+f.taille*k*.06)/k;x.stroke(q.p);x.restore()}}
      x.strokeStyle=C.trait;x.lineWidth=.75/k;for(const f of visibles)for(const q of morceaux.get(f)!)x.stroke(q.p);
      if(trace){x.strokeStyle=C.encre;x.globalAlpha=.55;x.setLineDash([3/k,2.5/k]);x.lineWidth=.8/k;for(const p of trace)x.stroke(p);x.setLineDash([]);x.globalAlpha=1}
      for(const f of visibles){const m=marques[f.id];if((m&&m!=='pale')||f.id===survolRef.current){x.strokeStyle=C.encre;x.lineWidth=(m&&m!=='pale'?1.8:1.3)/k;for(const q of morceaux.get(f)!)x.stroke(q.p)}}
      x.setTransform(d,0,0,d,0,0);
      const S=(c:[number,number]):[number,number]=>[c[0]*k+tx,c[1]*k+ty];
      // Pastilles pour les pays trop petits
      for(const f of visibles)if(petit(f,k)){const [a,b]=S(f.c!);const m=marques[f.id],t=teinte(f.f);const r=rayon(k,m,f.id===survolRef.current);
        x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=m?((C as any)[m]??m):t==null?C.neutre:C.t[t];x.fill();x.lineWidth=1.4;x.strokeStyle=m&&m!=='pale'?C.encre:C.halo;x.stroke()}
      if(route)dessinRoute(x,C,route.map(id=>formes.find(f=>f.id===id)).filter(Boolean).map(f=>S(f!.c!)));
      if(points)for(const p of points){const q=proj(p.c);if(!q)continue;const [a,b]=S(q as any);x.beginPath();x.arc(a,b,3.4,0,7);x.fillStyle=C.encre;x.fill();x.lineWidth=1.6;x.strokeStyle=C.halo;x.stroke();ecrire(x,C,p.t,a,b-12,12.5,700)}
      if(etiquettes==='aucune')mots.current.clear();else fondre(x,C,...noms(x,visibles,S,k,etiquettes));
    };
    // Une toile neuve ou redimensionnée est vide : on la peint sans attendre l'image suivante.
    if(neuve.current){neuve.current=false;peindre()}else raf.current=requestAnimationFrame(peindre)};
  const petit=(f:Forme,k:number)=>!!f.c&&f.taille*k<7&&vifs.current.cle(f.f)!==''&&vifs.current.teinte(f.f)!=null;
  const rayon=(k:number,m?:string,s?:boolean)=>(m&&m!=='pale'?6.5:Math.min(6,2.1+k*.45))+(s?1.5:0);
  function ecrire(x:CanvasRenderingContext2D,C:any,t:string,a:number,b:number,px:number,gras=600,coul?:string,ital=false){x.font=ital?`italic 400 ${px}px "Newsreader Variable",serif`:`${gras} ${px}px "Archivo Variable",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';if(!ital){x.lineWidth=3.2;x.strokeStyle=C.halo;x.strokeText(t,a,b)}x.fillStyle=coul??C.encre;x.fillText(t,a,b)}
  /** Les noms restent pendant le mouvement, un peu estompés ; chacun apparaît et disparaît en fondu. */
  const mots=useRef(new Map<string,number>()),voile=useRef(1),avant=useRef(0);
  function fondre(x:CanvasRenderingContext2D,C:any,voulus:Map<string,Mot>,autres:Map<string,Mot>){
    const t=performance.now(),dt=Math.min(40,t-avant.current),fige=calme(),neuf=!mots.current.size;avant.current=t;let suite=false;
    const but=bouge.current&&!fige?VOILE:1;voile.current+=(but-voile.current)*(fige?1:1-Math.exp(-dt/(but<1?110:190)));if(Math.abs(but-voile.current)<.01)voile.current=but;else suite=true;
    for(const c of voulus.keys())if(!mots.current.has(c))mots.current.set(c,neuf||fige?1:0);
    for(const [c,a0] of mots.current){const ok=voulus.has(c),m=voulus.get(c)??autres.get(c);const a=fige?+ok:Math.max(0,Math.min(1,a0+(ok?dt:-dt)/FONDU));
      if(!m||!ok&&!a){mots.current.delete(c);continue}mots.current.set(c,a);if(a!==+ok)suite=true;
      x.globalAlpha=a*a*(3-2*a)*voile.current;m.l.forEach((s,i)=>ecrire(x,C,s,m.x,m.y+(i-(m.l.length-1)/2)*m.px*1.08,m.px,m.eau?400:600,m.eau?C.eau:undefined,m.eau))}
    x.globalAlpha=1;if(suite)dessiner()}
  function noms(x:CanvasRenderingContext2D,fs:Forme[],S:(c:[number,number])=>[number,number],k:number,mode:Etiquette):[Map<string,Mot>,Map<string,Mot>]{
    const voulus=new Map<string,Mot>(),autres=new Map<string,Mot>();const la0=(c:string)=>mots.current.has(c);
    const pris:number[][]=[];const libre=(r:number[])=>!pris.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
    x.letterSpacing='0px';
    if(mode!=='aucune')for(const [t,lo,la,km] of MERS){const c='~'+t+lo;const cache=k<km*.55;if(cache&&!la0(c))continue;const q=proj!([lo,la]);if(!q)continue;const [a,b]=S(q as any);if(a<0||b<0||a>dim.w||b>dim.h)continue;const px=km===0?17:14;x.font=`italic 400 ${px}px "Newsreader Variable",serif`;const w=x.measureText(t).width/2+4;const r=[a-w,b-10,a+w,b+10];const mot:Mot={l:[t],x:a,y:b,px,eau:true};if(cache||!libre(r)){autres.set(c,mot);continue}pris.push(r);voulus.set(c,mot)}
    const cles=vifs.current.marques??{};const fort=(f:Forme)=>/^(ok|cible)$/.test(cles[f.id]??'')?1:0;const peu=fs.filter(fort).length<=3;
    for(const f of [...fs].sort((a,b)=>(peu?fort(b)-fort(a):0)||b.taille-a.taille)){const cible=peu&&!!fort(f);if(!f.c)continue;const t=vifs.current.nom(f.f);if(!t)continue;const s=f.taille*k;const mini=petit(f,k)||cible&&s<60;
      const c=cleGeo(f.f);let cache=!cible&&(mini?k<5:s<(mode==='tout'?22:26));if(cache&&!la0(c))continue;const [a,b]=S(f.c);if(a<-40||b<0||a>dim.w+40||b>dim.h)continue;
      const px=mini?11.5:Math.max(11,Math.min(19,s*.11+7));x.font=`600 ${px}px "Archivo Variable",sans-serif`;let l=[t];let w=x.measureText(t).width;
      if(w>Math.max(s*1.15,60)&&t.includes(' ')){const mots=t.split(' ');let mi=1,best=1e9;for(let i=1;i<mots.length;i++){const m=Math.max(x.measureText(mots.slice(0,i).join(' ')).width,x.measureText(mots.slice(i).join(' ')).width);if(m<best){best=m;mi=i}}l=[mots.slice(0,mi).join(' '),mots.slice(mi).join(' ')];w=best}
      if(!mini&&w>Math.max(f.w*k*1.1,s*1.7))cache=true;const y=mini?b-(petit(f,k)?13:s*.55+9)-(l.length-1)*6:b;const hh=l.length*px*.58;const r=[a-w/2-3,y-hh-1,a+w/2+3,y+hh+1];if(cache||!libre(r)){autres.set(c,{l,x:a,y,px});continue}pris.push(r);voulus.set(c,{l,x:a,y,px})}
    return[voulus,autres]}
  function dessinRoute(x:CanvasRenderingContext2D,C:any,ps:[number,number][]){
    x.beginPath();ps.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.strokeStyle=C.halo;x.lineWidth=5;x.stroke();x.strokeStyle=C.non;x.lineWidth=2;x.setLineDash([6,5]);x.stroke();x.setLineDash([]);
    ps.forEach(([a,b],i)=>{x.beginPath();x.arc(a,b,10.5,0,7);x.fillStyle=C.non;x.fill();x.lineWidth=2;x.strokeStyle=C.halo;x.stroke();x.fillStyle='#fff';x.font='700 12px "Archivo Variable",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(i+1),a,b+.5)})}
  function dessinGlobe(x:CanvasRenderingContext2D,C:any){const {marques={}}=vifs.current;proj!.scale(rGlobe*kGlobe.current).rotate(rot.current);const g=geoPath(proj!,x);
    x.beginPath();g({type:'Sphere'});x.fillStyle=C.mer;x.fill();x.beginPath();g(geoGraticule10());x.strokeStyle=C.grille;x.lineWidth=.6;x.stroke();
    // Le liseré coûte cher à dessiner sur le globe : il s'efface en fondu pendant la rotation.
    const lisere=vifs.current.etiquettes==='aucune'?+!bouge.current:Math.max(0,(voile.current-VOILE)/(1-VOILE));
    const c=proj!.invert!(proj!.translate()) as [number,number];
    const legere=vifs.current.legere;const source=legere&&kGlobe.current<1.9?legere:couche;
    const T=proj!.translate() as [number,number],ech=rGlobe*kGlobe.current;
    for(const f of source){x.beginPath();if(!tracerGlobe(x,g,f,c,T,ech))continue;const id=cle(f),m=marques[id],t=teinte(f);x.fillStyle=m?((C as any)[m]??m):t==null?C.neutre:C.f[t];x.fill();
      if(t!=null&&!m&&lisere>.02){x.save();x.clip();x.globalAlpha=lisere;x.strokeStyle=C.t[t];x.lineWidth=7;x.stroke();x.restore()}x.strokeStyle=id===survolRef.current?C.encre:C.trait;x.lineWidth=id===survolRef.current?1.6:.7;x.stroke()}
    const visible=(p:[number,number])=>{const r=Math.PI/180;return Math.sin(c[1]*r)*Math.sin(p[1]*r)+Math.cos(c[1]*r)*Math.cos(p[1]*r)*Math.cos((p[0]-c[0])*r)>.12};
    const voulus=new Map<string,Mot>(),autres=new Map<string,Mot>();const muet=vifs.current.etiquettes==='aucune';const pris:number[][]=[];const al=couche.map(f=>({f,t:0,c:centre(f)})).filter(o=>visible(o.c)).map(o=>({...o,t:ech*tailleGlobe(o.f,o.c,c)})).sort((a,b)=>b.t-a.t);
    for(const o of al){const q=proj!(o.c)!;const id=cle(o.f),m=marques[id],t=teinte(o.f);if(o.t<6&&t!=null){x.beginPath();x.arc(q[0],q[1],m?6:3.2,0,7);x.fillStyle=m?((C as any)[m]??m):C.t[t];x.fill();x.strokeStyle=C.halo;x.lineWidth=1.2;x.stroke();continue}
      const n=cleGeo(o.f);let cache=o.t<30;if(muet||cache&&!mots.current.has(n))continue;const s=nom(o.f);if(!s)continue;const px=Math.min(17,9+o.t*.06);x.font=`600 ${px}px "Archivo Variable",sans-serif`;const w=x.measureText(s).width/2;if(w*2>o.t*1.7)cache=true;const r=[q[0]-w,q[1]-px/2,q[0]+w,q[1]+px/2];const mot:Mot={l:[s],x:q[0],y:q[1],px};if(cache||pris.some(p=>r[0]<p[2]&&r[2]>p[0]&&r[1]<p[3]&&r[3]>p[1])){autres.set(n,mot);continue}pris.push(r);voulus.set(n,mot)}
    if(muet)mots.current.clear();else fondre(x,C,voulus,autres)}

  // Les contours complets du globe se préparent pendant les temps morts, pour que le premier zoom ne saccade pas.
  useEffect(()=>{if(!globe)return;let i=0,h=0;const pas=(d:IdleDeadline)=>{while(i<couche.length&&d.timeRemaining()>4){cerclesDe(couche[i]);vecteursDe(couche[i++])}if(i<couche.length)h=requestIdleCallback(pas)};h=requestIdleCallback(pas);return()=>cancelIdleCallback(h)},[globe,couche]);
  // Globe : l'élan après un lancer et le zoom progressif partagent une seule boucle d'animation.
  const kBut=useRef(1),elan=useRef<[number,number]>([0,0]),marche=useRef(0),lancerElan=useRef<(dt:number)=>void>(()=>{});
  function tourner(){if(marche.current)return;let t0=performance.now();const pas=(t:number)=>{const dt=Math.max(0,Math.min(50,t-t0));t0=t;const r=kBut.current/kGlobe.current;
      if(calme()||Math.abs(r-1)<.002)kGlobe.current=kBut.current;else kGlobe.current*=r**(1-Math.exp(-dt/90));lancerElan.current(dt);
      const suite=kGlobe.current!==kBut.current||!!elan.current[0]||!!elan.current[1];repos();neuve.current=true;dessiner();marche.current=suite?requestAnimationFrame(pas):0};marche.current=requestAnimationFrame(pas)}
  function repos(){bouge.current=true;clearTimeout(fini.current);fini.current=window.setTimeout(()=>{bouge.current=false;dessiner()},110)}
  function trouver(mx:number,my:number):Geo|null{if(!proj)return null;
    if(globe){const o=proj.invert!(proj.translate()) as [number,number],ech=rGlobe*kGlobe.current;const [cx,cy]=proj.translate();if(Math.hypot(mx-cx,my-cy)>ech)return null;let pr:Geo|null=null,dm=12;for(const f of couche){if(teinte(f)==null)continue;const p=centre(f);if(ech*tailleGlobe(f,p,o)>=6)continue;const q=proj(p);if(!q)continue;const d=Math.hypot(q[0]-mx,q[1]-my);if(d<dm){dm=d;pr=f}}if(pr)return pr;
      const p=proj.invert!([mx,my]) as [number,number]|null;if(!p)return null;for(const f of couche){const l=cerclesDe(f);if(f.geometry.coordinates.some((c,i)=>geoDistance(l[i].c,p)<=l[i].r&&geoContains({type:'Polygon',coordinates:c},p)))return f}return null}
    const {k,x:tx,y:ty}=tr.current;let pr:Forme|null=null,dm=13;for(const f of formes)if(petit(f,k)){const d=Math.hypot(f.c![0]*k+tx-mx,f.c![1]*k+ty-my);if(d<dm){dm=d;pr=f}}if(pr&&(dm<9||k>2.5))return pr.f;
    const x=toile.current!.getContext('2d')!;x.save();x.setTransform(1,0,0,1,0,0);const px=(mx-tx)/k,py=(my-ty)/k;let r:Geo|null=null;
    for(const f of formes)if(px>=f.x&&px<=f.x+f.w&&py>=f.y&&py<=f.y+f.h&&(finDe(f,k)??[f]).some(q=>px>=q.x&&px<=q.x+q.w&&py>=q.y&&py<=q.y+q.h&&x.isPointInPath(q.p,px,py))){r=f.f;break}
    x.restore();return r??pr?.f??null}

  function cadrer(ids:string[]|null){if(!proj)return;const m=vifs.current.marge??{};const g=m.g??0,d=m.d??0,h=m.h??0,b=m.b??0;
    if(globe){if(!ids?.length){if(kBut.current!==1){kBut.current=1;tourner()}return}const f=couche.find(f=>cle(f)===ids[0]);if(!f)return;const c=centre(f);const de=[-rot.current[0],-rot.current[1]] as [number,number];elan.current=[0,0];const it=geoInterpolate(de,c);const t0=performance.now();cancelAnimationFrame(anim.current);
      const pas=(t:number)=>{const u=Math.min(1,(t-t0)/700);const e=1-(1-u)**3;const q=it(e);rot.current=[-q[0],-q[1],0];bouge.current=u<1;dessiner();if(u<1)anim.current=requestAnimationFrame(pas)};anim.current=requestAnimationFrame(pas);return}
    const s=select(toile.current!);const fige=calme();let T:ZoomTransform;
    if(!ids?.length){T=zoomIdentity;if(g||d||h||b){const kk=Math.min((dim.w-g-d)/dim.w,(dim.h-h-b)/dim.h,1)*1.08;T=zoomIdentity.translate(g+(dim.w-g-d-dim.w*kk)/2,h+(dim.h-h-b-dim.h*kk)/2).scale(kk)}}
    else{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const F=formes.filter(f=>ids.includes(f.id));if(!F.length)return;
      for(const f of F){const large=f.w>dim.w*.55||ids.length===1&&f.f.geometry.coordinates.length>1;let r=[f.x,f.y,f.x+f.w,f.y+f.h];
        if(large&&f.c){const t=Math.max(f.taille*.95,ids.length===1?6:2);r=[f.c[0]-t,f.c[1]-t*.8,f.c[0]+t,f.c[1]+t*.8]}
        x0=Math.min(x0,r[0]);y0=Math.min(y0,r[1]);x1=Math.max(x1,r[2]);y1=Math.max(y1,r[3])}
      const W=dim.w-g-d-70,H=dim.h-h-b-90;const kk=Math.max(1,Math.min(ids.length===1?14:40,W/Math.max(x1-x0,1),H/Math.max(y1-y0,1))*(ids.length===1?.6:.92));
      T=zoomIdentity.translate(g+(dim.w-g-d)/2-(x0+x1)/2*kk,h+(dim.h-h-b)/2-(y0+y1)/2*kk).scale(kk)}
    const u=tr.current;if(cadree.current&&Math.abs(u.k/T.k-1)<.002&&Math.hypot(u.x-T.x,u.y-T.y)<1)return;
    if(fige||!cadree.current){cadree.current=true;s.call(zb.current.transform,T)}else s.transition().duration(750).call(zb.current.transform,T)}
  useImperativeHandle(ref,()=>({cadrer,zoomer:(k)=>{if(globe){kBut.current=Math.max(.7,Math.min(8,kBut.current*k));tourner()}else select(toile.current!).transition().duration(250).call(zb.current.scaleBy,k)}}),[proj,formes,globe]);

  useEffect(()=>{const cv=toile.current;if(!cv||!proj)return;const d=window.devicePixelRatio||1;cv.width=dim.w*d;cv.height=dim.h*d;neuve.current=true;
    if(globe){let p:null|{x:number;y:number}=null;let trace:{t:number;x:number;y:number}[]=[];
      // Un pixel de souris fait tourner le globe d'un pixel : le point saisi reste sous le curseur.
      const pas=()=>180/Math.PI/(rGlobe*kGlobe.current);const pivoter=(dx:number,dy:number)=>{const v=pas();rot.current=[rot.current[0]+dx*v,Math.max(-85,Math.min(85,rot.current[1]-dy*v)),0]};
      const bas=(e:PointerEvent)=>{cancelAnimationFrame(anim.current);elan.current=[0,0];p={x:e.clientX,y:e.clientY};trace=[{t:performance.now(),...p}];cv.setPointerCapture(e.pointerId);if(kBut.current!==kGlobe.current)tourner()};
      const mv=(e:PointerEvent)=>{if(!p)return;pivoter(e.clientX-p.x,e.clientY-p.y);p={x:e.clientX,y:e.clientY};const t=performance.now();trace.push({t,...p});trace=trace.filter(q=>t-q.t<90);repos();dessiner()};
      const ht=()=>{if(!p)return;p=null;const a=trace[0],b=trace[trace.length-1],t=performance.now();if(calme()||!a||b.t-a.t<12||t-b.t>60)return;const v=(q:number)=>Math.max(-3,Math.min(3,q/(b.t-a.t)));elan.current=[v(b.x-a.x),v(b.y-a.y)];if(Math.hypot(...elan.current)>.06)tourner();else elan.current=[0,0]};
      const mol=(e:WheelEvent)=>{e.preventDefault();kBut.current=Math.max(.7,Math.min(8,kBut.current*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018))));tourner()};
      lancerElan.current=(dt:number)=>{const [x,y]=elan.current;if(x||y){pivoter(x*dt,y*dt);const f=Math.exp(-dt/380);elan.current=Math.hypot(x,y)*f<.012?[0,0]:[x*f,y*f]}};
      cv.addEventListener('pointerdown',bas);cv.addEventListener('pointermove',mv);cv.addEventListener('pointerup',ht);cv.addEventListener('pointercancel',ht);cv.addEventListener('wheel',mol,{passive:false});dessiner();
      return()=>{cancelAnimationFrame(marche.current);marche.current=0;elan.current=[0,0];cv.removeEventListener('pointerdown',bas);cv.removeEventListener('pointermove',mv);cv.removeEventListener('pointerup',ht);cv.removeEventListener('pointercancel',ht);cv.removeEventListener('wheel',mol)}}
    zb.current=zoom<HTMLCanvasElement,unknown>().scaleExtent([.45,60]).translateExtent([[-dim.w*.6,-dim.h*.6],[dim.w*1.6,dim.h*1.6]]).on('zoom',e=>{tr.current=e.transform;repos();dessiner()});
    const s=select(cv);s.call(zb.current).on('dblclick.zoom',null);dessiner();return()=>{s.on('.zoom',null)}},[proj,globe,dim]);
  const cadreCle=cadre?cadre.join():cadre===null?'monde':'';
  useEffect(()=>{if(cadre!==undefined&&proj)cadrer(cadre)},[cadreCle,proj,marge.d,marge.b,marge.g,marge.h,formes.length>0]);
  useEffect(()=>{dessiner()},[formes,trace,marques,etiquettes,route,points,theme,couche]);
  useEffect(()=>{document.fonts.ready.then(dessiner);return()=>{cancelAnimationFrame(raf.current);cancelAnimationFrame(anim.current);clearTimeout(fini.current)}},[]);

  if(import.meta.env.DEV)(window as any).__carte={aller:(lo:number,la:number,k:number)=>{const q=proj!([lo,la])!;select(toile.current!).call(zb.current.transform,zoomIdentity.translate(dim.w/2-q[0]*k,dim.h/2-q[1]*k).scale(k))},etat:()=>({k:tr.current.k,fin:!!fin.current.m,mots:[...mots.current],voile:voile.current})};
  if(import.meta.env.DEV)(window as any).__ecran=(id:string)=>{const f=formes.find(f=>f.id===id);const r=toile.current!.getBoundingClientRect(),t=tr.current;return f?.c?[f.c[0]*t.k+t.x+r.left,f.c[1]*t.k+t.y+r.top]:null};
  const appui=useRef({x:0,y:0});
  const pos=(e:React.PointerEvent|React.MouseEvent)=>{const r=toile.current!.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top] as const};
  return <div ref={boite} className="carte"><canvas ref={toile} role="img" aria-label={aria} style={{width:dim.w,height:dim.h}}
    onPointerDown={e=>{appui.current={x:e.clientX,y:e.clientY}}}
    onClick={e=>{if(Math.hypot(e.clientX-appui.current.x,e.clientY-appui.current.y)>5)return;const f=trouver(...pos(e));if(f&&cle(f))surClic?.(cle(f),f)}}
    onPointerMove={e=>{if(e.buttons)return;const [a,b]=pos(e);const f=trouver(a,b);const id=f?cle(f)||null:null;if(id!==survolRef.current){survolRef.current=id;surSurvol?.(id);dessiner()}toile.current!.style.cursor=id&&surClic?'pointer':'grab';setSurvol(id&&bulle&&f?{id,n:nom(f),x:a,y:b}:null)}}
    onPointerLeave={()=>{if(survolRef.current){survolRef.current=null;dessiner()}setSurvol(null)}}/>
    {survol&&survol.n&&<div className="bulle" style={{left:Math.min(survol.x+14,dim.w-170),top:survol.y+16}}>{survol.n}</div>}</div>});
