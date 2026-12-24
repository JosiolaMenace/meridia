import {beforeEach,describe,expect,it} from 'vitest';
const mem:Record<string,string>={};(globalThis as any).localStorage={getItem:(k:string)=>mem[k]??null,setItem:(k:string,v:string)=>{mem[k]=v}};
const {planifier,valider,vide,serie,jourCle,dues,maitrise}=await import('../src/lib/progres');
const {reconnaitre,chercher,revele,memeCapitale}=await import('../src/lib/texte');
const {PAYS,FICHES,GROUPES,ANCIENS,EPOQUES,CHRONO,P,direction,GEO}=await import('../src/lib/donnees');
const Q=await import('../src/lib/quiz');
const J=864e5;
describe('répétition espacée',()=>{
  it('espace les réussites et ramène les erreurs',()=>{let t=0;let c=planifier(undefined,true,t);expect(c.i).toBe(1);t=c.d;c=planifier(c,true,t);expect(c.i).toBe(3);t=c.d;c=planifier(c,true,t);expect(c.i).toBeGreaterThan(5);const f=planifier(c,false,t);expect(f.i).toBe(0);expect(f.d-t).toBe(6e5);expect(f.r).toBe(1)});
  it('ne gonfle pas l’intervalle quand on révise en avance',()=>{const c=planifier(undefined,true,0);const d=planifier(c,true,1000);expect(d.i).toBe(1);expect(d.d).toBe(c.d)});
  it('plafonne à un an',()=>{let c=planifier(undefined,true,0);for(let i=0;i<30;i++)c=planifier(c,true,c.d,true);expect(c.i).toBe(365)});
  it('liste les cartes dues',()=>{const e={...vide(),cartes:{'FRA:lieu':{i:1,e:2,d:5,n:1,r:0},'DEU:cap':{i:1,e:2,d:50,n:1,r:0}}};expect(dues(e,10)).toEqual([['FRA','lieu']]);expect(maitrise(e,'FRA')).toBeGreaterThan(0)});
});
describe('sauvegarde',()=>{
  it('refuse un fichier étranger',()=>{expect(()=>valider({a:1})).toThrow();expect(()=>valider(null)).toThrow()});
  it('ignore les entrées corrompues',()=>{const e=valider({v:1,cartes:{'FRA:lieu':{i:1,e:2,d:3,n:1,r:0},'X':1,'FRA:cap':{i:'a'}},xp:-4,astuces:{FRA:5,DEU:'ok'}});expect(Object.keys(e.cartes)).toEqual(['FRA:lieu']);expect(e.xp).toBe(0);expect(e.astuces).toEqual({DEU:'ok'})});
  it('compte la série de jours',()=>{const t=new Date(2026,2,30,12).getTime();const jours=Object.fromEntries([1,2,3].map(i=>[jourCle(new Date(2026,2,30-i,12).getTime()),5]));expect(serie({...vide(),jours},t)).toBe(3)});
});
describe('saisie',()=>{
  it('accepte accents, alias et fautes',()=>{for(const[s,id]of[['cote divoire','CIV'],['Etats unis','USA'],['allemange','DEU'],['Vietnam','VNM'],['RDC','COD'],['Perou','PER'],['Swaziland','SWZ'],['les Philippines','PHL'],['ile maurice','MUS'],['kazakstan','KAZ']])expect(reconnaitre(s),s).toBe(id)});
  it('ne confond pas les pays proches',()=>{expect(reconnaitre('Niger')).toBe('NER');expect(reconnaitre('Nigeria')).toBe('NGA');expect(reconnaitre('Iran')).toBe('IRN');expect(reconnaitre('Irak')).toBe('IRQ');expect(reconnaitre('Slovaquie')).toBe('SVK');expect(reconnaitre('Slovénie')).toBe('SVN');expect(reconnaitre('Australie')).toBe('AUS');expect(reconnaitre('Autriche')).toBe('AUT');expect(reconnaitre('zzz')).toBeNull()});
  it('reconnaît chaque pays par son nom',()=>{for(const p of PAYS)expect(reconnaitre(p.nom),p.nom).toBe(p.id)});
  it('suggère par capitale',()=>{expect(chercher('Lisb')).toContain('PRT');expect(memeCapitale('kiev','UKR')).toBe(true)});
});
describe('données',()=>{
  it('couvre 197 pays avec géométrie, population et groupe',()=>{expect(PAYS.length).toBe(197);for(const p of PAYS){expect(GEO[p.id],p.id).toBeTruthy();expect(p.pop,p.id).toBeGreaterThan(500);expect(p.cap?.length,p.id).toBe(2);expect(FICHES[p.id].ind.length).toBe(4)}expect(new Set(GROUPES.flatMap(g=>g.pays)).size).toBe(197)});
  it('colorie différemment les voisins',()=>{for(const p of PAYS)for(const v of p.vois)expect(p.col,p.id+v).not.toBe(P[v].col)});
  it('place chaque capitale dans son pays, à 1° près',async()=>{const {geoContains}=await import('d3-geo');const ko=PAYS.filter(p=>Math.hypot(p.cap[0]-p.ce[0],p.cap[1]-p.ce[1])>.3&&![[0,0],...[.1,.3,.6,1].flatMap(r=>[...Array(8)].map((_,i)=>[r*Math.cos(i*.785),r*Math.sin(i*.785)]))].some(([a,b])=>geoContains(GEO[p.id] as any,[p.cap[0]+a,p.cap[1]+b])));expect(ko.map(p=>p.id)).toEqual([])});
  it('oriente vers la bonne direction',()=>{expect(direction('FRA','DEU').nom).toMatch(/est/);expect(direction('BRA','CAN').nom).toMatch(/nord/);expect(direction('CHL','ARG').i).toBeLessThan(5)});
  it('a une chronologie pour presque tous les pays continentaux',()=>{expect(Object.keys(CHRONO).length).toBeGreaterThan(165)});
});
describe('questions',()=>{
  const types=['lieu','nom','cap','capinv','drap','forme','perso','event','duel','ancien'] as const;
  it('propose toujours la bonne réponse, une seule fois, sans doublon',()=>{for(const t of types)for(const id of Q.possibles(t,PAYS)){const q=Q.question(t,id);if(!q.choix)continue;const v=q.choix.map(c=>c.v);expect(v.filter(x=>x===q.juste).length,t+id).toBe(1);expect(new Set(v).size).toBe(v.length);expect(new Set(q.choix.map(c=>c.t)).size,t+id).toBe(v.length)}});
  it('ne donne pas la réponse dans l’énoncé',()=>{for(const t of ['perso','event'] as const)for(const id of Q.possibles(t,PAYS))for(let i=0;i<4;i++){const q=Q.question(t,id);expect(revele(q.titre+' '+q.sous,id),q.titre).toBe(false)}});
  it('date les cartes avec quatre choix distincts',()=>{for(const e of EPOQUES.filter(e=>e.id!=='2025')){const q=Q.questionEpoque(e.id);expect(q.choix!.length).toBe(4);expect(q.choix!.some(c=>c.v===e.id)).toBe(true)}});
  it('donne la longueur demandée pour chaque mode et région',()=>{for(const c of new Set(PAYS.map(p=>p.cont)))expect(Q.serieQuestions('mix',PAYS.filter(p=>p.cont===c),20).length).toBe(20)});
  it('le pays du jour change et ne se répète pas pendant 197 jours',()=>{const base=Math.ceil(Date.parse('2026-01-01')/J/197)*197;const s=new Set([...Array(197)].map((_,i)=>Q.paysDuJour(new Date((base+i)*J).toISOString().slice(0,10))));expect(s.size).toBe(197)});
  it('six indices et autant de points',()=>{for(const p of PAYS)expect(Q.indices(p.id).length).toBe(Q.POINTS.length)});
  it('les anciens drapeaux ont des dates cohérentes',()=>{for(const a of ANCIENS)expect(a.f).toBeGreaterThan(a.d)});
});
describe('tout nommer',()=>{it('prend un nom complet et patiente quand un autre commence pareil',async()=>{const {exact}=await import('../src/lib/texte');
  expect(exact('Niger')).toEqual({id:'NER',suite:true});expect(exact('nigeria')).toEqual({id:'NGA',suite:false});expect(exact('Birmanie')?.id).toBe('MMR');expect(exact('Fran')).toBeNull();
  for(const p of PAYS)expect(exact(p.nom)?.id).toBe(p.id)})});
