
import { NextResponse } from "next/server";
import { hasKey, megafilterCohort } from "@/lib/coingecko";
import { sampleCohort } from "@/lib/sample";
import { cohortStats, halfLife, venueStats, classify } from "@/lib/stats";
import type { CohortPayload, Pool } from "@/lib/types";
export const dynamic="force-dynamic";
const AGES=[1,3,7,14,30,60,90];
export async function GET(){
  let mode:"live"|"sample"="sample"; let byAge:Pool[][]=[];
  if(hasKey()){
    try{ byAge=await Promise.all(AGES.map(a=>megafilterCohort(a))); mode="live"; }
    catch{ byAge=[]; }
  }
  if(!byAge.length){ mode="sample"; byAge=AGES.map(a=>sampleCohort(a)); }
  const cohorts=AGES.map((a,i)=>cohortStats(a,byAge[i]));
  const older=byAge.slice(4).flat();
  const payload:CohortPayload={mode,generatedAt:new Date().toISOString(),cohorts,
    venues:venueStats(byAge.flat()),
    survivors:older.filter(p=>classify(p)==="alive").sort((a,b)=>b.reserveUsd-a.reserveUsd).slice(0,12),
    halfLifeDays:halfLife(cohorts),
    note:mode==="live"
      ?"Live CoinGecko megafilter samples: first pools returned per age window, sorted newest-first. Sample, not census."
      :"SAMPLE DATA — no COINGECKO_API_KEY set. Set the key (server env) for live megafilter cohorts. Sample, not census."};
  return NextResponse.json(payload);
}
