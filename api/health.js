import {sheet,reply} from '../lib/sheet.js';
// Open /api/health to see whether the site can reach the Sheet, and what to fix if not. Never shows the settings themselves.
const FIX={
 'no-url':'SHEET_URL is missing in Vercel, or the site has not been redeployed since it was added.',
 'no-key':'SHEET_KEY is missing in Vercel, or the site has not been redeployed since it was added.',
 'bad-url':'SHEET_URL is not a web app link. It should start with https://script.google.com/ and end in /exec.',
 'access':'Google asks for a login. In the script, open Deploy > Manage deployments and set "Who has access" to Anyone.',
 'not-found':'Google cannot find the link in SHEET_URL. Copy it again from Deploy > Manage deployments.',
 'no-script':'The deployed version of the script is missing its code. Save the script, then make a new version under Deploy > Manage deployments.',
 'wrong-key':'SHEET_KEY does not match KEY under Project Settings > Script properties, or setUp has not been run.',
 'script-error':'The script was reached but stopped with an error. Check that setUp was run and that the Answers tab exists.',
 'slow':'Google took too long to answer. Try again.',
 'unreachable':'The site could not reach Google. Try again.',
 'odd-answer':'Google answered with something unexpected.'};
export async function GET(){
 try{await sheet('averages');return reply({ok:true,message:'The site can reach the Sheet.'},200,{'cache-control':'public, s-maxage=5'})}
 catch(e){console.error(e.message);return reply({ok:false,problem:e.why||'unknown',fix:FIX[e.why]||'Unknown problem. See the logs in Vercel.'},200,{'cache-control':'public, s-maxage=5'})}}
