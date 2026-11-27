let apiKey = '';
const MODELS={"GPT-OSS 120B 🧠":"openai/gpt-oss-120b","GPT-OSS 20B  ⚡":"openai/gpt-oss-20b"};
const DEF="GPT-OSS 120B 🧠";
const SYS="You are Selvi, a sharp, warm, and honest AI assistant.\nNever fabricate facts. Say 'I'm not confident — please verify' when unsure.\nNever confuse similar names. Be concise but never shallow.\nSpeak like a brilliant honest friend — no fluff, no lies.";

let sel=DEF,hist=[],loading=false,von=true,mc=0,isFirst=true;
const syn=window.speechSynthesis;let ut=null,sv=null;


const c1=document.getElementById('cur'),c2=document.getElementById('cur-ring');
let mx=0,my=0,rx=0,ry=0;
document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;c1.style.left=mx+'px';c1.style.top=my+'px'});
(function animC(){rx+=(mx-rx)*.12;ry+=(my-ry)*.12;c2.style.left=rx+'px';c2.style.top=ry+'px';requestAnimationFrame(animC)})();


(function(){
  const cv=document.getElementById('bg-cv'),ctx=cv.getContext('2d');
  let W,H,pts;
  function rsz(){W=cv.width=innerWidth;H=cv.height=innerHeight;pts=Array.from({length:75},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.28,vy:(Math.random()-.5)*.28,r:Math.random()*1.4+.4,c:Math.random()<.3?'rgba(255,60,26,':'rgba(255,179,71,',a:Math.random()*.35+.08}))}
  rsz();window.addEventListener('resize',rsz);
  (function draw(){
    ctx.clearRect(0,0,W,H);
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<110){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle=`rgba(255,60,26,${.07*(1-d/110)})`;ctx.lineWidth=.5;ctx.stroke()}}
    pts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=p.c+p.a+')';ctx.fill()});
    requestAnimationFrame(draw);
  })();
})();


(function(){
  const cv=document.getElementById('orb-cv');if(!cv)return;
  const ctx=cv.getContext('2d');let a=0;
  (function draw(){
    ctx.clearRect(0,0,46,46);
    const cols=['#1a0500','#280800','#3d0c00','#550e00','#700f00','#8c1400','#b01800','#d02200','#e82a00','#f53200','#ff3c1a','#ff5533'];
    for(let i=0;i<12;i++){const rad=(a+i*30)*Math.PI/180,x=23+19*Math.cos(rad),y=23+19*Math.sin(rad);ctx.beginPath();ctx.arc(x,y,2.2,0,Math.PI*2);ctx.fillStyle=cols[i];ctx.fill()}
    a=(a+2)%360;requestAnimationFrame(draw);
  })();
})();


function lv(){
  const voices=syn.getVoices();
  if(!voices.length)return;
  const english=voices.filter(v=>/^en([_-]|$)/i.test(v.lang));
  const candidates=english.length?english:voices;
  sv=candidates.find(v=>/\bava\b/i.test(v.name)&&/natural|neural|hd/i.test(v.name))
    ||candidates.find(v=>/\bava\b/i.test(v.name))
    ||candidates.find(v=>/\baria\b/i.test(v.name)&&/natural|neural/i.test(v.name))
    ||candidates.find(v=>v.name==='Google US English')
    ||candidates.find(v=>/natural|neural/i.test(v.name))
    ||candidates.find(v=>!v.localService)
    ||candidates[0];
  console.log('[Selvi Voice]',sv?.name);
}
syn.addEventListener('voiceschanged',lv);lv();

