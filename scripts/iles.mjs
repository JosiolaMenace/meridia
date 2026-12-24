// Lit content/iles-epoques.txt : à quelle puissance appartenait une île que la source historique oublie ?
import fs from 'node:fs';
/** Une même puissance change de nom d'une carte à l'autre : on prend le premier qui existe à cette date. */
const NOMS={GB:['Royaume-Uni','Angleterre et Irlande','Angleterre',"Royaume d'Angleterre",'Possessions anglaises'],FR:['France'],ES:['Espagne','Couronne de Castille'],AR:["Couronne d'Aragon"],PT:['Portugal'],NL:['Pays-Bas','Royaume uni des Pays-Bas','Provinces-Unies'],
  DK:['Danemark','Danemark-Norvège','Union de Kalmar'],NO:['Norvège','Suède-Norvège','Danemark-Norvège','Union de Kalmar'],SE:['Suède','Suède-Norvège','Union de Kalmar'],SC:['Écosse'],FI:['Grand-duché de Finlande','Empire russe'],
  DE:['Allemagne','Empire allemand'],IT:['Italie',"Royaume d'Italie"],GR:['Grèce'],OT:['Empire ottoman'],VE:['République de Venise'],RU:['Russie','URSS','Russie soviétique','Empire russe','Tsarat de Russie'],
  US:['États-Unis'],CA:['Canada'],CU:['Cuba','Cuba espagnole','Espagne'],OM:['Oman'],JP:['Japon','Empire du Japon','Japon des Tokugawa','Japon (provinces en guerre)'],CN:['Chine','République de Chine','Empire Qing (Chine)','Empire Ming (Chine)'],AU:['Australie'],NZ:['Nouvelle-Zélande'],
  GN:['Nouvelle-Guinée allemande','Nouvelle-Guinée'],GP:['Papouasie et Nouvelle-Guinée','Australie']};
export const REGLES=fs.readFileSync('content/iles-epoques.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>{const [ou,...ps]=l.split('|');
  const m=ou.match(/^([A-Z]{3})(?:\/(.*?))?(?: \((-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\))?$/);if(!m)throw new Error('iles-epoques : '+l);
  return{pays:m[1],prov:m[2]?.split(','),boite:m[3]!==undefined?m.slice(3,7).map(Number):null,ps:ps.map(p=>{const q=p.match(/^(\d+)-(\d*) ([^@]*)(?:@(.+))?$/);if(!q)throw new Error('iles-epoques : '+l+' → '+p);return{d:+q[1],f:q[2]?+q[2]:9999,n:q[3].trim(),a:q[4]}})}});
const annee=y=>y.startsWith('bc')?-y.slice(2):+y;
/** `existants` : entités {n,s} de l'époque. Rend une fonction (pays,province,[lon,lat]) → {n,s} ou null. */
export function proprietaires(y,existants){const an=annee(y);const par=new Map(existants.filter(p=>p.n).map(p=>[p.n,p]));const manque=new Set();
  const resoudre=p=>{let puissance=null;if(p.a){const noms=p.a[0]==='='?[p.a.slice(1)]:NOMS[p.a];if(!noms)throw new Error('Puissance inconnue : '+p.a);puissance=noms.find(n=>par.has(n))??(p.a[0]==='='&&p.n?noms[0]:null);if(!puissance){manque.add(`${y} ${p.a}`);return null}}
    if(!p.n)return par.get(puissance);if(par.has(p.n))return par.get(p.n);
    // La couleur vient de la puissance souveraine, même si elle dépend déjà d'une autre entité.
    return{n:p.n,s:puissance?par.get(puissance)?.s??puissance:p.n}};
  const f=(pays,prov,pt)=>{for(const r of REGLES){if(r.pays!==pays||r.prov&&!r.prov.includes(prov))continue;const b=r.boite;if(b&&pt&&(pt[0]<b[0]||pt[1]<b[1]||pt[0]>b[2]||pt[1]>b[3]))continue;const p=r.ps.find(p=>an>=p.d&&an<=p.f);if(p)return resoudre(p)}return null};
  f.manque=manque;return f}
