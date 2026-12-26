// زيزكوكيز · المصروفات اليومية
// الموظف يسجّل المصروف (النوع والمبلغ ومن وين اندفع وصورة الفاتورة)، الإدارة تراجعه وتعتمده،
// وعند الاعتماد يتسجّل في دفترة على حساب المصروف الصحيح بنفس تاريخه. المرفوض ما يتسجّل.
// كل الكتابة تتم عبر دالة الخادم daftra-expense، ومفتاح دفترة ما يوصل للمتصفح.
// يُحمَّل قبل الكود الرئيسي ويستخدم دواله المشتركة (S, SB, draft, esc, fmt, num, day, toast, render, purPick, purFile, picOpen…) وقت التشغيل.
const EXP_SUBMIT=['owner','admin','accounting','rep','production'],EXP_ALL=['owner','admin','accounting'];
/* k must match the server's list; fin = management and accounting only */
const EXP_TYPES=[
  {k:'fuel',i:'⛽',t:'وقود وغسيل سيارة'},{k:'car',i:'🚗',t:'مصاريف سيارات'},{k:'maint',i:'🔧',t:'صيانة وإصلاح'},{k:'util',i:'💡',t:'كهرباء ومياه'},
  {k:'net',i:'📶',t:'هاتف وإنترنت'},{k:'buffet',i:'☕',t:'بوفيه'},{k:'tools',i:'🧤',t:'أدوات مستهلكة'},{k:'office',i:'🖨️',t:'مكتبية ومطبوعات'},
  {k:'travel',i:'🧳',t:'سفر وتنقلات'},{k:'fees',i:'🧾',t:'رسوم واشتراكات'},{k:'staff',i:'🦺',t:'أدوات للموظفين'},{k:'iqama',i:'🪪',t:'إقامات وتأشيرات',fin:1},
  {k:'agent',i:'🗂️',t:'أتعاب معقبين',fin:1},{k:'ads',i:'📣',t:'دعاية وإعلان',fin:1},{k:'carrent',i:'🚐',t:'إيجار سيارة',fin:1},{k:'rent',i:'🏢',t:'إيجار',fin:1},
  {k:'advance',i:'👤',t:'سلفة موظف',fin:1},{k:'other',i:'❓',t:'نوع آخر'}];
const EXP_SRC={cash:'💵 الخزينة الأساسية',bank:'🏦 بنك الراجحي',visa:'💳 فيزة الراجحي',box1:'👛 صندوق مندوب 1',box2:'👛 صندوق مندوب 2',mybox:'👛 صندوقي'};
const EXP_ST={pending:['بانتظار اعتماد الإدارة','prog'],posting:['تأكد من دفترة قبل أي تسجيل','prog'],approved:['معتمد · تسجّل في دفترة','done'],rejected:['مرفوض','']};
let expBusy=false,EXP_ADV=null,expAdvBusy=false;const expRowBusy=new Set();
const expCan=()=>EXP_SUBMIT.includes(myRole()),expAll=()=>EXP_ALL.includes(myRole());
const expMoney=v=>fmt(Math.round(num(v)*100)/100)+' ر.س';
const expType=k=>EXP_TYPES.find(t=>t.k===k)||{i:'❓',t:'نوع آخر'};
const expTypes=()=>EXP_TYPES.filter(t=>!t.fin||expAll());
const expSrcs=()=>myRole()==='rep'?['mybox','bank']:expAll()?['cash','bank','visa','box1','box2']:['cash','bank'];
const expPending=()=>S.expenses.filter(x=>x.status==='pending');
const expSum=L=>L.reduce((s,x)=>s+num(x.amount),0);
const expName=x=>(x.hist&&!x.type?x.tname:expType(x.type).t)+(x.person?' · '+x.person:'');
const DAFTRA_EXP_URL=id=>`https://wwwsalh112233442025.daftra.com/owner/expenses/view/${encodeURIComponent(id)}`;
function expErr(d){const e=d&&d.error||'';
  return e==='no_key'?'مفتاح دفترة غير محفوظ':e==='role'?'صلاحيتك ما تسمح بهذا':e==='date'?'تاريخ المصروف غير صحيح أو في المستقبل':e==='amount'?'اكتب المبلغ':e==='type'?'اختر نوع المصروف':e==='person'?'اختر الموظف صاحب السلفة':e==='src'?'اختر من وين اندفع':e==='note'?'اكتب وش المصروف في الملاحظة':e==='photo'?'تعذّرت قراءة الصورة. اختر صورة أو PDF':e==='size'?'الملف كبير جدًا (الحد 8 ميقا)':e==='done'?'هذا المصروف انعمل له اعتماد أو رفض من قبل':e==='reason'?'اكتب سبب الرفض':e==='unsure'?'ما تأكد التسجيل. راجع المصروفات في دفترة قبل أي تسجيل جديد':/daftra/.test(e)?'دفترة رفضت التسجيل: '+e.replace(/^Error:\s*/,'').slice(0,160):'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية'}
