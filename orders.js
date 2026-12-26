// زيزكوكيز · تسجيل طلب المندوب
// الطلب الواحد فيه أكثر من صنف: يضيف الأصناف، ثم يراجعها، ثم يؤكد فتُسجَّل كلها دفعة واحدة برقم طلب متسلسل لكل مندوب.
// كل صنف يبقى سجلًا مستقلًا في orders (نفس الشكل السابق)، ويجمعها oid (الطلب) و ono (رقمه) و line (ترتيب الصنف).
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة وقت التشغيل.
const ordLines=()=>draft.ordLines&&draft.ordLines.length?draft.ordLines:(draft.ordLines=[{p:'',q:'',n:''}]);
const ordMyRep=()=>myRole()==='rep'&&myAssign()&&myAssign().rep?String(myAssign().rep):'';
const ordRep=()=>ordMyRep()||draft.ordRep||'';
const ordNextNo=rep=>S.orders.reduce((a,x)=>String(x.user||'')===String(rep)?Math.max(a,num(x.ono)):a,0)+1;
const ordUnit=p=>p?((p.contents||[]).length?'بوكس':p.unit||''):'';
const ordChip=x=>x.ono?`<br><span class="chip new" style="font-size:.75rem">طلب ${fmt(x.ono)}</span>`:'';
const ordSteps=n=>`<div class="actions" style="gap:6px;grid-column:1/-1">${['الأصناف','المراجعة والتأكيد'].map((t,i)=>`<span class="chip ${i===n?'new':i<n?'done':''}">${i+1}. ${t}</span>`).join('')}</div>`;
function vOrderForm(){
  const L=ordLines(),rep=ordRep();
  if(draft.ordStep==='review'){
    return `<div class="card" style="display:flex;flex-direction:column;gap:12px;border:2px solid var(--accent)">${ordSteps(1)}
      <div class="sechead" style="margin:0"><h3>راجع الطلب قبل التسجيل</h3><span class="sub">طلب رقم ${fmt(ordNextNo(rep))} · ${esc(userName(rep))} · ${esc(dayLabel(day))}</span></div>
      ${tbl('<th>#</th><th>الصنف</th><th class="n">الكمية</th><th>ملاحظة</th>',L.map((l,i)=>{const p=byId('products',l.p);return `<tr><td>${i+1}</td><td><b>${esc(pName(l.p))}</b></td><td class="n"><b>${fmt(num(l.q))}</b> <span class="muted">${esc(ordUnit(p))}</span></td><td class="wrap">${esc(l.n)||'<span class="muted">—</span>'}</td></tr>`}),`<td></td><td>عدد الأصناف</td><td class="n">${fmt(L.length)}</td><td></td>`,'')}
      <div class="actions"><button type="button" class="pri wr" id="ordConfirm">✓ تأكيد وتسجيل الطلب</button><button type="button" id="ordBack">رجوع للتعديل</button></div></div>`}
  const prods=sortByName(S.products);
  return `<form class="entry card" id="fOrder">${ordSteps(0)}
    <div class="fld" style="grid-column:1/-1;max-width:340px"><label for="o-c">المندوب</label><select id="o-c" required>${ordMyRep()?`<option value="${esc(rep)}" selected>${esc(userName(rep))}</option>`:userOptions().replace(`value="${esc(rep)}"`,`value="${esc(rep)}"${rep?' selected':''}`)}</select></div>
    <div class="lines" style="grid-column:1/-1;display:flex;flex-direction:column;gap:10px">${L.map((l,i)=>{const p=byId('products',l.p);return `<div class="line" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><b class="muted" style="min-width:20px">${i+1}</b>
      <select id="ol-p-${i}" data-ol="${i}" data-k="p" aria-label="الصنف ${i+1}" style="flex:2 1 200px;min-width:0">${opt(prods,l.p,'اختر الصنف')}</select>
      <input id="ol-q-${i}" data-ol="${i}" data-k="q" type="number" step="any" min="0" inputmode="decimal" placeholder="الكمية" value="${esc(l.q)}" aria-label="كمية الصنف ${i+1}" style="width:100px"><span class="u">${esc(ordUnit(p))}</span>
      <input id="ol-n-${i}" data-ol="${i}" data-k="n" placeholder="ملاحظة (اختياري)" value="${esc(l.n)}" aria-label="ملاحظة الصنف ${i+1}" style="flex:1 1 140px;min-width:0">
      ${L.length>1?`<button type="button" class="sm ghost" data-olrm="${i}" aria-label="إزالة الصنف ${i+1}">✕</button>`:''}</div>`}).join('')}</div>
    <div class="actions" style="grid-column:1/-1"><button type="button" id="ordAdd">+ إضافة صنف</button><button class="pri" type="submit">التالي: مراجعة الطلب</button></div>
  </form>`}
