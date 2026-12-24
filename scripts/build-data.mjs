// Construit src/data/*.json à partir des sources brutes (raw/ et node_modules).
import fs from 'node:fs';
import {feature,mergeArcs} from 'topojson-client';
import {topology} from 'topojson-server';
import {geoArea,geoCentroid} from 'd3-geo';
import mapshaper from 'mapshaper';
import {ERAS} from './eras.mjs';
import {proprietaires,REGLES} from './iles.mjs';
import {affinerEnParallele as affiner,fermer} from './affiner.mjs';
const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const W=(f,o)=>{fs.writeFileSync('src/data/'+f,JSON.stringify(o));console.log(f,(fs.statSync('src/data/'+f).size/1024|0)+' ko')};
const all=J('node_modules/world-countries/countries.json');
const isMain=x=>x.unMember||['VAT','PSE','UNK','TWN'].includes(x.cca3);
const NOMS={ALA:'Îles Åland',ESH:'Sahara occidental',FLK:'Îles Malouines',COD:'République démocratique du Congo',COG:'République du Congo',CPV:'Cap-Vert',KNA:'Saint-Christophe-et-Niévès',MUS:'Maurice',NGA:'Nigeria',PLW:'Palaos',SAU:'Arabie saoudite',SWZ:'Eswatini',VAT:'Vatican',MMR:'Birmanie (Myanmar)',VNM:'Viêt Nam',SLV:'Salvador',GNQ:'Guinée équatoriale',PRK:'Corée du Nord',SUR:'Suriname',LBR:'Liberia',BLR:'Biélorussie',STP:'Sao Tomé-et-Principe',KNA_:0};
const nom=x=>NOMS[x.cca3]||x.translations.fra.common;
const byNum=Object.fromEntries(all.map(x=>[x.ccn3,x]));
const KM=6371**2;
const plein=r=>geoArea({type:'Polygon',coordinates:[r]});
const orienter=p=>{const o=plein(p[0])<2*Math.PI?p[0]:p[0].slice().reverse();const a=plein(o);if(!(a>1e-12)||a>2*Math.PI)return null;
  return[o,...p.slice(1).map(h=>plein(h)>2*Math.PI?h:h.slice().reverse()).filter(h=>4*Math.PI-plein(h)>1e-12)]};
// L'arrondi des coordonnées écrase ou retourne quelques îlots : un anneau retourné couvrirait tout le globe.
const nettoyer=t=>{for(const g of t.objects.c.geometries){if(g.type==='Polygon'){g.type='MultiPolygon';g.arcs=[g.arcs]}if(!g.arcs)continue;
  const c=feature(t,{type:'MultiPolygon',arcs:g.arcs}).geometry.coordinates;g.arcs=g.arcs.filter((_,i)=>{const a=geoArea({type:'Polygon',coordinates:c[i]});const ok=a>0&&a<2*Math.PI;if(!ok&&c[i][0].length>14)console.log('PERDU',g.id||g.properties?.n,c[i][0].length,a);return ok})}
  t.objects.c.geometries=t.objects.c.geometries.filter(g=>g.arcs?.length);return t};

// 1. Carte actuelle : 50m pour les grands, 10m pour les petites îles et micro-États
const f50=feature(J('node_modules/world-atlas/countries-50m.json'),'countries').features;
const f10=feature(J('node_modules/world-atlas/countries-10m.json'),'countries').features;
const idOf=f=>f.id&&byNum[f.id]?byNum[f.id].cca3:({'Kosovo':'UNK','Somaliland':'SOM','N. Cyprus':'CYP','Siachen Glacier':'IND'})[f.properties.name];
const parts={};const add=(id,f)=>{const g=f.geometry;(parts[id]??=[]).push(...(g.type==='Polygon'?[g.coordinates]:g.coordinates))};
const seen10={};for(const f of f10){const id=idOf(f);if(id&&!['Somaliland','N. Cyprus','Siachen Glacier'].includes(f.properties.name))seen10[id]=f}
for(const f of f50){const id=idOf(f);if(!id)continue;const c=all.find(x=>x.cca3===id);
  const petit=c.area<30000&&(c.borders.length===0||c.area<600)&&seen10[id];if(petit)continue;add(id,f)}
