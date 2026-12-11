
import type { Pool } from "./types";
/* Deterministic SAMPLE data used only when no COINGECKO_API_KEY is set, so judges
   can run the UI keyless. Always labeled "sample" in API payload + UI. Never
   presented as live market data. Shapes mirror megafilter pool responses. */
const DEXES=["pumpswap","raydium","orca","meteora","raydium-clmm"];
function rng(seed:number){return()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};}
export function sampleCohort(ageDays:number,n=60):Pool[]{
  const r=rng(ageDays*7919+13); const aliveP=Math.max(.03,.72*Math.exp(-ageDays/16));
  return Array.from({length:n},(_,i)=>{const x=r();const alive=x<aliveP, zombie=!alive&&x<aliveP+.25;
    return {address:`SamplePool${ageDays}d${i}1111111111111111111111`.slice(0,44),
      name:`SAMPLE${ageDays}-${i} / SOL`,dex:DEXES[Math.floor(r()*DEXES.length)],
      createdAt:new Date(Date.now()-ageDays*864e5).toISOString(),
      reserveUsd:alive?10000+r()*400000:zombie?1000+r()*8000:r()*900,
      volume24hUsd:alive?1000+r()*120000:r()*800,gtScore:Math.round(r()*100),baseMint:null};});
}
