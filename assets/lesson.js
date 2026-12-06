/* Interactive lesson engine. Each lesson page defines LESSON before this script loads. */
(function(){
const U=LESSON.units, B=LESSON.branch||{}, KEY='lscm'+LESSON.n+'-progress';
let S={done:{},cur:0};
try{const r=JSON.parse(localStorage.getItem(KEY)||'null'); if(r&&r.done) S=r;}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const $=(s,r=document)=>r.querySelector(s);
const el=(tag,cls,html)=>{const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e;};
const shuffle=a=>{a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a;};
const maxOf=a=>a.t==='mcq'?1:a.t==='match'?a.pairs.length:a.t==='classify'?a.items.length:a.t==='branch'?6:0;
const aid=(u,i)=>'u'+u+'a'+i;
const TOTAL=U.reduce((s,u)=>s+u.acts.reduce((t,a)=>t+maxOf(a),0),0);
const fmt=(n,d)=>n.toLocaleString('el-GR',{maximumFractionDigits:d||0});

$('#l-eyebrow').textContent='Logistics και Διαχείριση Εφοδιαστικής Αλυσίδας · Ενότητα '+LESSON.n;
$('#l-title').textContent=LESSON.title;

function unitState(ui){let got=0,max=0,all=true; U[ui].acts.forEach((a,i)=>{const m=maxOf(a); if(!m)return; max+=m; const d=S.done[aid(ui,i)]; if(d==null)all=false; else got+=d;}); return {got,max,all};}
function refreshScore(){
  const pts=Object.values(S.done).reduce((s,v)=>s+v,0); let b=0,answered=0,scored=0;
  U.forEach((u,ui)=>{const st=unitState(ui); if(st.all)b++; u.acts.forEach((a,i)=>{if(maxOf(a)){scored++; if(S.done[aid(ui,i)]!=null)answered++;}});
    const btn=$('#rail').children[ui]; if(btn){btn.classList.toggle('done',st.all); $('.n',btn).textContent=st.all?'✓':ui+1;}});
  $('#pts').textContent=pts; $('#max').textContent=TOTAL; $('#bdg').textContent=b+'/'+U.length; $('#prog').style.width=(100*answered/scored)+'%';
}
/* ---------- student identity and logging to the lecturer's sheet ---------- */
const LOG_URL='https://script.google.com/macros/s/AKfycbzrsg3qPCe4DjwsjAglyz2o_YPi6G3N3ApV87mWBsm9tKApWgyDctqH3TQ0gmcMFAHsUA/exec';
const WHO_KEY='lscm-student'; let WHO=null;
try{const w=JSON.parse(localStorage.getItem(WHO_KEY)||'null'); if(w&&w.email)WHO=w;}catch(e){}
function send(o){if(!LOG_URL||!WHO)return; o.email=WHO.email; o.name=WHO.name; o.lesson=LESSON.n;
  try{fetch(LOG_URL,{method:'POST',mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)}).catch(()=>{});}catch(e){}}
function sendScore(){let b=0; U.forEach((u,ui)=>{if(unitState(ui).all)b++;}); send({kind:'score',points:Object.values(S.done).reduce((s,v)=>s+v,0),max:TOTAL,badges:b,badgesMax:U.length});}
function showWho(){const w=$('#who'); if(!w)return; w.innerHTML=''; if(!WHO)return; w.append(el('span',null,WHO.email+' · ')); const c=el('button','who-btn','Αλλαγή'); c.onclick=()=>gate(true); w.append(c);}
function gate(change){const ov=el('div','gate'); const f=el('form','gate-box');
  f.innerHTML='<h2>'+(change?'Αλλαγή στοιχείων':'Πριν ξεκινήσετε')+'</h2><p>Συμπληρώστε τα στοιχεία σας για να ανοίξει το μάθημα.</p><label for="g-email">Email</label><input id="g-email" type="email" required autocomplete="email" placeholder="onoma@example.com"><label for="g-name">Ονοματεπώνυμο</label><input id="g-name" type="text" required autocomplete="name" minlength="3" maxlength="100"><p class="gate-note">Το email, το ονοματεπώνυμο, οι απαντήσεις και η πρόοδός σας καταγράφονται και είναι ορατά στον διδάσκοντα, μόνο για τις ανάγκες του μαθήματος.</p><p class="gate-err" hidden></p>';
  const go=el('button','btn',change?'Αποθήκευση':'Είσοδος στο μάθημα'); go.type='submit'; f.append(go);
  if(change){const x=el('button','btn ghost','Άκυρο'); x.type='button'; x.onclick=()=>ov.remove(); f.append(x); }
  f.onsubmit=ev=>{ev.preventDefault(); const em=$('#g-email',f).value.trim().toLowerCase(), nm=$('#g-name',f).value.trim(); const err=$('.gate-err',f);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){err.hidden=false; err.textContent='Γράψτε ένα έγκυρο email, π.χ. onoma@example.com.'; return;}
    if(nm.length<3){err.hidden=false; err.textContent='Γράψτε το ονοματεπώνυμό σας.'; return;}
    WHO={email:em,name:nm}; try{localStorage.setItem(WHO_KEY,JSON.stringify(WHO));}catch(e){} ov.remove(); showWho(); sendScore();};
  ov.append(f); document.body.append(ov); if(WHO){$('#g-email',f).value=WHO.email; $('#g-name',f).value=WHO.name;} $('#g-email',f).focus();}

