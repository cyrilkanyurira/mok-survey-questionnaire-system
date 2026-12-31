export function validLocation(p){return !!p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180&&Number.isFinite(p.accuracy)&&p.accuracy>=0}
export function metres(a,b){const rad=n=>n*Math.PI/180,dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon),h=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)))}
export function parseGeoapify(reverse,places,p){const a=reverse?.results?.[0]||{};const nearby=(places?.features||[]).map(f=>({name:f.properties?.name,coords:f.geometry?.coordinates})).filter(x=>x.name&&Array.isArray(x.coords)&&Number.isFinite(x.coords[0])&&Number.isFinite(x.coords[1])).map(x=>({...x,distance:metres(p,{lat:x.coords[1],lon:x.coords[0]})})).filter(x=>x.distance<=150).sort((a,b)=>a.distance-b.distance)[0];
return {street:a.street||null,address:a.formatted||null,landmark:nearby?.name||null,landmarkDistance:nearby?Math.round(nearby.distance):null,lookupStatus:a.street||a.formatted||nearby?'found':'unavailable',attribution:'Geoapify | OpenStreetMap contributors, OpenAddresses, GeoNames'} }
export function configuredLookup(){const key=process.env.GEOAPIFY_API_KEY;if(!key)return null;return async(lat,lon)=>{
 const reverse=new URL('https://api.geoapify.com/v1/geocode/reverse');reverse.search=new URLSearchParams({lat:String(lat),lon:String(lon),format:'json',apiKey:key}).toString();
 const places=new URL('https://api.geoapify.com/v2/places');places.search=new URLSearchParams({categories:'tourism,education,healthcare,commercial,public_transport',filter:'circle:'+lon+','+lat+',150',bias:'proximity:'+lon+','+lat,limit:'5',apiKey:key}).toString();
 async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('Lookup unavailable');return r.json()}
 const [a,b]=await Promise.allSettled([get(reverse),get(places)]);return parseGeoapify(a.status==='fulfilled'?a.value:null,b.status==='fulfilled'?b.value:null,{lat,lon})
}}
export async function submissionLocation(p,task,lookup){if(!validLocation(p))throw Error('Invalid GPS location.');
 let result={street:null,address:null,landmark:null,landmarkDistance:null,lookupStatus:lookup?'consent required':'not configured',attribution:null};
 if(p.lookupConsent&&lookup){try{result=await lookup(p.lat,p.lon)||result}catch{result.lookupStatus='unavailable'}}
 return {lat:p.lat,lon:p.lon,accuracy:p.accuracy,time:Date.now(),lookupConsent:p.lookupConsent===true,...result,name:result.address||result.street||'Address unavailable',nameSource:result.lookupStatus==='found'?'Geoapify':null}}