async function expFail(error,data){if(data&&data.error)return expErr(data);try{return expErr(await error.context.json())}catch(e){return expErr()}}
/* the names for an advance come from the server, for management and accounting only */
async function expAdvLoad(){if(EXP_ADV||expAdvBusy)return;expAdvBusy=true;
  try{const {data,error}=await SB.functions.invoke('daftra-expense',{body:{action:'lookups'}});EXP_ADV=!error&&data&&data.ok?data.people:null;if(!EXP_ADV)toast('تعذّر تحميل أسماء الموظفين')}catch(e){toast(expErr())}finally{expAdvBusy=false;render()}}
const expPeople=(id,cur)=>`<select id="${id}" aria-label="الموظف"><option value="">${EXP_ADV?'اختر الموظف':expAdvBusy?'جارٍ تحميل الأسماء…':'الموظف'}</option>${(EXP_ADV||[]).map(p=>`<option value="${esc(p.id)}"${String(cur||'')===String(p.id)?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`;
/* what is already recorded in Daftra: read only, for management and accounting; records that came from this app are not repeated */
let EXP_HIST=null,expHistBusy=false;
const EXP_TREAS={1:'cash',2:'bank',3:'box1',4:'box2',5:'visa'};
async function expHistLoad(){if(expHistBusy||!expAll())return;expHistBusy=true;const who=ME,old=EXP_HIST&&EXP_HIST.who===who?EXP_HIST:null;
  try{const {data,error}=await SB.functions.invoke('daftra-expense',{body:{action:'history'}});
    EXP_HIST=!error&&data&&data.ok?{who,at:Date.now(),rows:data.rows.map(r=>{const m=r.P[0]||{};return{id:'daftra-'+r.id+(r.o?'-o':''),hist:true,out:!!r.o,status:'approved',type:m.k||'',tname:m.n||'',person:m.k==='advance'?m.p:'',parts:r.P,amount:r.v,date:r.d,note:r.x,src:EXP_TREAS[r.t]||'',daftraId:r.id,daftraNo:r.no,createdAt:+r.id}})}:{who,at:Date.now(),rows:old?old.rows:[],bad:!old};
  }catch(e){EXP_HIST={who,at:Date.now(),rows:old?old.rows:[],bad:!old}}finally{expHistBusy=false;if(view==='expenses')render()}}
function expHist(){if(!expAll()||!EXP_HIST||EXP_HIST.who!==ME)return [];const mine=new Set(S.expenses.map(x=>String(x.daftraId||'')).filter(Boolean));return EXP_HIST.rows.filter(x=>!mine.has(String(x.daftraId)))}
const expEvery=()=>[...S.expenses,...expHist().filter(x=>!x.out)];
const expHistNote=()=>!expAll()?'':EXP_HIST&&EXP_HIST.who===ME?(EXP_HIST.bad?'<div class="note">تعذّر تحميل مصروفات دفترة السابقة. الأرقام تحت من التطبيق فقط. <button type="button" class="sm" data-exhist="1">إعادة المحاولة</button></div>':''):'<div class="note">⏳ جارٍ تحميل مصروفات دفترة السابقة…</div>';
/* totals by type; a Daftra record split over several accounts counts under each one */
function expByType(L){const by={};L.forEach(x=>(x.parts||[{k:x.type,v:x.amount}]).forEach(p=>{const k=p.k||'n:'+(p.n||x.tname);by[k]=(by[k]||0)+num(p.v)}));return Object.entries(by).sort((a,b)=>b[1]-a[1])}
const expKey=k=>k.startsWith('n:')?{i:'📌',t:k.slice(2)}:expType(k);
function expHistCard(x){const T=x.type?expType(x.type):{i:x.out?'🔁':'📌',t:x.tname};
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid var(--line)"><div class="sechead" style="margin:0"><b>${T.i} ${esc(expName(x))} · ${expMoney(x.amount)}</b><a class="chip" href="${DAFTRA_EXP_URL(x.daftraId)}" target="_blank" rel="noopener">دفترة #${esc(x.daftraNo||x.daftraId)}</a></div>
    <span class="muted" style="font-size:.88rem">${esc(x.date)}${x.src?' · '+esc(EXP_SRC[x.src]):''}</span>${x.note?`<span>📝 ${esc(x.note)}</span>`:''}
    ${x.parts&&x.parts.length>1?`<span class="muted" style="font-size:.85rem">موزّع: ${x.parts.map(p=>`${esc(p.k?expType(p.k).t:p.n)} ${fmt(p.v)}`).join(' · ')}</span>`:''}</div>`}
