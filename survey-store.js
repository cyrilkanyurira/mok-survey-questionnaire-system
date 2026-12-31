import fs from 'node:fs';import path from 'node:path';
export function createNeonStore(sql,initial,key='kariba-survey-v1'){
 let ready;
 async function schema(){if(!ready)ready=(async()=>{
 await sql`CREATE TABLE IF NOT EXISTS kariba_survey_state (id text PRIMARY KEY, document jsonb NOT NULL)`;
 await sql`CREATE TABLE IF NOT EXISTS kariba_survey_runtime (key text PRIMARY KEY, value text NOT NULL, expires_at timestamptz NOT NULL)`;
 await sql`DELETE FROM kariba_survey_runtime WHERE expires_at <= now()`;
 })().catch(e=>{ready=null;throw e});return ready}
 async function readRaw(){await schema();const rows=await sql`SELECT document::text AS value FROM kariba_survey_state WHERE id = ${key}`;if(rows.length)return rows[0].value;
 const seed=JSON.stringify(initial());await sql`INSERT INTO kariba_survey_state (id, document) VALUES (${key}, ${seed}::jsonb) ON CONFLICT (id) DO NOTHING`;
 const saved=await sql`SELECT document::text AS value FROM kariba_survey_state WHERE id = ${key}`;return saved[0].value}
 async function compareSwap(raw,next){await schema();const rows=await sql`UPDATE kariba_survey_state SET document = ${next}::jsonb WHERE id = ${key} AND document = ${raw}::jsonb RETURNING id`;return rows.length===1}
 async function kvGet(k){await schema();const rows=await sql`SELECT value FROM kariba_survey_runtime WHERE key = ${key+':'+k} AND expires_at > now()`;return rows[0]?.value??null}
 async function kvSet(k,v,ttl){await schema();await sql`INSERT INTO kariba_survey_runtime (key, value, expires_at) VALUES (${key+':'+k}, ${v}, now() + ${ttl}::int * interval '1 second') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`}
 async function kvDel(k){await schema();await sql`DELETE FROM kariba_survey_runtime WHERE key = ${key+':'+k}`}
 return {readRaw,compareSwap,kvGet,kvSet,kvDel}
}
export function createLocalStore(initial,filePath){const file=path.resolve(filePath),runtime=new Map();
 async function readRaw(){return fs.existsSync(file)?fs.readFileSync(file,'utf8'):JSON.stringify(initial())}
 async function compareSwap(raw,next){const current=fs.existsSync(file)?fs.readFileSync(file,'utf8'):JSON.stringify(initial());if(current!==raw)return false;fs.writeFileSync(file+'.tmp',next);fs.renameSync(file+'.tmp',file);return true}
 async function kvGet(k){const v=runtime.get(k);if(!v||v.expires<Date.now()){runtime.delete(k);return null}return v.value}
 async function kvSet(k,value,ttl){runtime.set(k,{value,expires:Date.now()+ttl*1000})}
 async function kvDel(k){runtime.delete(k)}
 return {readRaw,compareSwap,kvGet,kvSet,kvDel}
}
