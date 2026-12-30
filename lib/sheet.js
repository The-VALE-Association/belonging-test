// Talks to the script inside the Google Sheet. SHEET_URL and SHEET_KEY are set in Vercel, never in the code.
const setting=n=>(process.env[n]||'').trim().replace(/^["']|["']$/g,'');
const fail=(why,detail='')=>Object.assign(new Error('Sheet: '+why+(detail&&' ('+detail+')')),{why});
export async function sheet(action,data={}){
 const url=setting('SHEET_URL'),key=setting('SHEET_KEY');
 if(!url)throw fail('no-url');
 if(!key)throw fail('no-key');
 if(!process.env.SHEET_TEST&&!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url))throw fail('bad-url');
 let r,t;
 try{r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,action,...data}),signal:AbortSignal.timeout(25000)});t=await r.text()}
 catch(e){throw fail(e.name==='TimeoutError'?'slow':'unreachable',e.name)}
 let j;try{j=JSON.parse(t)}catch{
  if(r.url.includes('accounts.google.com')||r.status===401||r.status===403)throw fail('access',r.status);
  if(r.status===404)throw fail('not-found');
  if(/doPost/.test(t))throw fail('no-script');
  throw fail('odd-answer',r.status)}
 if(!j.ok)throw fail(j.error==='key'?'wrong-key':'script-error',String(j.error).slice(0,200));
 return j}
export const reply=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store',...headers}});
// Only accept posts sent from the test's own page, and nothing huge
export async function body(request){
 const from=request.headers.get('origin');
 if(!from||new URL(from).host!==request.headers.get('host'))return null;
 const t=await request.text();if(t.length>20000)return null;
 try{return JSON.parse(t)}catch{return null}}
