// زيزكوكيز · الموارد البشرية والإجازات
// ملف لكل موظف، ورصيد إجازته السنوية، وتسجيل الإجازة والغياب مع حساب الخصم، وورقة إشعار للتوقيع، وملخص خصومات الشهر للرواتب.
// للمالك والمدير والمحاسبة فقط. البيانات تجي من دالة الخادم hr، وما تنحفظ في الجدول المشترك ولا في هذا الملف.
// يُحمَّل قبل الكود الرئيسي ويستخدم دواله المشتركة (SB, draft, esc, fmt, num, day, toast, render, printHTML, expMonName…) وقت التشغيل.
const HR_KIND={annual:{i:'🌴',t:'إجازة سنوية',en:'Annual leave'},absent:{i:'🚫',t:'غياب بدون عذر',en:'Unexcused absence'},excused:{i:'📝',t:'غياب بعذر',en:'Excused absence'},sick:{i:'🤒',t:'إجازة مرضية',en:'Sick leave'},unpaid:{i:'⏸️',t:'إجازة بدون راتب',en:'Unpaid leave'}};
/* deduction days for each day away; the person recording can change the result */
const HR_RATE={annual:1,absent:2,excused:0,sick:0,unpaid:1};
const HR_ST={pending:['بانتظار الاعتماد','prog'],approved:['معتمد','done'],rejected:['مرفوض',''],cancelled:['ملغي','']};
let HR=null,hrBusy=false,hrSaving=false;
const hrCan=()=>['owner','admin','accounting'].includes(myRole());
const hrOk=()=>hrCan()&&HR&&HR.who===ME&&!HR.bad;
const hrEmp=id=>HR.emps.find(e=>e.id===id);
const hrDays=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5)+1;
const hrIso=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
const hrDmy=s=>hrIso(s)?s.split('-').reverse().join('/'):'';
const hrMoney=v=>Number(num(v)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' ر.س';
const hrDayN=n=>n===1?'يوم واحد':n===2?'يومين':n>=3&&n<=10?fmt(n)+' أيام':fmt(n)+' يوم';
const hrPending=()=>hrOk()?HR.recs.filter(r=>r.status==='pending'):[];
function hrErr(d){const e=d&&d.error||'';return {role:'صلاحيتك ما تسمح بهذا',name:'اكتب اسم الموظف',dup:'فيه موظف مسجّل بنفس الاسم',date:'راجع التاريخ. وتاريخ النهاية ما يكون قبل البداية',num:'راجع الأجر وأيام الإجازة',emp:'اختر الموظف',kind:'اختر نوع الإجازة أو الغياب',count:'اكتب عدد الأيام المحسوبة',overlap:'فيه إجازة أو غياب مسجّل لنفس الموظف في هذا التاريخ',reason:'اكتب السبب',done:'هذا السجل انعمل له قرار من قبل',busy:'أحد عدّل السجل الآن. حدّث الصفحة وجرّب مرة ثانية',missing:'السجل غير موجود',auth:'انتهت الجلسة. سجّل الدخول من جديد'}[e]||'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية'}
async function hrCall(body){let {data,error}=await SB.functions.invoke('hr',{body});
  if(error){try{data=await error.context.json()}catch(e){data=null}}
  if(!data||!data.ok)throw data||{};
  HR={who:ME,at:Date.now(),emps:data.emps.sort((a,b)=>a.name.localeCompare(b.name,'ar')),recs:data.recs.sort((a,b)=>b.from.localeCompare(a.from)||b.createdAt-a.createdAt),suggest:data.suggest||[]};return data}
async function hrLoad(){if(hrBusy||!hrCan())return;hrBusy=true;const who=ME;
  try{await hrCall({action:'list'})}catch(e){if(!HR||HR.who!==who)HR={who,at:Date.now(),emps:[],recs:[],suggest:[],bad:hrErr(e)};else HR.at=Date.now()}
  finally{hrBusy=false;if(HR&&HR.who!==ME)HR=null;render()}}
function hrNeed(){if(hrCan()&&!hrBusy&&(!HR||HR.who!==ME||(!HR.bad&&Date.now()-HR.at>6e5)))setTimeout(hrLoad,0)}
/* balance = opening balance + what the year gives since that date − approved annual leave since that date */
function hrBal(e){if(!hrIso(e.balDate))return null;const t=todayISO(),n=Math.max(0,hrDays(e.balDate,t)-1),used=HR.recs.filter(r=>r.emp===e.id&&r.kind==='annual'&&r.status==='approved'&&r.from>=e.balDate).reduce((s,r)=>s+num(r.count),0);
  return{left:Math.round((num(e.balOpen)+num(e.leaveYear)*n/365-used)*10)/10,used}}
const hrMonth=mon=>{const a=mon+'-01',b=mon+'-31';return HR.recs.filter(r=>r.from<=b&&r.to>=a)};
/* a record that crosses two months is counted in the month it starts in */
const hrPay=mon=>HR.recs.filter(r=>r.status==='approved'&&r.from.startsWith(mon));
function hrIqama(){return HR.emps.filter(e=>!e.inactive&&hrIso(e.iqamaEnd)).map(e=>({e,n:hrDays(todayISO(),e.iqamaEnd)-1})).filter(x=>x.n<=60).sort((a,b)=>a.n-b.n)}
function hrRecCard(r){const K=HR_KIND[r.kind]||{i:'',t:r.kind},st=HR_ST[r.status]||[r.status,''],id=esc(r.id),off=r.status==='rejected'||r.status==='cancelled',boss=canDecide(),pend=r.status==='pending';
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${pend?'var(--warn)':off?'var(--line)':'var(--good)'}">
    <div class="sechead" style="margin:0"><b>${K.i} ${esc(r.name)} · ${K.t}</b><span class="chip ${st[1]}">${st[0]}</span></div>
    <span>${r.from===r.to?esc(expDayName(r.from)):`من ${esc(expDayName(r.from))} إلى ${esc(expDayName(r.to))}`} · ${hrDayN(r.days)}</span>
    <span class="muted" style="font-size:.9rem">${r.kind==='annual'?`ينقص من الرصيد: ${hrDayN(num(r.count))}`:num(r.count)?`الخصم: ${hrDayN(num(r.count))}${r.noWage?' · <b style="color:#b91c1c">الأجر غير مسجّل، فالمبلغ ما انحسب</b>':` × ${fmt(r.wageDay)} = <b>${hrMoney(r.amount)}</b>`}`:'بدون خصم من الراتب'} · سجّله ${esc(r.byName||'')}</span>
    ${r.note?`<span>📝 ${esc(r.note)}</span>`:''}${off&&r.reason?`<span style="color:#b91c1c">السبب: ${esc(r.reason)} · ${esc(r.decidedName||'')}</span>`:''}
    <div class="actions">${off?'':`<button type="button" class="sm" data-hrpaper="${id}">🖨️ ورقة للتوقيع</button>`}
      ${pend&&boss?`<button type="button" class="sm pri" data-hrok="${id}"${hrSaving?' disabled':''}>✓ اعتماد</button><button type="button" class="sm ghost" data-hrno="${id}"${hrSaving?' disabled':''}>✕ رفض</button>`:''}
      ${!off&&(boss&&!pend||!boss&&pend&&r.by===ME)?`<button type="button" class="sm ghost" data-hrcancel="${id}"${hrSaving?' disabled':''}>إلغاء السجل</button>`:''}</div></div>`}
function hrEmpForm(){const id=draft.hrEdit,e=id&&id!=='new'?hrEmp(id)||{}:{pay:'month',leaveYear:21,balDate:todayISO()},v=k=>esc(e[k]??''),f=(k,l,a)=>`<div class="fld"><label for="he-${k}">${l}</label><input id="he-${k}" value="${v(k)}" ${a||''}></div>`;
  return `<form class="entry card" id="fHrEmp" style="margin-bottom:12px;scroll-margin-top:190px"><h3 style="grid-column:1/-1;margin:0">${id==='new'?'➕ موظف جديد':'✏️ تعديل بيانات الموظف'}</h3>
    ${id==='new'&&HR.suggest.length?`<div style="grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap" role="group" aria-label="أسماء مقترحة">${HR.suggest.map(n=>`<button type="button" class="sm" data-hrname="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div>`:''}
    ${f('name','الاسم الكامل','required maxlength="80"')}${f('job','الوظيفة','maxlength="60"')}
    ${f('iqama','رقم الإقامة أو الهوية','inputmode="numeric" maxlength="20" autocomplete="off"')}${f('iqamaEnd','انتهاء الإقامة','type="date"')}
    ${f('join','تاريخ المباشرة','type="date"')}
    <div class="fld"><label for="he-pay">نوع الأجر</label><select id="he-pay"><option value="month"${e.pay!=='day'?' selected':''}>راتب شهري</option><option value="day"${e.pay==='day'?' selected':''}>أجر يومي</option></select></div>
    ${f('wage','الأجر (ر.س)','type="number" min="0" step="any" inputmode="decimal"')}${f('leaveYear','أيام الإجازة في السنة','type="number" min="0" max="90" step="any" inputmode="decimal"')}
    ${f('balOpen','رصيد الإجازة الحالي (يوم)','type="number" step="any" inputmode="decimal"')}${f('balDate','تاريخ هذا الرصيد','type="date"')}
    <p class="muted" style="grid-column:1/-1;margin:0;font-size:.88rem">اترك الرصيد فاضي إذا ما تعرفه. الراتب الشهري ينقسم على 30 لحساب أجر اليوم. الرصيد يزيد كل يوم حسب أيام السنة، وتنقص منه الإجازات السنوية المسجّلة من تاريخ الرصيد وبعده.</p>
    ${id!=='new'?`<label style="grid-column:1/-1;display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="he-inactive"${e.inactive?' checked':''} style="width:20px;height:20px"> ترك العمل (يختفي من القوائم وتبقى سجلاته)</label>`:''}
    <div class="actions" style="grid-column:1/-1"><button class="pri" type="submit" style="min-height:48px;flex:1"${hrSaving?' disabled':''}>${hrSaving?'⏳ جارٍ الحفظ…':'حفظ'}</button><button type="button" class="ghost" data-hredit="">إغلاق</button></div></form>`}
function hrEmpCard(e){const b=hrBal(e),out=HR.recs.find(r=>r.emp===e.id&&r.status==='approved'&&r.from<=todayISO()&&r.to>=todayISO());
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px${e.inactive?';opacity:.65':''}"><div class="sechead" style="margin:0"><b>${esc(e.name)}${e.job?` <small class="muted">· ${esc(e.job)}</small>`:''}</b>${e.inactive?'<span class="chip">ترك العمل</span>':out?`<span class="chip prog">${HR_KIND[out.kind].i} ${HR_KIND[out.kind].t} اليوم</span>`:''}</div>
    <span>رصيد الإجازة السنوية: <b${b&&b.left<0?' style="color:#b91c1c"':''}>${b?fmt(b.left)+' يوم':'غير محدد'}</b>${b&&b.used?` <span class="muted">· أخذ ${fmt(b.used)}</span>`:''}</span>
    <span class="muted" style="font-size:.88rem">${e.wage?`${e.pay==='day'?'أجر يومي':'راتب شهري'} ${hrMoney(e.wage)}`:'الأجر غير مسجّل'}${e.iqamaEnd?` · الإقامة تنتهي ${hrDmy(e.iqamaEnd)}`:''}</span>
    <div class="actions">${e.inactive?'':`<button type="button" class="sm pri" data-hrfor="${esc(e.id)}">＋ إجازة أو غياب</button>`}${canDecide()?`<button type="button" class="sm" data-hredit="${esc(e.id)}">✏️ البيانات</button>`:''}</div></div>`}
/* what the form will save, shown before saving */
function hrCalc(){const w=document.getElementById('hrCalc');if(!w)return;const e=hrEmp(val('hr-emp')),k=draft.hrKind,a=val('hr-from'),b=val('hr-to')||a;
  if(!e||!k||!hrIso(a)||!hrIso(b)||b<a){w.textContent='';return}
  const c=num(val('hr-count')),wd=e.wage?(e.pay==='day'?num(e.wage):num(e.wage)/30):0,L=hrBal(e);
  w.textContent=k==='annual'?`${hrDayN(hrDays(a,b))} · ينقص من الرصيد ${hrDayN(c)}${L?` · الباقي بعدها ${fmt(Math.round((L.left-c)*10)/10)} يوم`:' · رصيد الموظف غير محدد'}`:`${hrDayN(hrDays(a,b))} · ${!c?'بدون خصم':wd?`خصم ${hrDayN(c)} = ${hrMoney(Math.round(wd*c*100)/100)}`:`خصم ${hrDayN(c)}، والمبلغ ما ينحسب لأن أجر الموظف غير مسجّل`}`}
function hrAuto(){const el=document.getElementById('hr-count'),a=val('hr-from'),b=val('hr-to')||a;if(el&&draft.hrKind&&hrIso(a)&&hrIso(b)&&b>=a)el.value=hrDays(a,b)*HR_RATE[draft.hrKind];hrCalc()}
function vHr(){
  if(!hrCan())return '<div class="note">الموارد البشرية للإدارة والمحاسبة فقط.</div>';
  hrNeed();const head='<div class="sechead"><h2>👥 الموارد البشرية والإجازات</h2><span class="sub">تشوفها الإدارة والمحاسبة فقط</span></div>';
  if(!HR||HR.who!==ME)return head+'<div class="note">⏳ جارٍ التحميل…</div>';
  if(HR.bad)return head+`<div class="note">${esc(HR.bad)} <button type="button" class="sm" data-hrretry="1">إعادة المحاولة</button></div>`;
  const boss=canDecide(),act=HR.emps.filter(e=>!e.inactive),gone=HR.emps.filter(e=>e.inactive),t=todayISO(),mon=expMon(),M=hrMonth(mon),P=hrPending(),pay=hrPay(mon),live=M.filter(r=>r.status!=='pending'),out=HR.recs.filter(r=>r.status==='approved'&&r.from<=t&&r.to>=t),iq=hrIqama();
  const by={};pay.forEach(r=>{const o=by[r.emp]=by[r.emp]||{name:r.name,annual:0,abs:0,ded:0,amt:0,no:false};if(r.kind==='annual')o.annual+=num(r.count);else{o.abs+=num(r.days);o.ded+=num(r.count);o.amt+=num(r.amount);if(r.noWage)o.no=true}});
  const B=Object.values(by).sort((a,b)=>b.amt-a.amt),tot=B.reduce((s,o)=>s+o.amt,0);
  if(!draft.hrKind)draft.hrKind='annual';
  const form=act.length?`<section class="sec" id="hrNew" style="scroll-margin-top:190px"><h3>➕ تسجيل إجازة أو غياب</h3><form class="entry card" id="fHr">
    <div class="fld" style="grid-column:1/-1"><label for="hr-emp">الموظف</label><select id="hr-emp"><option value="">اختر الموظف</option>${act.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></div>
    <div class="fld" style="grid-column:1/-1"><label>النوع</label><div role="group" aria-label="النوع" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px">${Object.entries(HR_KIND).map(([k,x])=>`<button type="button" class="${draft.hrKind===k?'pri':''}" data-hrkind="${k}" aria-pressed="${draft.hrKind===k}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:70px;padding:6px 4px;font-size:.9rem;font-weight:700"><span style="font-size:1.5rem;line-height:1.1" aria-hidden="true">${x.i}</span>${x.t}</button>`).join('')}</div></div>
    <div class="fld"><label for="hr-from">من تاريخ</label><input id="hr-from" type="date" value="${esc(day)}"></div>
    <div class="fld"><label for="hr-to">إلى تاريخ</label><input id="hr-to" type="date" value="${esc(day)}"></div>
    <div class="fld"><label for="hr-count">${draft.hrKind==='annual'?'أيام تنقص من الرصيد':'أيام الخصم من الراتب'}</label><input id="hr-count" type="number" min="0" step="any" inputmode="decimal" value="${HR_RATE[draft.hrKind]}"></div>
    <div class="fld"><label for="hr-note">ملاحظة (اختياري)</label><input id="hr-note" maxlength="300"></div>
    ${draft.hrKind==='absent'?'<p class="muted" style="grid-column:1/-1;margin:0;font-size:.88rem">الغياب بدون عذر ينحسب اليوم بيومين، وتقدر تغيّر العدد.</p>':''}
    <div id="hrCalc" role="status" style="grid-column:1/-1;font-weight:700"></div>
    <div class="actions" style="grid-column:1/-1"><button class="pri" type="submit" style="min-height:50px;flex:1"${hrSaving?' disabled':''}>${hrSaving?'⏳ جارٍ الحفظ…':boss?'✓ حفظ':'📤 حفظ وإرسال للاعتماد'}</button></div></form></section>`:'';
  setTimeout(hrCalc,0);
  return `${head}
  <div class="kpis"><div class="kpi" style="--c:var(--accent)"><span class="lb">الموظفون</span><span class="v">${fmt(act.length)}</span><span class="s">على رأس العمل</span></div>
    <div class="kpi" style="--c:var(--warn)"><span class="lb">غير موجودين اليوم</span><span class="v">${fmt(new Set(out.map(r=>r.emp)).size)}</span><span class="s">${out.length?esc(out.map(r=>r.name).join('، ')):'الكل موجود'}</span></div>
    <div class="kpi" style="--c:var(--good)"><span class="lb">خصومات ${expMonName(mon)}</span><span class="v">${fmt(tot)}</span><span class="s">ر.س</span></div></div>
  ${iq.length?`<div class="note" style="border-inline-start:4px solid var(--warn)"><b>⚠️ إقامات قربت تنتهي</b>${iq.map(({e,n})=>`<div>${esc(e.name)} · ${hrDmy(e.iqamaEnd)} · ${n<0?`<b style="color:#b91c1c">منتهية من ${hrDayN(-n)}</b>`:n===0?'<b style="color:#b91c1c">تنتهي اليوم</b>':`باقي ${hrDayN(n)}`}</div>`).join('')}</div>`:''}
  ${P.length?`<section class="sec"><h3>⏳ بانتظار الاعتماد</h3>${P.map(hrRecCard).join('')}</section>`:''}
  ${form}
  <section class="sec"><div class="sechead"><h3>📅 سجلات ${expMonName(mon)}</h3>${pay.length?'<button type="button" class="sm" data-hrprint="1">🖨️ PDF الشهر</button>':''}</div>
    <div class="card" style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button type="button" class="sm" data-exmon="${expMonShift(mon,-1)}">→ السابق</button><b style="flex:1;text-align:center">${expMonName(mon)}</b><button type="button" class="sm" data-exmon="${expMonShift(mon,1)}"${mon>=expMonMax()?' disabled':''}>التالي ←</button></div>
    ${B.length?`<div class="tbl" style="margin-bottom:10px"><table><thead><tr><th>الموظف</th><th>إجازة سنوية</th><th>أيام غياب</th><th>أيام الخصم</th><th>مبلغ الخصم</th></tr></thead><tbody>${B.map(o=>`<tr><td>${esc(o.name)}</td><td>${fmt(o.annual)}</td><td>${fmt(o.abs)}</td><td>${fmt(o.ded)}</td><td>${o.no?'الأجر غير مسجّل':hrMoney(o.amt)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4">الإجمالي</td><td>${hrMoney(tot)}</td></tr></tfoot></table></div>`:''}
    ${live.length?live.map(hrRecCard).join(''):`<p class="muted">ما فيه إجازات أو غياب مسجّل في ${expMonName(mon)}.</p>`}</section>
  <section class="sec" id="hrEmps"><div class="sechead"><h3>👤 الموظفون</h3>${boss&&!draft.hrEdit?'<button type="button" class="sm pri" data-hredit="new">➕ موظف جديد</button>':''}</div>
    ${boss&&draft.hrEdit?hrEmpForm():''}${act.length?act.map(hrEmpCard).join(''):`<p class="muted">${boss?'أضف أول موظف، وبعدها تقدر تسجّل الإجازات والغياب.':'لسا ما انضاف موظفون. الإدارة تضيفهم من هنا.'}</p>`}
    ${gone.length?`<details class="card"><summary style="cursor:pointer">تركوا العمل · ${fmt(gone.length)}</summary><div style="display:flex;flex-direction:column;gap:8px;padding-top:10px">${gone.map(hrEmpCard).join('')}</div></details>`:''}</section>`}
/* the banner on top of every page for management while records wait */
function hrBanner(){if(!canDecide())return '';hrNeed();if(view==='hr')return '';const n=hrPending().length;if(!n)return '';
  return `<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--warn)">👥 ${fmt(n)} إجازة أو غياب بانتظار اعتمادك<a class="sm pri" href="#hr" style="padding:6px 12px;border-radius:8px;text-decoration:none">راجع الآن</a></div>`}
async function hrSend(body,msg,after){if(hrSaving)return;hrSaving=true;render();
  try{await hrCall(body);if(after)after();toast(msg)}catch(e){toast(hrErr(e))}finally{hrSaving=false;render()}}
function hrSaveRec(){const emp=val('hr-emp'),from=val('hr-from'),to=val('hr-to')||from,count=val('hr-count'),e=hrEmp(emp);
  if(!e){toast('اختر الموظف');return}
  if(!hrIso(from)||!hrIso(to)||to<from){toast(hrErr({error:'date'}));return}
  if(count===''||num(count)<0){toast(hrErr({error:'count'}));return}
  const L=hrBal(e);if(draft.hrKind==='annual'&&L&&num(count)>L.left&&!confirm(`رصيد ${e.name} ${fmt(L.left)} يوم، والإجازة ${fmt(num(count))}. تسجّلها ويصير الرصيد بالسالب؟`))return;
  hrSend({action:'saveRec',rec:{emp,kind:draft.hrKind,from,to,count:num(count),note:val('hr-note')}},canDecide()?'✓ انحفظ السجل':'✓ انحفظ وراح للاعتماد',()=>{clear(['hr-emp','hr-note']);draft.exMon=from.slice(0,7)<=expMonMax()?from.slice(0,7):expMon();draft.exMonDay=day})}
function hrSaveEmp(){const emp={id:draft.hrEdit==='new'?'':draft.hrEdit};['name','job','iqama','iqamaEnd','join','pay','wage','leaveYear','balOpen','balDate'].forEach(k=>emp[k]=val('he-'+k));
  const c=document.getElementById('he-inactive');emp.inactive=!!(c&&c.checked);
  if(!emp.name){toast('اكتب اسم الموظف');return}
  if(emp.balOpen!==''&&!emp.balDate)emp.balDate=todayISO();
  hrSend({action:'saveEmp',emp},'✓ انحفظت بيانات الموظف',()=>{draft.hrEdit=''})}
const HR_CSS='@page{size:A4 portrait;margin:14mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:13px;margin:0}.sub{color:#666}table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #bbb;padding:7px 9px;text-align:start}th{background:#f2e8da}td.n{text-align:center;white-space:nowrap}tr{break-inside:avoid}';
/* one sheet per record, Arabic and English, the same form the company already signs */
function hrPaper(id){const r=HR.recs.find(x=>x.id===id);if(!r)return;const e=hrEmp(r.emp)||{},K=HR_KIND[r.kind],one=r.from===r.to,ann=r.kind==='annual',c=num(r.count),line='____________________';
  const wd=s=>{const d=new Date(s+'T12:00:00');return[d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long'}),d.toLocaleDateString('en-US',{weekday:'long'})]},A=wd(r.from),Z=wd(r.to);
  const money=Number(num(r.amount)).toLocaleString('en-US',{minimumFractionDigits:2}),dn=n=>`${n} ${n===1?'day':'days'}`;
  const rows=[['Employee name','اسم الموظف',esc(e.name||r.name)],['ID / Iqama No.','رقم الإقامة أو الهوية',esc(e.iqama)||line],[one?'Date':'Dates',one?'التاريخ':'التواريخ',one?hrDmy(r.from):`<span dir="ltr">${hrDmy(r.from)} – ${hrDmy(r.to)}</span>`],[one?'Day':'Days',one?'اليوم':'الأيام',one?`${A[0]}<br><small dir="ltr" style="display:inline-block">${A[1]}</small>`:`${A[0]} – ${Z[0]} (${hrDayN(r.days)})<br><small dir="ltr" style="display:inline-block">${A[1]} – ${Z[1]} (${dn(r.days)})</small>`],['Type','النوع',`${K.t}<br><small dir="ltr" style="display:inline-block">${K.en}</small>`]];
  if(ann)rows.push(['Leave days used','الأيام المحسوبة من الإجازة',`${hrDayN(c)}<br><small dir="ltr" style="display:inline-block">${dn(c)}</small>`]);
  if(!ann&&c)rows.push(['Daily wage','الأجر اليومي',r.noWage?line:`${fmt(r.wageDay)} ريال<br><small dir="ltr" style="display:inline-block">SAR</small>`],['Days deducted','أيام الخصم',`${hrDayN(c)}<br><small dir="ltr" style="display:inline-block">${dn(c)}</small>`]);
  rows.push(['Salary deduction','الخصم من الراتب',ann||!c?'<b>بدون خصم</b><br><small dir="ltr" style="display:inline-block">No deduction</small>':r.noWage?line:`<b>${money} ريال</b><br><small dir="ltr" style="display:inline-block">SAR</small>`]);
  const pAr=one?`يوم ${A[0]} الموافق ${hrDmy(r.from)}`:`من ${hrDmy(r.from)} إلى ${hrDmy(r.to)}`,pEn=one?`on ${A[1]} ${hrDmy(r.from)}`:`from ${hrDmy(r.from)} to ${hrDmy(r.to)}`;
  const ar=ann?`تم تسجيل إجازة سنوية للموظف المذكور أعلاه ${pAr}، ويُحتسب من رصيد الإجازة السنوية ${hrDayN(c)} بدون خصم من الراتب.`:`تم تسجيل ${K.t} للموظف المذكور أعلاه ${pAr}، ${!c?'بدون خصم من الراتب.':r.noWage?`ويُحتسب خصم ${hrDayN(c)} من الراتب.`:`ويُحتسب خصم ${hrDayN(c)} بمبلغ ${money} ريال.`}`;
  const en=ann?`Annual leave is recorded for the above employee ${pEn}. ${dn(c)} counted from the annual leave balance, with no salary deduction.`:`${K.en} is recorded for the above employee ${pEn}. ${!c?'No salary deduction.':r.noWage?`Deduction: ${dn(c)}.`:`Deduction: ${dn(c)}, ${money} SAR.`}`;
  const sig=(a,b)=>`<div style="flex:1;text-align:center"><b>${b}</b><br><b>${a}</b><div style="margin:44px auto 8px;border-top:1px solid #444;width:70%"></div><small>Date / التاريخ: <span dir="ltr">____ / ____ / ______</span></small></div>`;
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${ann||r.kind==='sick'||r.kind==='unpaid'?'إشعار إجازة':'إشعار غياب'} - ${esc(r.name)} - ${esc(r.from)}</title><style>${HR_CSS}small{color:#666}</style></head><body>
  <div style="text-align:center;border-bottom:2px solid #8B5E3C;padding-bottom:10px"><img src="${LOGO_SRC}" alt="" style="width:76px;height:76px;object-fit:contain"><div style="font-size:18px;font-weight:700">مؤسسة امداد الحلوي للحلويات</div><div dir="ltr" style="font-weight:700">Imdad Al-Halawi Sweets Est.</div>
  <div style="font-size:21px;font-weight:700;color:#8B5E3C;margin-top:10px">${ann||r.kind==='sick'||r.kind==='unpaid'?'إشعار إجازة موظف<br><span style="font-size:16px">Employee Leave Notice</span>':'إشعار غياب موظف<br><span style="font-size:16px">Employee Absence Notice</span>'}</div></div>
  <table style="margin-top:18px">${rows.map(([x,y,z])=>`<tr><th style="width:30%">${y}</th><td class="n">${z}</td><th dir="ltr" style="width:30%;text-align:left">${x}</th></tr>`).join('')}</table>
  ${r.note?`<p><b>ملاحظة:</b> ${esc(r.note)}</p>`:''}<p style="font-size:14px;line-height:1.8">${ar}</p><p dir="ltr" style="text-align:left;line-height:1.6">${en}</p>
  ${r.status==='pending'?'<p style="color:#b45309"><b>بانتظار اعتماد الإدارة</b></p>':''}
  <div style="display:flex;gap:20px;margin-top:36px">${sig('توقيع الموظف','Employee signature')}${sig('توقيع المدير','Manager signature')}</div></body></html>`)}
function hrPrintMonth(){const mon=expMon(),L=hrPay(mon).slice().sort((a,b)=>a.name.localeCompare(b.name,'ar')||a.from.localeCompare(b.from));if(!L.length)return;const no=L.some(r=>r.noWage);
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>إجازات وغياب ${esc(mon)}</title><style>${HR_CSS}body{font-size:11px}</style></head><body>${brandHead('زيزكوكيز · الإجازات والغياب',`${expMonName(mon)} · المعتمد فقط`)}
  <table><tr><th>#</th><th>الموظف</th><th>النوع</th><th>من</th><th>إلى</th><th>الأيام</th><th>من الرصيد</th><th>أيام الخصم</th><th>مبلغ الخصم</th><th>ملاحظة</th></tr>${L.map((r,i)=>`<tr><td class="n">${i+1}</td><td>${esc(r.name)}</td><td>${HR_KIND[r.kind].t}</td><td class="n">${hrDmy(r.from)}</td><td class="n">${hrDmy(r.to)}</td><td class="n">${fmt(r.days)}</td><td class="n">${r.kind==='annual'?fmt(r.count):'—'}</td><td class="n">${r.kind==='annual'?'—':fmt(r.count)}</td><td class="n">${r.noWage?'الأجر غير مسجّل':hrMoney(r.amount)}</td><td>${esc(r.note||'')}</td></tr>`).join('')}
  <tr><th colspan="8">إجمالي الخصومات</th><td class="n"><b>${hrMoney(L.reduce((s,r)=>s+num(r.amount),0))}</b></td><td></td></tr></table>${no?'<p>الإجمالي ما يشمل السجلات اللي أجر موظفها غير مسجّل.</p>':''}</body></html>`)}
/* this module's own events */
document.addEventListener('submit',e=>{if(e.target.id==='fHr'){e.preventDefault();hrSaveRec()}else if(e.target.id==='fHrEmp'){e.preventDefault();hrSaveEmp()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='hr-from'){const b=document.getElementById('hr-to');if(b&&(!b.value||b.value<t.value))b.value=t.value;hrAuto()}else if(t.id==='hr-to')hrAuto();else if(t.id==='hr-emp')hrCalc()});
document.addEventListener('input',e=>{if(e.target.id==='hr-count')hrCalc()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.hrkind){draft.hrKind=d.hrkind;render();hrAuto();return}
  if(d.hrretry){HR=null;render();return}
  if('hredit' in d){draft.hrEdit=d.hredit;skipRestore=true;render();const f=document.getElementById('fHrEmp');if(f)f.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(d.hrname){const n=document.getElementById('he-name');if(n){n.value=d.hrname;n.focus()}return}
  if(d.hrfor){const s=document.getElementById('hr-emp');if(s){s.value=d.hrfor;hrCalc();document.getElementById('hrNew').scrollIntoView({block:'start',behavior:'smooth'})}return}
  if(d.hrpaper){hrPaper(d.hrpaper);return}
  if(d.hrprint){hrPrintMonth();return}
  if(d.hrok){hrSend({action:'decide',id:d.hrok,ok:true},'✓ تم الاعتماد');return}
  if(d.hrno){const reason=(prompt('سبب الرفض؟')||'').trim();if(reason)hrSend({action:'decide',id:d.hrno,ok:false,reason},'تم الرفض');return}
  if(d.hrcancel){const reason=(prompt('سبب إلغاء السجل؟')||'').trim();if(reason)hrSend({action:'cancel',id:d.hrcancel,reason},'تم إلغاء السجل')}});
