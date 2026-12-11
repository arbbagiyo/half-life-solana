
import type { Pool } from "./types";
import { getCloudflareContext } from "@opennextjs/cloudflare";
const PRO="https://pro-api.coingecko.com/api/v3";
const GT="https://api.geckoterminal.com/api/v2";
/** Workers secrets are bindings: read via Cloudflare context, fall back to process.env (local dev). */
export function apiKey():{key:string|null;source:"binding"|"process.env"|null}{
  try{ const v=(getCloudflareContext().env as any)?.COINGECKO_API_KEY; if(v) return {key:String(v),source:"binding"}; }catch{}
  const v=process.env.COINGECKO_API_KEY; return v?{key:v,source:"process.env"}:{key:null,source:null};
}
export const hasKey=()=>Boolean(apiKey().key);
export class UpstreamError extends Error{ constructor(public status:number){ super(`upstream ${status}`);} }
async function getJson(url:string,headers:Record<string,string>={},ttl=3600){
  const r=await fetch(url,{headers:{accept:"application/json",...headers},next:{revalidate:ttl}});
  if(!r.ok) throw new UpstreamError(r.status);
  return r.json();
}
function mapPool(d:any):Pool{const a=d.attributes||{};const rel=d.relationships||{};
  const strip=(id:string|null)=>id?id.replace(/^solana_/,""):null;
  return {address:a.address||strip(d.id)||"",name:a.name||"—",dex:rel.dex?.data?.id||"unknown",
    createdAt:a.pool_created_at||null,reserveUsd:parseFloat(a.reserve_in_usd||"0")||0,
    volume24hUsd:parseFloat(a.volume_usd?.h24||"0")||0,
    gtScore:a.gt_score!=null?Number(a.gt_score):null,baseMint:strip(rel.base_token?.data?.id||null)};}
/** Analyst megafilter cohort: pools created in an age window (hours). Server-side key only. */
export async function megafilterCohort(ageDays:number,pages=3):Promise<Pool[]>{
  const width=ageDays<=7?1:ageDays<=14?2:ageDays<=30?3:7; // narrow, homogeneous age window
  const min=ageDays*24, max=(ageDays+width)*24;
  const pools:Pool[]=[];
  for(let page=1;page<=pages;page++){
    const q=new URLSearchParams({networks:"solana",pool_created_hour_min:String(min),pool_created_hour_max:String(max),sort:"pool_created_at_desc",include:"base_token,dex",page:String(page)});
    const j=await getJson(`${PRO}/onchain/pools/megafilter?${q}`,{"x-cg-pro-api-key":apiKey().key!});
    const data=j.data||[]; pools.push(...data.map(mapPool)); if(data.length<20) break;
  }
  return pools;
}
export async function publicPools(kind:"new_pools"|"trending_pools"):Promise<Pool[]>{
  // Prefer the Pro onchain endpoints when a key exists: the public
  // GeckoTerminal API rate-limits shared Worker egress IPs (empty panels).
  if(hasKey()){
    const j=await getJson(`${PRO}/onchain/networks/solana/${kind}?include=base_token,dex&page=1`,
      {"x-cg-pro-api-key":apiKey().key!},300);
    return (j.data||[]).map(mapPool);
  }
  const j=await getJson(`${GT}/networks/solana/${kind}?page=1`,{},300);
  return (j.data||[]).map(mapPool);
}
export async function mintPools(mint:string):Promise<Pool[]>{
  if(hasKey()){
    const j=await getJson(`${PRO}/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools`,{"x-cg-pro-api-key":apiKey().key!},60);
    return (j.data||[]).map(mapPool);
  }
  const j=await getJson(`${GT}/networks/solana/tokens/${encodeURIComponent(mint)}/pools?page=1`,{},60);
  return (j.data||[]).map(mapPool);
}
export async function solanaContext(){
  const url=hasKey()?`${PRO}/coins/markets?vs_currency=usd&category=solana-ecosystem&per_page=5&order=market_cap_desc`
    :`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&per_page=5&order=market_cap_desc`;
  const j=await getJson(url,hasKey()?{"x-cg-pro-api-key":apiKey().key!}:{},900);
  return (Array.isArray(j)?j:[]).map((c:any)=>({name:c.name,symbol:String(c.symbol||"").toUpperCase(),price:c.current_price,change24h:c.price_change_percentage_24h}));
}