function expCard(x,dec){if(x.hist)return expHistCard(x);const st=EXP_ST[x.status]||[x.status,''],busy=expRowBusy.has(x.id),T=expType(x.type),id=esc(x.id);
  const col=x.status==='approved'?'var(--good)':x.status==='rejected'?'var(--bad,#dc2626)':'var(--warn)',rev=dec&&x.status==='pending';
  const mine=x._by===ME||x.by===ME;
  return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${col}">
    <div class="sechead" style="margin:0"><b>${T.i} ${esc(expName(x))} · ${expMoney(x.amount)}</b><span class="chip ${st[1]}">${esc(st[0])}</span></div>
    <span class="muted" style="font-size:.88rem">${esc(x.date)} · ${esc(EXP_SRC[x.src]||'')}${x.vat?' · شامل ضريبة '+expMoney(num(x.amount)*15/115):''} · سجّله ${esc(x.byName||'')} ${esc(timeOf(x.createdAt))}</span>
    ${x.note?`<span>📝 ${esc(x.note)}</span>`:''}
    ${x.status==='rejected'&&x.reason?`<span style="color:#b91c1c">سبب الرفض: ${esc(x.reason)} · ${esc(x.decidedName||'')}</span>`:''}
    ${x.status==='approved'?`<span class="muted" style="font-size:.85rem">اعتمده ${esc(x.decidedName||'')}${x.daftraId?` · <a href="${DAFTRA_EXP_URL(x.daftraId)}" target="_blank" rel="noopener">دفترة #${esc(x.daftraNo||x.daftraId)}</a>`:''}</span>`:''}
    ${x.check?`<span style="color:#b91c1c;font-size:.88rem">⚠️ المبلغ أو الضريبة في دفترة ما يطابق المصروف. راجعه في دفترة</span>`:''}
    ${x.error&&x.status!=='approved'?`<span style="color:#b91c1c;font-size:.85rem">⚠️ ${esc(expErr({error:x.status==='posting'?'unsure':x.error}))}</span>`:''}
    ${rev?`<div style="display:flex;gap:8px;flex-wrap:wrap"><select id="exr-t-${id}" data-exrt="${id}" aria-label="نوع المصروف" style="flex:1;min-width:140px">${EXP_TYPES.map(t=>`<option value="${t.k}"${t.k===x.type?' selected':''}>${t.k==='other'?'❓ حدد النوع قبل الاعتماد':t.i+' '+t.t}</option>`).join('')}</select>
      <select id="exr-s-${id}" aria-label="من وين اندفع" style="flex:1;min-width:140px">${['cash','bank','visa','box1','box2'].map(s=>`<option value="${s}"${s===x.src?' selected':''}>${EXP_SRC[s]}</option>`).join('')}</select>
      <span id="exr-pw-${id}" style="flex:1;min-width:140px"${x.type==='advance'?'':' hidden'}>${expPeople('exr-p-'+id,x.personId)}</span></div>`:''}
    <div class="actions">${x.photo?`<button type="button" class="sm" data-exppic="${id}">${purIsPdf(x.photo)?'📄 ملف الفاتورة':'🖼️ صورة الفاتورة'}</button>`:'<span class="muted" style="font-size:.85rem">بدون صورة</span>'}
      ${rev?`<button type="button" class="sm pri" data-expok="${id}"${busy?' disabled':''}>${busy?'⏳ جارٍ التسجيل في دفترة…':'✓ اعتمد وسجّل في دفترة'}</button><button type="button" class="sm ghost" data-expno="${id}"${busy?' disabled':''}>✕ رفض</button>`:''}
      ${!dec&&mine&&x.status==='pending'?`<button type="button" class="sm ghost" data-expdel="${id}"${busy?' disabled':''}>✕ إلغاء</button>`:''}</div></div>`}
/* months: the chosen month follows the work day until someone picks another one */
const EXP_MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const expMonName=m=>`${EXP_MN[+m.slice(5,7)-1]||m} ${m.slice(0,4)}`;
const expMonShift=(m,n)=>{const k=+m.slice(0,4)*12+(+m.slice(5,7)-1)+n;return `${Math.floor(k/12)}-${String(k%12+1).padStart(2,'0')}`};
const expMon=()=>draft.exMon&&draft.exMonDay===day?draft.exMon:day.slice(0,7);
const expMonMax=()=>[todayISO().slice(0,7),day.slice(0,7)].sort()[1];
function expSetMon(m){if(!/^\d{4}-\d{2}$/.test(m)||m>expMonMax())return;draft.exMon=m;draft.exMonDay=day;render()}
const expDayName=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long'})}catch(e){return d}};
function expMonths(mon){const ok=expEvery().filter(x=>x.status!=='rejected'&&x.date),tot={},cnt={};ok.forEach(x=>{const m=x.date.slice(0,7);tot[m]=(tot[m]||0)+num(x.amount);cnt[m]=(cnt[m]||0)+1});
  const max=expMonMax(),first=[...Object.keys(tot),expMonShift(max,-11),mon].sort()[0],opts=[];for(let m=max;m>=first&&opts.length<120;m=expMonShift(m,-1))opts.push(m);
  const days={};ok.filter(x=>x.date.startsWith(mon)).forEach(x=>(days[x.date]=days[x.date]||[]).push(x));const D=Object.keys(days).sort().reverse(),years=opts.filter(m=>tot[m]);
  return `<section class="sec" id="expMonths"><div class="sechead"><h3>📅 مصروفات ${expMonName(mon)}</h3>${D.length?'<button type="button" class="sm" data-expprint="month">🖨️ PDF الشهر</button>':''}</div>
    <div class="card" style="display:flex;gap:8px;align-items:center"><button type="button" class="sm" data-exmon="${expMonShift(mon,-1)}" aria-label="الشهر السابق">→ السابق</button>
      <select data-exmonsel="1" aria-label="اختر الشهر" style="flex:1;min-width:0;font-weight:700">${opts.map(m=>`<option value="${m}"${m===mon?' selected':''}>${expMonName(m)}</option>`).join('')}</select>
      <button type="button" class="sm" data-exmon="${expMonShift(mon,1)}" aria-label="الشهر التالي"${mon>=max?' disabled':''}>التالي ←</button></div>
    ${D.length?`<div class="card" style="display:flex;flex-direction:column;margin-top:10px">${D.map(d=>`<details style="border-bottom:1px solid var(--line)"><summary style="cursor:pointer;padding:12px 0"><span style="display:inline-flex;justify-content:space-between;gap:8px;width:calc(100% - 24px);vertical-align:middle"><span>${esc(expDayName(d))} <small class="muted">· ${fmt(days[d].length)} مصروف</small></span><b style="white-space:nowrap">${expMoney(expSum(days[d]))}</b></span></summary><div style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px">${days[d].map(x=>expCard(x,false)).join('')}</div></details>`).join('')}
      <div style="display:flex;justify-content:space-between;padding-top:12px"><b>إجمالي ${expMonName(mon)}</b><b>${expMoney(tot[mon])}</b></div></div>`:`<p class="muted">ما فيه مصروفات مسجّلة في ${expMonName(mon)}.</p>`}</section>
  ${years.length?`<section class="sec"><h3>إجمالي كل شهر</h3><div class="card" style="display:flex;flex-direction:column;gap:6px">${years.map(m=>`<button type="button" class="${m===mon?'pri':'ghost'}" data-exmon="${m}" aria-pressed="${m===mon}" style="display:flex;justify-content:space-between;gap:8px;min-height:46px"><span>${expMonName(m)} · ${fmt(cnt[m])} مصروف</span><b>${expMoney(tot[m])}</b></button>`).join('')}</div></section>`:''}`}
function vExpenses(){
  if(!expCan())return '<div class="note">المصروفات اليومية للموظفين المصرّح لهم والإدارة.</div>';
  const dec=canDecide(),all=expEvery().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)),ok=x=>x.status!=='rejected';
  const mon=expMon(),D=all.filter(x=>x.date===day),Dok=D.filter(ok),M=all.filter(x=>ok(x)&&String(x.date||'').startsWith(mon)),wait=all.filter(x=>x.status==='pending'||x.status==='posting');
  const rows=expByType(M),max=rows.length?rows[0][1]:1;
  if((draft.exType==='advance'||(dec&&wait.some(x=>x.type==='advance')))&&!EXP_ADV&&!expAdvBusy&&expAll()&&!draft.exAdvTried){draft.exAdvTried=true;setTimeout(expAdvLoad,0)}
  if(expAll()&&!expHistBusy&&(!EXP_HIST||EXP_HIST.who!==ME||(!EXP_HIST.bad&&Date.now()-EXP_HIST.at>6e5)))setTimeout(expHistLoad,0);
  const O=expHist().filter(x=>x.out&&x.date.startsWith(mon));
  const f=draft.exPhoto,srcs=expSrcs();if(draft.exSrc&&!srcs.includes(draft.exSrc))draft.exSrc='';if(!draft.exSrc&&myRole()==='rep')draft.exSrc='mybox';
  const pick=(on,attr,k,tx,mw)=>`<button type="button" class="${on?'pri':''}" ${attr}="${k}" aria-pressed="${on}" style="min-height:52px;flex:1 1 ${mw}px;font-weight:700">${tx}</button>`;
  const form=`<section class="sec"><h3>➕ مصروف جديد</h3><form class="entry card" id="fExp">
    <div class="fld" style="grid-column:1/-1"><label>نوع المصروف</label><div role="group" aria-label="نوع المصروف" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px">${expTypes().map(t=>`<button type="button" class="${draft.exType===t.k?'pri':''}" data-extype="${t.k}" aria-pressed="${draft.exType===t.k}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:78px;padding:6px 4px;font-size:.88rem;font-weight:700;line-height:1.25"><span style="font-size:1.6rem;line-height:1.1" aria-hidden="true">${t.i}</span>${t.t}</button>`).join('')}</div></div>
    ${draft.exType==='advance'?`<div class="fld" style="grid-column:1/-1"><label for="ex-p">الموظف صاحب السلفة</label>${expPeople('ex-p')}</div>`:''}
    <div class="fld"><label for="ex-a">المبلغ المدفوع (ر.س)</label><input id="ex-a" type="number" min="0" step="any" inputmode="decimal" placeholder="0" style="font-size:1.3rem;font-weight:700"></div>
    <div class="fld"><label for="ex-d">التاريخ</label><input id="ex-d" type="date" max="${esc(todayISO())}" value="${esc(day>todayISO()?todayISO():day)}"></div>
    <div class="fld" style="grid-column:1/-1"><label>من وين اندفع؟</label><div role="group" aria-label="من وين اندفع" style="display:flex;gap:8px;flex-wrap:wrap">${srcs.map(s=>pick(draft.exSrc===s,'data-exsrc',s,EXP_SRC[s],130)).join('')}</div></div>
    <div class="fld" style="grid-column:1/-1"><label for="ex-x">${draft.exType==='other'?'وش المصروف؟ (إلزامي)':'ملاحظة (اختياري)'}</label><input id="ex-x" placeholder="مثال: تعبئة ديزل السيارة"></div>
    <div class="fld" style="grid-column:1/-1"><label>صورة الفاتورة أو الإيصال</label>${f?`<div class="actions">${purIsPdf(f)?`<span class="chip done" style="font-size:.95rem">📄 ${esc(draft.exFile||'ملف PDF')}</span>`:`<img src="${f}" alt="صورة الفاتورة" style="max-height:180px;max-width:100%;border-radius:8px;border:1px solid var(--line)">`}<button type="button" class="sm ghost" data-exnopic="1">✕ إزالة</button></div>`:`<div style="display:flex;gap:10px;flex-wrap:wrap">${purPick('ex-cam',true,'📷','صوّر الفاتورة')}${purPick('ex-file',false,'🖼️','صورة محفوظة أو PDF')}</div>`}</div>
    <div class="fld" style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="ex-v"${draft.exVat?' checked':''} style="width:20px;height:20px"> فاتورة ضريبية، والمبلغ شامل ضريبة 15%</label></div>
    <div class="actions" style="grid-column:1/-1"><button class="pri" type="submit" style="min-height:50px;flex:1"${expBusy?' disabled':''}>${expBusy?'⏳ جارٍ الحفظ…':'📤 حفظ وإرسال للاعتماد'}</button></div></form></section>`;
  const waitS=wait.length?`<section class="sec"><h3>⏳ بانتظار الاعتماد</h3>${wait.map(x=>expCard(x,dec)).join('')}</section>`:'';
  const rest=D.filter(x=>x.status!=='pending'&&x.status!=='posting');
  return `<div class="sechead"><h2>💸 المصروفات اليومية</h2><span class="sub">${expAll()?'كل مصروف ينرفع للإدارة، وبعد الاعتماد يتسجّل في دفترة':'سجّل مصروفك، والإدارة تعتمده. تشوف مصروفاتك أنت فقط'}</span></div>
  <div class="kpis"><div class="kpi" style="--c:var(--accent)"><span class="lb">مصروفات ${esc(dayLabel(day))}</span><span class="v">${fmt(Math.round(expSum(Dok)*100)/100)}</span><span class="s">ر.س · ${fmt(Dok.length)} مصروف</span></div>
    <div class="kpi" style="--c:var(--warn)"><span class="lb">بانتظار الاعتماد</span><span class="v">${fmt(wait.length)}</span><span class="s">${expMoney(expSum(wait))}</span></div>
    <div class="kpi" style="--c:var(--good)"><span class="lb">إجمالي ${expMonName(mon)}</span><span class="v">${fmt(Math.round(expSum(M)*100)/100)}</span><span class="s">ر.س · ${fmt(M.length)} مصروف</span></div></div>
  ${expHistNote()}
  ${dec?waitS+form:form+waitS}
  <section class="sec"><div class="sechead"><h3>المعتمد والمرفوض · ${esc(dayLabel(day))}</h3>${Dok.length?`<button type="button" class="sm" data-expprint="day">🖨️ PDF اليوم</button>`:''}</div>${rest.length?rest.map(x=>expCard(x,false)).join(''):'<p class="muted">ما فيه مصروفات معتمدة أو مرفوضة في هذا اليوم.</p>'}</section>
  ${expMonths(mon)}
  ${rows.length?`<section class="sec"><h3>حسب النوع · ${expMonName(mon)}</h3><div class="card" style="display:flex;flex-direction:column;gap:10px">${rows.map(([k,v])=>`<div><div style="display:flex;justify-content:space-between;gap:8px"><span>${expKey(k).i} ${esc(expKey(k).t)}</span><b>${expMoney(v)}</b></div><div style="height:6px;border-radius:4px;background:var(--line);margin-top:4px"><div style="height:6px;border-radius:4px;background:var(--accent);width:${Math.max(2,Math.round(v*100/max))}%"></div></div></div>`).join('')}</div></section>`:''}
  ${O.length?`<section class="sec"><h3>سداد وتحويلات · ${expMonName(mon)}</h3><p class="muted">مسجّلة في دفترة كمصروف، لكنها سداد موردين أو تحويل بين حساباتكم أو شركاء. ما تدخل في إجمالي المصروفات.</p><details class="card"><summary style="cursor:pointer"><b>${expMoney(expSum(O))}</b> · ${fmt(O.length)} عملية</summary><div style="display:flex;flex-direction:column;gap:8px;padding-top:12px">${O.sort((a,b)=>b.date.localeCompare(a.date)).map(x=>expCard(x,false)).join('')}</div></details></section>`:''}`}
