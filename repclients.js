// زيزكوكيز · عملاء المندوب: التحصيل والمديونيات والتأخير
// لكل مندوب: عملاءه (من ملف المجموعات باسمه + العملاء اللي له عليهم فواتير)،
// المديونية الفعلية من دفترة (meta/daftra-balances)، أعمار الديون حسب أقدم فاتورة غير مسددة،
// التحصيل حسب العميل، والعملاء المتأخرين عن السداد أكثر من شهرين، والعملاء اللي ما نزلت لهم فاتورة أكثر من شهر.
// المندوب يجيه تنبيه يومي على الجوال وشريط في الصفحة بالتفاصيل.
// يُحمَّل بعد clients.js وgroups.js ويستخدم دوالهم (dcKey, dcDays, dcShift, cgLoose, DC_SKIP, DC_INTERNAL) ودوال النظام وقت التشغيل.
const RC_LATE=60,RC_DORM=30,RC_MIN=10;
const rcMoney=v=>fmt(Math.round(v))+' ر.س';
const rcToday=()=>typeof todayISO==='function'?todayISO():new Date(Date.now()+3*3600e3).toISOString().slice(0,10);
/* which rep: a rep always sees himself; managers pick one */
function rcRepList(){const users=(S.meta.find(x=>x.id==='users')||{}).users||{},ids=new Set();
  PROFILES.filter(p=>p.role==='rep'&&p.rep).forEach(p=>ids.add(String(p.rep)));
  S.sales.forEach(x=>{if(x.user!=null&&x.user!=='')ids.add(String(x.user))});
  return [...ids].filter(k=>k!=='0'&&users[k]).map(k=>({k,n:users[k]})).sort((a,b)=>a.n.localeCompare(b.n,'ar'))}
function rcRep(){if(myRole()==='rep')return myRep();const L=rcRepList();const r=draft.rcRep;return r&&L.some(x=>x.k===r)?r:(L[0]||{}).k||''}
function rcSpan(){const k=draft.rcSpan||'m0',to=rcToday();
  const ms=n=>{const d=new Date(to.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+n);return d.toISOString().slice(0,10)};
  if(k==='m1')return {k,from:ms(-1),to:dcShift(ms(0),-1),lb:'الشهر السابق'};
  if(k==='m3')return {k,from:ms(-2),to,lb:'آخر 3 أشهر'};
  if(k==='all')return {k,from:'',to,lb:'كل الفترات'};
  return {k:'m0',from:ms(0),to,lb:'الشهر الحالي'}}
