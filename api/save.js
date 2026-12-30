import {checkTest,batchLabel} from '../lib/check.js';
import {sheet,reply,body} from '../lib/sheet.js';
export async function POST(request){
 const c=checkTest(await body(request));
 if(c.drop)return reply({ok:true}); // a bot filled in the hidden field: say yes, save nothing
 if(c.error){console.warn('Refused test:',c.error);return reply({ok:false},400)}
 try{await sheet('save',{row:{...c.row,batch:batchLabel(request.headers.get('x-real-ip'),process.env.SHEET_KEY)}});return reply({ok:true})}
 catch(e){console.error(e.message);return reply({ok:false},502)}}