function finish(box,id,pts,max,rerender,detail){
  S.done[id]=pts; save(); refreshScore();
  {const m=/^u(\d+)a(\d+)$/.exec(id); const u=U[+m[1]], a=u.acts[+m[2]]; const d=detail||{};
   send({kind:'answer',unit:u.q,activity:a.q||a.title,answer:d.answer||'',correct:d.correct,points:pts,max:max}); sendScore();}
  const row=el('div','done-row','<span><b>Ολοκληρώθηκε:</b> '+pts+' από '+max+' πόντους</span>');
  const b=el('button','btn ghost','Ξανά'); b.onclick=()=>{delete S.done[id]; save(); refreshScore(); rerender();}; row.append(b); box.append(row);
}
function shell(a,tag){const box=el('section','act'); box.append(el('span','tag',tag)); if(a.title||a.q)box.append(el('h3',null,a.title||a.q)); if(a.hint)box.append(el('p','hint',a.hint)); return box;}
function doneView(a,id,box,again){const m=maxOf(a); const row=el('div','done-row','<span><b>Ολοκληρώθηκε:</b> '+S.done[id]+' από '+m+' πόντους</span>'); const b=el('button','btn ghost','Ξανά'); b.onclick=()=>{delete S.done[id]; save(); refreshScore(); again();}; row.append(b); box.append(row);}

/* ---------- scored activities ---------- */
function reveal(a){const box=shell(a,'Ανακάλυψη'); const g=el('div','cards');
  a.cards.forEach(c=>{const b=el('button','flip','<strong>'+c[0]+'</strong><span>Πατήστε για την απάντηση</span>'); b.setAttribute('aria-expanded','false');
    b.onclick=()=>{const o=b.classList.toggle('open'); b.setAttribute('aria-expanded',o); $('span',b).textContent=o?c[1]:'Πατήστε για την απάντηση';}; g.append(b);});
  box.append(g); return box;}

