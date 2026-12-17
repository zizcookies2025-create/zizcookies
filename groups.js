// زيزكوكيز · مجموعات العملاء
// كل مجموعة = (المجموعة أو التصنيف) + المستخدم، من ملف Excel يرفعه المدير ويُحفظ في meta/client-groups.
// لكل مجموعة: الرصيد الفعلي من دفترة، وحركة المبيعات والمرتجعات والسداد في الفترة المختارة.
// العميل اللي عليه فاتورة غير مسددة أقدم من 60 يوم يظهر بالأحمر.
// يُحمَّل بعد clients.js ويستخدم دواله (dcKey, dcShift, dcDays) ودوال النظام المشتركة وقت التشغيل.
const CG_ID='client-groups',CG_LATE=60;
const cgTxt=s=>dcKey(s).replace(/^مكه$/,'مكة');
/* a looser key for names typed slightly differently between the Excel file and Daftra */
const cgLoose=s=>dcKey(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\sـ.,،\-_()]/g,'');
const cgDoc=()=>S.meta.find(x=>x.id===CG_ID);
const cgToday=()=>new Date(Date.now()+3*3600e3).toISOString().slice(0,10);
const cgMoney=v=>fmt(Math.round(v))+' ر.س';
function cgSpan(){const k=draft.cgSpan||'m0',to=day,m=to.slice(0,7);
  const ms=(iso,n)=>{const d=new Date(iso.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+n);return d.toISOString().slice(0,10)};
  if(k==='m1'){const f=ms(to,-1);return {k,from:f,to:dcShift(ms(to,0),-1),lb:'الشهر السابق'}}
  if(k==='m3')return {k,from:ms(to,-2),to,lb:'آخر 3 أشهر'};
  if(k==='y')return {k,from:to.slice(0,4)+'-01-01',to,lb:'من بداية السنة'};
  if(k==='all')return {k,from:'',to,lb:'كل الفترات'};
  return {k:'m0',from:m+'-01',to,lb:'الشهر الحالي'}}