/* every client of the rep with balance, ageing, last invoice and payments */
function rcData(rep){
  const today=rcToday(),P=rcSpan(),inP=d=>d&&d<=P.to&&(!P.from||d>=P.from);
  const users=(S.meta.find(x=>x.id==='users')||{}).users||{},repName=dcKey(users[rep]||'');
  const mine=x=>String(x.user??'')===String(rep);
  const C={},loose={};
  const get=n=>{const k=dcKey(n);if(!k||DC_SKIP.test(k)||DC_INTERNAL.test(k))return null;const l=cgLoose(k);if(loose[l])return loose[l];
    return loose[l]=C[k]={name:k,city:'',phone:'',grp:'',bal:0,balN:0,old:'',ago:null,late:false,last:'',lastNo:'',noInv:null,dorm:false,lastPay:'',lastPayA:0,pay:0,payN:0,cash:0,bank:0,other:0,sales:0}};
  /* 1. clients assigned to him in the groups file */
  const g=(S.meta.find(x=>x.id==='client-groups')||{}).items||{};
  if(repName)Object.entries(g).forEach(([n,v])=>{if(v.u&&cgLoose(v.u)===cgLoose(repName)){const c=get(n);if(c){c.grp=v.g||'';if(v.city)c.city=v.city}}});
  /* 2. clients he invoiced */
  S.sales.forEach(x=>{if(!mine(x))return;const c=get(x.client);if(!c)return;if(x.date&&x.date<=today&&(!c.last||x.date>c.last)){c.last=x.date;c.lastNo=x.invoice||''}if(inP(x.date))c.sales+=gval(x)});
  /* payments he collected from them */
  S.collections.forEach(x=>{if(!mine(x))return;const c=get(x.client);if(!c)return;const a=num(x.amount);
    if(x.date&&(!c.lastPay||x.date>c.lastPay)){c.lastPay=x.date;c.lastPayA=a}
    if(inP(x.date)){c.pay+=a;c.payN++;const k=x.method==='cash'?'cash':x.method==='bank'?'bank':'other';c[k]+=a}});
  /* phone and city from the Daftra client list */
  const snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items||{},sn={};Object.values(snap).forEach(v=>{sn[cgLoose(dcKey(v.name))]=v});
  /* actual balance in Daftra: unpaid amount, how many invoices, the oldest one */
  const bd=S.meta.find(x=>x.id==='daftra-balances'),bl={};if(bd&&bd.items)Object.entries(bd.items).forEach(([n,v])=>{const l=cgLoose(dcKey(n)),o=bl[l]=bl[l]||{b:0,n:0,old:''};o.b+=+v.b||0;o.n+=+v.n||0;if(v.old&&(!o.old||v.old<o.old))o.old=v.old});
  /* the client's last payment by anyone (not only this rep), to find who has not paid at all lately */
  const pa={};S.collections.forEach(x=>{const k=dcKey(x.client);if(!k||!x.date||x.date>today)return;const l=cgLoose(k),o=pa[l];if(!o||x.date>o.d)pa[l]={d:x.date,a:num(x.amount)}});
  const list=Object.values(C).map(c=>{const l=cgLoose(c.name),s=sn[l],B=bl[l],P2=pa[l];
    if(s){if(!c.city)c.city=dcKey(s.city);c.phone=dcKey(s.phone);if(s.active==='موقوف')c.off=true}
    if(B){c.bal=Math.round(B.b*100)/100;c.balN=B.n;c.old=B.old}
    c.payAny=P2?P2.d:'';c.payAnyA=P2?P2.a:0;c.payAgo=P2?dcDays(P2.d,today):null;
    c.ago=c.old?dcDays(c.old,today):null;c.late=c.bal>0.009&&c.ago!=null&&c.ago>RC_LATE;
    c.nopay=c.bal>=RC_MIN&&c.ago!=null&&c.ago>RC_LATE&&(c.payAgo==null||c.payAgo>RC_LATE);
    c.noInv=c.last?dcDays(c.last,today):null;c.dorm=!c.last||c.noInv>RC_DORM;return c}).filter(c=>!c.off);
  const owing=list.filter(c=>c.bal>0.009);
  const late=owing.filter(c=>c.late).sort((a,b)=>b.ago-a.ago||b.bal-a.bal);
  const nopay=owing.filter(c=>c.nopay).sort((a,b)=>b.bal-a.bal);
  const dorm=list.filter(c=>c.dorm).sort((a,b)=>(a.last?0:1)-(b.last?0:1)||(b.noInv||0)-(a.noInv||0)||b.bal-a.bal);
  const bucket=c=>c.ago==null?0:c.ago<=30?0:c.ago<=60?1:c.ago<=90?2:3;
  const aging=[0,1,2,3].map(i=>{const L=owing.filter(c=>bucket(c)===i);return {n:L.length,a:L.reduce((s,c)=>s+c.bal,0)}});
  return {rep,repName:users[rep]||'',today,P,list,owing,late,nopay,dorm,aging,bucket,balAt:bd?bd.at:0,
    tot:{bal:owing.reduce((s,c)=>s+c.bal,0),late:late.reduce((s,c)=>s+c.bal,0),nopay:nopay.reduce((s,c)=>s+c.bal,0),pay:list.reduce((s,c)=>s+c.pay,0),payN:list.reduce((s,c)=>s+c.payN,0)}}}
