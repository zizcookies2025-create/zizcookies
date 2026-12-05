// زيزكوكيز · نظام الجودة وسلامة الغذاء والهسب (HACCP)
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة (S, put, byId, esc, fmt…) وقت التشغيل
/* ---------- quality & food safety: daily checklists, temperature log, batch QC with batch codes, goods receiving, non-conformance (NCR) & complaints, periodic logs ---------- */
const QA_LISTS={open:'قبل بدء الإنتاج',hyg:'النظافة الشخصية للعمال',store:'المستودع والتخزين',close:'نهاية الدوام والتنظيف'};
const QA_DEF={
  eq:[{n:'ثلاجة المواد الخام',min:0,max:5},{n:'الفريزر',min:-25,max:-15},{n:'المستودع الجاف',min:15,max:25},{n:'الفرن (حرارة الخبز)',min:160,max:190}],
  lists:{
    open:['الأرضيات والطاولات نظيفة ومعقّمة','الأدوات والصواني نظيفة وناشفة','المغاسل فيها صابون ومعقّم ومناديل','ما فيه أي أثر حشرات أو قوارض','الأبواب مقفلة والشبابيك عليها شبك','سلال النفايات مغطاة وفاضية','الإضاءة سليمة ومغطاة','الميزان نظيف ومصفّر'],
    hyg:['كل العمال لابسين غطاء الشعر والكمامة','المريول والقفازات نظيفة','الأظافر قصيرة وبدون إكسسوارات أو ساعات','غسل اليدين قبل الدخول لمنطقة الإنتاج','ما فيه عامل مريض أو عنده جرح مكشوف','الشهادات الصحية سارية'],
    store:['المواد مرفوعة عن الأرض على طبليات','الأقدم يُصرف أول (FIFO)','ما فيه مواد منتهية الصلاحية','العبوات المفتوحة مقفلة ومكتوب عليها تاريخ الفتح','المواد المسببة للحساسية مفصولة (مكسرات، حليب، قمح)','المستودع نظيف وجاف'],
    close:['تنظيف وتعقيم الطاولات والأسطح','غسل الصواني والأدوات وتنشيفها','تنظيف الأفران والخلاطات','غسل الأرضيات بالمعقّم','إخراج النفايات','تغطية المواد المفتوحة وتخزينها','إطفاء الأجهزة وقفل المصنع']},
  batch:['الوزن ضمن المواصفة','اللون والخبز متجانس','الشكل والحجم سليم','الطعم والقوام','التغليف والإغلاق سليم','الملصق كامل (الاسم، التاريخ، المكونات، مسببات الحساسية)','خالي من أي جسم غريب'],
  recv:['العبوة سليمة ونظيفة','تاريخ الصلاحية ساري','الملصق واضح وفيه بلد المنشأ','حرارة الاستلام مناسبة','خالي من الحشرات والرطوبة'],
  spec:{},shelfDef:60,
  /* HACCP plan: process steps with their hazards (B biological, C chemical, P physical, A allergen) and the critical control points */
  steps:[
    {n:'استلام المواد الخام',hz:'B: تلوث الدقيق والبيض بالسالمونيلا · C: مواد منتهية · P: أجسام غريبة · A: مكسرات وحليب وقمح',ctl:'فحص الاستلام وشهادات المورد',ccp:''},
    {n:'التخزين',hz:'B: عفن ورطوبة · P: حشرات وقوارض · A: تلامس مسببات الحساسية',ctl:'حرارة المستودع والثلاجات، FIFO، فصل المسببات',ccp:''},
    {n:'الوزن والخلط',hz:'P: أجسام غريبة (بلاستيك، معدن) · A: تلامس عرضي بين الوصفات',ctl:'نظافة الخلاط، ترتيب الإنتاج: بدون مكسرات أول',ccp:''},
    {n:'التشكيل',hz:'B: تلوث من الأيدي والأدوات',ctl:'النظافة الشخصية والقفازات',ccp:''},
    {n:'الخبز',hz:'B: بقاء البكتيريا الممرضة (سالمونيلا من البيض والدقيق)',ctl:'حرارة وزمن الخبز',ccp:'ccp1'},
    {n:'التبريد',hz:'B: تلوث بعد الخبز · رطوبة تسبب عفن',ctl:'تبريد مغطى، ما يتغلّف إلا بعد ما يبرد',ccp:''},
    {n:'التغليف والإغلاق',hz:'P: أجسام غريبة داخل العبوة · B: إغلاق غير محكم',ctl:'فحص بصري وفحص الإغلاق',ccp:'ccp2'},
    {n:'الملصقات',hz:'A: مسببات حساسية غير مذكورة · تاريخ خطأ',ctl:'مطابقة الملصق مع الوصفة',ccp:'ccp3'},
    {n:'التخزين النهائي والتوزيع',hz:'B: رطوبة وحرارة عالية · P: تلف العبوة',ctl:'تخزين جاف، سيارات نظيفة',ccp:''}],
  ccps:[
    {id:'ccp1',n:'CCP1 · حرارة الفرن أثناء الخبز',step:'الخبز',hz:'بقاء البكتيريا الممرضة',t:'num',min:160,max:200,u:'°م',mon:'قراءة ثيرمومتر الفرن مع كل دفعة',freq:3,act:'وقف الدفعة، تعديل الفرن، إعادة خبز أو إتلاف الدفعة، وتسجيل عدم مطابقة'},
    {id:'ccp2',n:'CCP2 · خلو العبوة من الأجسام الغريبة وسلامة الإغلاق',step:'التغليف والإغلاق',hz:'أجسام غريبة وإغلاق غير محكم',t:'bool',mon:'فحص بصري لعينة من كل دفعة وشد الإغلاق',freq:2,act:'عزل الدفعة وفحصها كاملة، وإتلاف الملوث، وتحديد المصدر'},
    {id:'ccp3',n:'CCP3 · الملصق ومسببات الحساسية',step:'الملصقات',hz:'مسبب حساسية غير مذكور',t:'bool',mon:'مطابقة الملصق مع الصنف ومكوناته وتاريخ الانتهاء',freq:1,act:'وقف التغليف، سحب الملصقات الخطأ، وإعادة تلصيق الدفعة'}],
  team:''};
const qaSet=()=>{const s=byId('quality','qa-settings')||{};return {...QA_DEF,...s,lists:{...QA_DEF.lists,...(s.lists||{})},spec:s.spec||{},steps:(s.steps&&s.steps.length?s.steps:QA_DEF.steps),ccps:(s.ccps&&s.ccps.length?s.ccps:QA_DEF.ccps)}};
const hasLim=v=>v!==''&&v!=null;
const ccpOk=(c,x)=>!c?true:c.t==='bool'?!!x.v:((!hasLim(c.min)||num(x.v)>=num(c.min))&&(!hasLim(c.max)||num(x.v)<=num(c.max)));
const ccpLimit=c=>c.t==='bool'?'مطابق ✓':(hasLim(c.min)&&hasLim(c.max)?`${fmt(c.min)} إلى ${fmt(c.max)}`:hasLim(c.min)?`${fmt(c.min)} أو أكثر`:`${fmt(c.max)} أو أقل`)+' '+(c.u||'');
const QA_SRC={batch:'فحص دفعة',temp:'قراءة حرارة',recv:'استلام مواد',complaint:'شكوى عميل',check:'فحص يومي',audit:'تدقيق / تفتيش',other:'أخرى'};
const QA_SEV={high:['low','🔴 عالية'],med:['prog','🟠 متوسطة'],low:['done','🟢 بسيطة']};
const QA_LOGK={pest:['🪳 مكافحة الحشرات',30],calib:['⚖️ معايرة الموازين والثيرمومترات',90],tank:['💧 تنظيف خزان الماء',180],health:['🩺 شهادة صحية لموظف',365],maint:['🔧 صيانة الأفران والمعدات',90],train:['🎓 تدريب سلامة الغذاء',180],lic:['📜 رخصة البلدية / هيئة الغذاء',365],other:['📌 أخرى',0]};
const QA_RES={pass:['done','✅ مقبولة'],hold:['prog','⏸ موقوفة للمراجعة'],reject:['low','✕ مرفوضة']};
const QA_RCV={accept:['done','✅ مقبول'],reject:['low','✕ مرفوض']};
const qaOf=t=>S.quality.filter(x=>x.type===t);
/* document control: every form has a fixed code, and every transaction its own serial number (prefix-year-0001) */
const QA_FORMS={open:['QA-F-01','نموذج فحص ما قبل بدء الإنتاج'],hyg:['QA-F-02','نموذج النظافة الشخصية للعمال'],store:['QA-F-03','نموذج فحص المستودع والتخزين'],close:['QA-F-04','نموذج التنظيف نهاية الدوام'],
  temp:['QA-F-05','سجل مراقبة درجات الحرارة'],ccp:['QA-F-06','سجل مراقبة نقاط التحكم الحرجة HACCP'],batch:['QA-F-07','نموذج فحص دفعة إنتاج'],recv:['QA-F-08','نموذج فحص استلام المواد'],
  ncr:['QA-F-09','تقرير عدم مطابقة وإجراء تصحيحي'],log:['QA-F-10','سجل الأعمال الدورية'],verify:['QA-F-11','نموذج مراجعة وتحقق HACCP'],plan:['QA-P-01','خطة الهسب HACCP'],daily:['QA-R-01','تقرير الجودة اليومي']};
const QA_PFX={check:'CHK',temp:'TMP',ccp:'CCP',batch:'BAT',recv:'RCV',ncr:'NCR',log:'LOG',verify:'VER'};
const qaFormOf=x=>QA_FORMS[x.type==='check'?x.list:x.type]||['QA-F','نموذج'];
const qaLegacy=(type,y)=>qaOf(type).filter(r=>!r.no&&String(r.date||'').slice(0,4)===y).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)||String(a.id).localeCompare(String(b.id)));
function qaNextNo(type,d){const y=String(d||todayISO()).slice(0,4),p=QA_PFX[type]+'-'+y+'-';let m=qaLegacy(type,y).length;
  qaOf(type).forEach(x=>{const s=String(x.no||'');if(s.startsWith(p))m=Math.max(m,parseInt(s.slice(p.length),10)||0)});return p+String(m+1).padStart(4,'0')}
