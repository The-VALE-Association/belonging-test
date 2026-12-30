import {sheet,reply} from '../lib/sheet.js';
// Only counts leave the Sheet, never anyone's answers. Kept for 10 minutes so the Sheet isn't asked for every visitor.
export async function GET(){
 try{const {tests,counts}=await sheet('averages');return reply({ok:true,tests,counts},200,{'cache-control':'public, s-maxage=600, stale-while-revalidate=3600'})}
 catch(e){console.error(e.message);return reply({ok:false},502)}}
