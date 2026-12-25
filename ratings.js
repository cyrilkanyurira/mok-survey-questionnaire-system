export function quarterIndex(value){const d=new Date(value);return Number.isNaN(d.getTime())?null:d.getFullYear()*4+Math.floor(d.getMonth()/3)}
export function quarterLabel(index){return 'Q'+(index%4+1)+' '+Math.floor(index/4)}
export function quarterRows(responses,index,type){return responses.filter(r=>r.type===type&&(r.quarter??quarterIndex(r.date))===index)}
export function ratingSummary(responses,questions,options,type){return questions.map(q=>{const counts=Array(5).fill(0);for(const r of responses){const n=type==='Employee'?Number(r.rating):options.indexOf(r.answers?.[q])+1;if(Number.isInteger(n)&&n>=1&&n<=5)counts[n-1]++}const total=counts.reduce((a,b)=>a+b,0);return {question:q,counts,total,average:total?counts.reduce((a,b,i)=>a+b*(i+1),0)/total:null}})}