function mcq(a,id){const box=shell(a,'Ερώτηση'); const body=el('div','opts'); box.append(body);
  const draw=()=>{body.innerHTML=''; [...box.querySelectorAll('.fb,.done-row')].forEach(x=>x.remove());
    if(S.done[id]!=null){const c=a.o.find(o=>o[1]); body.append(el('div','fb ok','<b>'+c[0]+'.</b> '+c[2])); doneView(a,id,box,draw); return;}
    shuffle(a.o).forEach(o=>{const b=el('button','opt',o[0]); b.onclick=()=>{
      [...body.children].forEach(x=>x.disabled=true); b.classList.add(o[1]?'right':'wrong');
      box.append(el('div','fb '+(o[1]?'ok':'no'),(o[1]?'<b>Σωστά.</b> ':'<b>Όχι ακριβώς.</b> ')+o[2]));
      if(!o[1]){const c=a.o.find(x=>x[1]); box.append(el('div','fb ok','<b>Σωστή απάντηση:</b> '+c[0]+'. '+c[2]));}
      finish(box,id,o[1]?1:0,1,draw,{answer:o[0],correct:!!o[1]});}; body.append(b);});};
  draw(); return box;}

function match(a,id){const box=shell(a,'Αντιστοίχιση'); const body=el('div','match'); const msg=el('div','fb info'); msg.hidden=true; box.append(body,msg);
  const draw=()=>{body.innerHTML=''; msg.hidden=true; [...box.querySelectorAll('.done-row')].forEach(x=>x.remove());
    if(S.done[id]!=null){const c=el('div','col'); c.style.gridColumn='1/-1'; a.pairs.forEach(p=>c.append(el('div','chip right','<b>'+p[0]+':</b> '+p[1]))); body.append(c); doneView(a,id,box,draw); return;}
    let sel=null,left=a.pairs.length,pts=0; const missed=new Set();
    const L=el('div','col'),R=el('div','col'); body.append(L,R);
    a.pairs.forEach((p,i)=>{const b=el('button','chip',p[0]); b.onclick=()=>{[...L.children].forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); sel=i;}; L.append(b);});
    shuffle(a.pairs.map((p,i)=>i)).forEach(i=>{const b=el('button','chip',a.pairs[i][1]); b.onclick=()=>{
      if(sel==null){msg.hidden=false; msg.className='fb info'; msg.textContent='Επιλέξτε πρώτα έναν όρο από την αριστερή στήλη.'; return;}
      if(sel===i){b.classList.add('right'); b.disabled=true; const l=L.children[i]; l.classList.remove('sel'); l.classList.add('right'); l.disabled=true;
        if(!missed.has(i))pts++; left--; sel=null; msg.hidden=false; msg.className='fb ok'; msg.innerHTML='<b>Σωστά.</b> '+a.pairs[i][0]+': '+a.pairs[i][1];
        if(!left)finish(box,id,pts,a.pairs.length,draw,{answer:missed.size?'Λάθη: '+[...missed].map(j=>a.pairs[j][0]).join(' | '):'Χωρίς λάθη',correct:!missed.size});
      }else{missed.add(sel); b.classList.add('shake'); setTimeout(()=>b.classList.remove('shake'),500); msg.hidden=false; msg.className='fb no';
        msg.innerHTML='<b>Δεν ταιριάζει.</b> Αυτή η περιγραφή ανήκει σε άλλον όρο. Δοκιμάστε ξανά.';}}; R.append(b);});};
  draw(); return box;}

