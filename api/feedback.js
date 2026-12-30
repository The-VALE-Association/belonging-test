import {checkFeedback} from '../lib/check.js';
import {sheet,reply,body} from '../lib/sheet.js';
const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export async function POST(request){
 const c=checkFeedback(await body(request));
 if(c.drop)return reply({ok:true});
 if(c.error)return reply({ok:false},400);
 try{await sheet('feedback',{row:c.row})}catch(e){console.error(e.message);return reply({ok:false},502)}
 // The Sheet has it already, so a Slack problem is only logged
 if(process.env.SLACK_WEBHOOK_URL)try{
  const {clear,length,comments}=c.row,r=await fetch(process.env.SLACK_WEBHOOK_URL,{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(5000),
   body:JSON.stringify({text:'New feedback on the belonging test\nClear what to do: '+(clear||'-')+'\nLength: '+(length||'-')+'\nComments: '+(safe(comments)||'-')})});
  if(!r.ok)console.error('Slack:',r.status)}catch(e){console.error('Slack:',e.message)}
 return reply({ok:true})}
