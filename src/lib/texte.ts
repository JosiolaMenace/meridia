import {PAYS,FICHES} from './donnees';
export const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/\bst\b/g,'saint').replace(/\bste\b/g,'sainte').replace(/[^a-z0-9]+/g,' ').replace(/^(les|le|la|l|iles?) /,'').replace(/^(les|le|la|l|iles?) /,'').trim();
const ALIAS:Record<string,string[]>={GBR:['grande bretagne','angleterre','uk'],USA:['etats unis d amerique','usa','amerique'],COD:['rdc','congo kinshasa','congo rdc','zaire','rd congo'],COG:['congo','congo brazzaville'],MMR:['birmanie','myanmar'],SWZ:['swaziland'],CZE:['republique tcheque'],TLS:['timor est','timor leste'],CIV:['cote ivoire'],ARE:['emirats','eau'],PRK:['coree nord'],KOR:['coree sud','coree'],KNA:['saint kitts et nevis','saint kitts','saint christophe'],ATG:['antigua'],TTO:['trinidad','trinidad et tobago','trinite'],VCT:['saint vincent'],BIH:['bosnie'],MKD:['macedoine'],PNG:['papouasie'],CAF:['centrafrique','rca'],DOM:['rep dominicaine'],VAT:['cite du vatican','saint siege'],NLD:['hollande'],BLR:['bielorussie','belarus'],KGZ:['kirghizstan','kirghizie'],VNM:['vietnam'],SAU:['arabie'],FSM:['etats federes de micronesie'],STP:['sao tome'],CPV:['cap vert','cabo verde'],MUS:['ile maurice'],LKA:['ceylan'],IRN:['perse'],PLW:['palau'],ZAF:['afrique sud'],SSD:['soudan sud'],SLV:['el salvador'],MDA:['moldova'],IRL:['eire']};
const index:[string,string][]=PAYS.flatMap(p=>[p.nom,...(ALIAS[p.id]??[])].map(n=>[norm(n),p.id] as [string,string]));
/** Nom complet et exact. `suite` : un autre nom commence pareil (Niger, Nigeria), il faut attendre Entrée. */
export function exact(s:string):{id:string;suite:boolean}|null{const n=norm(s);const x=n&&index.find(([k])=>k===n);return x?{id:x[1],suite:index.some(([k,id])=>id!==x[1]&&k.startsWith(n))}:null}
export function lev(a:string,b:string){if(Math.abs(a.length-b.length)>3)return 9;let v=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const w=[i];for(let j=1;j<=b.length;j++)w[j]=Math.min(v[j]+1,w[j-1]+1,v[j-1]+(a[i-1]===b[j-1]?0:1));v=w}return v[b.length]}
/** Reconnaît un pays malgré les accents, les alias et de petites fautes de frappe, sans deviner entre deux pays proches. */
export function reconnaitre(s:string):string|null{
  const n=norm(s);if(!n)return null;const ex=index.find(([k])=>k===n);if(ex)return ex[1];
  if(n.length<5)return null;const tol=n.length>8?2:1;
  const c=index.map(([k,id])=>({id,d:lev(n,k)})).filter(x=>x.d<=tol).sort((a,b)=>a.d-b.d);
  if(!c.length)return null;const best=new Set(c.filter(x=>x.d===c[0].d).map(x=>x.id));return best.size===1?[...best][0]:null}
export function chercher(s:string,max=7):string[]{const n=norm(s);if(!n)return[];
  const r=index.map(([k,id])=>({id,s:k===n?0:k.startsWith(n)?1:k.split(' ').some(w=>w.startsWith(n))?2:n.length>2&&k.includes(n)?3:9}));
  const caps=PAYS.map(p=>({id:p.id,s:norm(FICHES[p.id].cap).startsWith(n)?2.5:9}));
  const out:string[]=[];for(const x of [...r,...caps].filter(x=>x.s<9).sort((a,b)=>a.s-b.s))if(!out.includes(x.id))out.push(x.id);return out.slice(0,max)}
export function memeCapitale(s:string,id:string){const a=norm(s),b=norm(FICHES[id].cap);const al:Record<string,string[]>={UKR:['kiev'],CHN:['beijing'],KAZ:['noursoultan'],USA:['washington dc'],LKA:['sri jayawardenapura kotte'],MMR:['naypyidaw'],MNG:['oulan bator','ulaanbaatar'],BOL:['la paz']};return a===b||(al[id]??[]).includes(a)||(a.length>4&&lev(a,b)<=(b.length>8?2:1))}
/** Le texte cite-t-il le pays ou sa capitale ? Sert à écarter les questions qui donnent la réponse. */
export function revele(txt:string,id:string){const t=' '+norm(txt)+' ';const p=PAYS.find(x=>x.id===id)!;
  const mots=[...norm(p.nom).split(' ').filter(w=>w.length>4&&!['saint','sainte','republique','democratique'].includes(w)),norm(FICHES[id].cap)].filter(w=>w.length>3);
  return mots.some(m=>t.includes(m.length>5?m.slice(0,m.length-1):m))}
