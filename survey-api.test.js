import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';
test('local API supports approval and location without cloud credentials',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'survey-test-')),original=process.cwd(),url=pathToFileURL(path.join(original,'survey-api.js'));delete process.env.VERCEL;delete process.env.DATABASE_URL;process.env.SURVEY_DATA_FILE=path.join(dir,'data.json');process.env.SURVEY_PASSWORD='test-password';
 const {surveyHandler}=await import(url.href);const server=http.createServer((q,r)=>surveyHandler(q,r));await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/api/survey/';
 async function call(p,method,body,token){const r=await fetch(base+p,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return [r.status,await r.json()]}
 try{const [code,it]=await call('login','POST',{email:'it@kariba.local',password:'test-password'});assert.equal(code,200);assert.equal((await call('login','POST',{email:'it@kariba.local',password:'wrong'}))[0],401);
 const [,request]=await call('request','POST',{name:'Test Enumerator',email:'test@example.com',role:'Field employee'});const [,pending]=await call('approval','POST',request);assert.equal(pending.status,'Pending');
 const [,state]=await call('state','GET',null,it.token);const a=state.state.accounts.find(x=>x.email==='test@example.com');assert.equal(a.requestHash,undefined);a.active=true;a.status='Approved';assert.equal((await call('state','PUT',state.state,it.token))[0],200);
 const [,approved]=await call('approval','POST',request);assert.ok(approved.token);assert.equal((await call('approval','POST',request))[0],401);
 assert.equal((await call('location','POST',{lat:-16.52,lon:28.8,accuracy:20},approved.token))[0],200);const [,loc]=await call('locations','GET',null,it.token);assert.equal(loc.positions[0].name,'Test Enumerator');
 }finally{await new Promise(r=>server.close(r));for(const name of ['data.json','data.json.tmp']){const f=path.join(dir,name);if(fs.existsSync(f))fs.unlinkSync(f)}fs.rmdirSync(dir)}
});
