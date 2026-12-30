// Try the whole site locally with a stand-in Sheet: node test/dev-server.js, then open http://localhost:4173. GET /_sheet shows what was saved.
import http from 'node:http';import {readFile} from 'node:fs/promises';
import {tabs,slack} from './fake-sheet.js';
import {POST as save} from '../api/save.js';import {POST as feedback} from '../api/feedback.js';import {GET as averages} from '../api/averages.js';
const headers=Object.fromEntries(JSON.parse(await readFile(new URL('../vercel.json',import.meta.url))).headers[0].headers.map(h=>[h.key,h.value]));
const types={html:'text/html; charset=utf-8',css:'text/css',png:'image/png',woff2:'font/woff2'};
http.createServer(async(q,s)=>{const chunks=[];for await(const c of q)chunks.push(c);
 const path=new URL(q.url,'http://x').pathname,api={'/api/save':save,'/api/feedback':feedback,'/api/averages':averages}[path];
 if(path==='/_sheet')return s.end(JSON.stringify({answers:tabs.Answers.d,feedback:tabs.Feedback.d,slack}));
 if(api){const r=await api(new Request('http://'+q.headers.host+path,{method:q.method,headers:{...q.headers,'x-real-ip':'1.2.3.4'},...(chunks.length?{body:Buffer.concat(chunks)}:{})}));s.writeHead(r.status,Object.fromEntries(r.headers));return s.end(await r.text())}
 try{const f=path==='/'?'/index.html':path,b=await readFile(new URL('../public'+f,import.meta.url));s.writeHead(200,{...headers,'content-type':types[f.split('.').pop()]||'application/octet-stream'});s.end(b)}catch{s.writeHead(404).end()}
}).listen(4173,()=>console.log('http://localhost:4173'));
