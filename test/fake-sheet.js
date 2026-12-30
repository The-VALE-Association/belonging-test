import vm from 'node:vm';import {readFileSync} from 'node:fs';import http from 'node:http';
// Stand-in for Google Sheets
class Sheet{constructor(){this.d=[];this.rows=5;this.cols=26}
 getMaxColumns(){return this.cols}insertColumnsAfter(a,n){this.cols+=n}getMaxRows(){return this.rows}insertRowsAfter(a,n){this.rows+=n}setFrozenRows(){}
 getLastRow(){let n=this.d.length;while(n&&!(this.d[n-1]||[]).some(x=>x!==''&&x!=null))n--;return n}getLastColumn(){return Math.max(...this.d.map(r=>r.length))}
 getDataRange(){return this.getRange(1,1,this.getLastRow(),this.getLastColumn())}
 getRange(r,c,nr=1,nc=1){const s=this;if(nr<1||nc<1||r+nr-1>s.rows||c+nc-1>s.cols)throw Error('out of bounds '+[r,c,nr,nc]);return{
  getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>s.d[r-1+i]?.[c-1+j]??'')),
  setValues(v){if(v.length!==nr||v.some(x=>x.length!==nc))throw Error('shape');v.forEach((x,i)=>x.forEach((y,j)=>{(s.d[r-1+i]??=[])[c-1+j]=typeof y==='string'&&y.startsWith("'")?y.slice(1):y}))},
  setValue(v){this.setValues([[v]])}}}}
const tabs={},props={};
const book={getSheetByName:n=>tabs[n]||null,insertSheet:n=>{const s=new Sheet();s.rows=n==='Guide'?1000:5;return tabs[n]=s}};
const triggers=[];const chain=n=>new Proxy({},{get:(_,k)=>k==='create'?()=>triggers.push({getHandlerFunction:()=>n}):()=>chain(n)});
const ctx=vm.createContext({ScriptApp:{WeekDay:{MONDAY:1},getProjectTriggers:()=>triggers,newTrigger:chain},SpreadsheetApp:{getActiveSpreadsheet:()=>book,flush(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},Utilities:{getUuid:()=>crypto.randomUUID()},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})}});
vm.runInContext(readFileSync(new URL('../google-sheet-script.gs',import.meta.url),'utf8'),ctx);
ctx.setUp();ctx.setUp();
const slack=[];
const srv=http.createServer((q,s)=>{let b='';q.on('data',x=>b+=x).on('end',()=>{if(q.url==='/slack'){slack.push(JSON.parse(b).text);return s.end('ok')}
 if(q.url==='/out')return s.end(srv.last);
 srv.last=ctx.doPost({postData:{contents:b}});s.writeHead(302,{location:'/out'}).end()})}); // Google answers with a redirect
await new Promise(r=>srv.listen(0,r));const base='http://127.0.0.1:'+srv.address().port;
process.env.SHEET_TEST='1';process.env.SHEET_URL=base+'/x';process.env.SHEET_KEY=props.KEY;process.env.SLACK_WEBHOOK_URL=base+'/slack';
export {ctx,triggers,tabs,props,slack,srv};