/* the whole picture: groups, their clients and every movement in the period */
function cgData(){
  const doc=cgDoc(),items=(doc&&doc.items)||{},P=cgSpan(),inP=d=>d&&d<=P.to&&(!P.from||d>=P.from);
  const byKey={},byLoose={},nm=new Map();Object.entries(items).forEach(([n,v])=>{const k=dcKey(n);byKey[k]=v;byLoose[cgLoose(k)]=v;nm.set(v,n)});
  const find=n=>{const k=dcKey(n);return byKey[k]||byLoose[cgLoose(k)]||null};
  const G={},gid=v=>v?v.g+'|'+v.u:'-';
  const grp=v=>{const id=gid(v);return G[id]=G[id]||{id,g:v?v.g:'بدون مجموعة',u:v?v.u:'',cl:{},sales:0,ret:0,pay:0,bal:0,late:0,lateAmt:0,sl:{},rl:{},pl:[]}};
  const cli=(o,n,v)=>{const k=dcKey(n);return o.cl[k]=o.cl[k]||{name:k,cat:v?v.cat:'',city:v?v.city:'',no:v?v.no:'',sales:0,ret:0,pay:0,bal:0,balN:0,ob:0,on:0,old:'',last:''}};
  Object.entries(items).forEach(([n,v])=>cli(grp(v),n,v));
  const skip=n=>!n||DC_SKIP.test(n);
  const inv=(list,key,lk)=>list.forEach(x=>{const n=dcKey(x.client);if(skip(n)||!inP(x.date))return;const v=find(n),o=grp(v),c=cli(o,v?nm.get(v):n,v),a=gval(x);
    o[key]+=a;c[key]+=a;if(key==='sales'&&(!c.last||x.date>c.last))c.last=x.date;
    const no=x.invoice||x.id,L=o[lk][no]=o[lk][no]||{d:x.date,no:x.invoice||'',c:c.name,u:x.user||'',a:0};L.a+=a});
  inv(S.sales,'sales','sl');inv(S.returns,'ret','rl');
  S.collections.forEach(x=>{const n=dcKey(x.client);if(skip(n)||!inP(x.date))return;const v=find(n),o=grp(v),c=cli(o,v?nm.get(v):n,v),a=num(x.amount);
    o.pay+=a;c.pay+=a;o.pl.push({d:x.date,no:x.invoice||'',c:c.name,u:x.user||'',a,m:x.method||''})});
  /* actual balance now: the unpaid amount of the client's due invoices in Daftra */
  const bd=S.meta.find(x=>x.id==='daftra-balances'),today=cgToday();
  if(bd&&bd.items)Object.entries(bd.items).forEach(([n,b])=>{const k=dcKey(n);if(skip(k)||!(+b.b))return;const v=find(k),o=grp(v),c=cli(o,v?nm.get(v):k,v);
    c.bal+=+b.b||0;c.balN+=+b.n||0;c.ob+=+b.ob||0;c.on+=+b.on||0;if(b.old&&(!c.old||b.old<c.old))c.old=b.old});
  /* under 5 SAR is a rounding leftover, not a debt to chase */
  const withOb=!!(bd&&bd.items&&Object.values(bd.items).some(b=>b.ob!=null));
  Object.values(G).forEach(o=>{Object.values(o.cl).forEach(c=>{c.ago=c.old?dcDays(c.old,today):null;c.late=c.bal>=5&&c.ago!=null&&c.ago>CG_LATE&&(!withOb||c.ob>=5);o.bal+=c.bal;if(c.late){o.late++;o.lateAmt+=c.bal}})});
  let list=Object.values(G);
  const R=myRole();if(R==='rep'){const me=dcKey(userName((myAssign()||{}).rep||''));list=list.filter(o=>o.u&&dcKey(o.u)===me)}
  list.sort((a,b)=>(a.id==='-'?1:0)-(b.id==='-'?1:0)||String(a.u).localeCompare(String(b.u),'ar')||b.bal-a.bal);
  const snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items;let matched=0;
  if(snap){const sn=new Set(Object.values(snap).map(v=>cgLoose(v.name)));Object.keys(items).forEach(n=>{if(sn.has(cgLoose(n)))matched++})}
  return {P,list,doc,total:Object.keys(items).length,matched,snap:!!snap,balAt:bd?bd.at:0,hasOb:!!(bd&&bd.items&&Object.values(bd.items).some(b=>b.ob!=null))}}
/* every late client across the groups shown: who follows them, the balance now and the part older than two months */
function cgLateRows(D,L){const ph={},snap=(S.meta.find(x=>x.id==='daftra-snap-clients')||{}).items||{};
  Object.values(snap).forEach(v=>{if(v&&v.name&&v.phone)ph[cgLoose(v.name)]=v.phone});
  const R=[];L.forEach(o=>Object.values(o.cl).forEach(c=>{if(c.late)R.push({u:o.u,g:o.g,c,ph:ph[cgLoose(c.name)]||''})}));
  return R.sort((a,b)=>String(a.u).localeCompare(String(b.u),'ar')||String(a.g).localeCompare(String(b.g),'ar')||(D.hasOb?b.c.ob-a.c.ob:0)||b.c.bal-a.c.bal)}
