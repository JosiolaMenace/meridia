import {beforeEach,expect,test,vi} from 'vitest';
const memoire=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k),m}};
let ls:ReturnType<typeof memoire>;
beforeEach(()=>{ls=memoire();vi.stubGlobal('localStorage',ls);vi.resetModules()});
test('la progression survit à un redémarrage',async()=>{
  const a=await import('../src/lib/progres');a.repondre('FRA','lieu',true);a.maj(()=>({astuces:{FRA:'hexagone'}}));
  vi.resetModules();const b=await import('../src/lib/progres');
  expect(b).not.toBe(a);expect(b.lireEtat()).toEqual(a.lireEtat());expect(b.lireEtat().cartes['FRA:lieu'].n).toBe(1)});
test('une sauvegarde abîmée est mise de côté',async()=>{
  const err=vi.spyOn(console,'error').mockImplementation(()=>{});ls.setItem('meridia.v1','{cassé');const a=await import('../src/lib/progres');
  expect(a.lireEtat().xp).toBe(0);expect(ls.getItem('meridia.v1.illisible')).toBe('{cassé');err.mockRestore()});