/* the banner on top of every page for management while expenses wait */
function expBanner(){if(!canDecide()||!S.expenses||view==='expenses')return '';const P=expPending();if(!P.length)return '';
  return `<div class="note" style="font-weight:700;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-inline-start:4px solid var(--warn)">💸 ${fmt(P.length)} مصروف بانتظار اعتمادك · ${expMoney(expSum(P))}<a class="sm pri" href="#expenses" style="padding:6px 12px;border-radius:8px;text-decoration:none">راجع الآن</a></div>`}
async function expPick(file){if(!file)return;try{const d=await purFile(file);if(!d)return;draft.exPhoto=d;draft.exFile=file.name||'';render()}catch(e){toast('تعذّر قراءة الصورة')}}
async function expSave(){if(expBusy)return;
  const type=draft.exType,amount=num(val('ex-a')),date=val('ex-d'),note=val('ex-x'),src=draft.exSrc,person=type==='advance'?val('ex-p'):'';
  if(!type){toast('اختر نوع المصروف');return}
  if(type==='advance'&&!person){toast('اختر الموظف صاحب السلفة');return}
  if(!(amount>0)){toast('اكتب المبلغ');return}
  if(!date||date>todayISO()){toast('اختر تاريخ المصروف');return}
  if(!src){toast('اختر من وين اندفع');return}
  if(type==='other'&&!note){toast('اكتب وش المصروف');return}
  if(!draft.exPhoto&&type!=='advance'&&!confirm('ما أرفقت صورة الفاتورة. تحفظ المصروف بدون صورة؟'))return;
  expBusy=true;render();
  try{const {data,error}=await SB.functions.invoke('daftra-expense',{body:{action:'submit',type,amount,date,note,src,person,vat:!!draft.exVat,photo:draft.exPhoto||''}});
    if(error||!data||!data.ok){toast(await expFail(error,data));return}
    if(data.rec&&!S.expenses.some(x=>x.id===data.id))S.expenses.push({...data.rec,_by:ME});
    draft.exType='';draft.exPhoto='';draft.exFile='';draft.exVat=false;draft.exSrc='';clear(['ex-a','ex-x','ex-p']);skipRestore=true;
    toast(`✓ انحفظ المصروف وراح للاعتماد · ${expMoney(amount)}`);
  }catch(e){toast(expErr())}finally{expBusy=false;render()}}
