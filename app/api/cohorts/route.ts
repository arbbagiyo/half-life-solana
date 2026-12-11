
import { NextResponse } from "next/server";
import { apiKey, megafilterCohort, UpstreamError } from "@/lib/coingecko";
import { sampleCohort } from "@/lib/sample";
import { cohortStats, venueStats, classify } from "@/lib/stats";
import type { CohortPayload, Pool } from "@/lib/types";
export const dynamic="force-dynamic";
const AGES=[1,3,7,14,30,60,90];
export async function GET(){
  let mode:"live"|"sample"="sample"; let byAge:Pool[][]=[];
  const {key,source}=apiKey(); let upstreamStatus:number|null=null;
  if(key){
    try{ for(const a of AGES) byAge.push(await megafilterCohort(a)); mode="live"; }
    catch(e){ upstreamStatus=e instanceof UpstreamError?e.status:-1; byAge=[]; }
  }
  if(!byAge.length){ mode="sample"; byAge=AGES.map(a=>sampleCohort(a)); }
  const cohorts=AGES.map((a,i)=>cohortStats(a,byAge[i]));
  const older=byAge.slice(4).flat();
  const payload:CohortPayload={mode,generatedAt:new Date().toISOString(),cohorts,
    venues:venueStats(byAge.flat()),
    survivors:older.filter(p=>classify(p)==="thriving").sort((a,b)=>b.reserveUsd-a.reserveUsd).slice(0,12),
    note:mode==="live"
      ?"Live CoinGecko megafilter samples: first 60 pools returned per narrow age window (newest-first). A time-slice sample, not a census — venue mix reflects who launches most, mostly launchpads."
      :key?`SAMPLE DATA — megafilter request failed (upstream status ${upstreamStatus}). Sample, not census.`
      :"SAMPLE DATA — no COINGECKO_API_KEY visible to the Worker. Set it as a Workers secret. Sample, not census.",
    diag:{keyPresent:Boolean(key),keySource:source,upstreamStatus}};
  return NextResponse.json(payload);
}
