export const people=[];
export const forms={Customer:['Service received','Satisfaction'],Employee:['Department','Work experience']};
export function seed(){return {tasks:[],responses:[]}}
export function tally(responses){return {total:responses.length,customer:responses.filter(r=>r.type==='Customer').length,employee:responses.filter(r=>r.type==='Employee').length,verified:responses.filter(r=>r.status==='Verified').length,pending:responses.filter(r=>r.status==='Pending').length}}
export function removeSampleData(d){
 const names=['Tendai Moyo','Rudo Ncube','Blessing Dube'],areas=['Kariba Heights','Nyamhunga','Mahombekombe'];
 const sampleTasks=new Set(names.map((name,i)=>d.tasks.find(t=>t.id==='t'+i&&t.name===name&&t.area===areas[i])?.id).filter(Boolean));
 const responses=d.responses.filter(r=>!(sampleTasks.has(r.task)&&/^r([0-9]|1[0-7])$/.test(r.id)&&r.answer==='Service feedback'));
 const tasks=d.tasks.flatMap(t=>!sampleTasks.has(t.id)?[t]:responses.some(r=>r.task===t.id)?[{...t,name:'Unassigned'}]:[]);
 const sampleEmails=new Set(names.map(n=>n.toLowerCase().replace(/ /g,'.')+'@kariba.local'));
 const accounts=(d.accounts||[]).filter(a=>!(sampleEmails.has(a.email)&&names.includes(a.name)));
 return {...d,tasks,responses,accounts};
}
export function load(){let d;try{d=JSON.parse(localStorage.getItem('kariba-survey-v1'))||seed()}catch{d=seed()}d=removeSampleData(d);const accounts=d.accounts.map(a=>({...a,email:a.email||a.name.toLowerCase().replace(/[^a-z0-9]+/g,'.')+'@kariba.local',role:a.role||'Field employee'}));for(const [name,email,role] of [['PR officer','pr@kariba.local','PR officer'],['IT department','it@kariba.local','IT department']]){if(!accounts.some(a=>a.email===email))accounts.push({name,email,role,active:true,status:'Approved'})}return {...d,accounts}}
export function save(data){localStorage.setItem('kariba-survey-v1',JSON.stringify(data))}