/* step 1 → 2: every line needs a product and a quantity; untouched lines are dropped */
function ordReview(){
  if(!ordMyRep())draft.ordRep=val('o-c');
  if(!ordRep()){toast('اختر المندوب صاحب الطلب');return}
  const L=ordLines().filter(l=>l.p||String(l.q).trim()||String(l.n).trim());
  if(!L.length){toast('أضف صنفًا واحدًا على الأقل');return}
  const bad=ordLines().findIndex(l=>(l.p||String(l.q).trim()||String(l.n).trim())&&(!l.p||!(num(l.q)>0)));
  if(bad>=0){toast(`الصنف رقم ${bad+1}: اختر الصنف واكتب كمية أكبر من صفر`);return}
  const dup=L.find((l,i)=>L.findIndex(k=>k.p===l.p)!==i);
  if(dup){toast(`"${pName(dup.p)}" مكرر في الطلب. اجمع الكمية في سطر واحد`);return}
  draft.ordLines=L;draft.ordIds=L.map(()=>uid());draft.ordOid=uid();draft.ordStep='review';skipRestore=true;render()}
/* step 2 → saved: all lines go in one insert, so the order is saved whole or not at all */
async function ordSave(b){
  if(!canWrite||!canDo('orders')){toast('صلاحيتك لا تسمح بتسجيل الطلبات');return}
  let d=day,w=orderWindow(d);if(w==='closed'){d=nextOpenDay();w=orderWindow(d)}
  const rep=ordRep(),L=ordLines(),now=Date.now(),ono=ordNextNo(rep);
  const rows=L.map((l,i)=>({id:draft.ordIds[i],date:d,productId:l.p,qty:num(l.q),user:rep,note:String(l.n||'').trim(),status:'new',window:w==='on'?'on':'late',approval:w==='on'?'':'pending',createdBy:ME||'',oid:draft.ordOid,ono,line:i+1,createdAt:now+i,updatedAt:now}));
  b.disabled=true;b.textContent='⏳ جارٍ التسجيل…';
  const {data,error}=await SB.from('docs').insert(rows.map(r=>({col:'orders',id:r.id,data:r}))).select();
  /* the same ids are reused on a retry, so a duplicate-key answer means the first try did reach the server */
  if(error&&error.code!=='23505'||!error&&(!data||data.length!==rows.length)){handleErr(error);render();return}
  if(data)data.forEach(r=>applyRow(r));
  draft.ordLines=null;draft.ordRep='';draft.ordStep='';draft.ordIds=null;draft.ordOid='';skipRestore=true;
  const moved=d!==day;if(moved){day=d;$('#day').value=d}
  render();
  toast(`تم تسجيل الطلب رقم ${ono} (${rows.length} صنف) ${w==='on'?'ودخل حسبة الإنتاج آليًا':'متأخر، وينتظر موافقة الإنتاج'}${moved?' · انتقل إلى '+dayLabel(d)+' لأن اليوم مغلق':''}`)}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.ol!==undefined){const l=ordLines()[+t.dataset.ol];if(l)l[t.dataset.k]=t.value}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='o-c'){draft.ordRep=t.value;return}
  if(t.dataset&&t.dataset.ol!==undefined&&t.dataset.k==='p'){const l=ordLines()[+t.dataset.ol];if(l){l.p=t.value;render()}}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='ordAdd'){ordLines().push({p:'',q:'',n:''});render();const el=document.getElementById('ol-p-'+(ordLines().length-1));if(el)el.focus();return}
  if(b.dataset.olrm!==undefined){ordLines().splice(+b.dataset.olrm,1);reindex('ol');render();return}
  if(b.id==='ordBack'){draft.ordStep='';skipRestore=true;render();return}
  if(b.id==='ordConfirm'){ordSave(b);return}
  if(b.dataset.apprb){approveAllOrders(b,onDay('orders',day).filter(x=>x.oid===b.dataset.apprb&&ordAppr(x)==='pending'))}});
