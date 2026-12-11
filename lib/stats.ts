
import type { Cohort, Pool, Venue } from "./types";
export const classify = (p:Pool) => p.reserveUsd>=10000 && p.volume24hUsd>=1000 ? "alive" : p.reserveUsd>=1000 ? "zombie" : "dead";
export function cohortStats(ageDays:number, pools:Pool[]):Cohort{
  const c={alive:0,zombie:0,dead:0}; pools.forEach(p=>c[classify(p)]++);
  const n=pools.length||1, pct=(x:number)=>Math.round(x/n*1000)/10;
  return {ageDays,label:ageDays+"d",sampleSize:pools.length,...c,alivePct:pct(c.alive),zombiePct:pct(c.zombie),deadPct:pct(c.dead)};
}
export function halfLife(cohorts:Cohort[]):number|null{
  for(let i=1;i<cohorts.length;i++){const a=cohorts[i-1],b=cohorts[i];
    if(a.alivePct>=50&&b.alivePct<50){const t=(a.alivePct-50)/(a.alivePct-b.alivePct);return Math.round((a.ageDays+t*(b.ageDays-a.ageDays))*10)/10;}}
  return cohorts.length&&cohorts[cohorts.length-1].alivePct>=50?null:cohorts[0]?.ageDays??null;
}
export function venueStats(pools:Pool[]):Venue[]{
  const m=new Map<string,Pool[]>(); pools.forEach(p=>{const a=m.get(p.dex)||[];a.push(p);m.set(p.dex,a);});
  return [...m.entries()].map(([dex,ps])=>({dex,sampleSize:ps.length,alivePct:Math.round(ps.filter(p=>classify(p)==="alive").length/ps.length*1000)/10}))
    .filter(v=>v.sampleSize>=5).sort((a,b)=>b.sampleSize-a.sampleSize).slice(0,8);
}