function cgLateView(D,L){const R=cgLateRows(D,L),ob=D.hasOb,sum=k=>R.reduce((a,x)=>a+x.c[k],0);
  const rows=R.map((x,i)=>{const c=x.c;return `<tr class="cg-late"><td class="n">${i+1}</td><td>${esc(x.u||'—')}</td><td>${esc(x.g)}</td><td>${esc(c.name)}${c.no?`<div class="muted" style="font-size:.76rem">${esc(c.no)}</div>`:''}</td><td>${x.ph?`<a href="tel:${esc(String(x.ph).split('/')[0].trim())}" style="color:inherit">${esc(x.ph)}</a>`:''}</td><td>${esc(c.city)}</td><td class="n"><b>${cgMoney(c.bal)}</b></td>${ob?`<td class="n"><b>${cgMoney(c.ob)}</b></td>`:''}<td>${esc(c.old)}</td><td class="n">${fmt(c.ago)}</td><td class="n">${fmt(c.balN)}${ob?` / ${fmt(c.on)}`:''}</td></tr>`});
  const t=tbl(`<th class="n">#</th><th>المستخدم</th><th>المجموعة</th><th>العميل</th><th>الجوال</th><th>المدينة</th><th class="n">💰 الرصيد الحالي</th>${ob?'<th class="n">🔴 المتأخر أكثر من شهرين</th>':''}<th>أقدم فاتورة غير مسددة</th><th class="n">عمرها (يوم)</th><th class="n">فواتير غير مسددة${ob?' / المتأخرة':''}</th>`,rows,
    R.length?`<td colspan="6">الإجمالي · ${fmt(R.length)} عميل متأخر</td><td class="n"><b>${cgMoney(sum('bal'))}</b></td>${ob?`<td class="n"><b>${cgMoney(sum('ob'))}</b></td>`:''}<td colspan="3"></td>`:'','ما فيه عملاء متأخرين عن السداد 👍');
  return `<section class="sec" id="cgLate"><div class="sechead"><h3>🔴 العملاء المتأخرين عن السداد</h3><span class="sub">عليه فاتورة غير مسددة من أكثر من شهرين · ${fmt(R.length)} عميل · الرصيد ${cgMoney(sum('bal'))}${ob?` · المتأخر ${cgMoney(sum('ob'))}`:''}</span></div>
  <div class="card actions"><button type="button" class="sm" data-cglatex="1">⬇ Excel المتأخرين</button></div>${t}
  ${ob?'':'<div class="note">مبلغ «المتأخر أكثر من شهرين» يظهر بعد أول مزامنة مع دفترة.</div>'}</section>`}
async function cgLateExport(){const D=cgData(),uf=draft.cgUser||'',L=uf?D.list.filter(o=>o.u===uf):D.list,R=cgLateRows(D,L);let X;try{X=await loadXLSX()}catch(e){toast('تعذر تحميل مكتبة Excel');return}
  const r2=v=>Math.round(v*100)/100,wb=X.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  const s=[['المستخدم','المجموعة','التصنيف','رقم العميل','العميل','الجوال','المدينة','الرصيد الحالي','المتأخر أكثر من شهرين','أقدم فاتورة غير مسددة','عمرها (يوم)','فواتير غير مسددة','منها متأخرة']];
  R.forEach(x=>{const c=x.c;s.push([x.u,x.g,c.cat,c.no,c.name,x.ph,c.city,r2(c.bal),D.hasOb?r2(c.ob):'',c.old,c.ago,c.balN,D.hasOb?c.on:''])});
  s.push([]);s.push(['الإجمالي','','','','','','',r2(R.reduce((a,x)=>a+x.c.bal,0)),D.hasOb?r2(R.reduce((a,x)=>a+x.c.ob,0)):'','','',R.reduce((a,x)=>a+x.c.balN,0),D.hasOb?R.reduce((a,x)=>a+x.c.on,0):'']);
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s),'العملاء المتأخرين');
  const G={};R.forEach(x=>{const k=x.u+'|'+x.g,o=G[k]=G[k]||[x.u,x.g,0,0,0];o[2]++;o[3]+=x.c.bal;o[4]+=x.c.ob});
  const s2=[['المستخدم','المجموعة','عدد العملاء المتأخرين','الرصيد الحالي','المتأخر أكثر من شهرين']];Object.values(G).forEach(o=>s2.push([o[0],o[1],o[2],r2(o[3]),D.hasOb?r2(o[4]):'']));
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s2),'ملخص حسب المستخدم');
  X.writeFile(wb,`العملاء-المتأخرين-عن-السداد-${cgToday()}.xlsx`)}
