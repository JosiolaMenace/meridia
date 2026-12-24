// Télécharge les anciens drapeaux depuis Wikimedia Commons, avec leur licence.
import fs from 'node:fs';
const UA={'User-Agent':'GeoStudyApp/1.0'};
const rows=fs.readFileSync('content/anciens-drapeaux.txt','utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'));
const info={};
for(let i=0;i<rows.length;i+=40){
  const u='https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&prop=imageinfo&iiprop=url|extmetadata&iiextmetadatafilter=LicenseShortName|Artist&titles='+encodeURIComponent(rows.slice(i,i+40).map(r=>'File:'+r[2]).join('|'));
  const q=(await(await fetch(u,{headers:UA})).json()).query;
  const red=Object.fromEntries([...(q.normalized||[]),...(q.redirects||[])].map(r=>[r.from,r.to]));
  const by=Object.fromEntries(Object.values(q.pages).filter(p=>p.imageinfo).map(p=>[p.title,p.imageinfo[0]]));
  for(const r of rows.slice(i,i+40)){let t='File:'+r[2];while(red[t])t=red[t];if(by[t])info[r[2]]={t,...by[t]};}
}
const missing=[];const credits=[];
for(const r of rows){const x=info[r[2]];const out=`public/oldflags/${r[0]}-${r[1]}.svg`;
  if(!x){missing.push(r[0]+' '+r[2]);continue}
  credits.push({f:`${r[0]}-${r[1]}`,titre:x.t.slice(5),licence:x.extmetadata?.LicenseShortName?.value||'?',...(/^CC/.test(x.extmetadata?.LicenseShortName?.value)?{auteur:(x.extmetadata?.Artist?.value||'').replace(/<[^>]+>/g,'').trim()}:{}),url:x.descriptionurl});
  if(fs.existsSync(out))continue;
  let ok=false;for(let k=0;k<4&&!ok;k++){const a=await fetch(x.url.split('?')[0],{headers:UA});if(a.ok){fs.writeFileSync(out,await a.text());ok=true}else await new Promise(s=>setTimeout(s,2500))}
  if(!ok)missing.push('DL '+r[2]);
  await new Promise(s=>setTimeout(s,150));
}
fs.writeFileSync('src/data/credits-drapeaux.json',JSON.stringify(credits));
console.log('ok',credits.length,'manquants:\n'+missing.join('\n'));
