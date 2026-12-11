
"use client";
import { useEffect, useMemo, useState } from "react";
import type { CohortPayload, Pool } from "@/lib/types";
const fmt$=(n:number)=>n>=1e6?"$"+(n/1e6).toFixed(2)+"M":n>=1e3?"$"+(n/1e3).toFixed(1)+"k":"$"+n.toFixed(0);
const short=(s:string)=>s.length>14?s.slice(0,6)+"…"+s.slice(-4):s;

function Curve({data}:{data:CohortPayload}){
  const W=720,H=260,P=44, xs=(d:number)=>P+((Math.log10(d+1)-Math.log10(2))/(Math.log10(91)-Math.log10(2)))*(W-2*P), ys=(p:number)=>H-P-(p/100)*(H-2*P);
  const pts=data.cohorts.map(c=>`${xs(c.ageDays)},${ys(c.alivePct)}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:"auto"}} role="img" aria-label="Survival curve">
    {[0,25,50,75,100].map(p=><g key={p}><line x1={P} x2={W-P} y1={ys(p)} y2={ys(p)} stroke="#e4e7f2"/><text x={8} y={ys(p)+4} fontSize="12" fill="#667085">{p}%</text></g>)}
    <line x1={P} x2={W-P} y1={ys(50)} y2={ys(50)} stroke="#f79009" strokeDasharray="5 5"/>
    <polyline points={pts} fill="none" stroke="#5b3df5" strokeWidth="3.5" strokeLinejoin="round"/>
    {data.cohorts.map(c=><g key={c.ageDays}><circle cx={xs(c.ageDays)} cy={ys(c.alivePct)} r="5.5" fill="#12b76a" stroke="#fff" strokeWidth="2"/>
      <text x={xs(c.ageDays)} y={ys(c.alivePct)-12} textAnchor="middle" fontSize="13" fontWeight="700">{c.alivePct}%</text>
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
    const c30=data.cohorts.find(c=>c.ageDays===30), best=[...data.venues].sort((a,b)=>b.alivePct-a.alivePct)[0];
    return `Solana launch half-life is ${data.halfLifeDays??"—"} days: half of sampled pools fall below the alive bar (≥$10k reserve + ≥$1k 24h volume) by then. At 30 days, ${c30?.alivePct}% are still alive (n=${c30?.sampleSize}). ${best?`Best-surviving venue in sample: ${best.dex} (${best.alivePct}% alive, n=${best.sampleSize}).`:""} Data by CoinGecko.`;
  },[data]);
  async function checkMint(){ setBusy(true); setMintRes(null);
    try{ const r=await fetch("/api/mint?mint="+encodeURIComponent(mint.trim())); setMintRes(await r.json()); }
    catch{ setMintRes({error:"Lookup failed."}); } setBusy(false); }
  function csv(){ if(!data) return;
    const rows=[["age_days","sample_size","alive","zombie","dead","alive_pct"],...data.cohorts.map(c=>[c.ageDays,c.sampleSize,c.alive,c.zombie,c.dead,c.alivePct])];
    const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="half-life-cohorts.csv"; a.click(); }
  function shareCard(){ if(!data) return;
    const cv=document.createElement("canvas"); cv.width=1200; cv.height=630; const g=cv.getContext("2d")!;
    const grad=g.createLinearGradient(0,0,1200,630); grad.addColorStop(0,"#12082e"); grad.addColorStop(.6,"#3b1d8f"); grad.addColorStop(1,"#0e7c66");
    g.fillStyle=grad; g.fillRect(0,0,1200,630); g.fillStyle="#8ef0d2"; g.font="700 26px sans-serif";
    g.fillText("HALF-LIFE — SOLANA LAUNCH SURVIVAL ATLAS",60,90);
    g.fillStyle="#fff"; g.font="800 120px sans-serif"; g.fillText(`${data.halfLifeDays??"—"} days`,60,240);
    g.font="400 34px sans-serif"; g.fillText("liquidity half-life of sampled Solana pools",60,300);
    g.font="400 28px sans-serif";
    data.cohorts.forEach((c,i)=>g.fillText(`${c.label}: ${c.alivePct}% alive (n=${c.sampleSize})`,60,380+i*36));
    g.font="400 24px sans-serif"; g.fillStyle="#e6e2ff";
    g.fillText(data.mode==="sample"?"SAMPLE DATA (keyless demo) · Data by CoinGecko":"Data by CoinGecko",60,590);
    const a=document.createElement("a"); a.href=cv.toDataURL("image/png"); a.download="half-life-share-card.png"; a.click(); }
  return <main className="wrap">
    <section className="hero">
      <div className="eyebrow">Solana · Onchain analytics · Data by CoinGecko</div>
      <h1>Half-Life: Solana Launch Survival Atlas</h1>
      <p>Of the Solana pools launched N days ago, how many still have real liquidity and trading activity — and which launch venues produce the survivors?</p>
      <p style={{marginTop:14}}>{data
        ? <span className={"badge "+(data.mode==="live"?"live":"sample")}>{data.mode==="live"?"● LIVE — CoinGecko megafilter":"● SAMPLE DATA — set COINGECKO_API_KEY for live megafilter"}</span>
        : <span className="badge sample">Loading cohorts…</span>}</p>
    </section>

    {ctx?.market?.length>0 && <div className="grid">{ctx.market.map((m:any)=>
      <div className="card" key={m.symbol}><h3>{m.name} ({m.symbol})</h3>
      <div className="big" style={{fontSize:26}}>${Number(m.price).toLocaleString(undefined,{maximumFractionDigits:4})}</div>
      <div className="muted">{m.change24h>=0?"▲":"▼"} {Math.abs(m.change24h||0).toFixed(2)}% 24h</div></div>)}</div>}

    <section className="card" style={{marginTop:20}}>
      <h2>Survival curve — % of sampled pools still alive, by pool age</h2>
      <p className="muted">Alive = reserve ≥ $10k <b>and</b> 24h volume ≥ $1k. Zombie = reserve ≥ $1k, below the alive bar. Dead = reserve &lt; $1k.
      Cohorts sampled with CoinGecko megafilter age windows (first pools returned per window, newest-first) — a sample, not a census.</p>
      {data?<><Curve data={data}/>
      <div className="grid">
        <div><div className="muted">Liquidity half-life</div><div className="big">{data.halfLifeDays??"—"} days</div>
        <div className="muted">Age where alive share crosses 50% (interpolated).</div></div>
        <div><div className="muted">Alive at 30 days</div><div className="big">{data.cohorts.find(c=>c.ageDays===30)?.alivePct}%</div>
        <div className="muted">n={data.cohorts.find(c=>c.ageDays===30)?.sampleSize} sampled pools.</div></div>
        <div><div className="muted">Alive at 90 days</div><div className="big">{data.cohorts.find(c=>c.ageDays===90)?.alivePct}%</div>
        <div className="muted">n={data.cohorts.find(c=>c.ageDays===90)?.sampleSize} sampled pools.</div></div>
      </div>
      <table><thead><tr><th>Cohort age</th><th>Sample</th><th>Alive</th><th>Zombie</th><th>Dead</th><th>Mix</th></tr></thead>
      <tbody>{data.cohorts.map(c=><tr key={c.ageDays}><td><b>{c.label}</b></td><td>{c.sampleSize}</td>
        <td>{c.alive} ({c.alivePct}%)</td><td>{c.zombie} ({c.zombiePct}%)</td><td>{c.dead} ({c.deadPct}%)</td>
        <td style={{minWidth:140}}><div className="bar"><i className="alive" style={{width:c.alivePct+"%"}}/><i className="zombie" style={{width:c.zombiePct+"%"}}/><i className="dead" style={{width:c.deadPct+"%"}}/></div></td></tr>)}</tbody></table>
      <p className="muted">{data.note} Generated {new Date(data.generatedAt).toLocaleString()}.</p></>
      :<p className="muted">Sampling cohorts…</p>}
    </section>

    <div className="grid">
      <section className="card"><h2>Survival by venue</h2>
        <p className="muted">Alive share per DEX/launchpad across all sampled cohorts (venues with n≥5).</p>
        {data?.venues.length?<table><thead><tr><th>Venue</th><th>Sample</th><th>Alive</th></tr></thead>
        <tbody>{data.venues.map(v=><tr key={v.dex}><td><b>{v.dex}</b></td><td>{v.sampleSize}</td><td>{v.alivePct}%</td></tr>)}</tbody></table>
        :<p className="muted">No venue data yet.</p>}</section>

      <section className="card"><h2>Check a mint</h2>
        <p className="muted">Paste any Solana SPL mint — we fetch its pools from CoinGecko and grade the deepest one alive / zombie / dead.</p>
        <div className="row"><input value={mint} onChange={e=>setMint(e.target.value)} placeholder="Solana mint address…" aria-label="Solana mint address"/>
        <button onClick={checkMint} disabled={busy||!mint.trim()}>{busy?"Checking…":"Check"}</button></div>
        {mintRes?.error&&<p style={{color:"#b42318"}}>{mintRes.error}</p>}
        {mintRes&&!mintRes.error&&<div style={{marginTop:14}}>
          <span className={"badge "+(mintRes.verdict==="alive"?"live":"sample")}>{String(mintRes.verdict).toUpperCase()}</span>
          <span className="muted"> · {mintRes.pools.length} pools · oldest/deepest pool age {mintRes.ageDays??"—"}d · {mintRes.mode}</span>
          <table><thead><tr><th>Pool</th><th>Venue</th><th>Reserve</th><th>Vol 24h</th></tr></thead>
          <tbody>{mintRes.pools.slice(0,5).map((p:Pool)=><tr key={p.address}><td>{p.name}<div className="mono"><a href={`https://solscan.io/account/${p.address}`} target="_blank" rel="noreferrer">{short(p.address)}</a></div></td>
            <td>{p.dex}</td><td>{fmt$(p.reserveUsd)}</td><td>{fmt$(p.volume24hUsd)}</td></tr>)}</tbody></table></div>}
      </section>
    </div>

    <section className="card"><h2>Survivors — deepest still-alive pools from 30d+ cohorts</h2>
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
      <b>Methodology.</b> Cohorts are sampled, not a census: for each age window (1/3/7/14/30/60/90 days) we take the first pools
      returned by CoinGecko's onchain megafilter for Solana, sorted newest-first, and classify each by reserve and 24h volume
      (thresholds above). Sample sizes are shown everywhere a percentage appears. Without a CoinGecko API key the cohort panels
      show clearly-labeled sample data and the mint check / new / trending panels use public GeckoTerminal endpoints.
      No price predictions, no buy/sell signals. <b>Data by CoinGecko.</b>
    </footer>
  </main>;
}