const rcTel=p=>p?`<a href="tel:${esc(String(p).replace(/[^\d+٠-٩]/g,''))}">${esc(p)}</a>`:'<span class="muted">—</span>';
const RC_CSS='<style>.rc-red{color:#dc2626;font-weight:700}.rc-late td{color:#b91c1c}.rc-late{background:rgba(220,38,38,.07)}.rc-box{border-inline-start:4px solid #dc2626}.rc-box2{border-inline-start:4px solid #c2410c}</style>';
const RC_AGE=['حتى 30 يوم','31 إلى 60 يوم','61 إلى 90 يوم','أكثر من 90 يوم'];
function rcLateTable(L,max){const R=max?L.slice(0,max):L;
  return tbl('<th class="n">#</th><th>العميل</th><th class="n">المديونية</th><th class="n">فواتير غير مسددة</th><th>أقدم فاتورة غير مسددة</th><th class="n">متأخر</th><th>آخر سداد</th><th>الجوال</th>',
    R.map((c,i)=>`<tr class="rc-late"><td class="n">${i+1}</td><td><b>${esc(c.name)}</b>${c.city?`<div class="muted" style="font-size:.78rem">${esc(c.city)}</div>`:''}</td><td class="n"><b>${rcMoney(c.bal)}</b></td><td class="n">${fmt(c.balN)}</td><td>${esc(c.old)}</td><td class="n"><b>${fmt(c.ago)} يوم</b></td><td>${c.lastPay?`${esc(c.lastPay)} · ${rcMoney(c.lastPayA)}`:'<span class="muted">ما فيه سداد مسجل</span>'}</td><td>${rcTel(c.phone)}</td></tr>`),
    L.length?`<td colspan="2">الإجمالي · ${fmt(L.length)} عميل</td><td class="n"><b>${rcMoney(L.reduce((s,c)=>s+c.bal,0))}</b></td><td colspan="5">${max&&L.length>max?`<a href="#myclients">وباقي ${fmt(L.length-max)} عميل…</a>`:''}</td>`:'','ما فيه عملاء متأخرين عن السداد أكثر من شهرين 👏')}
