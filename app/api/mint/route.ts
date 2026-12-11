
import { NextRequest, NextResponse } from "next/server";
import { mintPools, hasKey } from "@/lib/coingecko";
import { classify } from "@/lib/stats";
export async function GET(req:NextRequest){
  const mint=(req.nextUrl.searchParams.get("mint")||"").trim();
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) return NextResponse.json({error:"Enter a valid Solana mint address (base58, 32–44 chars)."}, {status:400});
  try{
    const pools=await mintPools(mint);
    const best=pools.slice().sort((a,b)=>b.reserveUsd-a.reserveUsd)[0]||null;
    const ageDays=best?.createdAt?Math.max(0,Math.round((Date.now()-Date.parse(best.createdAt))/864e5*10)/10):null;
    return NextResponse.json({mint,mode:hasKey()?"live":"keyless-public",pools:pools.slice(0,10),
      verdict:best?classify(best):"dead",ageDays});
  }catch{ return NextResponse.json({error:"CoinGecko lookup failed (rate limit or unknown mint). Try again shortly."},{status:502}); }
}