function classify(a,id){const box=shell(a,'Ταξινόμηση'); const body=el('div','stack'); box.append(body);
  const draw=()=>{body.innerHTML=''; [...box.querySelectorAll('.done-row')].forEach(x=>x.remove());
    if(S.done[id]!=null){const ul=el('ul','plain'); a.items.forEach(it=>ul.append(el('li',null,'<b>'+a.buckets[it[1]]+':</b> '+it[0]))); body.append(ul); doneView(a,id,box,draw); return;}
    const order=shuffle(a.items); let k=0,pts=0; const wrong=[];
    const cnt=el('p','hint'),deck=el('div','deck'),bk=el('div','buckets'),fb=el('div','fb'),next=el('button','btn','Επόμενη κάρτα'); fb.hidden=true; next.hidden=true; next.style.alignSelf='center';
    body.append(cnt,deck,bk,fb,next);
    const show=()=>{const it=order[k]; cnt.textContent='Κάρτα '+(k+1)+' από '+order.length; deck.textContent=it[0]; fb.hidden=true; next.hidden=true; bk.innerHTML='';
      a.buckets.forEach((name,bi)=>{const b=el('button','btn ghost',name); b.onclick=()=>{const ok=bi===it[1]; if(ok)pts++; else wrong.push(it[0]+' → '+name); [...bk.children].forEach(x=>x.disabled=true);
        fb.hidden=false; fb.className='fb '+(ok?'ok':'no'); fb.innerHTML=(ok?'<b>Σωστά.</b> ':'<b>Όχι.</b> Η σωστή κατηγορία είναι «'+a.buckets[it[1]]+'». ')+it[2];
        if(k<order.length-1){next.hidden=false; next.focus();} else finish(box,id,pts,order.length,draw,{answer:wrong.length?'Λάθη: '+wrong.join(' | '):'Χωρίς λάθη',correct:!wrong.length});}; bk.append(b);});};
    next.onclick=()=>{k++; show();}; show();};
  draw(); return box;}

function branch(a,id){const box=shell(a,'Σενάριο αποφάσεων'); box.append(el('p','note',a.note||'Υποθετικό σενάριο. Η επιχείρηση και τα γεγονότα δεν είναι πραγματικά.')); const body=el('div','stack'); box.append(body);
  const V=LESSON.verdict;
  const draw=()=>{body.innerHTML=''; [...box.querySelectorAll('.done-row')].forEach(x=>x.remove());
    if(S.done[id]!=null){body.append(el('div','story','<p>Ολοκληρώσατε το σενάριο. Πατήστε «Ξανά» για να δείτε πού οδηγούν οι άλλες επιλογές.</p>')); doneView(a,id,box,draw); return;}
    let pts=0,step=0; const path=[];
    const go=(key,prev)=>{body.innerHTML=''; if(prev)body.append(el('div','fb '+(prev.p===2?'ok':prev.p===1?'info':'no'),'<b>'+(prev.p===2?'Καλή επιλογή.':prev.p===1?'Μερική λύση.':'Επικίνδυνη επιλογή.')+'</b> '+prev.t));
      if(key==='fin'){body.append(el('div','story','<p><b>Απολογισμός</b></p><p>'+V[pts>=5?0:pts>=3?1:2]+'</p>')); finish(box,id,pts,6,draw,{answer:path.join(' | '),correct:pts===6}); return;}
      const n=B[key]; step++; body.append(el('div','story','<p class="hint" style="margin:0 0 6px">Απόφαση '+step+' από 3</p>'+n.txt.map(t=>'<p>'+t+'</p>').join('')));
      const o=el('div','opts'); n.ch.forEach(c=>{const b=el('button','opt',c[0]); b.onclick=()=>{pts+=c[2]; path.push(step+'. '+c[0]); go(c[1],{p:c[2],t:c[3]||B[c[1]].fb});}; o.append(b);}); body.append(o);};
    go('start');};
  draw(); return box;}

/* ---------- media ---------- */
function ytId(u){const m=/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(u); return m?m[1]:null;}
function video(a){const box=shell(a,'Βίντεο'); if(a.src)box.append(el('p','hint','Πηγή: '+a.src));
  const id=ytId(a.url);
  if(id){const w=el('div','yt'); const start=el('button','yt-start','<span aria-hidden="true">▶</span> Αναπαραγωγή βίντεο');
    start.style.backgroundImage='linear-gradient(rgba(10,20,40,.55),rgba(10,20,40,.55)),url(https://i.ytimg.com/vi/'+id+'/hqdefault.jpg)';
    start.onclick=()=>{w.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0" title="'+a.title.replace(/"/g,'')+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';};
    w.append(start); box.append(w);}
  if(a.ask)box.append(el('div','story','<p><b>Κατά την παρακολούθηση:</b> '+a.ask+'</p>'));
  const l=el('a','link','Άνοιγμα του βίντεο σε νέα καρτέλα'); l.href=a.url; l.target='_blank'; l.rel='noopener'; box.append(l); return box;}

