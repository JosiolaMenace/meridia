// Compose la bande-son de la démo (musique originale synthétisée ici) et y replace les sons de l'application.
// Usage : node demo/musique.mjs <sons.json> <sortie.wav>
import fs from 'node:fs';
const [entree,sortie]=process.argv.slice(2);const T=90,R=44100,N=T*R,G=new Float32Array(N),D=new Float32Array(N);const hz=m=>440*2**((m-69)/12);
let g=7;const alea=()=>(g=g*16807%2147483647)/2147483647;
function voix(t,m,d,v,pan,f){const w=2*Math.PI*hz(m)/R,a=Math.floor(t*R),n=Math.min(Math.floor(d*R),N-a);for(let i=0;i<n;i++){const x=f(w*i,i/R,d)*v;G[a+i]+=x*Math.sqrt(1-pan);D[a+i]+=x*Math.sqrt(pan)}}
const marimba=(p,t)=>(Math.sin(p)*Math.exp(-t*5)+.35*Math.sin(4*p)*Math.exp(-t*16))*Math.min(1,t*400);
const nappe=(p,t,d)=>(Math.sin(p)+Math.sin(p*1.004)+.25*Math.sin(2*p))*Math.min(1,t/.5)*Math.min(1,(d-t)/.5);
const basse=(p,t,d)=>(Math.sin(p)+.3*Math.sin(2*p))*Math.min(1,t*80)*Math.exp(-t*2.2)*Math.min(1,(d-t)*20);
const bruit=(t,d,v,pan)=>{const a=Math.floor(t*R);let y=0;for(let i=0;i<d*R&&a+i<N;i++){const b=alea()*2-1;const h=b-y;y=b;const x=h*v*Math.exp(-i/R*55);G[a+i]+=x*(1-pan);D[a+i]+=x*pan}};
const caisse=t=>{const a=Math.floor(t*R);let p=0;for(let i=0;i<.22*R&&a+i<N;i++){const s=i/R;p+=2*Math.PI*(48+95*Math.exp(-s*38))/R;const x=Math.sin(p)*.34*Math.exp(-s*15);G[a+i]+=x;D[a+i]+=x}};
// 100 à la noire. Ré majeur : D, Bm7, G, A, puis une variante pour les époques.
const A=[[50,62,66,69,73],[47,62,66,69,71],[43,59,62,67,71],[45,61,64,69,71]],B=[[47,62,66,71,74],[43,62,67,71,74],[50,62,66,69,74],[45,61,64,69,73]];const noire=.6,mesure=2.4;
for(let b=0;b<36;b++){const t=b*mesure,ep=b>=18&&b<24;const c=(ep?B:A)[b%4],plein=b>=3&&b<34;voix(t,c[0]+12,mesure,.028,.5,nappe);c.slice(1).forEach((m,i)=>voix(t,m,mesure+.3,.017,.25+i*.16,nappe));
  const motif=ep?[1,3,2,4,3,2,4,3]:[1,2,3,4,3,2,4,2];motif.forEach((k,i)=>{if(b<1&&i%2)return;voix(t+i*noire/2,c[k]+12,.9,i%4?.07:.095,i%2?.68:.32,marimba)});
  if(plein){voix(t,c[0]-(c[0]>47?12:0),1.1,.17,.5,basse);voix(t+1.5*noire,c[0]-(c[0]>47?12:0),.5,.11,.5,basse);voix(t+2.5*noire,c[0],.7,.11,.5,basse);caisse(t);caisse(t+2*noire);for(let i=0;i<8;i++)bruit(t+i*noire/2,.09,i%2?.05:.024,.6)}
  if(b%4===3&&plein)[4,3,4].forEach((k,i)=>voix(t+(2.5+i*.5)*noire,c[k]+24,.8,.035,.6,marimba))}
[38,50,57,62,66,69,74].forEach((m,i)=>voix(86.4+i*.07,m,3.4,i<2?.13:.09,.3+i*.06,(p,t,d)=>marimba(p,t*.35)*Math.min(1,(d-t)*2)));
for(const s of JSON.parse(fs.readFileSync(entree))){if(s.t<0||s.t>T-1)continue;if(s.son==='clic')voix(s.t,96,.05,.07,.5,(p,t)=>Math.sin(p)*Math.exp(-t*90));else if(s.son==='touche')voix(s.t,88,.04,.05,.5,(p,t)=>Math.sin(p)*Math.exp(-t*110));else voix(s.t,69+12*Math.log2(s.f/440),.22,.15,.5,(p,t)=>(s.o==='triangle'?Math.sin(p)-Math.sin(3*p)/9:Math.sin(p))*Math.min(1,t*80)*Math.exp(-t*16))}
// Un léger écho pour l'espace, puis un fondu final.
for(const c of [G,D]){const r=Math.floor((c===G?.27:.33)*R);for(let i=r;i<N;i++)c[i]+=c[i-r]*.2;for(let i=0;i<N;i++)c[i]=Math.tanh(c[i]*1.25)*Math.min(1,(N-i)/(1.2*R))}
const o=Buffer.alloc(44+N*4);o.write('RIFF');o.writeUInt32LE(36+N*4,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(2,22);o.writeUInt32LE(R,24);o.writeUInt32LE(R*4,28);o.writeUInt16LE(4,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){o.writeInt16LE(G[i]*32000|0,44+i*4);o.writeInt16LE(D[i]*32000|0,46+i*4)}fs.writeFileSync(sortie,o);