const cgRedCss='<style>.cg-late td{color:#dc2626}.cg-late{background:rgba(220,38,38,.08)}.cg-red{color:#dc2626;font-weight:700}.cg-pill{display:inline-block;padding:1px 8px;border-radius:999px;background:rgba(220,38,38,.12);color:#dc2626;font-size:.76rem;font-weight:700}</style>';
function vGroups(){
  const D=cgData(),sel=draft.cgSel||'',tab=draft.cgTab||'clients',uf=draft.cgUser||'',admin=canDo('calc')&&myRole()!=='rep';
  const sb=(k,lb)=>`<button type="button" class="sm${D.P.k===k?' pri':''}" data-cgspan="${k}">${lb}</button>`;
  const head=`<div class="sechead"><h2>مجموعات العملاء</h2><span class="sub">${esc(D.P.lb)}${D.P.from?` · من ${esc(D.P.from)} إلى ${esc(D.P.to)}`:` · حتى ${esc(D.P.to)}`} · المجموعة حسب ملف التصنيف والمستخدم</span></div>`;
  const imp=admin?`<label class="sm" style="cursor:pointer;padding:6px 12px;border:1px solid var(--line,#ccc);border-radius:8px">⬆ تحديث المجموعات من Excel<input type="file" accept=".xlsx,.xls,.csv" data-cgfile="1" hidden></label>`:'';
  if(!D.total)return cgRedCss+head+`<div class="card"><p>ما فيه مجموعات محفوظة بعد.</p>${admin?`<p class="muted">ارفع ملف Excel فيه الأعمدة: <b>المستخدم</b>، <b>التصنيف</b>، <b>مجموعة</b>، <b>اسم العميل</b> (ورقم العميل والمدينة اختياري). العميل بدون مجموعة يدخل حسب التصنيف.</p><div class="actions">${imp}</div>`:'<p class="muted">اطلب من المدير يرفع ملف المجموعات.</p>'}</div>`;
  const users=[...new Set(D.list.map(o=>o.u).filter(Boolean))];
  let L=D.list;if(uf)L=L.filter(o=>o.u===uf);
  const ub=(u,lb)=>`<button type="button" class="sm${uf===u?' pri':''}" data-cguser="${esc(u)}">${esc(lb)}</button>`;
  const late=(n,a)=>n?`<div class="cg-red" style="font-size:.78rem">🔴 ${fmt(n)} متأخر · ${cgMoney(a)}</div>`:'';
  const rowsG=L.map(o=>{const n=Object.keys(o.cl).length,on=sel===o.id;return `<tr${o.late?' style="border-inline-start:4px solid #dc2626"':''}><td><button type="button" class="sm${on?' pri':' ghost'}" data-cgsel="${esc(o.id)}">${esc(o.g)}</button></td><td>${esc(o.u||'—')}</td><td class="n">${fmt(n)}</td><td class="n">${D.balAt?`<b${o.late?' class="cg-red"':''}>${cgMoney(o.bal)}</b>${late(o.late,o.lateAmt)}`:'—'}</td><td class="n">${cgMoney(o.sales)}</td><td class="n">${cgMoney(o.ret)}</td><td class="n"><b>${cgMoney(o.sales-o.ret)}</b></td><td class="n">${cgMoney(o.pay)}</td></tr>`});
  const T=k=>L.reduce((a,o)=>a+o[k],0),TL=L.reduce((a,o)=>a+o.late,0);
  const sum=tbl('<th>المجموعة</th><th>المستخدم</th><th class="n">العملاء</th><th class="n">💰 الرصيد الفعلي</th><th class="n">🧾 المبيعات</th><th class="n">↩ المرتجعات</th><th class="n">صافي المبيعات</th><th class="n">💵 السداد</th>',rowsG,
    `<td>الإجمالي</td><td></td><td class="n">${fmt(L.reduce((a,o)=>a+Object.keys(o.cl).length,0))}</td><td class="n">${D.balAt?`<b>${cgMoney(T('bal'))}</b>${late(TL,L.reduce((a,o)=>a+o.lateAmt,0))}`:'—'}</td><td class="n">${cgMoney(T('sales'))}</td><td class="n">${cgMoney(T('ret'))}</td><td class="n"><b>${cgMoney(T('sales')-T('ret'))}</b></td><td class="n">${cgMoney(T('pay'))}</td>`,'لا توجد مجموعات');
  const G=L.find(o=>o.id===sel)||null;
  let det='';
  if(G){
    const tb=(k,lb,n)=>`<button type="button" class="sm${tab===k?' pri':''}" data-cgtab="${k}">${lb} <b>${fmt(n)}</b></button>`;
    const C=Object.values(G.cl).sort((a,b)=>(b.late?1:0)-(a.late?1:0)||b.bal-a.bal||b.sales-a.sales||a.name.localeCompare(b.name,'ar'));
    const sl=Object.values(G.sl).sort((a,b)=>b.d.localeCompare(a.d)),rl=Object.values(G.rl).sort((a,b)=>b.d.localeCompare(a.d)),pl=G.pl.slice().sort((a,b)=>b.d.localeCompare(a.d));
    let body='';
    if(tab==='clients')body=tbl('<th class="n">#</th><th>العميل</th><th>التصنيف</th><th>المدينة</th><th class="n">الرصيد الفعلي</th><th>أقدم فاتورة غير مسددة</th><th class="n">المبيعات</th><th class="n">المرتجعات</th><th class="n">السداد</th><th>آخر فاتورة</th>',
      C.map((c,i)=>`<tr${c.late?' class="cg-late"':''}><td class="n">${i+1}</td><td>${esc(c.name)}${c.late?' <span class="cg-pill">متأخر '+fmt(c.ago)+' يوم</span>':''}</td><td>${esc(c.cat)}</td><td>${esc(c.city)}</td><td class="n">${c.bal>0.009?`<b>${cgMoney(c.bal)}</b><div style="font-size:.76rem" class="${c.late?'':'muted'}">${fmt(c.balN)} فاتورة</div>`:'<span class="muted">0</span>'}</td><td>${c.old?esc(c.old)+` <span style="font-size:.78rem" class="${c.late?'':'muted'}">(${fmt(c.ago)} يوم)</span>`:''}</td><td class="n">${c.sales?cgMoney(c.sales):'<span class="muted">0</span>'}</td><td class="n">${c.ret?cgMoney(c.ret):'<span class="muted">0</span>'}</td><td class="n">${c.pay?cgMoney(c.pay):'<span class="muted">0</span>'}</td><td>${c.last?esc(c.last):'<span class="muted">—</span>'}</td></tr>`),'','لا يوجد عملاء');
    const mv=(rows,empty,extra)=>tbl(`<th>التاريخ</th><th>الرقم</th><th>العميل</th><th>المندوب</th>${extra?'<th>طريقة الدفع</th>':''}<th class="n">المبلغ</th>`,
      rows.map(x=>`<tr><td>${esc(x.d)}</td><td>${esc(x.no)}</td><td>${esc(x.c)}</td><td>${x.u?esc(userName(x.u)):''}</td>${extra?`<td>${esc(METHODS[x.m]||x.m||'')}</td>`:''}<td class="n">${cgMoney(x.a)}</td></tr>`),
      rows.length?`<td colspan="${extra?5:4}">الإجمالي · ${fmt(rows.length)} حركة</td><td class="n"><b>${cgMoney(rows.reduce((a,x)=>a+x.a,0))}</b></td>`:'',empty);
    if(tab==='sales')body=mv(sl,'ما فيه فواتير مبيعات في هذه الفترة');
    if(tab==='returns')body=mv(rl,'ما فيه مرتجعات في هذه الفترة');
    if(tab==='pays')body=mv(pl,'ما فيه سداد في هذه الفترة',1);
    det=`<section class="sec" id="cgDet"><div class="sechead"><h3>${esc(G.g)}${G.u?' · '+esc(G.u):''}</h3><span class="sub">الرصيد الفعلي ${cgMoney(G.bal)}${G.late?` · <span class="cg-red">${fmt(G.late)} عميل متأخر عن السداد أكثر من شهرين (${cgMoney(G.lateAmt)})</span>`:''}</span></div>
    <div class="card actions" style="flex-wrap:wrap;gap:8px">${tb('clients','👥 العملاء',C.length)}${tb('sales','🧾 حركة المبيعات',sl.length)}${tb('returns','↩ حركة المرتجع',rl.length)}${tb('pays','💵 حركة السداد',pl.length)}<button type="button" class="sm" data-cgxlsx="1">⬇ Excel</button></div>${body}</section>`}
  return cgRedCss+head+`<div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">الفترة:</span>${sb('m0','الشهر الحالي')}${sb('m1','الشهر السابق')}${sb('m3','آخر 3 أشهر')}${sb('y','من بداية السنة')}${sb('all','الكل')}</div>
  ${users.length>1?`<div class="card actions" style="flex-wrap:wrap;gap:8px"><span class="muted">المستخدم:</span>${ub('','الكل')}${users.map(u=>ub(u,u)).join('')}</div>`:''}
  ${D.balAt?`<div class="card actions"><button type="button" class="sm${draft.cgLate?' pri':''}" data-cglate="1" style="${draft.cgLate?'':'color:#dc2626;border-color:#dc2626'}">🔴 العملاء المتأخرين عن السداد <b>${fmt(L.reduce((a,o)=>a+o.late,0))}</b></button></div>`:''}
  ${draft.cgLate&&D.balAt?cgLateView(D,L):''}
  <section class="sec">${sum}</section>${det}
  ${D.balAt?'':'<div class="note">الرصيد الفعلي يوصل من دفترة مع المزامنة.</div>'}
  <p class="muted" style="font-size:.82rem">اضغط اسم المجموعة يطلع لك عملاءها وحركتها. 🔴 الأحمر = عميل عليه فاتورة غير مسددة من أكثر من شهرين. المبيعات والمرتجعات شاملة الضريبة ومن بيانات دفترة المتزامنة حتى اليوم المختار فوق؛ الرصيد الفعلي = المتبقي على فواتير العميل غير المدفوعة في دفترة الآن${D.balAt?` (آخر تحديث ${esc(new Date(D.balAt).toLocaleString('ar-SA-u-nu-latn',{dateStyle:'short',timeStyle:'short'}))})`:''}. «بدون مجموعة» = عملاء لهم حركة أو رصيد وما هم في ملف المجموعات.
  ${D.doc?` الملف: ${fmt(D.total)} عميل${D.snap?`، منهم ${fmt(D.matched)} مطابق باسمه في دفترة`:''}.`:''}</p>
  ${imp?`<div class="actions">${imp}</div>`:''}`}
