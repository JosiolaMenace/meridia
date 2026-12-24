// Compare la surface couverte par chaque époque avec la source : une grosse perte signale un territoire disparu.
import fs from "node:fs";import {feature} from "topojson-client";import {geoArea} from "d3-geo";
const K=6371**2/1e6;let ko=0;
const brut=g=>{let b=0;for(const p of g.type=="Polygon"?[g.coordinates]:g.coordinates)p.forEach((q,k)=>{let s=0;for(let i=1;i<q.length;i++)s+=(q[i][0]-q[i-1][0])*(Math.sin(q[i][1]*Math.PI/180)+Math.sin(q[i-1][1]*Math.PI/180))/2;b+=(k?-1:1)*Math.abs(s)*Math.PI/180*K});return b};
for(const f of fs.readdirSync("src/data/epoques")){const t=JSON.parse(fs.readFileSync("src/data/epoques/"+f));const a=feature(t,t.objects.c).features.reduce((s,x)=>s+geoArea(x),0)*K;
const b=JSON.parse(fs.readFileSync("raw/hist/"+f.replace("json","geojson"))).features.reduce((s,x)=>s+(x.geometry?brut(x.geometry):0),0);
if(Math.abs(a-b)/b>.05)ko++;console.log(f,a.toFixed(0),b.toFixed(0))}if(ko)process.exitCode=1;