async function expRow(id,body,msg){if(expRowBusy.has(id))return;expRowBusy.add(id);render();
  try{const {data,error}=await SB.functions.invoke('daftra-expense',{body:{...body,id}});
    if(error||!data||!data.ok){toast(await expFail(error,data));return}toast(msg(data));
  }catch(e){toast(expErr())}finally{expRowBusy.delete(id);try{await loadAll()}catch(e){}render()}}
function expDecide(id,ok){const x=byId('expenses',id);if(!x)return;
  if(!ok){const reason=(prompt('سبب الرفض؟')||'').trim();if(reason)expRow(id,{action:'reject',reason},()=>'تم رفض المصروف');return}
  const type=val('exr-t-'+id)||x.type,src=val('exr-s-'+id)||x.src,person=type==='advance'?val('exr-p-'+id):'';
  if(type==='other'){toast('حدد نوع المصروف قبل الاعتماد');return}
  if(type==='advance'&&!person){toast('اختر الموظف صاحب السلفة');return}
  if(!confirm(`اعتماد المصروف وتسجيله في دفترة:\nالنوع: ${expType(type).t}\nالمبلغ: ${expMoney(x.amount)}\nالتاريخ: ${x.date}\nمن: ${(EXP_SRC[src]||'').replace(/^\S+ /,'')}\n\nمتأكد؟`))return;
  expRow(id,{action:'approve',type,src,person},d=>d.check?'⚠️ تسجّل في دفترة لكن المبلغ أو الضريبة ما يطابق. راجعه':`✓ تسجّل المصروف في دفترة${d.daftraNo?' برقم '+d.daftraNo:''}`)}