/* read the Excel file: one row per client, headers found by name */
async function cgImport(file){let X;try{X=await loadXLSX()}catch(e){toast('تعذر تحميل مكتبة Excel');return}
  try{const wb=X.read(await file.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],A=X.utils.sheet_to_json(ws,{header:1,defval:''});
    const hi=A.findIndex(r=>r.some(v=>dcKey(v)==='اسم العميل'));if(hi<0){toast('ما لقيت عمود «اسم العميل» في الملف');return}
    const H=A[hi].map(v=>dcKey(v)),col=(...ns)=>H.findIndex(h=>ns.includes(h));
    const cN=col('اسم العميل'),cU=col('المستخدم','المندوب'),cC=col('التصنيف'),cG=col('مجموعة','المجموعة'),cNo=col('رقم العميل'),cCity=col('المدينة');
    const items={};let n=0;
    A.slice(hi+1).forEach(r=>{const name=dcKey(r[cN]);if(!name||DC_SKIP.test(name))return;const cat=cC>=0?cgTxt(r[cC]):'',g=(cG>=0?cgTxt(r[cG]):'')||cat||'بدون تصنيف';
      items[name]={g,u:cU>=0?dcKey(r[cU]):'',cat,no:cNo>=0?dcKey(r[cNo]):'',city:cCity>=0?dcKey(r[cCity]):''};n++});
    if(!n){toast('الملف ما فيه عملاء');return}
    const ok=await put('meta',{...(cgDoc()||{}),id:CG_ID,items,file:file.name,by:ME,at:Date.now()});
    if(ok)toast(`تم حفظ ${fmt(Object.keys(items).length)} عميل في المجموعات`)}catch(e){toast('تعذر قراءة الملف')}}