/* records saved before serials existed get a stable number from their order, below every new serial */
function qaNo(x){if(!x)return '';if(x.no)return x.no;if(!QA_PFX[x.type])return '';const y=String(x.date||'').slice(0,4);return QA_PFX[x.type]+'-'+y+'-'+String(qaLegacy(x.type,y).indexOf(x)+1).padStart(4,'0')}
const qaTag=x=>`<span class="chip" style="direction:ltr;background:var(--accent-soft);color:var(--ink)" title="${esc(qaFormOf(x)[0]+' · '+qaFormOf(x)[1])}">${esc(qaNo(x))}</span><button type="button" class="sm ghost" data-qadoc="${esc(x.id)}" title="طباعة هذه المعاملة PDF">🖨️</button>`;
const qaChk=(l,d)=>byId('quality','qa-chk-'+l+'-'+d);
const qaEq=n=>qaSet().eq.find(e=>e.n===n);
const qaTempOk=x=>{const e=qaEq(x.eq);return !e||(num(x.v)>=num(e.min)&&num(x.v)<=num(e.max))};
const qaNcrOpen=()=>qaOf('ncr').filter(x=>x.status!=='closed');
const qaOverdue=x=>x.status!=='closed'&&x.due&&x.due<todayISO();
const qaCanEdit=()=>canWrite&&canDo('quality');
const qaDelBtn=x=>qaCanEdit()&&(canDecide()||x.createdBy===ME)?delBtn('quality',x.id):'';
const qaLogLabel=x=>(QA_LOGK[x.kind]||QA_LOGK.other)[0]+(x.title?' · '+x.title:'');
const qaPeople=()=>PROFILES.filter(p=>p.role&&p.role!=='none');
const ckBox=(attr,i,on,dis)=>`<input type="checkbox" ${attr}="${i}"${on?' checked':''}${dis?' disabled':''} style="width:22px;height:22px;flex:none">`;
/* periodic jobs: the latest record of each kind (and title) and how many days until it is due again */
function qaDue(){const L={};qaOf('log').forEach(x=>{const k=x.kind+'|'+(x.title||'');if(!L[k]||(L[k].date||'')<(x.date||''))L[k]=x});
  const t0=new Date(todayISO()+'T12:00:00');
  return Object.values(L).filter(x=>x.next).map(x=>({...x,days:Math.round((new Date(x.next+'T12:00:00')-t0)/864e5)})).sort((a,b)=>a.days-b.days)}
/* one day of quality in numbers, plus the warnings for the dashboard, the department report and the AI manager */
function qaDay(d){
  const set=qaSet(),L=Object.keys(QA_LISTS),C=L.map(l=>qaChk(l,d)).filter(Boolean);
  let ok=0,n=0;C.forEach(c=>{const it=c.labels||set.lists[c.list]||[];it.forEach((_,i)=>{n++;if(c.items&&c.items[i])ok++})});
  const T=qaOf('temp').filter(x=>x.date===d),Tbad=T.filter(x=>!qaTempOk(x));
  const B=qaOf('batch').filter(x=>x.date===d),R=qaOf('recv').filter(x=>x.date===d);
  const open=qaNcrOpen(),od=open.filter(qaOverdue),due=qaDue().filter(x=>x.days<=7);
  const w=[];
  L.forEach(l=>{if(!qaChk(l,d))w.push(`ما تسجّل فحص "${QA_LISTS[l]}"`)});
  C.forEach(c=>{const it=c.labels||set.lists[c.list]||[],bad=it.filter((_,i)=>!(c.items&&c.items[i]));if(bad.length)w.push(`${QA_LISTS[c.list]}: ما تم ${bad.slice(0,3).join('، ')}${bad.length>3?'…':''}`)});
  if(!T.length)w.push('ما تسجّلت أي قراءة حرارة');
  Tbad.forEach(x=>w.push(`حرارة ${x.eq} خارج الحد: ${fmt(x.v)}°`));
  B.filter(x=>x.result!=='pass').forEach(x=>w.push(`دفعة ${x.code} ${(QA_RES[x.result]||QA_RES.hold)[1]}`));
  R.filter(x=>x.result==='reject').forEach(x=>w.push(`رفض استلام ${x.name}`));
  const H=qaOf('ccp').filter(x=>x.date===d),Hbad=H.filter(x=>!ccpOk(set.ccps.find(c=>c.id===x.ccp),x)),prod=B.length||S.orders.some(o=>o.date===d);
  if(prod)set.ccps.forEach(c=>{const n2=H.filter(x=>x.ccp===c.id).length;if(n2<(c.freq||1))w.push(`HACCP: ${c.n} · ${fmt(n2)} من ${fmt(c.freq||1)} قراءات`)});
  Hbad.forEach(x=>{const c=set.ccps.find(c=>c.id===x.ccp);w.push(`🔴 HACCP انحراف: ${c?c.n:x.ccp}${c&&c.t!=='bool'?' = '+fmt(x.v)+' '+(c.u||''):''}`)});
  const lv=qaOf('verify').sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  if(!lv||lv.date<shiftDay(d,-7))w.push('HACCP: ما تمت مراجعة سجلات نقاط التحكم الحرجة من أكثر من أسبوع');
  if(od.length)w.push(`${fmt(od.length)} عدم مطابقة متأخرة عن موعد الإغلاق`);
  open.filter(x=>x.sev==='high').forEach(x=>w.push(`عدم مطابقة عالية مفتوحة: ${x.title}`));
  due.forEach(x=>w.push(x.days<0?`${qaLogLabel(x)}: متأخر ${fmt(-x.days)} يوم`:`${qaLogLabel(x)}: مستحق خلال ${fmt(x.days)} يوم`));
  return {checks:C.length,lists:L.length,C,ok,n,pct:n?Math.round(ok*100/n):null,T,Tbad,B,R,H,Hbad,lv,open,od,due,w}}
const qaGrade=p=>p==null?['—','var(--muted)']:p>=95?['ممتاز','var(--good)']:p>=80?['جيد','var(--good)']:p>=60?['يحتاج متابعة','var(--warn)']:['ضعيف','var(--bad)'];
function vQuality(){
  const tab=draft.qTab||'dash',can=qaCanEdit(),mgr=canDecide(),Q=qaDay(day);
  const tb=(k,lb,n)=>`<button type="button" class="sm${tab===k?' pri':''}" data-qtab="${k}">${lb}${n?` <span class="chip low">${fmt(n)}</span>`:''}</button>`;
  let h=`<div class="sechead"><h2>🧪 نظام الجودة وسلامة الغذاء</h2><span class="actions"><button type="button" class="sm" data-qaprint="${esc(day)}">🖨️ تقرير الجودة اليومي PDF</button></span></div>
  <div class="actions" style="margin:0 0 12px;flex-wrap:wrap">${tb('dash','📊 اللوحة')}${tb('haccp','🛡️ الهسب HACCP',Q.Hbad.length)}${tb('check','✅ الفحوصات اليومية',Q.lists-Q.checks)}${tb('temp','🌡️ الحرارة',Q.Tbad.length)}${tb('batch','🍪 فحص الدفعات')}${tb('recv','📦 استلام المواد')}${tb('ncr','⚠️ عدم المطابقة والشكاوى',Q.open.length)}${tb('log','📅 السجلات الدورية',Q.due.length)}${mgr?tb('set','⚙️ الإعدادات'):''}</div>`;
  if(!can)h+=`<div class="note">تقدر تشوف سجلات الجودة. التسجيل لقسم الجودة والإنتاج والإدارة.</div>`;
  return h+({dash:qaDashV,haccp:qaHaccpV,check:qaCheckV,temp:qaTempV,batch:qaBatchV,recv:qaRecvV,ncr:qaNcrV,log:qaLogV,set:qaSetV}[tab]||qaDashV)(Q,can)}
