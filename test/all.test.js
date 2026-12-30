import test from 'node:test';import assert from 'node:assert/strict';
import {IDS,ABOUT} from '../lib/fields.js';import {batchLabel,checkTest} from '../lib/check.js';
import {POST as save} from '../api/save.js';import {POST as feedback} from '../api/feedback.js';import {GET as averages} from '../api/averages.js';
import {tabs,props,slack,srv} from './fake-sheet.js';
test.after(()=>srv.close());
const req=(b,ip='1.2.3.4',origin='https://t.eu')=>new Request('https://t.eu/api/save',{method:'POST',headers:{origin,host:'t.eu','x-real-ip':ip},body:JSON.stringify(b)});
const T=(o={},pick=i=>({there:['love','like','none','off'][i%4],gone:['hurts','cope','nocare'][i%3]}))=>{const order=(o.len===15?IDS.slice(0,15):IDS),answers={},times={};order.forEach((id,i)=>{answers[id]=pick(i);times[id+'/there']=4000;times[id+'/gone']=2000});
 return{test:crypto.randomUUID(),person:crypto.randomUUID(),len:order.length,first:'there',about:Object.fromEntries(Object.entries(ABOUT).map(([k,l])=>[k,l[0]])),order,answers,times,top:order.slice(0,3),ms:3e5,...o}};
const rows=()=>{const [h,...r]=tabs.Answers.getDataRange().getValues();return r.map(x=>Object.fromEntries(h.map((k,i)=>[k,x[i]])))};
test('saves, updates short to full in the same row, keeps "use"',async()=>{
 const s=T({len:15});assert.equal((await save(req(s))).status,200);let r=rows();assert.equal(r.length,1);assert.equal(r[0].i1_there,'love');assert.equal(r[0].i26_there,'');assert.equal(r[0].belong,0);
 tabs.Answers.d[1][1]='yes';await save(req({...T(),test:s.test,person:s.person},'9.9.9.9'));const r2=rows();assert.equal(r2.length,1);assert.equal(r2[0].cards_shown,31);assert.equal(r2[0].use,'yes');assert.equal(r2[0].batch,r[0].batch);assert.equal(r2[0].i26_there,'none')});
test('refuses and drops',async()=>{const n=rows().length;
 for(const b of [T({ms:9000}),T({top:[]}),T({about:{}}),T({order:IDS.slice(0,30)}),T({test:'x'}),T({},()=>({there:'zzz',gone:'cope'})),null])assert.equal((await save(req(b))).status,400);
 const bot=await save(req(T({website:'spam'})));assert.equal(bot.status,200);assert.equal((await save(req(T(),'1.1.1.1','https://evil.eu'))).status,400);assert.equal(rows().length,n)});
test('labels a batch, marks careless, neutralises formulas',async()=>{
 for(let i=0;i<3;i++)await save(req(T(),'5.5.5.5'));const l=rows().filter(r=>r.batch===rows().at(-1).batch);assert.deepEqual(l.map(r=>r.batch_size),[3,3,3]);
 assert.match(checkTest(T({},()=>({there:'love',gone:'hurts'}))).row.checks,/same answers/);
 const f=T();f.about.kind='Other';f.about.other='=IMPORTXML("x")';assert.ok(checkTest(f).row.kind_other.startsWith("'="));
 assert.equal(batchLabel('2001:db8:1:2:aaaa::1','k','d'),batchLabel('2001:0db8:1:2::9','k','d'));assert.notEqual(batchLabel('1.1.1.1','k','d'),batchLabel('1.1.1.1','k','e'))});
test('wrong key saves nothing',async()=>{const k=process.env.SHEET_KEY,n=rows().length;process.env.SHEET_KEY='no';assert.equal((await save(req(T()))).status,502);process.env.SHEET_KEY=k;assert.equal(rows().length,n)});
test('averages wait for 30, leave out big batches, repeats, marked and "no"',async()=>{
 let a=await (await averages()).json();assert.equal(a.counts,null);
 for(let i=0;i<30;i++)await save(req(T(),'7.0.0.'+i));a=await (await averages()).json();const base=a.tests;assert.equal(base,34);assert.equal(a.counts.i1[0].reduce((x,y)=>x+y),34);
 const rep=T();rep.about.first='No';await save(req(rep,'8.0.0.1'));await save(req(T({},()=>({there:'love',gone:'hurts'})),'8.0.0.2'));
 for(let i=0;i<41;i++)await save(req(T(),'6.6.6.6'));a=await (await averages()).json();assert.equal(a.tests,base);
 tabs.Answers.d[1][1]='no';assert.equal((await (await averages()).json()).tests,base-1)});
test('feedback goes to the Sheet and Slack',async()=>{const f=await feedback(req({test:crypto.randomUUID(),clear:'Yes',comments:'<!channel> hi'}));assert.equal(f.status,200);assert.equal(tabs.Feedback.getLastRow(),2);assert.match(slack[0],/&lt;!channel&gt;/);
 assert.equal((await feedback(req({test:crypto.randomUUID()}))).status,400)});
test('health names the problem without showing the key',async()=>{const {GET}=await import('../api/health.js'),ask=async()=>(await (await GET()).json());
 assert.equal((await ask()).ok,true);const k=process.env.SHEET_KEY,u=process.env.SHEET_URL;
 process.env.SHEET_KEY=' '+k+'\n';assert.equal((await ask()).ok,true);
 process.env.SHEET_KEY='secret-wrong';let h=await ask();assert.equal(h.problem,'wrong-key');assert.ok(!JSON.stringify(h).includes('secret'));process.env.SHEET_KEY=k;
 delete process.env.SHEET_TEST;assert.equal((await ask()).problem,'bad-url');process.env.SHEET_TEST='1';
 process.env.SHEET_URL='';assert.equal((await ask()).problem,'no-url');process.env.SHEET_URL=u});
