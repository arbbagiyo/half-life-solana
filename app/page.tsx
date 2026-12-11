
"use client";
import { useEffect, useMemo, useState } from "react";
import type { CohortPayload, Pool } from "@/lib/types";
const fmt$=(n:number)=>n>=1e6?"$"+(n/1e6).toFixed(2)+"M":n>=1e3?"$"+(n/1e3).toFixed(1)+"k":"$"+n.toFixed(0);
const short=(s:string)=>s.length>14?s.slice(0,6)+"…"+s.slice(-4):s;

function Curve({data}:{data:CohortPayload}){
  const W=720,H=260,P=44, xs=(d:number)=>P+((Math.log10(d+1)-Math.log10(2))/(Math.log10(91)-Math.log10(2)))*(W-2*P), ys=(p:number)=>H-P-(p/100)*(H-2*P);
  const pts=data.cohorts.map(c=>`${xs(c.ageDays)},${ys(c.notDeadPct)}`).join(" ");
  const pts2=data.cohorts.map(c=>`${xs(c.ageDays)},${ys(c.thrivingPct)}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:"auto"}} role="img" aria-label="Survival curve">
    {[0,25,50,75,100].map(p=><g key={p}><line x1={P} x2={W-P} y1={ys(p)} y2={ys(p)} stroke="#e4e7f2"/><text x={8} y={ys(p)+4} fontSize="12" fill="#667085">{p}%</text></g>)}
    <line x1={P} x2={W-P} y1={ys(50)} y2={ys(50)} stroke="#f79009" strokeDasharray="5 5"/>
    <polyline points={pts} fill="none" stroke="#5b3df5" strokeWidth="3.5" strokeLinejoin="round"/>
    <polyline points={pts2} fill="none" stroke="#12b76a" strokeWidth="3" strokeDasharray="1 0" strokeLinejoin="round"/>
    <text x={W-P} y={ys(100)-8} textAnchor="end" fontSize="12" fill="#5b3df5" fontWeight="700">— not dead (reserve ≥ $1k)</text>
    <text x={W-P} y={ys(100)+10} textAnchor="end" fontSize="12" fill="#12b76a" fontWeight="700">— thriving (≥$10k + ≥$1k vol)</text>
    {data.cohorts.map(c=><g key={c.ageDays}><circle cx={xs(c.ageDays)} cy={ys(c.notDeadPct)} r="5.5" fill="#5b3df5" stroke="#fff" strokeWidth="2"/>
      <circle cx={xs(c.ageDays)} cy={ys(c.thrivingPct)} r="4.5" fill="#12b76a" stroke="#fff" strokeWidth="2"/>
      <text x={xs(c.ageDays)} y={ys(c.notDeadPct)-12} textAnchor="middle" fontSize="13" fontWeight="700">{c.notDeadPct}%</text>
      <text x={xs(c.ageDays)} y={H-14} textAnchor="middle" fontSize="12" fill="#667085">{c.label} (n={c.sampleSize})</text></g>)}
  </svg>;
}

export default function Page(){
  const [data,setData]=useState<CohortPayload|null>(null);
  const [ctx,setCtx]=useState<any>(null);
  const [mint,setMint]=useState(""); const [mintRes,setMintRes]=useState<any>(null); const [busy,setBusy]=useState(false);
  useEffect(()=>{fetch("/api/cohorts").then(r=>r.json()).then(setData).catch(()=>{});
    fetch("/api/context").then(r=>r.json()).then(setCtx).catch(()=>{});},[]);
  const note=useMemo(()=>{ if(!data) return "";
    const c1=data.cohorts.find(c=>c.ageDays===1), c30=data.cohorts.find(c=>c.ageDays===30);
    return `Almost no Solana launch ever looks healthy: only ${c1?.thrivingPct}% of sampled 1-day pools clear ≥$10k reserve + ≥$1k daily volume (n=${c1?.sampleSize}), and the median pool holds ${fmt$(c30?.medianReserveUsd||0)} reserve at 30 days. ${c30?.notDeadPct}% of 30-day pools still hold ≥$1k — most launches don't die, they stall as zombies. Sample, not census. Data by CoinGecko.`;
  },[data]);
  async function checkMint(){ setBusy(true); setMintRes(null);
    try{ const r=await fetch("/api/mint?mint="+encodeURIComponent(mint.trim())); setMintRes(await r.json()); }
    catch{ setMintRes({error:"Lookup failed."}); } setBusy(false); }
  function csv(){ if(!data) return;
    const rows=[["age_days","window","sample_size","thriving","alive","zombie","dead","thriving_pct","not_dead_pct","median_reserve_usd","p90_reserve_usd","median_volume_usd"],...data.cohorts.map(c=>[c.ageDays,c.windowLabel,c.sampleSize,c.thriving,c.alive,c.zombie,c.dead,c.thrivingPct,c.notDeadPct,c.medianReserveUsd,c.p90ReserveUsd,c.medianVolumeUsd])];
    const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="half-life-cohorts.csv"; a.click(); }
  function shareCard(){ if(!data) return;
    const cv=document.createElement("canvas"); cv.width=1200; cv.height=630; const g=cv.getContext("2d")!;
    const grad=g.createLinearGradient(0,0,1200,630); grad.addColorStop(0,"#12082e"); grad.addColorStop(.6,"#3b1d8f"); grad.addColorStop(1,"#0e7c66");
    g.fillStyle=grad; g.fillRect(0,0,1200,630); g.fillStyle="#8ef0d2"; g.font="700 26px sans-serif";
    g.fillText("HALF-LIFE — SOLANA LAUNCH SURVIVAL ATLAS",60,90);
    const c30=data.cohorts.find(c=>c.ageDays===30);
    g.fillStyle="#fff"; g.font="800 110px sans-serif"; g.fillText(`${c30?.thrivingPct??"—"}% thriving`,60,240);
    g.font="400 34px sans-serif"; g.fillText("of sampled Solana pools at 30 days (≥$10k reserve + ≥$1k vol)",60,300);
    g.font="400 28px sans-serif";
    data.cohorts.forEach((c,i)=>g.fillText(`${c.windowLabel}: ${c.notDeadPct}% not dead · ${c.thrivingPct}% thriving · median ${fmt$(c.medianReserveUsd)} (n=${c.sampleSize})`,60,380+i*36));
    g.font="400 24px sans-serif"; g.fillStyle="#e6e2ff";
    g.fillText(data.mode==="sample"?"SAMPLE DATA (keyless demo) · Data by CoinGecko":"Data by CoinGecko",60,590);
    const a=document.createElement("a"); a.href=cv.toDataURL("image/png"); a.download="half-life-share-card.png"; a.click(); }
  return <main className="wrap">
    <section className="hero">
      <div className="eyebrow">Solana · Onchain analytics · Data by CoinGecko</div>
      <h1>Half-Life: Solana Launch Survival Atlas</h1>
      <p>Of the Solana pools launched N days ago, how many still have real liquidity and trading activity? The honest answer: almost none ever do — most launches stall as zombies. Here is the full distribution, by age and venue.</p>
      <p style={{marginTop:14}}>{data
        ? <span className={"badge "+(data.mode==="live"?"live":"sample")}>{data.mode==="live"?"● LIVE — CoinGecko megafilter":"● SAMPLE DATA — set COINGECKO_API_KEY for live megafilter"}</span>
        : <span className="badge sample">Loading cohorts…</span>}</p>
    </section>

    {ctx?.market?.length>0 && <div className="grid">{ctx.market.map((m:any)=>
      <div className="card" key={m.symbol}><h3>{m.name} ({m.symbol})</h3>
      <div className="big" style={{fontSize:26}}>${Number(m.price).toLocaleString(undefined,{maximumFractionDigits:4})}</div>
      <div className="muted">{m.change24h>=0?"▲":"▼"} {Math.abs(m.change24h||0).toFixed(2)}% 24h</div></div>)}</div>}

    <section className="card" style={{marginTop:20}}>
      <h2>Survival curve — not dead vs thriving, by pool age</h2>
      <p className="muted"><b>Thriving</b> = reserve ≥ $10k <b>and</b> 24h volume ≥ $1k. <b>Alive</b> = reserve ≥ $1k and volume ≥ $100.
      <b>Zombie</b> = reserve ≥ $1k, volume &lt; $100. <b>Dead</b> = reserve &lt; $1k. Cohorts are narrow megafilter age windows
      (first 60 pools returned, newest-first) — a time-slice sample, not a census. The thriving line hugging zero is the finding, not a bug:
      the typical launch never reaches healthy liquidity at any age.</p>
      {data?<><Curve data={data}/>
      <div className="grid">
        <div><div className="muted">Thriving at 1 day</div><div className="big">{data.cohorts.find(c=>c.ageDays===1)?.thrivingPct}%</div>
        <div className="muted">Even brand-new pools rarely clear ≥$10k + ≥$1k vol (n={data.cohorts.find(c=>c.ageDays===1)?.sampleSize}).</div></div>
        <div><div className="muted">Not dead at 30 days</div><div className="big">{data.cohorts.find(c=>c.ageDays===30)?.notDeadPct}%</div>
        <div className="muted">Still hold ≥$1k reserve — mostly zombies, not traders (n={data.cohorts.find(c=>c.ageDays===30)?.sampleSize}).</div></div>
        <div><div className="muted">Median reserve at 30 days</div><div className="big">{fmt$(data.cohorts.find(c=>c.ageDays===30)?.medianReserveUsd||0)}</div>
        <div className="muted">p90 is {fmt$(data.cohorts.find(c=>c.ageDays===30)?.p90ReserveUsd||0)} — liquidity is extremely concentrated.</div></div>
      </div>
      <table><thead><tr><th>Cohort window</th><th>Sample</th><th>Thriving</th><th>Alive</th><th>Zombie</th><th>Dead</th><th>Median reserve</th><th>p90 reserve</th><th>Median vol 24h</th><th>Mix</th></tr></thead>
      <tbody>{data.cohorts.map(c=><tr key={c.ageDays}><td><b>{c.windowLabel}</b></td><td>{c.sampleSize}</td>
        <td>{c.thriving} ({c.thrivingPct}%)</td><td>{c.alive} ({c.alivePct}%)</td><td>{c.zombie} ({c.zombiePct}%)</td><td>{c.dead} ({c.deadPct}%)</td>
        <td>{fmt$(c.medianReserveUsd)}</td><td>{fmt$(c.p90ReserveUsd)}</td><td>{fmt$(c.medianVolumeUsd)}</td>
        <td style={{minWidth:140}}><div className="bar"><i className="alive" style={{width:(c.thrivingPct+c.alivePct)+"%"}}/><i className="zombie" style={{width:c.zombiePct+"%"}}/><i className="dead" style={{width:c.deadPct+"%"}}/></div></td></tr>)}</tbody></table>
      <p className="muted">{data.note} Generated {new Date(data.generatedAt).toLocaleString()}.</p></>
      :<p className="muted">Sampling cohorts…</p>}
    </section>

    <div className="grid">
      <section className="card"><h2>Survival by venue</h2>
        <p className="muted">Per DEX/launchpad across all sampled cohorts (venues with n≥5). Sample share mostly reflects launch volume, not quality.</p>
        {data?.venues.length?<table><thead><tr><th>Venue</th><th>Sample</th><th>Thriving</th><th>Not dead</th><th>Median reserve</th></tr></thead>
        <tbody>{data.venues.map(v=><tr key={v.dex}><td><b>{v.dex}</b></td><td>{v.sampleSize}</td><td>{v.thrivingPct}%</td><td>{v.notDeadPct}%</td><td>{fmt$(v.medianReserveUsd)}</td></tr>)}</tbody></table>
        :<p className="muted">No venue data yet.</p>}</section>

      <section className="card"><h2>Check a mint</h2>
        <p className="muted">Paste any Solana SPL mint — we fetch its pools from CoinGecko and grade the deepest one thriving / alive / zombie / dead.</p>
        <div className="row"><input value={mint} onChange={e=>setMint(e.target.value)} placeholder="Solana mint address…" aria-label="Solana mint address"/>
        <button onClick={checkMint} disabled={busy||!mint.trim()}>{busy?"Checking…":"Check"}</button></div>
        {mintRes?.error&&<p style={{color:"#b42318"}}>{mintRes.error}</p>}
        {mintRes&&!mintRes.error&&<div style={{marginTop:14}}>
          <span className={"badge "+(mintRes.verdict==="thriving"||mintRes.verdict==="alive"?"live":"sample")}>{String(mintRes.verdict).toUpperCase()}</span>
          <span className="muted"> · {mintRes.pools.length} pools · oldest/deepest pool age {mintRes.ageDays??"—"}d · {mintRes.mode}</span>
          <table><thead><tr><th>Pool</th><th>Venue</th><th>Reserve</th><th>Vol 24h</th></tr></thead>
          <tbody>{mintRes.pools.slice(0,5).map((p:Pool)=><tr key={p.address}><td>{p.name}<div className="mono"><a href={`https://solscan.io/account/${p.address}`} target="_blank" rel="noreferrer">{short(p.address)}</a></div></td>
            <td>{p.dex}</td><td>{fmt$(p.reserveUsd)}</td><td>{fmt$(p.volume24hUsd)}</td></tr>)}</tbody></table></div>}
      </section>
    </div>

    <section className="card"><h2>Survivors — deepest thriving pools from 30d+ cohorts</h2>
      {data?.survivors.length?<table><thead><tr><th>Pool</th><th>Venue</th><th>Created</th><th>Reserve</th><th>Vol 24h</th><th>GT score</th></tr></thead>
      <tbody>{data.survivors.map(p=><tr key={p.address}><td><b>{p.name}</b><div className="mono"><a href={`https://solscan.io/account/${p.address}`} target="_blank" rel="noreferrer">{short(p.address)}</a>
        {p.baseMint&&<> · mint <a href={`https://solscan.io/token/${p.baseMint}`} target="_blank" rel="noreferrer">{short(p.baseMint)}</a></>}</div></td>
        <td>{p.dex}</td><td>{p.createdAt?p.createdAt.slice(0,10):"—"}</td><td>{fmt$(p.reserveUsd)}</td><td>{fmt$(p.volume24hUsd)}</td><td>{p.gtScore??"—"}</td></tr>)}</tbody></table>
      :<p className="muted">No survivors in sample.</p>}</section>

    {ctx&&(ctx.newPools?.length>0||ctx.trending?.length>0)&&<div className="grid">
      {[["Newest Solana pools (live, keyless)",ctx.newPools],["Trending Solana pools (live, keyless)",ctx.trending]].map(([title,pools]:any)=>
      <section className="card" key={title}><h2>{title}</h2>
        <table><thead><tr><th>Pool</th><th>Venue</th><th>Reserve</th><th>Vol 24h</th></tr></thead>
        <tbody>{pools.map((p:Pool)=><tr key={p.address}><td>{p.name}</td><td>{p.dex}</td><td>{fmt$(p.reserveUsd)}</td><td>{fmt$(p.volume24hUsd)}</td></tr>)}</tbody></table>
        <p className="muted">Data by CoinGecko (GeckoTerminal).</p></section>)}
    </div>}

    <section className="card"><h2>Share kit</h2>
      <p className="muted">Auto-written from the computed stats above — no invented commentary.</p>
      <p style={{fontSize:16,lineHeight:1.6}}>{note||"…"}</p>
      <div className="row">
        <button onClick={shareCard} disabled={!data}>Download PNG share card</button>
        <button className="secondary" onClick={csv} disabled={!data}>Export cohort CSV</button>
        <button className="secondary" onClick={()=>navigator.clipboard?.writeText(note)} disabled={!data}>Copy weekly note</button>
      </div></section>

    <footer>
      <b>Methodology.</b> Cohorts are sampled, not a census: for each narrow age window (1–2d, 3–4d, 7–8d, 14–16d, 30–33d, 60–67d, 90–97d)
      we take the first 60 pools returned by CoinGecko's onchain megafilter for Solana, sorted newest-first, and classify each by reserve
      and 24h volume (thresholds above). We deliberately do <b>not</b> sort by reserve or volume — that would cherry-pick winners and
      inflate survival. Venue mix therefore reflects who launches most (launchpads dominate). Medians and p90 are shown because means
      would be distorted by a few huge stablecoin pools. Sample sizes are shown everywhere a percentage appears. Without a CoinGecko API key the cohort panels
      show clearly-labeled sample data and the mint check / new / trending panels use public GeckoTerminal endpoints.
      No price predictions, no buy/sell signals. <b>Data by CoinGecko.</b>
    </footer>
  </main>;
}