/* ---------- reminders: the rep before the 6:00 cut-off, the management about reps who registered nothing ---------- */
/* evening from 8 pm (for tomorrow) until 6 am: "before"; 6 am to 8 pm: today's cut-off has passed. Friday is off */
function ordPhase(ts){const n=new Date(ts||Date.now()),h=n.getHours(),t=todayISO();
  if(h>=20)return null; /* reminders for a day start at midnight */
  const r=h<CUT_ON?{d:t,k:'before'}:{d:t,k:h<CUT_LATE?'late':'closed'};
  return isWorkDay(r.d)?{...r,h}:null}
const ordHas=(rep,d)=>S.orders.some(o=>o.date===d&&String(o.user||'')===String(rep));
/* reps with an app account; without access to the accounts list, whoever ordered in the last two weeks */
function ordReps(){const a=[...new Set(PROFILES.filter(p=>p.role==='rep'&&p.rep).map(p=>String(p.rep)))];if(a.length)return a;
  const f=shiftDay(todayISO(),-14);return [...new Set(S.orders.filter(o=>o.date>=f&&o.user).map(o=>String(o.user)))]}
const ordMissing=d=>ordReps().filter(r=>!ordHas(r,d));
const ordWaMsg=(r,k)=>`السلام عليكم ${raFirst(r)}، ما وصلنا طلبك اليومي في التطبيق. ${k==='closed'?'انتهى وقت تسجيل طلبات اليوم.':'سجّله الآن، التسجيل المتأخر يُغلق الساعة 4:00 مساءً.'}`;
function ordBanner(){return ordLateBanner()+ordDayBanner()}
function ordDayBanner(){const P=ordPhase();if(!P)return '';
  const box=(c,x)=>`<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--${c})">${x}</div>`;
  if(myRole()==='rep'){const r=myRep();if(!r||ordHas(r,P.d)||P.k==='closed')return '';
    const go=view==='orders'?'':'<a class="sm pri" href="#orders" style="padding:6px 12px;border-radius:8px;text-decoration:none">سجّل الطلب</a>';
    return P.k==='before'?box('warn',`⏰ سجّل طلبات ${esc(dayLabel(P.d))} قبل الساعة 6:00 صباحًا${notifBtn()}${go}`):box('bad',`⚠️ ما سجّلت طلبات اليوم. تقدر تسجّلها متأخرة لين الساعة 4:00 مساءً${go}`)}
  if(!canDecide()||P.k==='before')return '';const M=ordMissing(P.d);if(!M.length)return '';
  return box('bad',`<span>🔔 ما سجّلوا الطلبات اليومية لليوم: ${esc(M.map(userName).join('، '))}</span><span class="actions">${notifBtn()}${M.map(r=>`<a class="sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(ordWaMsg(r,P.k))}" style="padding:6px 12px;border-radius:8px;text-decoration:none;border:1px solid var(--line)">واتساب · ${esc(raFirst(r))}</a>`).join('')}</span>`)}
