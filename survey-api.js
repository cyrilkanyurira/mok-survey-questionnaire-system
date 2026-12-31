import crypto from 'node:crypto';import {neon} from '@neondatabase/serverless';import {seed,removeSampleData} from './data.js';import {createNeonStore,createLocalStore} from './survey-store.js';
const roles=['PR officer','Field employee','IT department'],cloud=Boolean(process.env.VERCEL),databaseUrl=process.env.DATABASE_URL;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),random=()=>crypto.randomBytes(32).toString('hex');
function initial(){return {...seed(),accounts:[{name:'PR officer',email:'pr@kariba.local',role:roles[0],active:true,status:'Approved'},{name:'IT department',email:'it@kariba.local',role:roles[2],active:true,status:'Approved'}]}}
const store=databaseUrl?createNeonStore(neon(databaseUrl),initial,process.env.SURVEY_DATA_KEY||'kariba-survey-v1'):createLocalStore(initial,process.env.SURVEY_DATA_FILE||'.survey-data.json');
const {kvGet,kvSet,kvDel}=store;
function reply(res,code,obj){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
async function read(){return removeSampleData(JSON.parse(await store.readRaw()))}
async function mutate(fn){for(let i=0;i<8;i++){const raw=await store.readRaw(),d=removeSampleData(JSON.parse(raw)),result=fn(d);if(await store.compareSwap(raw,JSON.stringify(d)))return {state:d,result}}throw Error('Concurrent update')}
function safeAccount(a){if(!a)return null;const {requestHash,...rest}=a;return rest}
function safeState(d){return {...d,accounts:d.accounts.map(safeAccount)}}
async function body(req){if(req.body!=null){if(typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body;return JSON.parse(String(req.body)||'{}')}let s='';for await(const c of req){s+=c;if(s.length>2000000)throw Error('Request too large')}return s?JSON.parse(s):{}}
class HttpError extends Error{constructor(code,message){super(message);this.code=code}}
function fail(code,msg){throw new HttpError(code,msg)}
export async function surveyHandler(req,res,next){
 const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/api/survey/')){if(next)return next();return reply(res,404,{error:'Not found.'})}
 const endpoint=url.pathname.slice(12);
 if(cloud&&(!databaseUrl||!process.env.SURVEY_PASSWORD))return reply(res,503,{error:'The survey service is not configured. Ask IT to configure storage and sign-in.'});
 const password=process.env.SURVEY_PASSWORD||'Kariba2026!';
 try{
 if(endpoint==='login'&&req.method==='POST'){const b=await body(req),d=await read(),a=d.accounts.find(x=>x.email===String(b.email||'').trim().toLowerCase()&&x.active);if(!a||b.password!==password)fail(401,'Unable to sign in. Check your email and password.');const token=random();await kvSet('session:'+hash(token),a.email,86400);return reply(res,200,{token,account:safeAccount(a),state:safeState(d)})}
 if(endpoint==='request'&&req.method==='POST'){const b=await body(req),name=String(b.name||'').trim(),email=String(b.email||'').trim().toLowerCase();if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||!roles.slice(0,2).includes(b.role))fail(400,'Check the request details.');const token=random();await mutate(d=>{if(d.accounts.some(a=>a.email===email||a.name.toLowerCase()===name.toLowerCase()))fail(409,'An account or request already exists.');d.accounts.push({name,email,role:b.role,requestedRole:b.role,active:false,status:'Pending',requestHash:hash(token)})});return reply(res,200,{requestToken:token})}
 if(endpoint==='approval'&&req.method==='POST'){const b=await body(req);if(typeof b.requestToken!=='string'||b.requestToken.length!==64)fail(401,'Invalid request token.');const h=hash(b.requestToken);const {state,result}=await mutate(d=>{const a=d.accounts.find(x=>x.requestHash===h);if(!a)fail(401,'Request expired. Please sign in.');if(!a.active||a.status!=='Approved')return {status:a.status};delete a.requestHash;return {status:'Approved',account:safeAccount(a)}});if(!result.account)return reply(res,200,result);const token=random();await kvSet('session:'+hash(token),result.account.email,86400);return reply(res,200,{...result,token,state:safeState(state)})}
 const token=(req.headers.authorization||'').replace(/^Bearer /,''),email=token?await kvGet('session:'+hash(token)):null,d=await read(),account=d.accounts.find(a=>a.email===email&&a.active);
 if(!account)fail(401,'Sign in required.');
 if(endpoint==='logout'&&req.method==='POST'){await kvDel('session:'+hash(token));await kvDel('position:'+email);return reply(res,200,{ok:true})}
 if(endpoint==='state'&&req.method==='GET')return reply(res,200,{state:safeState(d),account:safeAccount(account)});
 if(endpoint==='state'&&req.method==='PUT'){const b=await body(req);await mutate(db=>{
 if(account.role===roles[0]){if(!Array.isArray(b.tasks))fail(400,'Invalid tasks.');const wards=b.tasks.filter(t=>/^ward [1-9]$/i.test(t.area)).map(t=>String(t.quarter??'legacy')+':'+t.area.toLowerCase());if(new Set(wards).size!==wards.length)fail(409,'A ward is already assigned.');if(b.activeQuarter!=null&&(!Number.isInteger(b.activeQuarter)||b.activeQuarter<8000||b.activeQuarter>8403))fail(400,'Invalid quarter.');db.tasks=b.tasks;if(b.activeQuarter!=null)db.activeQuarter=b.activeQuarter}
 else if(account.role===roles[2]){if(!Array.isArray(b.accounts)||!Array.isArray(b.responses))fail(400,'Invalid update.');db.accounts=db.accounts.map(a=>{const n=b.accounts.find(x=>x.email===a.email);return n&&roles.includes(n.role)?{...a,role:n.role,active:!!n.active,status:n.active?'Approved':n.status==='Pending'?'Pending':'Revoked'}:a});db.responses=db.responses.map(r=>b.responses.some(x=>x.id===r.id&&x.status==='Verified')?{...r,status:'Verified'}:r)}
 else if(account.role===roles[1]){if(!Array.isArray(b.responses))fail(400,'Invalid responses.');const known=new Set(db.responses.map(r=>r.id)),allowed=new Set(db.tasks.filter(t=>t.name===account.name).map(t=>t.id));db.responses=[...b.responses.filter(r=>!known.has(r.id)&&allowed.has(r.task)).map(r=>({...r,location:null,status:'Pending'})),...db.responses]}
 else fail(403,'Access denied.');
 });return reply(res,200,{ok:true})}
 if(endpoint==='location'&&req.method==='POST'){const p=await body(req);if(account.role!==roles[1]||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||!Number.isFinite(p.accuracy)||p.accuracy<0)fail(400,'Invalid location.');await kvSet('position:'+email,JSON.stringify({name:account.name,lat:p.lat,lon:p.lon,accuracy:p.accuracy,time:Date.now()}),90);return reply(res,200,{ok:true})}
 if(endpoint==='location'&&req.method==='DELETE'){await kvDel('position:'+email);return reply(res,200,{ok:true})}
 if(endpoint==='locations'&&req.method==='GET'&&account.role!==roles[1]){const ps=await Promise.all(d.accounts.filter(a=>a.active&&a.role===roles[1]).map(a=>kvGet('position:'+a.email)));return reply(res,200,{positions:ps.filter(Boolean).map(p=>JSON.parse(p)).filter(p=>Date.now()-p.time<90000)})}
 return reply(res,404,{error:'Not found.'});
 }catch(e){return reply(res,e instanceof HttpError?e.code:503,{error:e instanceof HttpError?e.message:'The survey service is unavailable. Please try again or contact IT.'})}
}
export default function surveyApi(){return {name:'survey-api',configureServer(server){server.middlewares.use(surveyHandler)},configurePreviewServer(server){server.middlewares.use(surveyHandler)}}}