for(const id in seen10)if(!parts[id])add(id,seen10[id]);
// Le Vatican est trop petit pour la source : contour approché à la main
parts.VAT=[[[[12.4458,41.9035],[12.4485,41.9068],[12.4535,41.9072],[12.4580,41.9035],[12.4545,41.9005],[12.4490,41.9003],[12.4458,41.9035]]]];
let geo=Object.entries(parts).map(([id,c])=>({type:'Feature',id,properties:{id},geometry:{type:'MultiPolygon',coordinates:c}}));
// Fusion des morceaux d'un même pays (Somaliland, Chypre du Nord…) en gardant les arcs partagés
const topo=topology({c:{type:'FeatureCollection',features:geo}},1e6);
topo.objects.c.geometries=topo.objects.c.geometries.map(g=>({...mergeArcs(topo,[g]),id:g.id}));
nettoyer(topo);W('monde.json',topo);
const feats=feature(topo,'c').features;
console.log('géométries vides',feats.filter(f=>!f.geometry).map(f=>f.id).join());

// 2. Fiches de base
const pop={};for(const r of J('raw/pop.json')[1])if(r.value&&(!pop[r.countryiso3code]||pop[r.countryiso3code].a<+r.date))pop[r.countryiso3code]={v:r.value,a:+r.date};
pop.UNK=pop.XKX;pop.VAT={v:900,a:2024};pop.TWN={v:23400000,a:2024};
const places=J('raw/places.json').features.map(f=>f.properties);
const cap={};for(const p of places)if(p.adm0cap===1||p.featurecla==='Admin-0 capital')cap[p.sov_a3]??=[p.longitude,p.latitude];
const fix={UNK:'KOS',PSE:'PSX',SSD:'SDS',FRA:'FR1',GBR:'GB1',USA:'US1',NLD:'NL1',DNK:'DN1',FIN:'FI1',AUS:'AU1',NZL:'NZ1',CHN:'CH1',ISR:'IS1',KAZ:'KA1',CUB:'CU1'};
const manual={GNQ:[10.82,1.59],GBR:[-.12,51.51],PSE:[35.2,31.9],LKA:[79.9,6.9],BOL:[-68.15,-16.5],ZAF:[28.19,-25.75],NLD:[4.9,52.37],TUV:[179.2,-8.52],NRU:[166.92,-.55],SWZ:[31.13,-26.32],BEN:[2.6,6.5],CIV:[-5.28,6.82],BDI:[29.92,-3.43],TZA:[35.75,-6.18],ISR:[35.22,31.78],MYS:[101.69,3.14],CHL:[-70.65,-33.45],NGA:[7.49,9.06],MMR:[96.12,19.75],KAZ:[71.43,51.17]};
const lang=new Intl.DisplayNames('fr',{type:'language'}),cur=new Intl.DisplayNames('fr',{type:'currency'});
const LG={bar:'allemand',prs:'dari',cnr:'monténégrin',smi:'same',sgn:'langue des signes néo-zélandaise',crs:'créole seychellois',ber:'berbère',nzs:'langue des signes néo-zélandaise',bwg:'chibarwe',kck:'kalanga',khi:'khoïsan',ndc:'ndau',toi:'tonga',zib:'langue des signes zimbabwéenne',hgm:'khoïkhoï',her:'héréro',kwn:'kwangali',loz:'lozi',ndo:'ndonga',nrf:'normand',pov:'créole de Guinée-Bissau',bjz:'créole bélizien',gsw:'suisse allemand',mey:'hassanya',hmo:'hiri motu',fil:'filipino',jam:'créole jamaïcain',zdj:'comorien',nno:'nynorsk',nob:'bokmål',nor:'norvégien'};
const cont=x=>x.region==='Americas'?(x.subregion==='South America'?'Amérique du Sud':x.subregion==='Caribbean'?'Caraïbes':'Amérique du Nord et centrale'):({Africa:'Afrique',Asia:'Asie',Europe:'Europe',Oceania:'Océanie'})[x.region];
const area=f=>geoArea(f)*KM;
const pays=[],terr={};
for(const x of all){const f=feats.find(f=>f.id===x.cca3);
  if(!isMain(x)){if(f)terr[x.cca3]=nom(x);continue}
  const c=manual[x.cca3]||cap[fix[x.cca3]]||cap[x.cca3];if(!c)console.log('CAPITALE ?',x.cca3);
  // centre visuel : centroïde du plus grand morceau
  const big=f.geometry.type==='Polygon'?f.geometry.coordinates:f.geometry.coordinates.slice().sort((a,b)=>geoArea({type:'Polygon',coordinates:b})-geoArea({type:'Polygon',coordinates:a}))[0];
  const ce=geoCentroid({type:'Polygon',coordinates:big}).map(v=>+v.toFixed(2));
  pays.push({id:x.cca3,iso:x.cca2.toLowerCase(),nom:nom(x),off:x.translations.fra.official,cont:cont(x),ce,cap:c&&c.map(v=>+v.toFixed(2)),sup:x.area,pop:pop[x.cca3]?.v,popA:pop[x.cca3]?.a,vois:x.borders.filter(b=>all.find(y=>y.cca3===b&&isMain(y))),
    lang:[...new Set(Object.keys(x.languages||{}).map(k=>LG[k]||lang.of(k)))],mon:Object.keys(x.currencies||{}).map(k=>{try{return cur.of(k)}catch{return k}}),mer:!x.landlocked});
  if(!pop[x.cca3])console.log('POP ?',x.cca3);
  fs.copyFileSync(`node_modules/flag-icons/flags/4x3/${x.cca2.toLowerCase()}.svg`,`public/flags/${x.cca3}.svg`);
}
// Coloration : deux voisins n'ont jamais la même teinte
const col={};for(const p of [...pays].sort((a,b)=>b.vois.length-a.vois.length)){const used=new Set(p.vois.map(v=>col[v]));const cnt=[0,0,0,0,0,0];for(const k in col)cnt[col[k]]++;p.col=col[p.id]=[0,1,2,3,4,5].filter(i=>!used.has(i)).sort((a,b)=>cnt[a]-cnt[b])[0]}
W('pays.json',{pays,terr});
console.log(pays.length,'pays');