describe('quiz par zone, chrono et statistiques',()=>{
  it('ne sort jamais des continents choisis, réponses fausses comprises',async()=>{const {paysDeZone}=await import('../src/lib/stats');const zones=['Afrique','Asie'];const pool=paysDeZone(zones);
    for(const m of ['lieu','nom','cap','capinv','drap','forme','perso','event','duel','mix'] as const)for(const q of Q.serieQuestions(m,pool,20)){expect(zones,m).toContain(P[q.id].cont);for(const c of q.choix??[])expect(zones,m+c.v).toContain(P[c.v].cont)}});
  it('traite tous les continents cochés comme le monde entier',async()=>{const {cleZone,paysDeZone}=await import('../src/lib/stats');const {CONTINENTS}=await import('../src/lib/donnees');expect(cleZone(CONTINENTS)).toBe('');expect(cleZone(['Asie','Afrique'])).toBe(cleZone(['Afrique','Asie']));expect(paysDeZone([]).length).toBe(197)});
  it('calcule temps, suites et réussite par continent',async()=>{const S=await import('../src/lib/stats');const b=S.bilan([{id:'FRA',juste:true,ms:2000},{id:'DEU',juste:true,ms:4000},{id:'JPN',juste:false,ms:6000}]);
    expect(b).toMatchObject({n:3,ok:2,s:12,b:2,vite:2,c:{Europe:[2,2,6],Asie:[1,0,6]}});const {vite,...x}=b;const l=[{t:1,m:'cap',z:'',l:0,...x},{t:2,m:'tout',z:'',l:0,n:10,ok:5,s:300,b:0,c:{}}];const r=S.resume(l);expect(r.moy).toBe(4);expect(r.ok).toBe(7);expect(S.progression(l)).toBeNull()});
  it('garde l’historique et les réglages valides d’une sauvegarde, et accepte une ancienne sauvegarde',()=>{const e=valider({v:1,parties:[{t:1,m:'cap',z:'',n:10,ok:8,s:40,l:10,b:4,c:{Europe:[1,1,2],Lune:[1,1,1]}},{m:'x'},{t:1,m:'cap',z:'',n:2,ok:9,s:1}],prefs:{zones:['Asie','Lune'],n:7,limite:10,drapeaux:'tous'}});
    expect(e.parties.length).toBe(1);expect(e.parties[0].c).toEqual({Europe:[1,1,2]});expect(e.prefs).toEqual({zones:['Asie'],n:10,limite:10,drapeaux:'tous',visites:true});expect(valider({v:1}).parties).toEqual([]);expect(valider({v:1}).prefs.drapeaux).toBe('temps')});
});
describe('profil et visites guidées',()=>{
  it('nettoie le nom et refuse un emblème inconnu',()=>{const e=valider({v:1,nom:'  Ada   Lovelace, comtesse de Londres ',fav:'XXX',tutos:{quiz:12,x:'non'}});expect(e.nom).toBe('Ada Lovelace, comtesse d');expect(e.fav).toBe('');expect(e.tutos).toEqual({quiz:12});expect(valider({v:1,nom:{},fav:'JPN'})).toMatchObject({nom:'',fav:'JPN'})});
  it('ne remontre pas l’accueil à une ancienne sauvegarde déjà entamée',()=>{expect(valider({v:1,xp:50}).tutos.bienvenue).toBe(1);expect(valider({v:1}).tutos).toEqual({})});
});
