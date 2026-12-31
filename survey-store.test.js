import test from 'node:test';import assert from 'node:assert/strict';import {createNeonStore} from './survey-store.js';
test('Neon store uses parameterized survey-only tables and compare-and-swap',async()=>{
 const docs=new Map(),runtime=new Map(),queries=[];
 async function sql(parts,...v){const q=parts.join('?');queries.push(q);if(q.startsWith('CREATE TABLE')||q.startsWith('DELETE FROM kariba_survey_runtime WHERE expires_at'))return [];
 if(q.startsWith('SELECT document'))return docs.has(v[0])?[{value:docs.get(v[0])}]:[];
 if(q.startsWith('INSERT INTO kariba_survey_state')){if(!docs.has(v[0]))docs.set(v[0],v[1]);return []}
 if(q.startsWith('UPDATE kariba_survey_state')){if(docs.get(v[1])!==v[2])return [];docs.set(v[1],v[0]);return [{id:v[1]}]}
 if(q.startsWith('SELECT value'))return runtime.has(v[0])?[{value:runtime.get(v[0])}]:[];
 if(q.startsWith('INSERT INTO kariba_survey_runtime')){runtime.set(v[0],v[1]);return []}
 if(q.startsWith('DELETE FROM kariba_survey_runtime WHERE key')){runtime.delete(v[0]);return []}throw Error(q)}
 const store=createNeonStore(sql,()=>({tasks:[],responses:[],accounts:[]}),'test-survey');const raw=await store.readRaw();assert.equal(await store.compareSwap(raw,'{"tasks":[1]}'),true);assert.equal(await store.compareSwap(raw,'{}'),false);await store.kvSet('session:abc','user',60);assert.equal(await store.kvGet('session:abc'),'user');await store.kvDel('session:abc');assert.equal(await store.kvGet('session:abc'),null);assert.ok(queries.every(q=>q.includes('kariba_survey_')));
});