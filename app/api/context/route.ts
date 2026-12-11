
import { NextResponse } from "next/server";
import { publicPools, solanaContext } from "@/lib/coingecko";
export const dynamic="force-dynamic";
export async function GET(){
  const [ctx,newPools,trending]=await Promise.allSettled([solanaContext(),publicPools("new_pools"),publicPools("trending_pools")]);
  return NextResponse.json({
    market:ctx.status==="fulfilled"?ctx.value:[],
    newPools:newPools.status==="fulfilled"?newPools.value.slice(0,8):[],
    trending:trending.status==="fulfilled"?trending.value.slice(0,8):[]});
}