/* phone notifications while the app is open: each stage once a day on this device */
function ordAlert(){if(LOCKED||mode!=='cloud'||!MYPROFILE)return;const P=ordPhase();if(!P)return;
  let stage='',title='',body='';
  if(myRole()==='rep'){const r=myRep();if(!r||ordHas(r,P.d)||P.k==='closed')return;
    stage=P.k==='late'?'late':P.h>=4&&P.h<CUT_ON?'last':'first';title=stage==='late'?'⚠️ ما سجّلت طلبات اليوم':stage==='last'?'⏰ باقي وقت قليل على إغلاق الطلبات':'⏰ لا تنسَ تسجيل الطلبات';
    body=stage==='late'?'تقدر تسجّلها متأخرة لين الساعة 4:00 مساءً':`سجّل طلبات ${dayLabel(P.d)} قبل الساعة 6:00 صباحًا`}
  else if(canDecide()&&P.k!=='before'){const M=ordMissing(P.d);if(!M.length)return;stage='mgr';title='🔔 مناديب ما سجّلوا الطلبات اليومية';body=M.map(userName).join('، ')}
  else return;
  const key='ordAlert',tag=stage+'-'+P.d;let seen=[];try{seen=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){}if(seen.includes(tag))return;
  if(('Notification' in window)&&Notification.permission==='granted'&&navigator.serviceWorker){
    navigator.serviceWorker.ready.then(r=>r.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'ord-'+tag,data:{url:stage==='mgr'?'./':'./#orders'}})).catch(()=>{});
    try{localStorage.setItem(key,JSON.stringify([...seen,tag].slice(-12)))}catch(e){}}}
setInterval(()=>{try{ordAlert();ordLateAlert()}catch(e){}},5*60e3);
/* ---------- orders registered after 6:00: production is told at once, and a banner stays until they are approved or rejected ---------- */
function ordLate(){const G={};S.orders.forEach(x=>{if(x.date>=todayISO()&&x.window==='late'&&ordAppr(x)==='pending'){const k=x.oid||x.id;(G[k]=G[k]||{k,x,n:0,mine:true}).n++;if(x.createdBy!==ME)G[k].mine=false}});return Object.values(G)}
const ordLateTxt=g=>`${reqName(g.x)||'بدون مندوب'}${g.x.ono?` · طلب ${fmt(g.x.ono)}`:''} · ${fmt(g.n)} صنف${g.x.createdAt?` · ${timeOf(g.x.createdAt)}`:''}`;
function ordLateBanner(){if(!canDo('approve'))return '';const L=ordLate();if(!L.length)return '';
  return `<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--bad)"><span>⏰ ${fmt(L.length)} طلب متأخر بعد الساعة 6:00 بانتظار موافقة الإنتاج:<br>${L.map(g=>esc(ordLateTxt(g))).join('<br>')}</span><span class="actions">${notifBtn()}${view==='orders'&&L.some(g=>g.x.date===day)?'':`<button type="button" class="sm pri" data-ordlate="${esc(L[0].x.date)}">افتح الطلبات</button>`}</span></div>`}
/* each late order is announced once on this device; all lines of one order arrive together, so the call waits a moment */
let ordLateT=0;const ordLateSoon=()=>{clearTimeout(ordLateT);ordLateT=setTimeout(()=>{try{ordLateAlert()}catch(e){}},1200)};
function ordLateAlert(){if(LOCKED||mode!=='cloud'||!MYPROFILE||!canDo('approve'))return;
  const key='ordLateSeen';let seen=[];try{seen=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){}
  const N=ordLate().filter(g=>!g.mine&&!seen.includes(g.k));if(!N.length)return;
  try{localStorage.setItem(key,JSON.stringify([...seen,...N.map(g=>g.k)].slice(-60)))}catch(e){}
  const title=N.length>1?`⏰ ${N.length} طلبات متأخرة بعد الساعة 6:00`:'⏰ طلب متأخر بعد الساعة 6:00',body=N.map(ordLateTxt).join('\n')+'\nبانتظار موافقة الإنتاج';
  toast(title+' · '+ordLateTxt(N[0]));beep();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
  if(('Notification' in window)&&Notification.permission==='granted'&&navigator.serviceWorker)
    navigator.serviceWorker.ready.then(r=>r.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'late-'+N[0].k,data:{url:'./#orders'}})).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ordlate]');if(!b)return;
  day=b.dataset.ordlate;$('#day').value=day;view='orders';history.replaceState(null,'','#orders');render();window.scrollTo({top:0})});