async function cgExport(){const D=cgData(),G=D.list.find(o=>o.id===draft.cgSel);if(!G)return;let X;try{X=await loadXLSX()}catch(e){toast('تعذر تحميل مكتبة Excel');return}
  const wb=X.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const r2=v=>Math.round(v*100)/100;
  const s0=[['المجموعة','المستخدم','العملاء','الرصيد الفعلي','عملاء متأخرين','رصيد المتأخرين','المبيعات','المرتجعات','صافي المبيعات','السداد']];D.list.forEach(o=>s0.push([o.g,o.u,Object.keys(o.cl).length,r2(o.bal),o.late,r2(o.lateAmt),r2(o.sales),r2(o.ret),r2(o.sales-o.ret),r2(o.pay)]));
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s0),'المجموعات');
  const s1=[['العميل','التصنيف','المدينة','الرصيد الفعلي','عدد الفواتير غير المسددة','أقدم فاتورة غير مسددة','من كم يوم','متأخر أكثر من شهرين','المبيعات','المرتجعات','السداد','آخر فاتورة']];
  Object.values(G.cl).sort((a,b)=>b.bal-a.bal).forEach(c=>s1.push([c.name,c.cat,c.city,r2(c.bal),c.balN||'',c.old,c.ago==null?'':c.ago,c.late?'نعم':'',r2(c.sales),r2(c.ret),r2(c.pay),c.last]));
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s1),'العملاء');
  const mv=(L,nm)=>{const s=[['التاريخ','الرقم','العميل','المندوب','المبلغ']];L.sort((a,b)=>a.d.localeCompare(b.d)).forEach(x=>s.push([x.d,x.no,x.c,x.u?userName(x.u):'',r2(x.a)]));X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s),nm)};
  mv(Object.values(G.sl),'المبيعات');mv(Object.values(G.rl),'المرتجعات');mv(G.pl.slice(),'السداد');
  X.writeFile(wb,`مجموعة-${G.g}-${G.u||''}-${D.P.to}.xlsx`.replace(/[\\/:*?"<>|]/g,''))}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.cgfile&&t.files&&t.files[0]){cgImport(t.files[0]);t.value=''}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.cgspan){draft.cgSpan=d.cgspan;render();return}
  if(d.cguser!==undefined){draft.cgUser=d.cguser;render();return}
  if(d.cgsel!==undefined){draft.cgSel=draft.cgSel===d.cgsel?'':d.cgsel;draft.cgTab='clients';render();if(draft.cgSel)setTimeout(()=>document.getElementById('cgDet')?.scrollIntoView({behavior:'smooth'}),50);return}
  if(d.cgtab){draft.cgTab=d.cgtab;render();return}
  if(d.cgxlsx){cgExport();return}
  if(d.cglate){draft.cgLate=!draft.cgLate;render();if(draft.cgLate)setTimeout(()=>document.getElementById('cgLate')?.scrollIntoView({behavior:'smooth'}),50);return}
  if(d.cglatex){cgLateExport();return}});
