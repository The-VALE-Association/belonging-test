import {createHmac} from 'node:crypto';
import {IDS,LENGTHS,THERE,MISSING,ABOUT} from './fields.js';

const CODE=/^[a-z0-9-]{16,40}$/;
export const isCode=x=>typeof x==='string'&&CODE.test(x);
// Free text: trimmed, shortened, and never read as a formula by the Sheet
export const text=(x,max)=>{const s=(typeof x==='string'?x:'').trim().slice(0,max);return /^[=+\-@\t\r]/.test(s)?"'"+s:s};
const num=x=>Number.isFinite(x)&&x>=0?Math.min(Math.round(x),864e5):0;
const median=l=>{const s=l.filter(x=>x>0).sort((a,b)=>a-b);return s.length>=5?s[s.length>>1]:0};

// Same label for everything one connection sends on one day (UTC). The address itself is never saved.
export function batchLabel(ip,secret,day=new Date().toISOString().slice(0,10)){
 if(!ip)return '';
 // Homes and offices get a whole IPv6 block, so only its first half counts
 let a=ip.trim().toLowerCase();
 if(a.includes(':')&&!a.includes('.')){const [h,t='']=a.split('::'),l=h?h.split(':'):[],r=t?t.split(':'):[];
  a=(a.includes('::')?[...l,...Array(Math.max(0,8-l.length-r.length)).fill('0'),...r]:l).slice(0,4).map(x=>x.replace(/^0+(?=.)/,'')).join(':')}
 return 'b-'+createHmac('sha256',secret).update(day+'|'+a).digest('hex').slice(0,10)}

// Returns {row} to save, {drop:true} for a bot caught by the hidden field, or {error}
export function checkTest(b){
 const no=error=>({error});
 if(!b||typeof b!=='object')return no('empty');
 if(b.website)return {drop:true};
 if(!isCode(b.test)||!isCode(b.person))return no('codes');
 if(!LENGTHS.includes(b.len))return no('length');
 if(!['there','gone'].includes(b.first))return no('first side');
 const about=b.about||{};
 for(const [k,l] of Object.entries(ABOUT)){
  if(k==='found'&&about.found===undefined)continue; // asked only with a person's first community
  if(!l.includes(about[k]))return no('about: '+k)}
 const shown=b.order;
 if(!Array.isArray(shown)||shown.length!==b.len||new Set(shown).size!==b.len||!shown.every(i=>IDS.includes(i)))return no('cards');
 const answers={},times={},ans=b.answers||{},t=b.times||{};
 for(const id of shown){const a=ans[id];if(!a||!a.there||!a.gone)continue;
  if(!THERE.includes(a.there)||!MISSING.includes(a.gone))return no('answer: '+id);
  answers[id]=[a.there,a.gone];times[id]=[num(t[id+'/there']),num(t[id+'/gone'])]}
 const done=Object.keys(answers),ms=num(b.ms);
 const top=b.top;
 if(!Array.isArray(top)||top.length!==3||new Set(top).size!==3||!top.every(i=>shown.includes(i)))return no('top three');
 // The card needs at least 0.67 s to turn and move on, so faster than this isn't a person using the page
 if(ms<done.length*600)return no('too fast');
 const s=b.first==='there'?0:1,p1=median(done.map(i=>times[i][s])),p2=median(done.map(i=>times[i][1-s]));
 const n={};done.forEach(i=>{const k=answers[i].join();n[k]=(n[k]||0)+1});
 const checks=[p1>0&&p1<1500&&'very fast',done.length>=10&&Math.max(...Object.values(n))>=done.length*.9&&'same answers on nearly every card',done.length<b.len/2&&'skipped more than half'].filter(Boolean);
 return {row:{test_id:b.test,person_code:b.person,checks:checks.join(', '),cards_shown:b.len,cards_answered:done.length,first_side:b.first==='there'?'there':'missing',
  kind:about.kind,kind_other:about.kind==='Other'?text(about.other,80):'',status:about.status,youth:about.youth,volunteers:about.volunteers,setting:about.setting,often:about.often,
  belong:+about.belong,first_time:about.first,found:about.found||'',
  total_seconds:Math.round(ms/1000),pace_first_side:p1/1000,pace_second_side:p2/1000,top_1:top[0],top_2:top[1],top_3:top[2],
  card_order:shown.join(' '),card_times_ms:done.map(i=>i+':'+times[i].join('/')).join(' '),answers}}}

export function checkFeedback(b){
 if(!b||typeof b!=='object')return {error:'empty'};
 if(b.website)return {drop:true};
 if(!isCode(b.test))return {error:'codes'};
 const pick=(v,l)=>l.includes(v)?v:'';
 const row={test_id:b.test,clear:pick(b.clear,['Yes','Mostly','No']),length:pick(b.length,['Too short','About right','Too long']),comments:text(b.comments,800)};
 return row.clear||row.length||row.comments?{row}:{error:'nothing to send'}}
