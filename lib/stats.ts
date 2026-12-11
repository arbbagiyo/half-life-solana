import type { Cohort, Pool, Venue } from "./types";
/* Four honest tiers. Live data (Dec 2026) showed the old single "alive" bar
   (>= $10k reserve + >= $1k vol) is reached by ~0-5% of sampled pools at ANY
   age, so we report the full distribution instead of one flat line. */
export const classify = (p:Pool):"thriving"|"alive"|"zombie"|"dead" =>
  p.reserveUsd>=10000 && p.volume24hUsd>=1000 ? "thriving"
  : p.reserveUsd>=1000 && p.volume24hUsd>=100 ? "alive"
  : p.reserveUsd>=1000 ? "zombie" : "dead";
const quantile=(xs:number[],q:number)=>{ if(!xs.length) return 0; const s=[...xs].sort((a,b)=>a-b);
  return Math.round(s[Math.min(s.length-1,Math.floor(q*s.length))]*100)/100; };
export const windowDays=(ageDays:number)=> ageDays<=7?1:ageDays<=14?2:ageDays<=30?3:7;
export function cohortStats(ageDays:number, pools:Pool[]):Cohort{
  const c={thriving:0,alive:0,zombie:0,dead:0}; pools.forEach(p=>c[classify(p)]++);
  const n=pools.length||1, pct=(x:number)=>Math.round(x/n*1000)/10;
  return {ageDays,label:ageDays+"d",windowLabel:`${ageDays}–${ageDays+windowDays(ageDays)}d`,
    sampleSize:pools.length,...c,
    thrivingPct:pct(c.thriving),alivePct:pct(c.alive),zombiePct:pct(c.zombie),deadPct:pct(c.dead),
    notDeadPct:pct(c.thriving+c.alive+c.zombie),
    medianReserveUsd:quantile(pools.map(p=>p.reserveUsd),.5),
    p90ReserveUsd:quantile(pools.map(p=>p.reserveUsd),.9),
    medianVolumeUsd:quantile(pools.map(p=>p.volume24hUsd),.5)};
}
export function venueStats(pools:Pool[]):Venue[]{
  const m=new Map<string,Pool[]>(); pools.forEach(p=>{const a=m.get(p.dex)||[];a.push(p);m.set(p.dex,a);});
  const pct=(x:number,n:number)=>Math.round(x/n*1000)/10;
  return [...m.entries()].map(([dex,ps])=>({dex,sampleSize:ps.length,
      thrivingPct:pct(ps.filter(p=>classify(p)==="thriving").length,ps.length),
      notDeadPct:pct(ps.filter(p=>classify(p)!=="dead").length,ps.length),
      medianReserveUsd:quantile(ps.map(p=>p.reserveUsd),.5)}))
    .filter(v=>v.sampleSize>=5).sort((a,b)=>b.sampleSize-a.sampleSize).slice(0,8);
}