let zoom=null;
function image(a){const box=shell(a,'Εικόνα'); const f=el('figure','fig'); const b=el('button','fig-btn'); b.setAttribute('aria-label','Μεγέθυνση εικόνας');
  const im=el('img'); im.src=a.src; im.alt=a.alt||a.title||''; im.loading='lazy'; b.append(im); f.append(b); if(a.cap)f.append(el('figcaption',null,a.cap));
  b.onclick=()=>{if(!zoom){zoom=el('div','zoom'); zoom.onclick=()=>zoom.hidden=true; document.body.append(zoom); document.addEventListener('keydown',e=>{if(e.key==='Escape')zoom.hidden=true;});}
    zoom.innerHTML=''; const z=el('img'); z.src=a.src; z.alt=im.alt; zoom.append(z,el('p',null,'Πατήστε οπουδήποτε για κλείσιμο')); zoom.hidden=false;};
  box.append(f); return box;}

function table(a){const box=shell(a,'Πίνακας'); const w=el('div','tw'); w.innerHTML='<table><thead><tr>'+a.head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+a.rows.map(r=>'<tr>'+r.map((c,i)=>i?'<td>'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
  box.append(w); if(a.note)box.append(el('p','note',a.note)); return box;}

/* ---------- charts ---------- */
function barsEl(vals,labels,hot,showVals){const w=el('div'); const c=el('div','chart'),x=el('div','xl'); const mx=Math.max(...vals);
  if(vals.length>8)x.classList.add('tight');
  vals.forEach((v,i)=>{c.append(el('div','b'+(hot&&hot.includes(i)?' hot':''),'<small>'+(showVals===false?'':fmt(v,2))+'</small><i style="height:'+(v/mx*100)+'%"></i>')); x.append(el('span',null,labels[i]));}); w.append(c,x); return w;}
function bars(a){const box=shell(a,'Γράφημα'); box.append(barsEl(a.vals,a.labels,a.hot,a.showVals)); if(a.text)box.append(el('div','fb info',a.text)); if(a.note)box.append(el('p','note',a.note)); return box;}
function stepbars(a){const box=shell(a,'Γράφημα'); const holder=el('div'),say=el('div','fb info'),btn=el('button','btn','Επόμενο βήμα'); btn.style.alignSelf='flex-start'; let k=1; const n=a.vals.length;
  const draw=()=>{holder.innerHTML=''; const w=barsEl(a.vals,a.labels,[n-1]); [...w.firstChild.children].forEach((b,i)=>{if(i>=k){$('i',b).style.height='0'; $('small',b).textContent='';}}); holder.append(w); say.textContent=a.texts[k-1]; btn.textContent=k<n?'Επόμενο βήμα':'Από την αρχή';};
  btn.onclick=()=>{k=k<n?k+1:1; draw();}; draw(); box.append(holder,say,btn); if(a.note)box.append(el('p','note',a.note)); return box;}
function tabbars(a){const box=shell(a,'Γράφημα'); const tabs=el('div','tabs'),holder=el('div'),say=el('div','fb info'); let k=0; const per=a.vals.length/a.stages.length;
  const draw=()=>{holder.innerHTML=''; const hot=[]; for(let j=0;j<per;j++)hot.push(per*k+j); const w=barsEl(a.vals,a.vals.map(()=>''),hot,a.showVals===true); const x=w.lastChild; x.className='xl'; x.innerHTML=''; a.stages.forEach(s=>x.append(el('span',null,s[0]))); holder.append(w);
    say.innerHTML='<b>'+a.stages[k][0]+'.</b> '+a.stages[k][1]; [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));};
  a.stages.forEach((s,i)=>{const b=el('button',null,s[0]); b.onclick=()=>{k=i; draw();}; tabs.append(b);});
  box.append(tabs,holder,say); if(a.note)box.append(el('p','note',a.note)); draw(); return box;}

/* ---------- simulators ---------- */
function leadsim(a){const box=shell(a,'Προσομοίωση');
  box.append(el('div','sim','<label>Χρόνος logistics: <span id="lv"></span><input type="range" id="ls-l" min="1" max="60" value="30"></label><label>Κύκλος παραγγελίας: <span id="cv"></span><input type="range" id="ls-c" min="0" max="60" value="5"></label>'));
  const tl=el('div','tl','<div class="row"><span>Χρόνος logistics</span><div class="track"><i id="tl-l" style="background:var(--blue)"></i></div></div><div class="row"><span>Κύκλος παραγγελίας</span><div class="track"><i id="tl-c" style="background:var(--ok)"></i></div></div><div class="row"><span>Κενό</span><div class="track"><i id="tl-g" style="background:var(--red)"></i></div></div>');
  const out=el('div','fb'); const pre=el('div','tabs'); box.append(tl,out,pre,el('p','note','Υποθετικές τιμές σε ημέρες, για την κατανόηση της έννοιας.'));
  const L=$('#ls-l',box),C=$('#ls-c',box);
  const up=()=>{const l=+L.value,c=+C.value,g=Math.max(0,l-c); $('#lv',box).textContent=l+' ημέρες'; $('#cv',box).textContent=c+' ημέρες';
    $('#tl-l',box).style.width=(l/60*100)+'%'; $('#tl-c',box).style.width=(c/60*100)+'%'; $('#tl-g',box).style.cssText='background:var(--red);width:'+(g/60*100)+'%;margin-left:'+(Math.min(c,l)/60*100)+'%';
    out.className='fb '+(g?'no':'ok'); out.innerHTML=g?'<b>Κενό '+g+' ημερών.</b> Η επιχείρηση πρέπει να ξεκινήσει πριν από την παραγγελία. Το κενό καλύπτεται με απόθεμα βάσει προβλέψεων.':'<b>Δεν υπάρχει κενό.</b> Ο πελάτης περιμένει όσο χρειάζεται η αλυσίδα. Η επιχείρηση μπορεί να παράγει μετά την παραγγελία, όπως η Dell.';};
  [['Ο πελάτης θέλει το προϊόν σήμερα',30,0],['Ο πελάτης περιμένει μερικές ημέρες',30,5],['Παραγωγή κατά παραγγελία',5,5]].forEach(p=>{const b=el('button',null,p[0]); b.onclick=()=>{L.value=p[1]; C.value=p[2]; up();}; pre.append(b);});
  L.oninput=C.oninput=up; up(); return box;}

/* unit cost = F/Q + V. Parameters come from the lesson: F, V, qmin, qmax, step, note */
function scale(a){const box=shell(a,'Προσομοίωση'); const F=a.F,V=a.V,q0=a.qmin,q1=a.qmax,W=560,H=220,px=44,py=16;
  const cmax=F/q0+V, X=q=>px+(q-q0)/(q1-q0)*(W-px-10), Y=c=>H-30-(c-V)/(cmax-V)*(H-30-py);
  let d=''; for(let q=q0;q<=q1;q+=a.step)d+=(d?'L':'M')+X(q).toFixed(1)+' '+Y(F/q+V).toFixed(1);
  box.append(el('div','sim','<label>Όγκος παραγωγής: <span id="sq"></span><input type="range" id="sc-q" min="'+q0+'" max="'+q1+'" step="'+a.step+'" value="'+q0+'"></label><div><div class="big" id="sc-c"></div><div class="hint" id="sc-x"></div></div>'));
  const sv=el('div'); sv.style.overflowX='auto'; const ticks=[V,(V+cmax)/2,cmax];
  sv.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;min-width:320px;height:auto" role="img" aria-label="Καμπύλη κόστους ανά μονάδα">'+ticks.map(c=>'<line x1="'+px+'" x2="'+(W-10)+'" y1="'+Y(c)+'" y2="'+Y(c)+'" stroke="var(--line)"/><text x="'+(px-8)+'" y="'+(Y(c)+4)+'" text-anchor="end">'+fmt(c,1)+' €</text>').join('')+[q0,(q0+q1)/2,q1].map((q,i)=>'<text x="'+X(q)+'" y="'+(H-8)+'" text-anchor="'+['start','middle','end'][i]+'">'+fmt(q)+'</text>').join('')+'<path d="'+d+'" fill="none" stroke="var(--blue)" stroke-width="3"/><circle id="sc-dot" r="7" fill="var(--red)"/></svg>';
  box.append(sv,el('p','note',a.note));
  const Q=$('#sc-q',box); const up=()=>{const q=+Q.value,c=F/q+V; $('#sq',box).textContent=fmt(q)+' μονάδες'; $('#sc-c',box).textContent=fmt(c,2)+' € ανά μονάδα';
    $('#sc-x',box).textContent='Σταθερό '+fmt(F/q,2)+' € + μεταβλητό '+fmt(V,2)+' €'; const dot=$('#sc-dot',box); dot.setAttribute('cx',X(q)); dot.setAttribute('cy',Y(c));};
  Q.oninput=up; up(); return box;}

function kpisim(a){const box=shell(a,'Προσομοίωση');
  box.append(el('div','sim','<label>Αποστολές του μήνα: <span id="k1v"></span><input type="range" id="kp-n" min="50" max="500" step="10" value="200"></label><label>Εμπρόθεσμες αποστολές: <span id="k2v"></span><input type="range" id="kp-o" min="0" max="500" step="5" value="180"></label><label>Φορτίο ανά δρομολόγιο (τόνοι, χωρητικότητα 24): <span id="k3v"></span><input type="range" id="kp-l" min="2" max="24" step="1" value="18"></label><label>Κόστος δρομολογίου 600 χλμ. (€): <span id="k4v"></span><input type="range" id="kp-c" min="300" max="1500" step="30" value="720"></label>'));
  const out=el('div','cards'); box.append(out,el('p','note','Υποθετικές τιμές, για εξάσκηση στον υπολογισμό των δεικτών.'));
  const g=id=>$('#'+id,box);
  const up=()=>{const n=+g('kp-n').value; g('kp-o').max=n; if(+g('kp-o').value>n)g('kp-o').value=n; const o=+g('kp-o').value,l=+g('kp-l').value,c=+g('kp-c').value;
    g('k1v').textContent=n; g('k2v').textContent=o; g('k3v').textContent=l; g('k4v').textContent=fmt(c);
    out.innerHTML='<div class="flip open"><strong>Εμπρόθεσμη παράδοση</strong><div class="big">'+fmt(o/n*100,1)+'%</div><span>'+o+' / '+n+' αποστολές</span></div><div class="flip open"><strong>Αξιοποίηση οχήματος</strong><div class="big">'+fmt(l/24*100,1)+'%</div><span>'+l+' / 24 τόνοι</span></div><div class="flip open"><strong>Κόστος ανά χιλιόμετρο</strong><div class="big">'+fmt(c/600,2)+' €</div><span>'+fmt(c)+' € / 600 χλμ.</span></div>';};
  ['kp-n','kp-o','kp-l','kp-c'].forEach(i=>g(i).oninput=up); up(); return box;}

const R={reveal,mcq,match,classify,branch,video,image,table,bars,stepbars,tabbars,leadsim,scale,kpisim};

/* ---------- pages ---------- */
function nav(i){const n=el('div','nav'); const p=el('button','btn ghost','← Προηγούμενο'); p.disabled=i===0; p.onclick=()=>open(i-1);
  const x=el('button','btn',i<U.length-1?'Επόμενο ερώτημα →':'Απολογισμός →'); x.onclick=()=>open(i+1); n.append(p,x); return n;}
function open(i){S.cur=i; save(); const m=$('#main'); m.innerHTML=''; const rail=$('#rail');
  [...rail.children].forEach((b,k)=>b.setAttribute('aria-current',k===i));
  const cur=rail.children[i]; if(cur&&rail.scrollWidth>rail.clientWidth)rail.scrollLeft=cur.offsetLeft-rail.offsetLeft-16;
  if(i>=U.length){finalPage(m); window.scrollTo(0,0); return;}
  const u=U[i]; m.append(el('div','q-head','<div class="eyebrow">Ερώτημα '+(i+1)+' από '+U.length+'</div><h2>'+u.q+'</h2><p>'+u.intro+'</p>'));
  u.acts.forEach((a,k)=>m.append(R[a.t](a,aid(i,k)))); m.append(nav(i)); refreshScore(); window.scrollTo(0,0);}
function finalPage(m){const pts=Object.values(S.done).reduce((s,v)=>s+v,0);
  m.append(el('div','q-head','<div class="eyebrow">Απολογισμός</div><h2>Τι κρατάμε από την ενότητα;</h2><p>Συγκεντρώσατε '+pts+' από '+TOTAL+' πόντους. Ένα σήμα απονέμεται όταν απαντηθούν όλες οι δραστηριότητες ενός ερωτήματος. Γίνεται χρυσό με επίδοση 80% και άνω.</p>'));
  const b=el('section','act'); b.append(el('h3',null,'Σήματα')); const g=el('div','badges');
  U.forEach((u,i)=>{const s=unitState(i); const gold=s.all&&(!s.max||s.got/s.max>=.8); g.append(el('div','badge'+(s.all?' got':'')+(gold?' gold':''),'<b>'+(s.all?(gold?'★':'✓'):'·')+'</b>'+u.badge+'<br>'+s.got+'/'+s.max));}); b.append(g); m.append(b);
  const s=el('section','act'); s.append(el('h3',null,'Σύνοψη'),el('ul','plain',LESSON.summary.map(x=>'<li><b>'+x[0]+'.</b> '+x[1]+'</li>').join(''))); m.append(s);
  if(LESSON.tasks){const t=el('section','act'); t.append(el('span','tag','Δραστηριότητα'),el('h3',null,LESSON.tasks.title||'Επιλέξτε μία άσκηση')); if(LESSON.tasks.intro)t.append(el('p','hint',LESSON.tasks.intro));
    const tabs=el('div','tabs'),say=el('div','story'); LESSON.tasks.items.forEach((x,i)=>{const bt=el('button',null,x[0]); bt.onclick=()=>{[...tabs.children].forEach((c,k)=>c.setAttribute('aria-pressed',k===i)); say.innerHTML='<p><b>'+x[0]+'.</b> '+x[1]+'</p>';}; tabs.append(bt);}); t.append(tabs,say); m.append(t); tabs.firstChild.click();}
  const r=el('section','act'); r.append(el('h3',null,'Βιβλιογραφικές αναφορές'),el('ol','refs',LESSON.refs.map(x=>'<li>'+x+'</li>').join(''))); m.append(r);
  const n=el('div','nav'); const p=el('button','btn ghost','← Πίσω στα ερωτήματα'); p.onclick=()=>open(U.length-1);
  const z=el('button','btn ghost','Μηδενισμός προόδου'); let armed=false; z.onclick=()=>{if(!armed){armed=true; z.textContent='Πατήστε ξανά για επιβεβαίωση'; return;} S={done:{},cur:0}; save(); open(0);}; n.append(p,z); m.append(n); refreshScore();}

U.forEach((u,i)=>{const b=el('button',null,'<span class="n">'+(i+1)+'</span><span>'+u.q+'</span>'); b.onclick=()=>open(i); $('#rail').append(b);});
{const b=el('button',null,'<span class="n">★</span><span>Απολογισμός και σήματα</span>'); b.onclick=()=>open(U.length); $('#rail').append(b);}
open(Math.min(S.cur||0,U.length));
showWho(); if(!WHO)gate(false);
})();
