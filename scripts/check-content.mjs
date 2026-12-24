// Lit content/ → src/data/fiches.json + groupes.json, et vérifie que rien ne manque.
import fs from 'node:fs';
const {pays}=JSON.parse(fs.readFileSync('src/data/pays.json'));const ids=new Set(pays.map(p=>p.id));const nomDe=Object.fromEntries(pays.map(p=>[p.id,p.nom]));
const err=[];const F={};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
for(const f of fs.readdirSync('content/pays').sort()){let c;
  for(const l of fs.readFileSync('content/pays/'+f,'utf8').split('\n')){if(!l.trim())continue;
    if(l[0]==='='){const[id,cap]=l.slice(1).split('|');if(!ids.has(id))err.push('inconnu '+id);if(F[id])err.push('double '+id);c=F[id]={cap,ev:[],per:[],ind:[]};continue}
    const v=l.slice(2).trim();
    if(l[0]==='A')c.acc=v;else if(l[0]==='M')c.loc=v;else if(l[0]==='K')c.mcap=v;
    else if(l[0]==='E'){const[a,t]=v.split('|');if(!t||isNaN(+a))err.push('évén. '+l);c.ev.push([+a,t])}
    else if(l[0]==='H'){const m=v.match(/^(.*?) \((.*)\)\|(.*)$/);if(!m)err.push('perso '+l);else c.per.push([m[1],m[2],m[3]])}
    else if(l[0]==='I')c.ind.push(v);else err.push('ligne ? '+l)}}
for(const id of ids){const c=F[id];if(!c){err.push('MANQUE '+id);continue}
  if(!c.acc||!c.loc||!c.mcap||c.ev.length<3||!c.per.length||c.ind.length!==4)err.push(`incomplet ${id} ev${c.ev.length} per${c.per.length} ind${c.ind.length}`);
  const mots=norm(nomDe[id].replace(/\(.*\)/,'')).split(/[\s'-]+/).filter(w=>w.length>4&&!['saint','sainte','republique','democratique','guinee','oriental','equatoriale','centrafricaine'].includes(w));
  for(const i of c.ind)for(const m of [...mots,...(c.cap.length>3?[norm(c.cap)]:[])])if(norm(i).includes(m))err.push(`indice révélateur ${id} « ${m} » : ${i}`);
  const an=c.ev.map(e=>e[0]);if(an.some((a,i)=>i&&a<an[i-1]))err.push('ordre '+id)}
const G=[];let g;for(const l of fs.readFileSync('content/groupes.txt','utf8').split('\n')){if(!l||l[0]==='#')continue;
  if(l[0]==='='){const[id,nom,cont,ps]=l.slice(1).split('|');g={id,nom,cont,pays:ps.split(' ')};G.push(g)}else g[{T:'titre',H:'hist',A:'aide'}[l[0]]]=l.slice(2)}
const vu={};for(const g of G)for(const p of g.pays){if(!ids.has(p))err.push('groupe '+p);if(vu[p])err.push('2 groupes '+p);vu[p]=1}
for(const id of ids)if(!vu[id])err.push('sans groupe '+id);
const D=fs.readFileSync('content/anciens-drapeaux.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>{const[p,a,,n,t]=l.split('|');if(!ids.has(p))err.push('drapeau '+p);if(!fs.existsSync(`public/oldflags/${p}-${a}.svg`))err.push('image '+p+a);const[d,f]=a.split('-').map(Number);return{p,d,f,n,t,img:`${p}-${a}`}});
fs.writeFileSync('src/data/fiches.json',JSON.stringify(F));fs.writeFileSync('src/data/groupes.json',JSON.stringify(G));fs.writeFileSync('src/data/drapeaux.json',JSON.stringify(D));
const E=fs.readFileSync('content/epoques.txt','utf8').split('\n').filter(Boolean).map(l=>{const[id,an,titre,txt]=l.split('|');return{id,an:id==='2025'?2025:+an,lib:an,titre,txt}});
const P=fs.readFileSync('content/pieges.txt','utf8').split('\n').filter(Boolean).map(l=>{const[t,ps,x]=l.split('|');const a=ps.split(' ');a.forEach(i=>ids.has(i)||err.push('piège '+i));return{t,pays:a,x}});
fs.writeFileSync('src/data/epoques.json',JSON.stringify(E));fs.writeFileSync('src/data/pieges.json',JSON.stringify(P));
console.log(Object.keys(F).length,'fiches,',G.length,'groupes,',D.length,'anciens drapeaux');if(err.length){console.log(err.join('\n'));process.exitCode=1}
