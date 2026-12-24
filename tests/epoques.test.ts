import {readFileSync} from 'node:fs';
import {describe,expect,it,test} from 'vitest';
import {EPOQUES} from '../src/lib/donnees';
const cles=(f:string)=>JSON.parse(readFileSync(f,'utf8')).objects.c.geometries.map((g:any)=>`${g.properties.n??''}|${g.properties.s??''}`).sort();
test('chaque époque a des contours fins pour exactement les mêmes territoires',()=>{
  for(const {id} of EPOQUES)if(id!=='2025'){const a=cles(`src/data/epoques/${id}.json`);expect(new Set(a).size,id).toBe(a.length);expect(cles(`public/epoques-fin/${id}.json`),id).toEqual(a)}
});
describe('îles rattachées à leur puissance',()=>{
  const de=async(y:string,n:string)=>{const fs=await import('node:fs');return JSON.parse(fs.readFileSync(`src/data/epoques/${y}.json`,'utf8')).objects.c.geometries.map((g:any)=>g.properties).filter((p:any)=>p.n===n).map((p:any)=>p.s)};
  it('suit les changements de souveraineté',async()=>{
    for(const [y,n,s] of [['1914','Islande','Danemark'],['1914','Dodécanèse','Italie'],['1914','Cap-Vert','Portugal'],['1994','Cap-Vert','Cap-Vert'],['1938','Îles Marshall','Empire du Japon'],['1960','Îles Marshall','États-Unis'],['1880','Nouvelle-Calédonie','France']])expect(await de(y,n),y+' '+n).toEqual([s])});
});