// Point dans polygone, en plan
const pol=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const anneau=(r,[x,y])=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)k=!k}return k};
const dedans=(g,p)=>pol(g).some(q=>anneau(q[0],p)&&!q.slice(1).some(h=>anneau(h,p)));
const aire=f=>pol(f.geometry).reduce((s,q)=>{let a=0;for(let i=1;i<q[0].length;i++)a+=(q[0][i][0]-q[0][i-1][0])*(q[0][i][1]+q[0][i-1][1]);return s+Math.abs(a)},0);

// 3. Époques
const tr=Object.fromEntries(fs.readFileSync('content/noms-historiques.txt','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
for(const x of all){const n=nom(x).replace(' (Myanmar)','');for(const k of [x.name.common,x.name.official,...x.altSpellings])if(k.length>3)tr[k]??=n}
// Corrections d'erreurs manifestes de la source : l'Irak est indépendant en 1932, l'Inde et le Pakistan en 1947.
const RAJ='Empire britannique des Indes';
const CORR={1938:{'Mésopotamie (mandat britannique)':'Irak'},1920:{'Algérie':'Algérie française'},1960:{'Algérie':'Algérie française'},1945:{'Algérie':'Algérie française',Inde:RAJ,Pakistan:RAJ,Bangladesh:RAJ}};
const fr=(n,y)=>{if(!n)return null;const k=n.trim();const v=tr[n]||tr[k]||k;return CORR[y]?.[v]||v};
// La source mélange les dates : « Israël » en 1938, « Burkina Faso » en 1945… Ce fichier rétablit les noms et les puissances de l'époque.
const LONG="Royaume-Uni de Grande-Bretagne et d'Irlande";const CORRIGE={},utilisees=new Set();
for(const l of fs.readFileSync('content/corrections-epoques.txt','utf8').split('\n')){if(!l||l[0]==='#')continue;const[ans,de,n,s]=l.split('|');for(const a of ans.split(','))(CORRIGE[a]??={})[de]={n,s}}
for(const d of ['src/data/epoques','public/epoques-fin'])fs.mkdirSync(d,{recursive:true});
const TERREFERME={IDN:[106.8,-6.55],KWT:[47.75,29.2],CPV:[-23.63,15.08],SLB:[160.15,-9.65],VUT:[168.4,-17.68],BHS:[-78,24.6]};
const noms={};const chrono={};let nonTrad={};
await Promise.all(ERAS.map(async y=>{
  const src=J(`raw/hist/${y}.geojson`);
  const fe=src.features.filter(f=>f.geometry).map(f=>{const N=f.properties.NAME;const S=f.properties.SUBJECTO;const bon=v=>v&&!/^[\d?]+$/.test(v)?v:'';
    let n=bon(fr(N,y));if(!n&&y==='1994'&&dedans(f.geometry,[7.45,46.9]))n='Suisse'; // la source y laisse la Suisse sans nom
    let s=bon(CORR[y]?.[tr[N]]||fr(S,y))||n;if(!n)n=s;
    const c=CORRIGE[y]?.[n]??CORRIGE[y]?.[N];if(c){utilisees.add(y+n);utilisees.add(y+N);n=c.n;s=c.s||c.n}
    if(n===LONG)n='Royaume-Uni';if(s===LONG)s='Royaume-Uni';return{type:'Feature',properties:{n,s},geometry:f.geometry}});
  const {fc:brut,bilan}=await affiner(fe,y==='1492'?'max-area':'min-area',y);if(bilan.manque.length)console.log('PUISSANCE ABSENTE',bilan.manque.join(', '));console.log(y,'îles',bilan.iles,'lacs',bilan.eau,'recalé',bilan.recale,'km², îlots',bilan.ilots,'gardés tels quels :',bilan.sauves.length);
  // d3 attend un contour horaire et des trous anti-horaires : sinon la forme couvre tout le reste du globe.
  const fc=brut.features.flatMap(f=>{if(!f.geometry)return[];
    const ps=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(orienter).filter(Boolean).filter((c,_,l)=>l.length===1||geoArea({type:'Polygon',coordinates:c})*KM>.3);
    if(!ps.length)return[];const g={type:'MultiPolygon',coordinates:ps};
    return[{type:'Feature',properties:{...f.properties,a:Math.round(geoArea(g)*KM/1000)},geometry:g}]});
  const ecrire=(d,l,q)=>fs.writeFileSync(`${d}/${y}.json`,JSON.stringify(nettoyer(topology({c:{type:'FeatureCollection',features:l}},q))));
  ecrire('public/epoques-fin',fc,2e5);
  // Version légère pour la vue d'ensemble : moins de points et sans les îlots invisibles à cette échelle.
  const o=await mapshaper.applyCommands('-i in.json -simplify interval=5000 keep-shapes -o out.json format=geojson',{'in.json':JSON.stringify({type:'FeatureCollection',features:fc})});
  ecrire('src/data/epoques',JSON.parse(o['out.json']).features.flatMap(f=>{if(!f.geometry)return[];
    const ps=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(orienter).filter(Boolean).map(c=>({c,a:geoArea({type:'Polygon',coordinates:c})*KM})).sort((a,b)=>b.a-a.a);
    if(!ps.length){console.log('PERDU',y,f.properties.n);return[]}
    return[{...f,geometry:{type:'MultiPolygon',coordinates:ps.filter((q,i)=>!i||q.a>150).map(q=>q.c)}}]}),1e5);
  const named=fe.filter(f=>f.properties.n);noms[y]=named.map(f=>f.properties);
  for(const p of pays){
    // Une capitale côtière peut tomber dans l'eau sur ces cartes approchées : on glisse un peu vers l'intérieur.
    const C0=TERREFERME[p.id]??p.cap;let hits=[];const dx=p.ce[0]-C0[0],dy=p.ce[1]-C0[1],d=Math.hypot(dx,dy)||1;
    for(const t of [0,.25,.5,.8,1.2]){if(t&&t>d)break;hits=named.filter(f=>dedans(f.geometry,[C0[0]+dx/d*t,C0[1]+dy/d*t]));if(hits.length)break}if(hits.length){
    const h=hits.length===1?hits[0]:hits.sort((a,b)=>aire(a)-aire(b))[0];
    (chrono[p.id]??={})[y]=h.properties.n===h.properties.s?h.properties.n:[h.properties.n,h.properties.s]}}
}));
// Les pays insulaires absents de la source reçoivent leur histoire du même fichier que la carte.
const seuls=new Set(REGLES.filter(r=>!r.prov).map(r=>r.pays));
for(const p of pays)if(seuls.has(p.id))for(const y of ERAS)if(!chrono[p.id]?.[y]){const q=proprietaires(y,noms[y])(p.id,null,null);if(q)(chrono[p.id]??={})[y]=q.n===q.s?q.n:[q.n,q.s]}
// La source rattache le Koweït à l'Irak : il était en fait sous protection britannique depuis 1899.
for(const y of ['1920','1938'])chrono.KWT[y]=['Koweït','Royaume-Uni'];
for(const a in CORRIGE)for(const d in CORRIGE[a])if(!utilisees.has(a+d))console.log('correction inutile',a,d);
await fermer();
// Ordre fixe : le fichier ne dépend pas de l'époque calculée en premier.
for(const p in chrono)chrono[p]=Object.fromEntries(ERAS.filter(y=>chrono[p][y]).map(y=>[y,chrono[p][y]]));
W('chrono.json',Object.fromEntries(pays.filter(p=>chrono[p.id]).map(p=>[p.id,chrono[p.id]])));
console.log('époques',fs.readdirSync('src/data/epoques').reduce((s,f)=>s+fs.statSync('src/data/epoques/'+f).size,0)/1024|0,'ko');
