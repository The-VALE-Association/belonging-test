"""Turns tools/prototype.html (a copy of the Claude prototype) into public/index.html, the live page.
Edit the prototype, save it here, and run: python3 tools/build.py
Stops if a piece of text it needs to change isn't there exactly once."""
from pathlib import Path
import re
here=Path(__file__).parent
s=(here/'prototype.html').read_text()
def sub(old,new):
    global s
    n=s.count(old)
    if n!=1: raise SystemExit(f'Found {n} times instead of once: {old[:90]}')
    s=s.replace(old,new)
s=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="description" content="What makes you feel you belong in a volunteer community? Take the test and get your own recipe for belonging.">\n<link rel="icon" href="/favicon-192.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">',s,count=1)
s=re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>','<link rel="stylesheet" href="/fonts/fonts.css">',s,count=1)
sub('<span>Prototype: answers stay on this device</span>','')
sub('Anonymous: no name or email. Your progress is saved in this browser, so you can take a break.','No name or email needed. Your progress is saved in this browser, so you can take a break. We get your answers when you open your results.')
a=s.index('<p><strong>In this prototype:</strong>');b=s.index('<p><strong>Questions?</strong>')
s=s[:a]+(here/'privacy.html').read_text().strip()+'\n      '+s[b:]
# A field people never see. Simple bots fill it in, and their tests aren't saved
sub('<dialog id="keep" aria-labelledby="keep-h"></dialog>','<dialog id="keep" aria-labelledby="keep-h"></dialog>\n<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website<input id="website" name="website" tabindex="-1" autocomplete="off"></label></div>')
sub("const TESTLINK='[link coming soon]';","const TESTLINK=location.origin;")
sub("({v:3,first,","({v:3,test:crypto.randomUUID(),first,")
sub("chosen.</p><fieldset>${chips('top',p)}</fieldset>","chosen.</p><fieldset>${chips('top',p)}</fieldset><p class=\"mute\">When you open your recipe, your answers are sent to The VALE for research.</p>")
sub(''' <p class="mute note">Too few people''',''' <p class="mute" id="sent" role="status" style="font-size:14px"></p>
 <p class="mute note">Too few people''')
sub(" $('fbtext').value=S.fb.text||'';\n}"," $('fbtext').value=S.fb.text||'';\n paint();\n}")
sub('<button class="btn" data-fbcopy>Copy my feedback</button><span class="mute">In this prototype, copy it and send it to us. The live test will send it from here.</span>','<button class="btn" data-fbsend>Send my feedback</button><span class="mute" id="fbsay" role="status">${S.fb.sent?\'Sent. Thank you!\':\'\'}</span>')
i=s.index(" else if('fbcopy'in d){");j=s.index("\n",i)
s=s[:i]+" else if('fbsend'in d)sendFeedback(b);\n else if('resend'in d)send();"+s[j:]
sub(" if(S.page==='result')result();\n"," if(S.page==='result'){result();send()}\n")
sub("const KEY='vale-belonging-v3';",(here/'send.js').read_text().rstrip()+"\nconst KEY='vale-belonging-v3';")
s=re.sub(r"window\.claude\?\.hot\?\.snapshot\(.*?\);\nwindow\.claude.*?;\n","boot();\n",s,count=1,flags=re.S)
for bad in('claude','googleapis','prototype','Prototype'):
    if bad in s: raise SystemExit('Still mentions '+bad)
(here.parent/'public'/'index.html').write_text(s)
print('Built public/index.html')