function rcDormTable(L,max){const R=max?L.slice(0,max):L;
  return tbl('<th class="n">#</th><th>العميل</th><th>آخر فاتورة</th><th class="n">من كم يوم</th><th class="n">المديونية</th><th>الجوال</th>',
    R.map((c,i)=>`<tr><td class="n">${i+1}</td><td><b>${esc(c.name)}</b>${c.city?`<div class="muted" style="font-size:.78rem">${esc(c.city)}</div>`:''}</td><td>${c.last?esc(c.last)+(c.lastNo?` <span class="muted" style="font-size:.8rem">#${esc(c.lastNo)}</span>`:''):'<span class="muted">ما فيه فاتورة في النظام</span>'}</td><td class="n">${c.last?`<b>${fmt(c.noInv)} يوم</b>`:'—'}</td><td class="n">${c.bal>0.009?`<span class="${c.late?'rc-red':''}">${rcMoney(c.bal)}</span>`:'<span class="muted">0</span>'}</td><td>${rcTel(c.phone)}</td></tr>`),
    L.length&&max&&L.length>max?`<td colspan="6"><a href="${repMay('myclients')?'#myclients':'#'}">وباقي ${fmt(L.length-max)} عميل…</a></td>`:'','كل عملائك نزلت لهم فواتير خلال الشهر 👏')}
function vMyClients(){
  const rep=rcRep(),isRep=myRole()==='rep';
  if(isRep&&!repMay('myclients'))return '<div class="note">صفحة العملاء غير مفعّلة لحسابك. اطلب من المدير العام يفعّلها من تبويب الصلاحيات.</div>';
  if(isRep&&!rep)return '<div class="note">حسابك غير مربوط باسمك في دفترة، فما تظهر لك عملاءك. اطلب من المدير العام يربطه من تبويب الصلاحيات.</div>';
  if(!rep)return '<div class="note">ما فيه مناديب لهم بيانات بعد.</div>';
  const D=rcData(rep),tab=draft.rcTab||'nopay';
  const reps=isRep?[]:rcRepList();
  const sb=(k,lb)=>`<button type="button" class="sm${D.P.k===k?' pri':''}" data-rcspan="${k}">${lb}</button>`;
  const tb=(k,lb,n)=>`<button type="button" class="sm${tab===k?' pri':''}" data-rctab="${k}">${lb} <b>${fmt(n)}</b></button>`;
  const kpi=(lb,v,s,c)=>`<div class="kpi"${c?` style="--c:${c}"`:''}><span class="lb">${lb}</span><span class="v">${v}</span>${s?`<span class="s">${s}</span>`:''}</div>`;
  let body='';
  if(tab==='nopay'){
    const sum=isRep?'':(()=>{const A=reps.map(r=>{const X=rcData(r.k);return {r,n:X.nopay.length,a:X.tot.nopay,b:X.tot.bal,o:X.owing.length}}).filter(x=>x.o);
      if(!A.length)return '';const T=k=>A.reduce((s,x)=>s+x[k],0);
      return `<section class="sec"><div class="sechead"><h3>ملخص كل المناديب</h3><span class="sub">اضغط اسم المندوب يطلع لك عملاءه</span></div>${tbl('<th>المندوب</th><th class="n">ما سددوا +شهرين</th><th class="n">مديونيتهم</th><th class="n">كل العملاء المدينين</th><th class="n">كل المديونية</th>',
        A.map(x=>`<tr${x.r.k===rep?' style="font-weight:700"':''}><td><button type="button" class="sm${x.r.k===rep?' pri':''}" data-rcrep="${esc(x.r.k)}">${esc(x.r.n)}</button></td><td class="n">${fmt(x.n)}</td><td class="n"><b class="rc-red">${rcMoney(x.a)}</b></td><td class="n">${fmt(x.o)}</td><td class="n">${rcMoney(x.b)}</td></tr>`),
        `<td>الإجمالي</td><td class="n">${fmt(T('n'))}</td><td class="n"><b>${rcMoney(T('a'))}</b></td><td class="n">${fmt(T('o'))}</td><td class="n"><b>${rcMoney(T('b'))}</b></td>`,'')}</section>`})();
    body=sum+`<section class="sec card rc-box"><div class="sechead"><h3 class="rc-red">💸 عملاء ما سددوا من أكثر من شهرين${isRep?'':' · '+esc(D.repName)}</h3><span class="sub">${fmt(D.nopay.length)} عميل · المديونية ${rcMoney(D.tot.nopay)}</span></div>
    ${tbl('<th class="n">#</th><th>العميل</th><th class="n">الرصيد</th><th class="n">فواتير غير مسددة</th><th>أقدم فاتورة غير مسددة</th><th class="n">عمرها</th><th>آخر سداد</th><th>الجوال</th>',
      D.nopay.map((c,i)=>`<tr class="rc-late"><td class="n">${i+1}</td><td><b>${esc(c.name)}</b>${c.grp||c.city?`<div class="muted" style="font-size:.78rem">${esc([...new Set([c.grp,c.city].filter(Boolean))].join(' · '))}</div>`:''}</td><td class="n"><b>${rcMoney(c.bal)}</b></td><td class="n">${fmt(c.balN)}</td><td>${esc(c.old)}</td><td class="n">${fmt(c.ago)} يوم</td><td>${c.payAny?`${esc(c.payAny)} · ${rcMoney(c.payAnyA)} <span class="muted" style="font-size:.78rem">(${fmt(c.payAgo)} يوم)</span>`:'<span class="rc-red">ما سدد أبدًا</span>'}</td><td>${rcTel(c.phone)}</td></tr>`),
      D.nopay.length?`<td colspan="2">الإجمالي · ${fmt(D.nopay.length)} عميل</td><td class="n"><b>${rcMoney(D.tot.nopay)}</b></td><td colspan="5"></td>`:'','كل عملائك المدينين سددوا شي خلال الشهرين 👏')}</section>`}
  if(tab==='late')body=`<section class="sec card rc-box"><div class="sechead"><h3 class="rc-red">🔴 متأخرين عن السداد أكثر من شهرين</h3><span class="sub">حسب أقدم فاتورة غير مسددة في دفترة</span></div>${rcLateTable(D.late)}</section>`;
  if(tab==='dorm')body=`<section class="sec card rc-box2"><div class="sechead"><h3>🕒 عملاء ما نزلت لهم فاتورة أكثر من شهر</h3><span class="sub">آخر فاتورة باسمك لكل عميل حتى اليوم</span></div>${rcDormTable(D.dorm)}</section>`;
  if(tab==='debt'){const O=D.owing.slice().sort((a,b)=>(b.ago||0)-(a.ago||0)||b.bal-a.bal);
    body=`<section class="sec"><div class="sechead"><h3>💰 المديونيات حسب العميل</h3><span class="sub">الرصيد الفعلي في دفترة</span></div>
    ${tbl('<th class="n">#</th><th>العميل</th><th class="n">المديونية</th><th class="n">فواتير غير مسددة</th><th>أقدم فاتورة غير مسددة</th><th class="n">عمر الدين</th><th>الفئة</th><th>آخر سداد</th><th>الجوال</th>',
      O.map((c,i)=>`<tr${c.late?' class="rc-late"':''}><td class="n">${i+1}</td><td>${esc(c.name)}</td><td class="n"><b>${rcMoney(c.bal)}</b></td><td class="n">${fmt(c.balN)}</td><td>${esc(c.old||'')}</td><td class="n">${c.ago==null?'—':fmt(c.ago)+' يوم'}</td><td>${RC_AGE[D.bucket(c)]}</td><td>${c.lastPay?`${esc(c.lastPay)} · ${rcMoney(c.lastPayA)}`:'<span class="muted">—</span>'}</td><td>${rcTel(c.phone)}</td></tr>`),
      O.length?`<td colspan="2">الإجمالي · ${fmt(O.length)} عميل</td><td class="n"><b>${rcMoney(D.tot.bal)}</b></td><td colspan="6"></td>`:'','ما على عملائك أي مديونية')}</section>`}
  if(tab==='pay'){const L=D.list.filter(c=>c.pay>0.009).sort((a,b)=>b.pay-a.pay),T=k=>L.reduce((s,c)=>s+c[k],0);
    body=`<section class="sec"><div class="sechead"><h3>💵 التحصيل حسب العميل · ${esc(D.P.lb)}</h3><span class="sub">${D.P.from?`من ${esc(D.P.from)} إلى ${esc(D.P.to)}`:`حتى ${esc(D.P.to)}`}</span></div>
    <div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">الفترة:</span>${sb('m0','الشهر الحالي')}${sb('m1','الشهر السابق')}${sb('m3','آخر 3 أشهر')}${sb('all','الكل')}</div>
    ${tbl('<th class="n">#</th><th>العميل</th><th class="n">عدد الدفعات</th><th class="n">نقدي</th><th class="n">تحويل بنكي</th><th class="n">أخرى</th><th class="n">إجمالي التحصيل</th><th>آخر سداد</th><th class="n">المديونية الحالية</th>',
      L.map((c,i)=>`<tr><td class="n">${i+1}</td><td>${esc(c.name)}</td><td class="n">${fmt(c.payN)}</td><td class="n">${c.cash?rcMoney(c.cash):'<span class="muted">0</span>'}</td><td class="n">${c.bank?rcMoney(c.bank):'<span class="muted">0</span>'}</td><td class="n">${c.other?rcMoney(c.other):'<span class="muted">0</span>'}</td><td class="n"><b>${rcMoney(c.pay)}</b></td><td>${esc(c.lastPay)}</td><td class="n">${c.bal>0.009?`<span class="${c.late?'rc-red':''}">${rcMoney(c.bal)}</span>`:'<span class="muted">0</span>'}</td></tr>`),
      L.length?`<td colspan="2">الإجمالي · ${fmt(L.length)} عميل</td><td class="n">${fmt(T('payN'))}</td><td class="n">${rcMoney(T('cash'))}</td><td class="n">${rcMoney(T('bank'))}</td><td class="n">${rcMoney(T('other'))}</td><td class="n"><b>${rcMoney(T('pay'))}</b></td><td colspan="2"></td>`:'','ما فيه تحصيل في هذه الفترة')}</section>`}
  return RC_CSS+`<div class="sechead"><h2>${isRep?'عملائي':'عملاء المندوب'} · التحصيل والمديونيات</h2><span class="sub">${esc(D.repName)} · ${fmt(D.list.length)} عميل · حتى ${esc(dayLabel(D.today))}</span></div>
  ${reps.length>1?`<div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">المندوب:</span>${reps.map(r=>`<button type="button" class="sm${r.k===rep?' pri':''}" data-rcrep="${esc(r.k)}">${esc(r.n)}</button>`).join('')}</div>`:''}
  <div class="kpis">${kpi('💰 المديونية',rcMoney(D.tot.bal),`${fmt(D.owing.length)} عميل عليهم رصيد`)}${kpi('💸 ما سددوا +شهرين',fmt(D.nopay.length),rcMoney(D.tot.nopay),'var(--bad)')}${kpi('🔴 متأخرين +شهرين',fmt(D.late.length),rcMoney(D.tot.late),'var(--bad)')}${kpi('🕒 بدون فاتورة +شهر',fmt(D.dorm.length),`من ${fmt(D.list.length)} عميل`,'var(--warn)')}${kpi('💵 تحصيل '+D.P.lb,rcMoney(D.tot.pay),`${fmt(D.tot.payN)} دفعة`,'var(--good)')}</div>
  <section class="sec"><div class="sechead"><h3>أعمار الديون</h3><span class="sub">حسب أقدم فاتورة غير مسددة</span></div>${tbl('<th>العمر</th><th class="n">العملاء</th><th class="n">المبلغ</th>',D.aging.map((a,i)=>`<tr${i>=2&&a.n?' class="rc-late"':''}><td>${RC_AGE[i]}</td><td class="n">${fmt(a.n)}</td><td class="n"><b>${rcMoney(a.a)}</b></td></tr>`),`<td>الإجمالي</td><td class="n">${fmt(D.owing.length)}</td><td class="n"><b>${rcMoney(D.tot.bal)}</b></td>`,'')}</section>
  <div class="card actions" style="flex-wrap:wrap;gap:8px">${tb('nopay','💸 ما سددوا +شهرين',D.nopay.length)}${tb('late','🔴 المتأخرين',D.late.length)}${tb('dorm','🕒 بدون فواتير',D.dorm.length)}${tb('debt','💰 المديونيات',D.owing.length)}${tb('pay','💵 التحصيل',D.list.filter(c=>c.pay>0.009).length)}</div>
  ${body}
  ${D.balAt?'':'<div class="note">المديونيات توصل من دفترة مع المزامنة.</div>'}
  <p class="muted" style="font-size:.82rem">عملاء المندوب = العملاء المسجلين باسمه في ملف مجموعات العملاء + العملاء اللي له عليهم فواتير. المديونية = المتبقي على فواتير العميل غير المسددة في دفترة${D.balAt?` (آخر تحديث ${esc(new Date(D.balAt).toLocaleString('ar-SA-u-nu-latn',{dateStyle:'short',timeStyle:'short'}))})`:''}. المتأخر = عليه فاتورة غير مسددة من أكثر من ${RC_LATE} يوم. ما سددوا +شهرين = متأخر وما سجّل أي سداد (من أي مندوب) خلال آخر ${RC_LATE} يوم، ورصيده ${RC_MIN} ريال أو أكثر. بدون فاتورة = آخر فاتورة باسم المندوب أقدم من ${RC_DORM} يوم أو ما فيه فاتورة. العملاء الموقوفين والعميل النقدي غير محسوبين.</p>`}
/* the rep's banner: who is late and who got no invoice, with the details */
function rcBanner(){
  if(myRole()!=='rep'||!myRep()||!repMay('rcalert'))return '';const D=rcData(myRep());if(!D.late.length&&!D.dorm.length)return '';
  const page=repMay('myclients');
  let hid={};try{hid=JSON.parse(localStorage.getItem('rcHide')||'{}')}catch(e){}if(hid.d===D.today)return '';
  return RC_CSS+`${D.late.length?`<div class="note rc-box" style="display:flex;flex-direction:column;gap:8px"><b class="rc-red" style="font-size:1.02rem">🔴 تنبيه: ${fmt(D.late.length)} من عملائك متأخرين عن السداد أكثر من شهرين · المجموع ${rcMoney(D.tot.late)}</b>${rcLateTable(D.late,5)}</div>`:''}
  ${D.dorm.length?`<div class="note rc-box2" style="display:flex;flex-direction:column;gap:8px"><b style="font-size:1.02rem">🕒 ${fmt(D.dorm.length)} من عملائك ما نزلت لهم فاتورة من أكثر من شهر</b>${rcDormTable(D.dorm,5)}</div>`:''}
  <div class="actions" style="margin-bottom:6px">${page?'<a class="sm pri" href="#myclients" style="padding:6px 12px;border-radius:8px;text-decoration:none">كل التفاصيل</a>':''}${typeof notifBtn==='function'?notifBtn():''}<button type="button" class="sm" data-rchide="1">إخفاء لليوم</button></div>`}
/* once a day a phone notification to the rep */
function rcAlert(){
  if(myRole()!=='rep'||!myRep()||!repMay('rcalert'))return;const D=rcData(myRep());if(!D.late.length&&!D.dorm.length)return;
  let last='';try{last=localStorage.getItem('rcNotified')||''}catch(e){}if(last===D.today)return;
  try{localStorage.setItem('rcNotified',D.today)}catch(e){}
  const L=[];if(D.late.length)L.push(`🔴 ${fmt(D.late.length)} عميل متأخر عن السداد أكثر من شهرين (${rcMoney(D.tot.late)}): ${D.late.slice(0,3).map(c=>c.name).join('، ')}${D.late.length>3?'…':''}`);
  if(D.dorm.length)L.push(`🕒 ${fmt(D.dorm.length)} عميل ما نزلت لهم فاتورة أكثر من شهر: ${D.dorm.slice(0,3).map(c=>c.name).join('، ')}${D.dorm.length>3?'…':''}`);
  if(('Notification' in window)&&Notification.permission==='granted'&&navigator.serviceWorker)
    navigator.serviceWorker.ready.then(r=>r.showNotification('📋 متابعة عملائك اليوم',{body:L.join('\n'),icon:'icon-192.png',badge:'icon-192.png',tag:'rc-'+D.today,data:{url:'./#myclients'}})).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.rcspan){draft.rcSpan=d.rcspan;render();return}
  if(d.rctab){draft.rcTab=d.rctab;render();return}
  if(d.rcrep){draft.rcRep=d.rcrep;render();return}
  if(d.rchide){try{localStorage.setItem('rcHide',JSON.stringify({d:rcToday()}))}catch(e){}render();return}});
