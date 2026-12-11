export type Pool = { address:string; name:string; dex:string; createdAt:string|null; reserveUsd:number; volume24hUsd:number; gtScore:number|null; baseMint:string|null };
export type Cohort = { ageDays:number; label:string; windowLabel:string; sampleSize:number;
  thriving:number; alive:number; zombie:number; dead:number;
  thrivingPct:number; alivePct:number; zombiePct:number; deadPct:number; notDeadPct:number;
  medianReserveUsd:number; p90ReserveUsd:number; medianVolumeUsd:number };
export type Venue = { dex:string; sampleSize:number; thrivingPct:number; notDeadPct:number; medianReserveUsd:number };
export type CohortPayload = { mode:"live"|"sample"; generatedAt:string; cohorts:Cohort[]; venues:Venue[]; survivors:Pool[]; note:string; diag?:{keyPresent:boolean;keySource:string|null;upstreamStatus:number|null} };