function qaDashV(Q){
  const g=qaGrade(Q.pct),mon=day.slice(0,7),cmp=qaOf('ncr').filter(x=>x.src==='complaint'&&String(x.date||'').startsWith(mon));
  return `<div class="kpis big">
   <div class="kpi" style="--c:${g[1]}"><span class="lb">نسبة الالتزام</span><span class="v">${Q.pct==null?'—':Q.pct+'%'}</span><span class="s">${g[0]} · ${fmt(Q.checks)} من ${fmt(Q.lists)} فحوصات</span></div>
   <div class="kpi" style="--c:${Q.Hbad.length?'var(--bad)':'var(--good)'}"><span class="lb">🛡️ الهسب · نقاط التحكم الحرجة</span><span class="v">${fmt(Q.H.length)}</span><span class="s">${Q.Hbad.length?fmt(Q.Hbad.length)+' انحراف':'بدون انحراف'} · آخر مراجعة ${Q.lv?esc(Q.lv.date):'—'}</span></div>
   <div class="kpi" style="--c:${Q.Tbad.length?'var(--bad)':'var(--good)'}"><span class="lb">قراءات الحرارة</span><span class="v">${fmt(Q.T.length)}</span><span class="s">${Q.Tbad.length?fmt(Q.Tbad.length)+' خارج الحد':'كلها ضمن الحد'}</span></div>
   <div class="kpi" style="--c:var(--accent)"><span class="lb">دفعات مفحوصة</span><span class="v">${fmt(Q.B.length)}</span><span class="s">مقبولة ${fmt(Q.B.filter(x=>x.result==='pass').length)} · موقوفة أو مرفوضة ${fmt(Q.B.filter(x=>x.result!=='pass').length)}</span></div>
   <div class="kpi" style="--c:${Q.open.length?'var(--warn)':'var(--good)'}"><span class="lb">عدم مطابقة مفتوحة</span><span class="v">${fmt(Q.open.length)}</span><span class="s">${Q.od.length?fmt(Q.od.length)+' متأخرة':'لا يوجد تأخير'} · شكاوى الشهر ${fmt(cmp.length)}</span></div></div>
  <section class="sec"><h3>تنبيهات الجودة · ${esc(dayLabel(day))}</h3>${Q.w.length?`<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid var(--warn)">${Q.w.map(w=>`<span>⚠️ ${esc(w)}</span>`).join('')}</div>`:'<div class="note" style="border-inline-start:4px solid var(--good)">✓ كل شي تمام في هذا اليوم</div>'}</section>
  <section class="sec"><h3>آخر 14 يوم</h3>${tbl('<th>اليوم</th><th class="n">الالتزام</th><th class="n">فحوصات</th><th class="n">قراءات حرارة</th><th class="n">خارج الحد</th><th class="n">دفعات</th><th class="n">موقوفة أو مرفوضة</th><th class="n">عدم مطابقة جديدة</th>',
    Array.from({length:14},(_,i)=>shiftDay(day,-i)).map(d=>{const x=qaDay(d),nn=qaOf('ncr').filter(r=>r.date===d).length,gg=qaGrade(x.pct);
      return `<tr><td>${esc(d)}</td><td class="n" style="color:${gg[1]};font-weight:700">${x.pct==null?'—':x.pct+'%'}</td><td class="n">${fmt(x.checks)}/${fmt(x.lists)}</td><td class="n">${fmt(x.T.length)}</td><td class="n">${fmt(x.Tbad.length)}</td><td class="n">${fmt(x.B.length)}</td><td class="n">${fmt(x.B.filter(b=>b.result!=='pass').length)}</td><td class="n">${fmt(nn)}</td></tr>`}),'','')}</section>`}
/* HACCP: the plan (steps, hazards, CCPs), CCP monitoring with critical limits, deviations → corrective action, and the weekly verification */
function qaHaccpV(Q,can){const set=qaSet(),mgr=canDecide();
  const cards=set.ccps.map(c=>{const R=Q.H.filter(x=>x.ccp===c.id).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)),bad=R.filter(x=>!ccpOk(c,x)).length;
    const inp=c.t==='bool'?`<select id="hc-v-${esc(c.id)}" aria-label="النتيجة"><option value="1">✓ مطابق</option><option value="0">✕ غير مطابق</option></select>`:`<input id="hc-v-${esc(c.id)}" type="number" step="0.1" inputmode="decimal" placeholder="القراءة ${esc(c.u||'')}" style="width:130px">`;
    return `<section class="sec card" style="gap:6px;border-inline-start:4px solid ${bad?'var(--bad)':R.length>=(c.freq||1)?'var(--good)':'var(--warn)'}">
     <div class="sechead" style="margin:0"><h3>${esc(c.n)}</h3><span class="chip ${bad?'low':R.length>=(c.freq||1)?'done':'prog'}">${bad?fmt(bad)+' انحراف':fmt(R.length)+' / '+fmt(c.freq||1)+' قراءات'}</span></div>
     <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 14px;font-size:.9rem">
      <span><b>المرحلة:</b> ${esc(c.step)}</span><span><b>الخطر:</b> ${esc(c.hz)}</span>
      <span><b>الحد الحرج:</b> <b style="color:var(--accent)">${esc(ccpLimit(c))}</b></span><span><b>المراقبة:</b> ${esc(c.mon)} · ${fmt(c.freq||1)} مرات باليوم</span>
      <span style="grid-column:1/-1"><b>الإجراء التصحيحي عند الانحراف:</b> ${esc(c.act)}</span></div>
     ${can?`<div class="actions" style="flex-wrap:wrap">${inp}<input id="hc-b-${esc(c.id)}" placeholder="رقم الدفعة" style="width:140px;direction:ltr"><input id="hc-n-${esc(c.id)}" placeholder="ملاحظة أو الإجراء المتخذ" style="flex:1;min-width:160px"><button type="button" class="pri sm" data-ccp="${esc(c.id)}">تسجيل</button></div>`:''}
     ${R.length?tbl('<th>الرقم</th><th>الوقت</th><th class="n">القراءة</th><th>الحالة</th><th>الدفعة</th><th>ملاحظة</th><th>سجّلها</th><th></th>',R.map(x=>`<tr><td style="white-space:nowrap">${qaTag(x)}</td><td>${esc(timeOf(x.createdAt))}</td><td class="n"><b>${c.t==='bool'?(x.v?'مطابق':'غير مطابق'):fmt(x.v)+' '+esc(c.u||'')}</b></td><td>${ccpOk(c,x)?'<span class="chip done">ضمن الحد</span>':'<span class="chip low">انحراف</span>'}</td><td style="direction:ltr">${esc(x.batch||'')}</td><td class="wrap">${esc(x.note||'')}</td><td>${esc(x.byName||'')}</td><td>${qaDelBtn(x)}</td></tr>`),'',''):''}</section>`}).join('');
  const days=Array.from({length:7},(_,i)=>shiftDay(day,-i)),V=qaOf('verify').sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,10);
  return `<div class="note info">🛡️ خطة الهسب (HACCP) للمصنع: سجّل قراءة كل نقطة تحكم حرجة بعدد المرات المطلوب. أي قراءة خارج الحد الحرج تفتح إجراء تصحيحي تلقائيًا ويوصل تنبيه للإدارة.${set.team?` · فريق الهسب: <b>${esc(set.team)}</b>`:''}</div>
  ${cards}
  <section class="sec"><h3>مراقبة نقاط التحكم الحرجة · آخر 7 أيام</h3>${tbl('<th>اليوم</th>'+set.ccps.map(c=>`<th class="n">${esc(c.n.split('·')[0])}</th>`).join(''),days.map(d=>{const H=qaOf('ccp').filter(x=>x.date===d);
    return `<tr><td>${esc(d)}</td>${set.ccps.map(c=>{const r=H.filter(x=>x.ccp===c.id),b=r.filter(x=>!ccpOk(c,x)).length;return `<td class="n" style="color:${b?'var(--bad)':r.length>=(c.freq||1)?'var(--good)':'var(--warn)'};font-weight:700">${fmt(r.length)}/${fmt(c.freq||1)}${b?' ⚠️'+fmt(b):''}</td>`}).join('')}</tr>`}),'','')}</section>
  <section class="sec"><div class="sechead"><h3>✔️ التحقق والمراجعة (Verification)</h3>${mgr&&can?`<button type="button" class="sm pri" data-qverify="1">✔️ راجعت سجلات الأسبوع</button>`:''}</div>
   <p class="muted" style="margin:0 0 6px">مسؤول الجودة أو المدير يراجع سجلات نقاط التحكم والإجراءات التصحيحية مرة بالأسبوع على الأقل ويوقّع هنا.</p>
   ${tbl('<th>الرقم</th><th>التاريخ</th><th>راجعها</th><th>الملاحظات</th>',V.map(x=>`<tr><td style="white-space:nowrap">${qaTag(x)}</td><td>${esc(x.date)}</td><td>${esc(x.byName||'')}</td><td class="wrap">${esc(x.note||'')}</td></tr>`),'','ما تمت أي مراجعة بعد.')}</section>
  <section class="sec"><div class="sechead"><h3>📋 خطة تحليل المخاطر (Hazard Analysis) · ${esc(QA_FORMS.plan[0])}</h3><button type="button" class="sm" data-qaplan="1">🖨️ طباعة خطة الهسب PDF</button></div><p class="muted" style="margin:0 0 6px">B بيولوجي · C كيميائي · P فيزيائي · A مسببات حساسية</p>
   ${tbl('<th>#</th><th>المرحلة</th><th>المخاطر</th><th>إجراء التحكم</th><th>نقطة حرجة؟</th>',set.steps.map((s,i)=>{const c=set.ccps.find(c=>c.id===s.ccp);return `<tr><td>${i+1}</td><td><b>${esc(s.n)}</b></td><td class="wrap">${esc(s.hz)}</td><td class="wrap">${esc(s.ctl)}</td><td>${c?`<span class="chip low">${esc(c.n.split('·')[0].trim())}</span>`:'<span class="muted">CP</span>'}</td></tr>`}),'','')}</section>`}
async function saveCcp(id){const set=qaSet(),c=set.ccps.find(c=>c.id===id);if(!c)return;const raw=val('hc-v-'+id);
  if(c.t!=='bool'&&raw===''){toast('اكتب القراءة');return}
  const rec=qaRec('ccp',{ccp:id,v:c.t==='bool'?raw==='1':num(raw),batch:val('hc-b-'+id),note:val('hc-n-'+id)}),ok=ccpOk(c,rec);
  if(!ok&&!rec.note){toast('القراءة خارج الحد الحرج. اكتب الإجراء اللي سويته في الملاحظة');return}
  clear(['hc-v-'+id,'hc-b-'+id,'hc-n-'+id]);if(!await put('quality',rec))return;
  if(!ok)await qaAutoNcr('audit',`انحراف HACCP: ${c.n}${c.t!=='bool'?' = '+fmt(rec.v)+' '+(c.u||'')+' (الحد '+ccpLimit(c)+')':''}`,{desc:rec.note+' · الإجراء المطلوب: '+c.act,batch:rec.batch,ref:rec.id,sev:'high',days:1});
  toast(ok?'تم التسجيل · ضمن الحد الحرج':'تم التسجيل وانفتح إجراء تصحيحي')}
async function saveQaVerify(){if(!canDecide())return;const t=await askReason('مراجعة سجلات الهسب','وش لاحظت؟ (مثال: السجلات كاملة، انحراف واحد وانحل)',true);if(t==null)return;
  if(await put('quality',qaRec('verify',{date:todayISO(),note:t})))toast('تم تسجيل المراجعة')}
function qaCheckV(Q,can){const set=qaSet();draft.qck=draft.qck||{};
  return `<p class="muted">علّم كل بند تم، واكتب ملاحظة عن أي بند ما تم. كل قائمة تتسجّل مرة باليوم وتقدر تعدّلها.</p>`+Object.entries(QA_LISTS).map(([l,lb])=>{const rec=qaChk(l,day),it=rec&&rec.labels||set.lists[l]||[],key=l+'|'+day;
    if(!draft.qck[key])draft.qck[key]=rec?{...rec.items}:{};
    const cur=draft.qck[key],ok=it.filter((_,i)=>cur[i]).length;
    return `<section class="sec card" style="gap:6px;border-inline-start:4px solid ${rec?(it.every((_,i)=>rec.items&&rec.items[i])?'var(--good)':'var(--warn)'):'var(--line)'}">
    <div class="sechead" style="margin:0"><h3>${esc(lb)}</h3>${rec?`<span class="chip ${it.every((_,i)=>rec.items&&rec.items[i])?'done':'prog'}">✓ ${esc(rec.byName||'')} · ${esc(timeOf(rec.updatedAt))}</span>`:'<span class="chip low">ما تسجّلت</span>'}<span class="actions"><span class="muted" style="font-size:.8rem">${esc(QA_FORMS[l][0])}</span>${rec?qaTag(rec):''}</span></div>
    ${it.map((t,i)=>`<label style="display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--line);cursor:pointer">${ckBox(`data-qck="${l}" data-i`,i,cur[i],!can)}<span>${esc(t)}</span></label>`).join('')}
    ${can?`<div class="actions" style="margin-top:6px"><input id="qcn-${l}" placeholder="ملاحظة: البند اللي ما تم، ليش، ووش الإجراء" value="${esc(rec&&rec.note||'')}" style="flex:1;min-width:200px"><button type="button" class="pri sm" data-qchk="${l}">حفظ (${fmt(ok)}/${fmt(it.length)})</button></div>`:rec&&rec.note?`<div class="muted">📝 ${esc(rec.note)}</div>`:''}</section>`}).join('')}
function qaTempV(Q,can){const set=qaSet();
  const form=can?`<section class="sec"><h3>تسجيل قراءة حرارة</h3><form class="entry card" id="fQaTemp">
   <div class="fld"><label for="qt-e">الجهاز</label><select id="qt-e" required>${set.eq.map(e=>`<option value="${esc(e.n)}">${esc(e.n)} (${fmt(e.min)}° إلى ${fmt(e.max)}°)</option>`).join('')}</select></div>
   <div class="fld"><label for="qt-v">الحرارة °م</label><input id="qt-v" type="number" step="0.1" required inputmode="decimal"></div>
   <div class="fld"><label for="qt-n">ملاحظة أو الإجراء</label><input id="qt-n" placeholder="إذا خارج الحد: وش سويت؟"></div>
   <div class="actions"><button class="pri" type="submit">حفظ القراءة</button><span class="muted" style="font-size:.85rem">سجّل كل جهاز مرتين باليوم (الصبح والعصر). القراءة اللي خارج الحد تفتح عدم مطابقة تلقائيًا</span></div></form></section>`:'';
  const sum=set.eq.map(e=>{const r=Q.T.filter(x=>x.eq===e.n),v=r.map(x=>num(x.v));
    return `<tr><td>${esc(e.n)}</td><td class="n">${fmt(e.min)}° إلى ${fmt(e.max)}°</td><td class="n">${fmt(r.length)}</td><td class="n">${r.length?fmt(Math.min(...v))+'° / '+fmt(Math.max(...v))+'°':'—'}</td><td>${r.some(x=>!qaTempOk(x))?'<span class="chip low">خارج الحد</span>':r.length<2?'<span class="chip prog">قراءات ناقصة</span>':'<span class="chip done">سليم</span>'}</td></tr>`});
  const rows=Q.T.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return form+`<section class="sec"><h3>ملخص الأجهزة · ${esc(day)}</h3>${tbl('<th>الجهاز</th><th class="n">الحد المسموح</th><th class="n">قراءات</th><th class="n">أقل / أعلى</th><th>الحالة</th>',sum,'','أضف الأجهزة من الإعدادات.')}</section>
  <section class="sec"><h3>القراءات · ${esc(QA_FORMS.temp[0])}</h3>${tbl('<th>الرقم</th><th>الوقت</th><th>الجهاز</th><th class="n">الحرارة</th><th>الحالة</th><th>ملاحظة</th><th>سجّلها</th><th></th>',rows.map(x=>`<tr><td style="white-space:nowrap">${qaTag(x)}</td><td>${esc(timeOf(x.createdAt))}</td><td>${esc(x.eq)}</td><td class="n"><b>${fmt(x.v)}°</b></td><td>${qaTempOk(x)?'<span class="chip done">ضمن الحد</span>':'<span class="chip low">خارج الحد</span>'}</td><td class="wrap">${esc(x.note||'')}</td><td>${esc(x.byName||'')}</td><td>${qaDelBtn(x)}</td></tr>`),'','ما فيه قراءات في هذا اليوم.')}</section>`}
function qaNextCode(d){const p='ZZ-'+d.slice(2).replace(/-/g,'')+'-',n=qaOf('batch').filter(x=>String(x.code||'').startsWith(p)).length+1;return p+String(n).padStart(2,'0')}
function qaBatchV(Q,can){const set=qaSet(),ck=draft.qbck||{},q=lc(draft.qbQ||'');
  const form=can?`<section class="sec"><h3>فحص دفعة إنتاج</h3><form class="entry card" id="fQaBatch">
   <div class="fld"><label for="qb-p">الصنف</label><select id="qb-p" required>${opt(sortByName(S.products),'','اختر الصنف')}</select></div>
   <div class="fld"><label for="qb-c">رقم الدفعة (Batch)</label><input id="qb-c" value="${esc(qaNextCode(day))}" style="direction:ltr"></div>
   <div class="fld"><label for="qb-q">الكمية المنتجة</label><input id="qb-q" type="number" min="0" step="any" inputmode="decimal"></div>
   <div class="fld"><label for="qb-w">متوسط وزن الحبة (جرام)</label><input id="qb-w" type="number" min="0" step="0.1" inputmode="decimal" placeholder="وزّن 5 حبات واقسم على 5"></div>
   <div class="fld"><label for="qb-t">الوزن المطلوب (جرام)</label><input id="qb-t" type="number" min="0" step="0.1" inputmode="decimal"></div>
   <div class="fld"><label for="qb-x">تاريخ الانتهاء</label><input id="qb-x" type="date"></div>
   <div style="grid-column:1/-1;display:grid;gap:2px">${set.batch.map((t,i)=>`<label style="display:flex;gap:10px;align-items:center;padding:4px 0;cursor:pointer">${ckBox('data-qbck',i,ck[i])}<span>${esc(t)}</span></label>`).join('')}</div>
   <div class="fld"><label for="qb-r">النتيجة</label><select id="qb-r"><option value="pass">✅ مقبولة · تنزل للبيع</option><option value="hold">⏸ موقوفة للمراجعة</option><option value="reject">✕ مرفوضة · إتلاف أو إعادة تشغيل</option></select></div>
   <div class="fld" style="grid-column:1/-1"><label for="qb-n">ملاحظات</label><input id="qb-n"></div>
   <div class="actions"><button class="pri" type="submit">حفظ الفحص</button><span class="muted" style="font-size:.85rem">الوزن المسموح ±5%. الدفعة الموقوفة أو المرفوضة تفتح عدم مطابقة تلقائيًا</span></div></form></section>`:'';
  const list=(q?qaOf('batch').filter(x=>lc([x.code,pName(x.product),x.note].join(' ')).includes(q)):Q.B).slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,200);
  const wOff=x=>x.w&&x.wt&&Math.abs(x.w-x.wt)/x.wt>0.05;
  return form+`<section class="sec"><div class="sechead"><h3>${q?'نتائج البحث':'دفعات '+esc(day)}</h3><input id="qbQ" type="search" placeholder="🔎 تتبّع: رقم دفعة أو صنف" value="${esc(draft.qbQ||'')}" style="min-width:200px"></div>
  ${list.length?list.map(x=>{const R=QA_RES[x.result]||QA_RES.hold,it=x.labels||set.batch,okN=it.filter((_,i)=>x.checks&&x.checks[i]).length;
    return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${x.result==='pass'?'var(--good)':x.result==='reject'?'var(--bad)':'var(--warn)'}">
     <div class="sechead" style="margin:0"><b>🍪 ${esc(pName(x.product))} · <span style="direction:ltr;display:inline-block">${esc(x.code)}</span></b><span class="actions"><span class="chip ${R[0]}">${R[1]}</span>${qaTag(x)}</span></div>
     <span class="muted" style="font-size:.88rem">${esc(x.date)} ${esc(timeOf(x.createdAt))} · الكمية ${fmt(x.qty)} · الوزن ${x.w?fmt(x.w)+' جم':'—'}${x.wt?' من '+fmt(x.wt)+' جم':''}${wOff(x)?' <b style="color:var(--bad)">خارج ±5%</b>':''} · الانتهاء ${esc(x.exp||'—')} · البنود ${fmt(okN)}/${fmt(it.length)} · ${esc(x.byName||'')}</span>
     ${okN<it.length?`<span style="color:var(--bad);font-size:.88rem">ما تحقق: ${esc(it.filter((_,i)=>!(x.checks&&x.checks[i])).join('، '))}</span>`:''}
     ${x.note?`<span>📝 ${esc(x.note)}</span>`:''}${x.decision?`<span class="muted">القرار: ${esc(x.decision)} · ${esc(x.decidedByName||'')}</span>`:''}
     <div class="actions">${canDecide()&&x.result==='hold'?`<button type="button" class="sm pri" data-qbres="${esc(x.id)}" data-r="pass">✅ إفراج</button><button type="button" class="sm" data-qbres="${esc(x.id)}" data-r="reject">✕ رفض</button>`:''}${qaDelBtn(x)}</div></div>`}).join(''):'<p class="muted">ما فيه دفعات مفحوصة.</p>'}</section>`}
function qaRecvV(Q,can){const set=qaSet(),ck=draft.qrck||{};
  const form=can?`<section class="sec"><h3>فحص استلام مواد من المورد</h3><form class="entry card" id="fQaRecv">
   <div class="fld"><label for="qr-m">المادة</label><select id="qr-m">${optMat('')}</select></div>
   <div class="fld"><label for="qr-x">أو اكتب اسمها</label><input id="qr-x" placeholder="إذا مو موجودة بالقائمة"></div>
   <div class="fld"><label for="qr-s">المورد</label><input id="qr-s"></div>
   <div class="fld"><label for="qr-l">رقم التشغيلة (Lot)</label><input id="qr-l" style="direction:ltr"></div>
   <div class="fld"><label for="qr-q">الكمية</label><input id="qr-q"></div>
   <div class="fld"><label for="qr-e">تاريخ انتهاء المادة</label><input id="qr-e" type="date"></div>
   <div class="fld"><label for="qr-t">حرارة الاستلام °م (للمبرد)</label><input id="qr-t" type="number" step="0.1" inputmode="decimal"></div>
   <div style="grid-column:1/-1;display:grid;gap:2px">${set.recv.map((t,i)=>`<label style="display:flex;gap:10px;align-items:center;padding:4px 0;cursor:pointer">${ckBox('data-qrck',i,ck[i])}<span>${esc(t)}</span></label>`).join('')}</div>
   <div class="fld"><label for="qr-r">القرار</label><select id="qr-r"><option value="accept">✅ قبول الاستلام</option><option value="reject">✕ رفض وإرجاع للمورد</option></select></div>
   <div class="fld" style="grid-column:1/-1"><label for="qr-n">ملاحظات</label><input id="qr-n"></div>
   <div class="actions"><button class="pri" type="submit">حفظ الاستلام</button></div></form></section>`:'';
  const rows=Q.R.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return form+`<section class="sec"><h3>استلامات ${esc(day)} · ${esc(QA_FORMS.recv[0])}</h3>${tbl('<th>الرقم</th><th>المادة</th><th>المورد</th><th>Lot</th><th>الكمية</th><th>الانتهاء</th><th class="n">الحرارة</th><th>البنود</th><th>القرار</th><th>ملاحظات</th><th></th>',
    rows.map(x=>{const it=x.labels||set.recv,okN=it.filter((_,i)=>x.checks&&x.checks[i]).length,R=QA_RCV[x.result]||QA_RCV.accept;
      return `<tr><td style="white-space:nowrap">${qaTag(x)}</td><td>${esc(x.name)}</td><td>${esc(x.supplier||'')}</td><td style="direction:ltr">${esc(x.lot||'')}</td><td>${esc(x.qty||'')}</td><td>${esc(x.exp||'')}</td><td class="n">${x.temp!==''&&x.temp!=null?fmt(x.temp)+'°':'—'}</td><td>${fmt(okN)}/${fmt(it.length)}</td><td><span class="chip ${R[0]}">${R[1]}</span></td><td class="wrap">${esc(x.note||'')}</td><td>${qaDelBtn(x)}</td></tr>`}),'','ما فيه استلامات في هذا اليوم.')}</section>`}
function qaNcrV(Q,can){const f=draft.qnF||'open',P=qaPeople(),hd=deptHead('qa');
  const form=can?`<section class="sec"><h3>تسجيل مشكلة جودة أو شكوى عميل</h3><form class="entry card" id="fQaNcr">
   <div class="fld"><label for="qn-s">المصدر</label><select id="qn-s">${Object.entries(QA_SRC).map(([k,v])=>`<option value="${k}"${k==='complaint'?' selected':''}>${v}</option>`).join('')}</select></div>
   <div class="fld"><label for="qn-v">الخطورة</label><select id="qn-v">${Object.entries(QA_SEV).map(([k,v])=>`<option value="${k}"${k==='med'?' selected':''}>${v[1]}</option>`).join('')}</select></div>
   <div class="fld" style="grid-column:1/-1"><label for="qn-t">المشكلة باختصار</label><input id="qn-t" required placeholder="مثال: العميل لقى الكوكيز مكسّر داخل العلبة"></div>
   <div class="fld" style="grid-column:1/-1"><label for="qn-d">التفاصيل</label><textarea id="qn-d" rows="2" style="font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line)"></textarea></div>
   <div class="fld"><label for="qn-p">الصنف</label><select id="qn-p">${opt(sortByName(S.products),'','بدون')}</select></div>
   <div class="fld"><label for="qn-b">رقم الدفعة</label><input id="qn-b" style="direction:ltr" placeholder="ZZ-…"></div>
   <div class="fld"><label for="qn-c">العميل</label><input id="qn-c" list="clientList"></div>
   <div class="fld"><label for="qn-o">المسؤول عن الحل</label><select id="qn-o"><option value="">اختر</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===hd?' selected':''}>${esc(p.name||'مستخدم')}</option>`).join('')}</select></div>
   <div class="fld"><label for="qn-u">آخر موعد للحل</label><input id="qn-u" type="date" value="${esc(shiftDay(day,3))}"></div>
   <div class="actions"><button class="pri" type="submit">فتح عدم مطابقة</button></div></form>${typeof clientList==='function'?clientList():''}</section>`:'';
  const all=qaOf('ncr').filter(x=>f==='all'?true:f==='closed'?x.status==='closed':x.status!=='closed').sort((a,b)=>(a.status==='closed')-(b.status==='closed')||(b.createdAt||0)-(a.createdAt||0)).slice(0,200);
  const fb=(k,lb)=>`<button type="button" class="sm${f===k?' pri':''}" data-qnf="${k}">${lb}</button>`;
  const mine=x=>canDecide()||x.owner===ME||x.createdBy===ME;
  return form+`<section class="sec"><div class="sechead"><h3>سجل عدم المطابقة والإجراءات التصحيحية</h3><span class="actions">${fb('open','المفتوحة')}${fb('closed','المغلقة')}${fb('all','الكل')}</span></div>
  ${all.length?all.map(x=>{const V=QA_SEV[x.sev]||QA_SEV.med,od=qaOverdue(x);
    return `<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${x.status==='closed'?'var(--good)':x.sev==='high'||od?'var(--bad)':'var(--warn)'}">
     <div class="sechead" style="margin:0"><b>${x.status==='closed'?'✅':'⚠️'} ${esc(x.title)}</b><span class="actions"><span class="chip ${V[0]}">${V[1]}</span><span class="chip ${x.status==='closed'?'done':od?'low':'prog'}">${x.status==='closed'?'مغلقة':od?'متأخرة':'مفتوحة'}</span>${qaTag(x)}</span></div>
     <span class="muted" style="font-size:.88rem">${esc(QA_SRC[x.src]||'')}${x.auto?' (تلقائي)':''} · ${esc(x.date)} · فتحها ${esc(x.byName||'')}${x.product?' · '+esc(pName(x.product)):''}${x.batch?' · دفعة '+esc(x.batch):''}${x.client?' · العميل '+esc(x.client):''}</span>
     ${x.desc?`<span>${esc(x.desc)}</span>`:''}
     <span style="font-size:.9rem">👤 المسؤول: <b>${x.owner?esc(personName(x.owner)):'غير محدد'}</b> · الموعد ${esc(x.due||'—')}</span>
     ${x.cause?`<div style="background:var(--accent-soft);border-radius:8px;padding:8px"><b>السبب الجذري:</b> ${esc(x.cause)}</div>`:''}
     ${x.action?`<div style="background:var(--good-soft);border-radius:8px;padding:8px"><b>الإجراء التصحيحي:</b> ${esc(x.action)}<br><small class="muted">أغلقها ${esc(x.closedByName||'')} ${x.closedAt?esc(new Date(x.closedAt).toLocaleDateString('ar')):''}</small></div>`:''}
     ${can&&mine(x)?`<div class="actions">${x.status!=='closed'?`<button type="button" class="sm" data-qn="cause" data-id="${esc(x.id)}">🔍 السبب الجذري</button><button type="button" class="sm pri" data-qn="close" data-id="${esc(x.id)}">✅ الإجراء والإغلاق</button>`:canDecide()?`<button type="button" class="sm" data-qn="reopen" data-id="${esc(x.id)}">↩️ إعادة فتح</button>`:''}${qaDelBtn(x)}</div>`:''}</div>`}).join(''):'<p class="muted">ما فيه شي هنا.</p>'}</section>`}
function qaLogV(Q,can){const due=qaDue(),hist=qaOf('log').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0)).slice(0,60);
  const form=can?`<section class="sec"><h3>تسجيل عمل دوري</h3><form class="entry card" id="fQaLog">
   <div class="fld"><label for="ql-k">النوع</label><select id="ql-k">${Object.entries(QA_LOGK).map(([k,v])=>`<option value="${k}">${v[0]}${v[1]?` (كل ${v[1]} يوم)`:''}</option>`).join('')}</select></div>
   <div class="fld"><label for="ql-t">التفاصيل</label><input id="ql-t" placeholder="اسم الموظف للشهادة الصحية، أو اسم الشركة"></div>
   <div class="fld"><label for="ql-x">الموعد القادم</label><input id="ql-x" type="date" value="${esc(shiftDay(day,30))}"></div>
   <div class="fld" style="grid-column:1/-1"><label for="ql-n">ملاحظات</label><input id="ql-n" placeholder="رقم التقرير، الملاحظات، المبلغ…"></div>
   <div class="actions"><button class="pri" type="submit">حفظ</button><span class="muted" style="font-size:.85rem">ينحسب الموعد القادم تلقائيًا، ويطلع تنبيه قبله بأسبوع</span></div></form></section>`:'';
  return form+`<section class="sec"><h3>المواعيد القادمة</h3>${tbl('<th>العمل</th><th>آخر مرة</th><th>الموعد القادم</th><th>الحالة</th>',due.map(x=>`<tr><td>${esc(qaLogLabel(x))}</td><td>${esc(x.date)}</td><td>${esc(x.next)}</td><td>${x.days<0?`<span class="chip low">متأخر ${fmt(-x.days)} يوم</span>`:x.days<=7?`<span class="chip prog">خلال ${fmt(x.days)} يوم</span>`:`<span class="chip done">بعد ${fmt(x.days)} يوم</span>`}</td></tr>`),'','سجّل أول عمل دوري (مكافحة الحشرات، الشهادات الصحية…) عشان تطلع المواعيد هنا.')}</section>
  <section class="sec"><h3>السجل · ${esc(QA_FORMS.log[0])}</h3>${tbl('<th>الرقم</th><th>التاريخ</th><th>العمل</th><th>الموعد القادم</th><th>ملاحظات</th><th>سجّلها</th><th></th>',hist.map(x=>`<tr><td style="white-space:nowrap">${qaTag(x)}</td><td>${esc(x.date)}</td><td>${esc(qaLogLabel(x))}</td><td>${esc(x.next||'—')}</td><td class="wrap">${esc(x.note||'')}</td><td>${esc(x.byName||'')}</td><td>${qaDelBtn(x)}</td></tr>`),'','')}</section>`}
function qaSetV(){if(!canDecide())return '';const s=qaSet(),ta=(id,v,r)=>`<textarea id="${id}" rows="${r||6}" style="width:100%;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line)">${esc(v)}</textarea>`;
  const prods=sortByName(S.products.filter(p=>!p.inactive));
  return `<form id="fQaSet" class="card" style="display:flex;flex-direction:column;gap:12px">
   <p class="muted" style="margin:0">سطر لكل بند. التعديل يطبق على التسجيلات الجديدة فقط، والقديمة تبقى بنفس بنودها.</p>
   <div><b>🌡️ الأجهزة وحدود الحرارة</b> <small class="muted">بالشكل: الاسم | أقل حرارة | أعلى حرارة</small>${ta('qs-eq',s.eq.map(e=>`${e.n} | ${e.min} | ${e.max}`).join('\n'),5)}</div>
   ${Object.entries(QA_LISTS).map(([l,lb])=>`<div><b>✅ ${esc(lb)}</b>${ta('qs-l-'+l,(s.lists[l]||[]).join('\n'))}</div>`).join('')}
   <div><b>🛡️ فريق الهسب</b> <small class="muted">الأسماء والأدوار</small><input id="qs-team" value="${esc(s.team||'')}" style="width:100%" placeholder="مثال: صالح العبري (رئيس الفريق)، مسؤول الإنتاج، مسؤول الجودة"></div>
   <div><b>🛡️ مراحل الإنتاج وتحليل المخاطر</b> <small class="muted">بالشكل: المرحلة | المخاطر | إجراء التحكم | رقم النقطة الحرجة (اتركه فاضي إذا مو حرجة)</small>${ta('qs-steps',s.steps.map(x=>[x.n,x.hz,x.ctl,x.ccp||''].join(' | ')).join('\n'),9)}</div>
   <div><b>🛡️ نقاط التحكم الحرجة CCP</b> <small class="muted">بالشكل: الرقم | الاسم | المرحلة | الخطر | num أو bool | أقل حد | أعلى حد | الوحدة | طريقة المراقبة | عدد القراءات باليوم | الإجراء التصحيحي</small>${ta('qs-ccps',s.ccps.map(c=>[c.id,c.n,c.step,c.hz,c.t,c.min??'',c.max??'',c.u||'',c.mon,c.freq||1,c.act].join(' | ')).join('\n'),5)}</div>
   <div><b>🍪 بنود فحص الدفعة</b>${ta('qs-b',s.batch.join('\n'))}</div>
   <div><b>📦 بنود فحص الاستلام</b>${ta('qs-r',s.recv.join('\n'),5)}</div>
   <div><b>📏 مواصفات الأصناف</b> <small class="muted">وزن الحبة بالجرام، ومدة الصلاحية بالأيام. تنعبى تلقائيًا في فحص الدفعة</small>
     <div class="fld" style="max-width:260px"><label for="qs-sd">مدة الصلاحية الافتراضية (يوم)</label><input id="qs-sd" type="number" min="1" value="${esc(s.shelfDef||60)}"></div>
     ${tbl('<th>الصنف</th><th class="n">وزن الحبة (جم)</th><th class="n">الصلاحية (يوم)</th>',prods.map(p=>{const v=s.spec[p.id]||{};return `<tr><td>${esc(p.name)}</td><td class="n"><input id="qs-w-${esc(p.id)}" type="number" min="0" step="0.1" value="${v.w?esc(v.w):''}" style="width:90px"></td><td class="n"><input id="qs-d-${esc(p.id)}" type="number" min="0" value="${v.d?esc(v.d):''}" style="width:90px"></td></tr>`}),'','ما فيه أصناف.')}</div>
   <div class="actions"><button class="pri" type="submit">حفظ إعدادات الجودة</button></div></form>`}
/* saving */
const qaRec=(type,o)=>{const d=(o&&o.date)||day;return {id:'qa-'+type+'-'+uid(),type,date:d,no:qaNextNo(type,d),...o,createdBy:ME,byName:personName(ME)}};
async function qaAutoNcr(src,title,o){return put('quality',qaRec('ncr',{src,title,sev:o.sev||'med',desc:o.desc||'',product:o.product||'',batch:o.batch||'',ref:o.ref||'',owner:deptHead('qa')||'',due:shiftDay(day,o.days||2),status:'open',auto:true}))}
async function saveQaCheck(l){const set=qaSet(),old=qaChk(l,day),it=old&&old.labels||set.lists[l]||[],cur=(draft.qck||{})[l+'|'+day]||{},note=val('qcn-'+l);
  const items={};it.forEach((_,i)=>items[i]=cur[i]?1:0);const bad=it.filter((_,i)=>!items[i]);
  if(bad.length&&!note){toast(`فيه ${bad.length} بند ما تم. اكتب في الملاحظة السبب والإجراء`);return}
  const rec={...(old||{}),id:'qa-chk-'+l+'-'+day,type:'check',list:l,date:day,no:old?qaNo(old):qaNextNo('check',day),items,labels:it,note,createdBy:old?old.createdBy:ME,byName:personName(ME)};
  if(await put('quality',rec))toast(`تم حفظ "${QA_LISTS[l]}" · ${it.length-bad.length}/${it.length}`)}
async function saveQaTemp(){const eq=val('qt-e'),vs=val('qt-v');if(!eq||vs===''){toast('اختر الجهاز واكتب الحرارة');return}
  const rec=qaRec('temp',{eq,v:num(vs),note:val('qt-n')}),ok=qaTempOk(rec);
  if(!ok&&!rec.note){toast('الحرارة خارج الحد. اكتب في الملاحظة وش الإجراء اللي سويته');return}
  clear(['qt-v','qt-n']);if(!await put('quality',rec))return;
  if(!ok){const e=qaEq(eq);await qaAutoNcr('temp',`حرارة ${eq} ${fmt(rec.v)}° (المسموح ${fmt(e.min)}° إلى ${fmt(e.max)}°)`,{desc:rec.note,ref:rec.id,sev:'high',days:1})}
  toast(ok?'تم حفظ القراءة':'تم الحفظ وانفتحت عدم مطابقة')}
async function saveQaBatch(){const set=qaSet(),p=val('qb-p');if(!p){toast('اختر الصنف');return}
  const ck=draft.qbck||{},checks={};set.batch.forEach((_,i)=>checks[i]=ck[i]?1:0);
  const w=num(val('qb-w')),t=num(val('qb-t')),result=val('qb-r')||'pass',fails=set.batch.filter((_,i)=>!checks[i]);
  if(w&&t&&Math.abs(w-t)/t>0.05)fails.push(`الوزن ${fmt(w)} جم خارج ±5% من ${fmt(t)} جم`);
  if(result==='pass'&&fails.length){toast('فيه بنود ما تحققت: '+fails[0]+'. علّمها أو غيّر النتيجة إلى موقوفة');return}
  const rec=qaRec('batch',{product:p,code:val('qb-c')||qaNextCode(day),qty:num(val('qb-q')),w,wt:t,exp:val('qb-x'),checks,labels:set.batch,result,note:val('qb-n')});
  draft.qbck={};clear(['qb-p','qb-q','qb-w','qb-t','qb-x','qb-n']);skipRestore=true;
  if(!await put('quality',rec))return;
  if(result!=='pass')await qaAutoNcr('batch',`دفعة ${rec.code} · ${pName(p)} ${QA_RES[result][1]}`,{desc:[fails.join('، '),rec.note].filter(Boolean).join(' · '),product:p,batch:rec.code,ref:rec.id,sev:result==='reject'?'high':'med'});
  toast('تم حفظ فحص الدفعة '+rec.code)}
async function saveQaRecv(){const set=qaSet(),m=val('qr-m'),name=m?mName(m):val('qr-x');if(!name){toast('اختر المادة أو اكتب اسمها');return}
  const ck=draft.qrck||{},checks={};set.recv.forEach((_,i)=>checks[i]=ck[i]?1:0);const fails=set.recv.filter((_,i)=>!checks[i]);
  const result=val('qr-r')||'accept',exp=val('qr-e');
  if(result==='accept'&&exp&&exp<day){toast('المادة منتهية الصلاحية، ما تنقبل');return}
  if(result==='accept'&&fails.length){toast('فيه بنود ما تحققت. علّمها أو ارفض الاستلام');return}
  const rec=qaRec('recv',{material:m,name,supplier:val('qr-s'),lot:val('qr-l'),qty:val('qr-q'),exp,temp:val('qr-t'),checks,labels:set.recv,result,note:val('qr-n')});
  draft.qrck={};clear(['qr-m','qr-x','qr-s','qr-l','qr-q','qr-e','qr-t','qr-n']);skipRestore=true;
  if(!await put('quality',rec))return;
  if(result==='reject')await qaAutoNcr('recv',`رفض استلام ${name}${rec.supplier?' من '+rec.supplier:''}`,{desc:[fails.join('، '),rec.note].filter(Boolean).join(' · '),ref:rec.id});
  toast(result==='reject'?'تم تسجيل رفض الاستلام':'تم تسجيل الاستلام')}
async function saveQaNcr(){const title=val('qn-t');if(!title){toast('اكتب المشكلة باختصار');return}
  const rec=qaRec('ncr',{src:val('qn-s')||'other',sev:val('qn-v')||'med',title,desc:val('qn-d'),product:val('qn-p'),batch:val('qn-b'),client:val('qn-c'),owner:val('qn-o'),due:val('qn-u')||shiftDay(day,3),status:'open'});
  clear(['qn-t','qn-d','qn-b','qn-c']);if(await put('quality',rec))toast('تم فتح عدم المطابقة')}
async function qaNcrAct(id,act){const x=byId('quality',id);if(!x)return;
  if(act==='cause'){const t=await askReason('السبب الجذري','ليش صارت المشكلة؟ مثال: حرارة الفرن مو ثابتة، أو العامل ما تدرّب');if(t==null)return;if(await put('quality',{...x,cause:t}))toast('تم حفظ السبب');return}
  if(act==='close'){const t=await askReason('الإجراء التصحيحي وإغلاق المشكلة','وش اللي انعمل عشان تنحل وما تتكرر؟');if(t==null)return;if(await put('quality',{...x,action:t,status:'closed',closedAt:Date.now(),closedBy:ME,closedByName:personName(ME)}))toast('تم إغلاق عدم المطابقة');return}
  if(act==='reopen'&&canDecide()){if(await put('quality',{...x,status:'open',closedAt:null}))toast('انفتحت من جديد')}}
async function qaBatchRes(id,r){const x=byId('quality',id);if(!x||!canDecide())return;
  const t=await askReason(r==='pass'?'الإفراج عن الدفعة للبيع':'رفض الدفعة','اكتب سبب القرار');if(t==null)return;
  if(await put('quality',{...x,result:r,decision:t,decidedBy:ME,decidedByName:personName(ME),decidedAt:Date.now()}))toast('تم تحديث حالة الدفعة')}
async function saveQaLog(){const k=val('ql-k')||'other',title=val('ql-t');if(k==='other'&&!title){toast('اكتب وش العمل');return}
  const rec=qaRec('log',{kind:k,title,next:val('ql-x'),note:val('ql-n')});clear(['ql-t','ql-n']);if(await put('quality',rec))toast('تم الحفظ')}
async function saveQaSet(){if(!canDecide())return;
  const lines=id=>(document.getElementById(id)?.value||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const eq=lines('qs-eq').map(s=>{const p=s.split('|').map(x=>x.trim());return {n:p[0],min:num(p[1]),max:num(p[2])}}).filter(e=>e.n);
  const spec={};S.products.forEach(p=>{const w=val('qs-w-'+p.id),d=val('qs-d-'+p.id);if(w||d)spec[p.id]={w:num(w),d:num(d)}});
  const old=byId('quality','qa-settings')||{};
  const rec={...old,id:'qa-settings',type:'settings',eq,lists:Object.fromEntries(Object.keys(QA_LISTS).map(l=>[l,lines('qs-l-'+l)])),batch:lines('qs-b'),recv:lines('qs-r'),spec,shelfDef:num(val('qs-sd'))||60,team:val('qs-team'),
    steps:lines('qs-steps').map(s=>{const p=s.split('|').map(x=>x.trim());return {n:p[0],hz:p[1]||'',ctl:p[2]||'',ccp:p[3]||''}}).filter(x=>x.n),
    ccps:lines('qs-ccps').map(s=>{const p=s.split('|').map(x=>x.trim());return {id:p[0],n:p[1]||p[0],step:p[2]||'',hz:p[3]||'',t:p[4]==='bool'?'bool':'num',min:p[5]===''||p[5]==null?'':num(p[5]),max:p[6]===''||p[6]==null?'':num(p[6]),u:p[7]||'',mon:p[8]||'',freq:Math.max(1,Math.round(num(p[9]))||1),act:p[10]||''}}).filter(c=>c.id)};
  if(!eq.length||!rec.batch.length){toast('لازم جهاز واحد وبند فحص واحد على الأقل');return}
  if(await put('quality',rec))toast('تم حفظ إعدادات الجودة')}
function notifyQa(x){if(!x||x.type!=='ncr'||x.createdBy===ME||!(canDecide()||x.owner===ME))return;
  const title=(x.sev==='high'?'🔴 ':'⚠️ ')+'مشكلة جودة جديدة',body=x.title||'';toast(title+' · '+body);if(x.sev==='high')beep();
  if(('Notification' in window)&&Notification.permission==='granted'&&navigator.serviceWorker)
    navigator.serviceWorker.ready.then(r=>r.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'qa-'+x.id,data:{url:'./#quality'}})).catch(()=>{})}
function qaReportHTML(d){const Q=qaDay(d),set=qaSet(),g=qaGrade(Q.pct),ok=v=>v?'<b class="ok">✓</b>':'<b class="x">✕</b>';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير الجودة ${esc(d)}</title><style>
  @page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:10px;margin:0}
  h1{font-size:18px;margin:0 0 2px}h2{font-size:13px;margin:0 0 4px}.sub{color:#666;margin-bottom:6px}
  .k{display:flex;gap:8px;margin:8px 0 10px;flex-wrap:wrap}.k div{border:1px solid #ccc;border-radius:6px;padding:6px 12px}.k b{font-size:16px;display:block}
  section{border:1px solid #ddd;border-radius:8px;padding:8px 10px;margin-bottom:8px;page-break-inside:avoid}table{width:100%;border-collapse:collapse;margin:4px 0}th,td{border:1px solid #bbb;padding:3px 5px;text-align:center}th{background:#f1ece4}td.l{text-align:start}
  .x{color:#b3261e}.ok{color:#1b7f3b}.cols{display:grid;grid-template-columns:1fr 1fr;gap:8px}ul{margin:4px 0;padding-inline-start:18px}.sig{display:flex;justify-content:space-between;margin-top:18px;font-size:11px}</style></head><body>
  <h1>🍪 زيزكوكيز · تقرير الجودة وسلامة الغذاء <small style="font-size:11px;color:#666;direction:ltr;display:inline-block">${QA_FORMS.daily[0]}</small></h1><div class="sub">${esc(dayLabel(d))} · طُبع ${esc(new Date().toLocaleString('ar'))}</div>
  <div class="k"><div>نسبة الالتزام<b style="color:${g[1]}">${Q.pct==null?'—':Q.pct+'%'} ${g[0]}</b></div><div>الفحوصات<b>${fmt(Q.checks)} / ${fmt(Q.lists)}</b></div><div>قراءات الحرارة<b>${fmt(Q.T.length)}${Q.Tbad.length?` <span class="x">(${fmt(Q.Tbad.length)} خارج الحد)</span>`:''}</b></div><div>الدفعات<b>${fmt(Q.B.length)}</b></div><div>عدم مطابقة مفتوحة<b class="${Q.open.length?'x':''}">${fmt(Q.open.length)}</b></div></div>
  <section><h2>⚠️ التنبيهات</h2>${Q.w.length?`<ul>${Q.w.map(w=>`<li class="x">${esc(w)}</li>`).join('')}</ul>`:'<div class="ok">✓ ما فيه ملاحظات</div>'}</section>
  <div class="cols">${Object.entries(QA_LISTS).map(([l,lb])=>{const c=qaChk(l,d),it=c&&c.labels||set.lists[l]||[];
    return `<section><h2>✅ ${esc(lb)}</h2>${c?`<table>${it.map((t,i)=>`<tr><td class="l">${esc(t)}</td><td style="width:26px">${ok(c.items&&c.items[i])}</td></tr>`).join('')}</table><small>${esc(c.byName||'')} · ${esc(timeOf(c.updatedAt))}${c.note?' · '+esc(c.note):''}</small>`:'<div class="x">ما تسجّلت</div>'}</section>`}).join('')}</div>
  <section><h2>🌡️ سجل الحرارة</h2>${Q.T.length?`<table><tr><th>الوقت</th><th>الجهاز</th><th>الحرارة</th><th>الحد</th><th>الحالة</th><th>ملاحظة</th><th>سجّلها</th></tr>${Q.T.map(x=>{const e=qaEq(x.eq);return `<tr><td>${esc(timeOf(x.createdAt))}</td><td>${esc(x.eq)}</td><td>${fmt(x.v)}°</td><td>${e?fmt(e.min)+'° إلى '+fmt(e.max)+'°':''}</td><td>${qaTempOk(x)?'<span class="ok">ضمن الحد</span>':'<span class="x">خارج الحد</span>'}</td><td>${esc(x.note||'')}</td><td>${esc(x.byName||'')}</td></tr>`}).join('')}</table>`:'<div class="x">ما فيه قراءات</div>'}</section>
  <section><h2>🛡️ الهسب HACCP · مراقبة نقاط التحكم الحرجة</h2>${set.ccps.map(c=>{const R=Q.H.filter(x=>x.ccp===c.id);return `<div style="margin:4px 0"><b>${esc(c.n)}</b> · الحد الحرج: ${esc(ccpLimit(c))} · ${fmt(R.length)}/${fmt(c.freq||1)} قراءات</div>${R.length?`<table><tr><th>الوقت</th><th>القراءة</th><th>الحالة</th><th>الدفعة</th><th>ملاحظة / الإجراء</th><th>سجّلها</th></tr>${R.map(x=>`<tr><td>${esc(timeOf(x.createdAt))}</td><td>${c.t==='bool'?(x.v?'مطابق':'غير مطابق'):fmt(x.v)+' '+esc(c.u||'')}</td><td>${ccpOk(c,x)?'<span class="ok">ضمن الحد</span>':'<span class="x">انحراف</span>'}</td><td>${esc(x.batch||'')}</td><td>${esc(x.note||'')}</td><td>${esc(x.byName||'')}</td></tr>`).join('')}</table>`:'<div class="x">ما تسجّلت قراءات</div>'}`}).join('')}<small>آخر مراجعة وتحقق: ${Q.lv?esc(Q.lv.date)+' · '+esc(Q.lv.byName||''):'لا يوجد'}</small></section>
  <section><h2>🍪 فحص الدفعات</h2>${Q.B.length?`<table><tr><th>الصنف</th><th>الدفعة</th><th>الكمية</th><th>الوزن</th><th>الانتهاء</th><th>البنود</th><th>النتيجة</th></tr>${Q.B.map(x=>{const it=x.labels||set.batch;return `<tr><td>${esc(pName(x.product))}</td><td>${esc(x.code)}</td><td>${fmt(x.qty)}</td><td>${x.w?fmt(x.w)+' جم':'—'}</td><td>${esc(x.exp||'')}</td><td>${fmt(it.filter((_,i)=>x.checks&&x.checks[i]).length)}/${fmt(it.length)}</td><td class="${x.result==='pass'?'ok':'x'}">${(QA_RES[x.result]||QA_RES.hold)[1]}</td></tr>`}).join('')}</table>`:'<div>ما فيه دفعات</div>'}</section>
  ${Q.R.length?`<section><h2>📦 استلام المواد</h2><table><tr><th>المادة</th><th>المورد</th><th>Lot</th><th>الانتهاء</th><th>القرار</th></tr>${Q.R.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.supplier||'')}</td><td>${esc(x.lot||'')}</td><td>${esc(x.exp||'')}</td><td class="${x.result==='reject'?'x':'ok'}">${(QA_RCV[x.result]||QA_RCV.accept)[1]}</td></tr>`).join('')}</table></section>`:''}
  <section><h2>⚠️ عدم المطابقة المفتوحة</h2>${Q.open.length?`<table><tr><th>التاريخ</th><th>المشكلة</th><th>الخطورة</th><th>المسؤول</th><th>الموعد</th></tr>${Q.open.map(x=>`<tr><td>${esc(x.date)}</td><td class="l">${esc(x.title)}</td><td>${(QA_SEV[x.sev]||QA_SEV.med)[1]}</td><td>${x.owner?esc(personName(x.owner)):'—'}</td><td class="${qaOverdue(x)?'x':''}">${esc(x.due||'')}</td></tr>`).join('')}</table>`:'<div class="ok">✓ لا يوجد</div>'}</section>
  <div class="sig"><span>مسؤول الجودة: ____________________</span><span>مدير المصنع: ____________________</span></div></body></html>`}
function qaPrint(html){const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0;left:0;bottom:0';document.body.appendChild(f);
  const w=f.contentWindow;w.document.open();w.document.write(html);w.document.close();
  setTimeout(()=>{try{w.focus();w.print()}catch(e){toast('تعذّر فتح الطباعة')}setTimeout(()=>f.remove(),60000)},400)}
function printQaReport(d){qaPrint(qaReportHTML(d))}
/* one controlled document: company header, form code, serial, fields, checklist, linked records and signatures */
const QA_DOC_CSS=`@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}
  .hd{display:grid;grid-template-columns:1fr auto;gap:10px;border:2px solid #4A2717;border-radius:8px;padding:10px 12px;margin-bottom:10px}.hd h1{font-size:17px;margin:0 0 3px}.hd .co{color:#666}
  .meta{border-collapse:collapse}.meta td{border:1px solid #bbb;padding:3px 8px;font-size:10.5px}.meta td:first-child{background:#f1ece4;font-weight:700}
  table.f{width:100%;border-collapse:collapse;margin:6px 0}table.f th,table.f td{border:1px solid #bbb;padding:5px 7px;text-align:start;vertical-align:top}table.f th{background:#f1ece4;width:30%}
  table.c{width:100%;border-collapse:collapse;margin:6px 0}table.c th,table.c td{border:1px solid #bbb;padding:4px 6px}table.c th{background:#f1ece4}table.c td.m{text-align:center;width:60px}
  h2{font-size:13px;margin:12px 0 4px}.ok{color:#1b7f3b;font-weight:700}.x{color:#b3261e;font-weight:700}.box{border:1px solid #bbb;border-radius:6px;padding:8px;white-space:pre-line;min-height:30px}
  .sig{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:24px}.sig div{border-top:1px solid #444;padding-top:4px;text-align:center;font-size:10.5px}.ft{margin-top:14px;color:#888;font-size:9px;display:flex;justify-content:space-between}`;
function qaDocShell(code,title,no,date,body){
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(code)} ${esc(no||'')}</title><style>${QA_DOC_CSS}</style></head><body>
  <div class="hd"><div><h1>🍪 ${esc(title)}</h1><div class="co">مصنع امداد الحلوى للحلويات · زيزكوكيز · جدة، المدينة الصناعية الأولى</div></div>
   <table class="meta"><tr><td>رمز النموذج</td><td style="direction:ltr">${esc(code)}</td></tr>${no?`<tr><td>رقم المعاملة</td><td style="direction:ltr"><b>${esc(no)}</b></td></tr>`:''}<tr><td>التاريخ</td><td>${esc(date||'')}</td></tr><tr><td>الإصدار</td><td>01</td></tr></table></div>
  ${body}
  <div class="sig"><div>أعدّه</div><div>مسؤول الجودة</div><div>اعتماد المدير</div></div>
  <div class="ft"><span>طُبع ${esc(new Date().toLocaleString('ar'))} من نظام زيزكوكيز</span><span>${esc(code)} · ${esc(no||'')}</span></div></body></html>`}
function qaDocHTML(x){const set=qaSet(),F=qaFormOf(x),rows=[],yes=v=>v?'<span class="ok">✓ مطابق</span>':'<span class="x">✕ غير مطابق</span>';
  const row=(a,b,raw)=>{if(b!==''&&b!=null)rows.push(`<tr><th>${esc(a)}</th><td>${raw?b:esc(b)}</td></tr>`)};
  const checks=(labels,c)=>labels&&labels.length?`<h2>بنود الفحص</h2><table class="c"><tr><th>#</th><th>البند</th><th>النتيجة</th></tr>${labels.map((t,i)=>`<tr><td class="m">${i+1}</td><td>${esc(t)}</td><td class="m">${c&&c[i]?'<span class="ok">✓</span>':'<span class="x">✕</span>'}</td></tr>`).join('')}</table>`:'';
  let extra='';
  row('سجّله',x.byName||'');row('وقت التسجيل',x.createdAt?new Date(x.createdAt).toLocaleString('ar'):'');
  if(x.type==='check'){const it=x.labels||set.lists[x.list]||[];row('القائمة',QA_LISTS[x.list]||x.list);row('النتيجة',`${it.filter((_,i)=>x.items&&x.items[i]).length} من ${it.length} بند`);extra=checks(it,x.items)+(x.note?`<h2>الملاحظات والإجراء</h2><div class="box">${esc(x.note)}</div>`:'')}
  if(x.type==='temp'){const e=qaEq(x.eq);row('الجهاز',x.eq);row('الحد المسموح',e?`${fmt(e.min)}° إلى ${fmt(e.max)}°م`:'');row('القراءة',fmt(x.v)+'°م');row('الحالة',qaTempOk(x)?'<span class="ok">ضمن الحد</span>':'<span class="x">خارج الحد</span>',1);row('الإجراء / ملاحظة',x.note||'')}
  if(x.type==='ccp'){const c=set.ccps.find(c=>c.id===x.ccp)||{};row('نقطة التحكم الحرجة',c.n||x.ccp);row('المرحلة',c.step||'');row('الخطر',c.hz||'');row('الحد الحرج',c.n?ccpLimit(c):'');
    row('القراءة',c.t==='bool'?(x.v?'مطابق':'غير مطابق'):fmt(x.v)+' '+(c.u||''));row('الحالة',ccpOk(c.n?c:null,x)?'<span class="ok">ضمن الحد الحرج</span>':'<span class="x">انحراف عن الحد الحرج</span>',1);row('رقم الدفعة',x.batch||'');row('طريقة المراقبة',c.mon||'');row('الإجراء التصحيحي المعتمد',c.act||'');row('الإجراء المتخذ / ملاحظة',x.note||'')}
  if(x.type==='batch'){row('الصنف',pName(x.product));row('رقم الدفعة',x.code);row('الكمية',fmt(x.qty));row('متوسط وزن الحبة',x.w?fmt(x.w)+' جم':'');row('الوزن المطلوب',x.wt?fmt(x.wt)+' جم':'');row('تاريخ الانتهاء',x.exp||'');
    row('النتيجة',`<span class="${x.result==='pass'?'ok':'x'}">${(QA_RES[x.result]||QA_RES.hold)[1]}</span>`,1);row('ملاحظات',x.note||'');row('قرار الإدارة',x.decision?x.decision+' · '+(x.decidedByName||''):'');extra=checks(x.labels||set.batch,x.checks)}
  if(x.type==='recv'){row('المادة',x.name);row('المورد',x.supplier||'');row('رقم التشغيلة Lot',x.lot||'');row('الكمية',x.qty||'');row('تاريخ انتهاء المادة',x.exp||'');row('حرارة الاستلام',x.temp!==''&&x.temp!=null?fmt(x.temp)+'°م':'');
    row('القرار',`<span class="${x.result==='reject'?'x':'ok'}">${(QA_RCV[x.result]||QA_RCV.accept)[1]}</span>`,1);row('ملاحظات',x.note||'');extra=checks(x.labels||set.recv,x.checks)}
  if(x.type==='ncr'){const src=x.ref&&byId('quality',x.ref);row('المصدر',(QA_SRC[x.src]||'')+(x.auto?' (تلقائي)':'')+(src?' · '+qaNo(src):''));row('الخطورة',(QA_SEV[x.sev]||QA_SEV.med)[1]);row('المشكلة',x.title);row('الصنف',x.product?pName(x.product):'');row('رقم الدفعة',x.batch||'');row('العميل',x.client||'');
    row('المسؤول عن الحل',x.owner?personName(x.owner):'');row('آخر موعد',x.due||'');row('الحالة',x.status==='closed'?'<span class="ok">مغلقة</span>':'<span class="x">مفتوحة</span>',1);
    extra=`<h2>وصف المشكلة</h2><div class="box">${esc(x.desc||'—')}</div><h2>السبب الجذري</h2><div class="box">${esc(x.cause||'')}</div><h2>الإجراء التصحيحي والوقائي</h2><div class="box">${esc(x.action||'')}</div>${x.closedAt?`<p>أُغلقت بواسطة ${esc(x.closedByName||'')} بتاريخ ${esc(new Date(x.closedAt).toLocaleDateString('ar'))}</p>`:''}`}
  if(x.type==='log'){row('العمل',qaLogLabel(x));row('تاريخ التنفيذ',x.date);row('الموعد القادم',x.next||'');row('ملاحظات',x.note||'')}
  if(x.type==='verify'){row('نوع المراجعة','مراجعة سجلات نقاط التحكم الحرجة والإجراءات التصحيحية');extra=`<h2>الملاحظات</h2><div class="box">${esc(x.note||'—')}</div>`}
  const linked=qaOf('ncr').filter(n=>n.ref===x.id);
  if(linked.length)extra+=`<h2>عدم المطابقة المرتبطة</h2><table class="c"><tr><th>الرقم</th><th>المشكلة</th><th>الحالة</th></tr>${linked.map(n=>`<tr><td style="direction:ltr">${esc(qaNo(n))}</td><td>${esc(n.title)}</td><td class="m">${n.status==='closed'?'مغلقة':'مفتوحة'}</td></tr>`).join('')}</table>`;
  return qaDocShell(F[0],F[1],qaNo(x),x.date,`<table class="f">${rows.join('')}</table>${extra}`)}
function printQaDoc(id){const x=byId('quality',id);if(!x){toast('المعاملة غير موجودة');return}qaPrint(qaDocHTML(x))}
function qaPlanHTML(){const s=qaSet();
  return qaDocShell(QA_FORMS.plan[0],QA_FORMS.plan[1],'',todayISO(),`${s.team?`<h2>فريق الهسب</h2><div class="box">${esc(s.team)}</div>`:''}
  <h2>1. تحليل المخاطر لمراحل الإنتاج</h2><p style="margin:0;color:#666">B بيولوجي · C كيميائي · P فيزيائي · A مسببات حساسية</p>
  <table class="c"><tr><th>#</th><th>المرحلة</th><th>المخاطر</th><th>إجراء التحكم</th><th>CCP</th></tr>${s.steps.map((x,i)=>{const c=s.ccps.find(c=>c.id===x.ccp);return `<tr><td class="m">${i+1}</td><td><b>${esc(x.n)}</b></td><td>${esc(x.hz)}</td><td>${esc(x.ctl)}</td><td class="m">${c?esc(c.n.split('·')[0].trim()):'—'}</td></tr>`}).join('')}</table>
  <h2>2. نقاط التحكم الحرجة</h2><table class="c"><tr><th>النقطة</th><th>الخطر</th><th>الحد الحرج</th><th>المراقبة والتكرار</th><th>الإجراء التصحيحي</th><th>السجل</th></tr>${s.ccps.map(c=>`<tr><td><b>${esc(c.n)}</b><br><small>${esc(c.step)}</small></td><td>${esc(c.hz)}</td><td>${esc(ccpLimit(c))}</td><td>${esc(c.mon)} · ${fmt(c.freq||1)} مرات باليوم</td><td>${esc(c.act)}</td><td class="m" style="direction:ltr">${QA_FORMS.ccp[0]}</td></tr>`).join('')}</table>
  <h2>3. التحقق والمراجعة</h2><div class="box">مراجعة سجلات نقاط التحكم الحرجة والإجراءات التصحيحية مرة بالأسبوع على الأقل (${QA_FORMS.verify[0]})، ومعايرة الثيرمومترات والموازين حسب السجلات الدورية (${QA_FORMS.log[0]}).</div>
  <h2>4. سجل النماذج المعتمدة</h2><table class="c"><tr><th>الرمز</th><th>النموذج</th></tr>${Object.values(QA_FORMS).map(f=>`<tr><td class="m" style="direction:ltr;width:90px">${esc(f[0])}</td><td>${esc(f[1])}</td></tr>`).join('')}</table>`)}