function expPrint(kind){const mon=expMon(),L=expEvery().filter(x=>x.status!=='rejected'&&(kind==='day'?x.date===day:String(x.date||'').startsWith(mon))).sort((a,b)=>String(a.date).localeCompare(String(b.date))||(a.createdAt||0)-(b.createdAt||0));
  if(!L.length){toast('ما فيه مصروفات للطباعة');return}
  const n=v=>fmt(Math.round(num(v)*100)/100),no=s=>String(s||'').replace(/^\S+ /,'');
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مصروفات ${esc(kind==='day'?day:mon)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:5px 7px;text-align:start}th{background:#f1ece4}td.n{text-align:center;white-space:nowrap}tr{break-inside:avoid}</style></head><body>
  ${brandHead(kind==='day'?'زيزكوكيز · المصروفات اليومية':'زيزكوكيز · مصروفات الشهر',`${esc(kind==='day'?day:expMonName(mon))} · ${fmt(L.length)} مصروف`)}
  <table><tr><th>#</th><th>التاريخ</th><th>النوع</th><th>الملاحظة</th><th>من</th><th>سجّله</th><th>الحالة</th><th>دفترة</th><th>المبلغ</th></tr>${L.map((x,i)=>`<tr><td class="n">${i+1}</td><td class="n">${esc(x.date)}</td><td>${esc(expName(x))}</td><td>${esc(x.note||'')}</td><td>${esc(no(EXP_SRC[x.src]))}</td><td>${esc(x.byName||'')}</td><td>${x.status==='approved'?'معتمد':'بانتظار الاعتماد'}</td><td class="n">${esc(x.daftraNo||'—')}</td><td class="n">${n(x.amount)}</td></tr>`).join('')}<tr><th colspan="8">الإجمالي</th><td class="n"><b>${n(expSum(L))}</b></td></tr></table>
  <table style="width:60%"><tr><th>حسب النوع</th><th>المبلغ</th></tr>${expByType(L).map(([k,v])=>`<tr><td>${esc(expKey(k).t)}</td><td class="n">${n(v)}</td></tr>`).join('')}</table></body></html>`)}
/* this module's own events */
document.addEventListener('submit',e=>{if(e.target.id==='fExp'){e.preventDefault();expSave()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ex-cam'||t.id==='ex-file'){expPick(t.files&&t.files[0]);t.value='';return}
  if(t.dataset&&t.dataset.exmonsel){expSetMon(t.value);return}
  if(t.id==='ex-v'){draft.exVat=t.checked;return}
  if(t.dataset&&t.dataset.exrt){const w=document.getElementById('exr-pw-'+t.dataset.exrt);if(w)w.hidden=t.value!=='advance';if(t.value==='advance')expAdvLoad()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.extype){draft.exType=d.extype;if(d.extype==='advance')draft.exAdvTried=false;render();return}
  if(d.exsrc){draft.exSrc=d.exsrc;render();return}
  if(d.exhist){EXP_HIST=null;render();return}
  if(d.exmon){expSetMon(d.exmon);return}
  if(d.exnopic){draft.exPhoto='';draft.exFile='';render();return}
  if(d.exppic){const x=byId('expenses',d.exppic);picOpen('daftra-expense',d.exppic,x&&x.photo,'صورة الفاتورة');return}
  if(d.expok){expDecide(d.expok,true);return}
  if(d.expno){expDecide(d.expno,false);return}
  if(d.expdel){if(confirm('إلغاء هذا المصروف؟'))expRow(d.expdel,{action:'cancel'},()=>'تم الإلغاء');return}
  if(d.expprint)expPrint(d.expprint)});
