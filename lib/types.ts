
export type Pool = { address:string; name:string; dex:string; createdAt:string|null; reserveUsd:number; volume24hUsd:number; gtScore:number|null; baseMint:string|null };
export type Cohort = { ageDays:number; label:string; sampleSize:number; alive:number; zombie:number; dead:number; alivePct:number; zombiePct:number; deadPct:number };
export type Venue = { dex:string; sampleSize:number; alivePct:number };
export type CohortPayload = { mode:"live"|"sample"; generatedAt:string; cohorts:Cohort[]; venues:Venue[]; survivors:Pool[]; halfLifeDays:number|null; note:string; diag?:{keyPresent:boolean;keySource:string|null;upstreamStatus:number|null} };
