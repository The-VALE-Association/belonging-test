// Sends a finished test to /api/save. Going back and changing answers, or carrying on to the full test, updates the same row
const person=()=>{try{let c=localStorage.getItem('vale-belonging-person');if(!c)localStorage.setItem('vale-belonging-person',c=crypto.randomUUID());return c}catch{return person.once??=crypto.randomUUID()}};
const post=async(path,data)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,website:$('website').value})});if(!r.ok)throw 0};
let sending='';
const paint=()=>{const p=$('sent');if(p)p.innerHTML=sending==='busy'?'Sending your answers…':sending==='failed'?'We couldn’t send your answers. They’re still saved in this browser. <button class="plain" data-resend>Try again</button>':S.sent?'Your answers have been sent. Thank you for helping our research!':''};
async function send(){
 if(sending==='busy'||S.top.length!==3)return;
 const T=S,{name,...about}=T.about,o=deck();
 const data={test:T.test,person:person(),len:T.len,first:T.first,about,order:o,answers:Object.fromEntries(o.filter(i=>done(T.ans[i])).map(i=>[i,{there:T.ans[i].there==='granted'?'none':T.ans[i].there,gone:T.ans[i].gone}])),times:T.t,top:T.top,ms:T.ms};
 const what=JSON.stringify([data.len,data.about,data.answers,data.top]);
 if(T.sent===what){sending='';paint();return}
 sending='busy';paint();
 try{await post('/api/save',data);T.sent=what;sending='';save()}catch{sending='failed'}
 paint();
 // Something changed while this was being sent
 if(S!==T&&S.page==='result'&&!sending)send()}
async function sendFeedback(b){
 const {clear,length,text}=S.fb;if(!clear&&!length&&!text?.trim()){$('fbsay').textContent='Pick an answer or write something first.';return}
 b.disabled=true;$('fbsay').textContent='Sending…';
 try{await post('/api/feedback',{test:S.test,clear,length,comments:text});S.fb.sent=true;save();$('fbsay').textContent='Sent. Thank you!'}
 catch{$('fbsay').textContent='We couldn’t send it. Please try again.'}
 b.disabled=false}
