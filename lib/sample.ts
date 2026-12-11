import type { Pool } from "./types";
/* Deterministic SAMPLE data used only when no COINGECKO_API_KEY is set, so judges
   can run the UI keyless. Always labeled "sample" in API payload + UI. Never
   presented as live market data. Distribution roughly mirrors the live shape
   observed Dec 2026 (thriving rare at any age, zombies common). */
const DEXES=["pump-fun","pumpswap","raydium","meteora-damm-v2","stonkfun"];
function rng(seed:number){return()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}; }
export function sampleCohort(ageDays:number,n=60):Pool[]{
  const r=rng(ageDays*7919+13);
  return Array.from({length:n},(_,i)=>{const x=r();
    const tier=x<.03?"thriving":x<.20?"alive":x<.65?"zombie":"dead";
    return {address:`SamplePool${ageDays}d${i}1111111111111111111111`.slice(0,44),
      name:`SAMPLE${ageDays}-${i} / SOL`,dex:DEXES[Math.floor(r()*DEXES.length)],
      createdAt:new Date(Date.now()-ageDays*864e5).toISOString(),
      reserveUsd:tier==="thriving"?10000+r()*200000:tier==="dead"?r()*900:1000+r()*7000,
      volume24hUsd:tier==="thriving"?1000+r()*60000:tier==="alive"?100+r()*900:r()*90,
      gtScore:Math.round(r()*100),baseMint:null};});
}
