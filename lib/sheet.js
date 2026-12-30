// Talks to the script inside the Google Sheet. SHEET_URL and SHEET_KEY are set in Vercel, never in the code.
export async function sheet(action,data={}){
 const r=await fetch(process.env.SHEET_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:process.env.SHEET_KEY,action,...data}),signal:AbortSignal.timeout(25000)});
 const j=await r.json().catch(()=>null);
 if(!r.ok||!j?.ok)throw new Error('Sheet: '+(j?.error||r.status));
 return j}
export const reply=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store',...headers}});
// Only accept posts sent from the test's own page, and nothing huge
export async function body(request){
 const from=request.headers.get('origin');
 if(!from||new URL(from).host!==request.headers.get('host'))return null;
 const t=await request.text();if(t.length>20000)return null;
 try{return JSON.parse(t)}catch{return null}}