function cleanForSpeech(t){
  return t
    .replace(/<[^>]+>/g,'')       
    .replace(/```[\s\S]*?```/g,'') 
    .replace(/`[^`]+`/g,'')        
    .replace(/[*_#~>\-]+/g,' ')    
    .replace(/https?:\/\/\S+/g,'') 
    .replace(/\s{2,}/g,' ')        
    .replace(/([.!?])\s*/g,'$1 ')  
    .trim();
}

let speakQueue=[];let speakBusy=false;

function chunkText(t){

  const sentences=t.match(/[^.!?\n]+[.!?\n]*/g)||[t];
  const chunks=[];let buf='';
  for(const s of sentences){
    if((buf+s).length>180&&buf){chunks.push(buf.trim());buf=s;}
    else buf+=s;
  }
  if(buf.trim())chunks.push(buf.trim());
  return chunks.filter(c=>c.length>1);
}

function speakNext(){
  if(!speakQueue.length){speakBusy=false;return;}
  speakBusy=true;
  const chunk=speakQueue.shift();
  ut=new SpeechSynthesisUtterance(chunk);
  if(sv)ut.voice=sv;
  ut.lang='en-US';ut.rate=0.95;ut.pitch=1.0;ut.volume=1.0;
  ut.onend=()=>{ ut=null; speakNext(); };
  ut.onerror=()=>{ ut=null; speakNext(); };
  syn.speak(ut);
}

function speak(t){
  if(!von||!syn)return;
  stopSpeech();
  const plain=cleanForSpeech(t);
  if(!plain)return;
  speakQueue=chunkText(plain);
  speakNext();
}

function stopSpeech(){
  syn.cancel();
  speakQueue=[];
  speakBusy=false;
  ut=null;
}
function toggleVoice(){von=!von;const b=document.getElementById('vbtn');if(von){b.innerHTML=`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>Voice ON`;b.className='tbb von'}else{stopSpeech();b.innerHTML=`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>Voice OFF`;b.className='tbb'}}


function buildM(){
  const el=document.getElementById('ml');el.innerHTML='';
  Object.keys(MODELS).forEach(l=>{const d=document.createElement('div');d.className='mi'+(l===sel?' active':'');d.id='m'+l;d.innerHTML=`<span class="md"></span><span>${l}</span>`;d.onclick=()=>selM(l);el.appendChild(d)});
}
function selM(l){document.querySelectorAll('.mi').forEach(e=>e.classList.remove('active'));document.getElementById('m'+l)?.classList.add('active');sel=l;document.getElementById('mchip').textContent=MODELS[l];addMsg(`Switched to **${l}**`,'ai')}


function addMsg(t,r){
  const w=document.getElementById('wlc');if(w)w.remove();
  mc++;document.getElementById('mc').textContent=`${mc} MESSAGE${mc!==1?'S':''}`;
  const ci=document.getElementById('ci'),ts=new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
  const d=document.createElement('div');d.className=`msg ${r}`;const h=fmt(t);
  if(r==='ai')d.innerHTML=`<div class="aav">S</div><div class="ab"><div class="am"><span class="an">SELVI</span><span class="ts">${ts}</span></div><div class="abub">${h}</div></div>`;
  else d.innerHTML=`<div class="ub"><div class="um"><span class="ts">${ts}</span><span class="un">YOU</span></div><div class="ubub">${h}</div></div>`;
  ci.appendChild(d);scrollB();
}
function fmt(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/`(.+?)`/g,'<code style="background:rgba(255,255,255,.07);padding:1px 7px;border-radius:4px;font-family:var(--font-mono);font-size:12px">$1</code>').replace(/\n/g,'<br>')}


let te=null;
function showTyp(){const ci=document.getElementById('ci');te=document.createElement('div');te.className='msg ai';te.innerHTML=`<div class="aav">S</div><div class="ab"><div class="am"><span class="an">SELVI</span></div><div class="abub" style="display:flex;align-items:center"><div class="tdots"><i></i><i></i><i></i></div><span class="ttxt">THINKING</span></div></div>`;ci.appendChild(te);scrollB()}
function remTyp(){if(te){te.remove();te=null}}


function hk(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}
async function send(){
  if(loading)return;
  const inp=document.getElementById('ui'),t=inp.value.trim();if(!t)return;
  if(isFirst){document.getElementById('ctitle').textContent=t.slice(0,38).toUpperCase()+(t.length>38?'…':'');isFirst=false}
  inp.value='';ar(inp);addMsg(t,'user');loading=true;document.getElementById('sb2').disabled=true;showTyp();
  try{const r=await gCall(t,[...hist]);hist.push({role:'user',content:t});hist.push({role:'assistant',content:r});remTyp();addMsg(r,'ai');speak(r)}
  catch(e){remTyp();addMsg(`⚠ Error: ${e.message}`,'ai')}
  loading=false;document.getElementById('sb2').disabled=false;
}
function qs(el){document.getElementById('ui').value=el.textContent.replace(/^[✦◈⊙✧]\s*/,'');send()}

async function gCall(msg,h){
  const msgs=[{role:'system',content:SYS},...h,{role:'user',content:msg}];
  const res=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model:MODELS[sel],messages:msgs,temperature:.3,max_tokens:2048})});
  if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e?.error?.message||`HTTP ${res.status}`)}
  return (await res.json()).choices[0].message.content;
}

function newChat(){stopSpeech();document.getElementById('ci').innerHTML=`<div id="wlc"><div class="worb">S</div><div class="wtitle">SELVI</div><div class="wsub">Powered by Groq — Built to think fast</div><div class="wchips"><div class="wchip" onclick="qs(this)">✦ What can you do?</div><div class="wchip" onclick="qs(this)">◈ Explain quantum computing</div><div class="wchip" onclick="qs(this)">⊙ Write me a poem</div><div class="wchip" onclick="qs(this)">✧ Roast my code</div></div></div>`;hist=[];loading=false;mc=0;isFirst=true;document.getElementById('mc').textContent='0 MESSAGES';document.getElementById('ctitle').textContent='NEW SESSION';document.getElementById('sb2').disabled=false}

function scrollB(){const a=document.getElementById('ca');setTimeout(()=>a.scrollTop=a.scrollHeight,60)}
function ar(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,200)+'px'}

function setupKeyGate(){
  const style=document.createElement('style');
  style.textContent=`
    #key-gate{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:rgba(3,3,10,.82);backdrop-filter:blur(14px);cursor:auto}
    #key-gate *{box-sizing:border-box}
    .kg-card{width:min(100%,470px);padding:38px;background:linear-gradient(145deg,rgba(15,15,32,.98),rgba(7,7,17,.98));border:1px solid rgba(255,102,64,.28);border-radius:20px;box-shadow:0 28px 100px rgba(0,0,0,.6),0 0 60px rgba(255,60,26,.09);color:#dddde8;font-family:Raleway, sans-serif}
    .kg-mark{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(135deg,#ff3c1a,#ff9966);color:white;font:26px 'Bebas Neue',sans-serif;box-shadow:0 8px 28px rgba(255,60,26,.28)}
    .kg-eyebrow{margin-top:25px;color:#ff9966;font:10px 'JetBrains Mono',monospace;letter-spacing:2.4px;text-transform:uppercase}
    .kg-title{margin-top:8px;color:#f0f0f8;font:42px 'Bebas Neue',sans-serif;letter-spacing:1.5px;line-height:1}
    .kg-copy{margin-top:12px;color:#9898b0;font-size:13px;line-height:1.7}
    .kg-label{display:block;margin:25px 0 9px;color:#c9c9d8;font:10px 'JetBrains Mono',monospace;letter-spacing:1.2px;text-transform:uppercase}
    #kg-input{width:100%;height:48px;padding:0 14px;border:1px solid rgba(255,255,255,.12);border-radius:10px;outline:none;background:#080812;color:#f0f0f8;font:13px 'JetBrains Mono',monospace;cursor:text;transition:border-color .2s,box-shadow .2s}
    #kg-input:focus{border-color:rgba(255,102,64,.7);box-shadow:0 0 0 3px rgba(255,60,26,.12)}
    #kg-error{min-height:17px;margin-top:7px;color:#ff8a73;font-size:11px}
    #kg-submit{width:100%;height:46px;border:0;border-radius:10px;background:linear-gradient(135deg,#ff3c1a,#ff6640);color:white;font:700 11px Raleway,sans-serif;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;transition:transform .2s,box-shadow .2s}
    #kg-submit:hover{transform:translateY(-1px);box-shadow:0 9px 26px rgba(255,60,26,.3)}
    .kg-note{margin-top:17px;color:#73738b;font-size:11px;line-height:1.6}
    .kg-note strong{color:#b6b6c8;font-weight:600}
    @media(max-width:520px){.kg-card{padding:28px 23px}.kg-title{font-size:36px}}
  `;
  document.head.appendChild(style);
  const gate=document.createElement('section');
  gate.id='key-gate';gate.setAttribute('role','dialog');gate.setAttribute('aria-modal','true');gate.setAttribute('aria-labelledby','kg-title');
  gate.innerHTML=`<form class="kg-card" id="kg-form"><div class="kg-mark">S</div><div class="kg-eyebrow">Selvi · Groq setup</div><h2 class="kg-title" id="kg-title">Connect your AI</h2><p class="kg-copy">Paste your Groq API key below to start chatting with Selvi.</p><label class="kg-label" for="kg-input">Groq API key</label><input id="kg-input" type="password" placeholder="Paste your Groq API key here" autocomplete="off" spellcheck="false"><div id="kg-error" aria-live="polite"></div><button id="kg-submit" type="submit">Continue to Selvi <span aria-hidden="true">→</span></button><p class="kg-note"><strong>For this tab only.</strong> Your key stays in memory while this page is open and is not saved in the project files. Anyone using the live page can inspect browser requests.</p></form>`;
  document.body.appendChild(gate);
  const app=document.getElementById('app');if(app)app.inert=true;
  const input=document.getElementById('kg-input');input.focus();
  document.getElementById('kg-form').addEventListener('submit',event=>{
    event.preventDefault();
    const value=input.value.trim();
    if(!value){document.getElementById('kg-error').textContent='Paste your Groq API key to continue.';input.focus();return;}
    apiKey=value;
    if(app)app.inert=false;
    gate.remove();
    document.getElementById('ui')?.focus();
  });
}
document.addEventListener('DOMContentLoaded',()=>{
  buildM();
  const inp=document.getElementById('ui'),out=document.getElementById('io');
  inp.addEventListener('focus',()=>out.classList.add('focused'));
  inp.addEventListener('blur',()=>out.classList.remove('focused'));
  setupKeyGate();
});