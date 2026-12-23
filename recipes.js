// زيزكوكيز · وصفات المنتجات
// لكل منتج تحرّك في آخر 30 يوم (مبيعات أو مرتجعات): خانات المكونات بالجرام للحبة أو العبوة الواحدة.
// تُحفظ في تركيبة الصنف نفسها (p.bom)، فتدخل تلقائيًا في حاسبة الإنتاج وحساب الصرف.
// البوكس: محتواه من الحبات (p.contents)، والمكونات تُحسب من وصفة كل حبة.
// المكوّن الجديد اللي ما له مادة مسجّلة يُضاف تلقائيًا للمواد الخام.
// يُحمَّل قبل الكود الرئيسي في index.html ويستخدم دواله المشتركة وقت التشغيل.
const RCP_DAYS=30;
function rcpFrom(){const d=new Date(todayISO()+'T12:00:00');d.setDate(d.getDate()-RCP_DAYS+1);return d.toISOString().slice(0,10)}
/* products that moved in the last 30 days, with sold / returned quantity */
function rcpMoving(){const from=rcpFrom(),to=todayISO(),M={};
  const add=(x,k)=>{const dt=String(x.date||'');if(dt<from||dt>to)return;const p=String(x.productId||'');if(!p)return;const r=M[p]=M[p]||{s:0,r:0};r[k]+=num(x.qty)};
  S.sales.forEach(x=>add(x,'s'));S.returns.forEach(x=>add(x,'r'));
  return Object.entries(M).map(([id,v])=>({p:byId('products',id),...v})).filter(x=>x.p).sort((a,b)=>b.s-a.s||String(a.p.name).localeCompare(String(b.p.name),'ar'))}
const rcpIsBox=p=>!!(draft.rcpBox&&draft.rcpBox[p.id]!=null?draft.rcpBox[p.id]:(p.contents||[]).length);
/* editable rows live in the draft until saved, so typing survives every re-render */
function rcpRows(p){const D=draft.rcp=draft.rcp||{};if(!D[p.id])D[p.id]=(p.bom||[]).filter(b=>b.m).map(b=>({n:mName(b.m),q:String(b.q)}));if(!D[p.id].length)D[p.id].push({n:'',q:''});return D[p.id]}
function rcpBoxRows(p){const D=draft.rcpC=draft.rcpC||{};if(!D[p.id])D[p.id]=(p.contents||[]).filter(c=>c.p).map(c=>({p:c.p,n:String(c.n)}));if(!D[p.id].length)D[p.id].push({p:'',n:''});return D[p.id]}
const rcpHas=p=>(p.contents||[]).length?(p.contents||[]).every(c=>{const b=byId('products',c.p);return b&&(b.bom||[]).length}):(p.bom||[]).length>0;
/* the materials list the ingredient inputs suggest from (needed once on any page that shows a recipe card) */
const rcpMatsList=()=>`<datalist id="rcp-mats">${sortByName(S.materials.filter(m=>!m.inactive)).map(m=>`<option value="${esc(m.name)}">`).join('')}</datalist>`;
/* one product's recipe editor: grams per piece, or the pieces inside a box. Used on the recipes page and the items page */
function rcpCard(x){const ed=canDo('items'),p=x.p,box=rcpIsBox(p),ok=rcpHas(p);
    const head=`<div class="sechead" style="margin:0;align-items:flex-start"><div><b style="font-size:1.05rem">${esc(p.name)}</b>${x.s||x.r?`<div class="muted" style="font-size:.82rem">آخر ${RCP_DAYS} يوم: بيع ${fmt(Math.round(x.s))}${x.r?` · مرتجع ${fmt(Math.round(x.r))}`:''}</div>`:''}</div>
      <span class="chip ${ok?'done':'low'}">${ok?'الوصفة مكتملة ✓':'بدون وصفة'}</span></div>`;
    let body;
    if(box){const R=rcpBoxRows(p),pieces=sortByName(S.products.filter(b=>!(b.contents||[]).length&&b.id!==p.id&&!b.inactive));
      body=`<span class="muted" style="font-size:.82rem">بوكس: اكتب الحبات اللي فيه. المكونات تُحسب من وصفة كل حبة.</span>
      ${R.map((r,i)=>{const b=byId('products',r.p);return `<div class="line"><select id="rcc-p-${esc(p.id)}-${i}" data-rcc="${esc(p.id)}" data-i="${i}" data-k="p" aria-label="الحبة"${ed?'':' disabled'}>${opt(pieces,r.p,'اختر الحبة')}</select><input id="rcc-n-${esc(p.id)}-${i}" data-rcc="${esc(p.id)}" data-i="${i}" data-k="n" type="number" min="0" step="1" placeholder="العدد" value="${esc(r.n)}" inputmode="numeric" style="width:80px"${ed?'':' disabled'}><span class="u">حبة</span>${b&&!(b.bom||[]).length?'<span class="chip low" style="font-size:.75rem">الحبة بدون وصفة</span>':''}${ed?`<button type="button" class="sm ghost" data-rccrm="${esc(p.id)}" data-i="${i}" aria-label="إزالة">✕</button>`:''}</div>`}).join('')}
      ${ed?`<div class="actions"><button type="button" class="sm" data-rccadd="${esc(p.id)}">+ حبة</button><button type="button" class="sm pri" data-rccsave="${esc(p.id)}">حفظ محتوى البوكس</button><button type="button" class="sm ghost" data-rcpmode="${esc(p.id)}" data-box="0">ليس بوكس؟ اكتب مكوناته</button></div>`:''}`}
    else{const R=rcpRows(p),tot=R.reduce((a,r)=>a+num(r.q),0);
      body=`<span class="muted" style="font-size:.82rem">مكونات ${/بوكس|عرض|\d{3,}\s*(جرام|جم)/.test(p.name)?'العبوة الواحدة':'الحبة الواحدة'} بالجرام</span>
      ${R.map((r,i)=>`<div class="line"><input id="rcp-n-${esc(p.id)}-${i}" data-rcp="${esc(p.id)}" data-i="${i}" data-k="n" list="rcp-mats" placeholder="المكوّن (مثل: دقيق، زبدة، سكر)" value="${esc(r.n)}" style="flex:1;min-width:140px"${ed?'':' disabled'}><input id="rcp-q-${esc(p.id)}-${i}" data-rcp="${esc(p.id)}" data-i="${i}" data-k="q" type="number" min="0" step="any" placeholder="جرام" value="${esc(r.q)}" inputmode="decimal" style="width:90px"${ed?'':' disabled'}><span class="u">جم</span>${ed?`<button type="button" class="sm ghost" data-rcprm="${esc(p.id)}" data-i="${i}" aria-label="إزالة">✕</button>`:''}</div>`).join('')}
      <div class="actions" style="justify-content:space-between"><span class="muted" style="font-size:.85rem">الوزن الكلي: <b>${fmt(+tot.toFixed(2))} جم</b></span>
      ${ed?`<span class="actions"><button type="button" class="sm" data-rcpadd="${esc(p.id)}">+ مكوّن</button><button type="button" class="sm pri" data-rcpsave="${esc(p.id)}">حفظ الوصفة</button><button type="button" class="sm ghost" data-rcpmode="${esc(p.id)}" data-box="1">بوكس من حبات؟</button></span>`:''}</div>
      ${!(p.bom||[]).length&&typeof pieceType==='function'&&pieceType(p)?`<span class="muted" style="font-size:.8rem">ملاحظة: قسم "الكلاسيك والشوكلت" في حاسبة الإنتاج يحسب العجين والهرشي والجالكسي من تركيبة المحل. الوصفة هنا تضيف وزن كل مكوّن في جدول "المواد المطلوبة".</span>`:''}`}
    return `<div class="card" style="display:flex;flex-direction:column;gap:8px;border-inline-start:4px solid ${ok?'var(--good)':'var(--warn)'}">${head}${body}</div>`}
function vRecipes(){
  const all=draft.rcpAll,list=all?sortByName(S.products.filter(p=>!p.inactive)).map(p=>({p,s:0,r:0})):rcpMoving();
  const q=lc(draft.rcpQ||''),shown=list.filter(x=>!q||lc(x.p.name).includes(q));
  const done=list.filter(x=>rcpHas(x.p)).length,ed=canDo('items');
  const dl=rcpMatsList(),card=rcpCard;
  return `${dl}<div class="sechead"><h2>وصفات المنتجات</h2><span class="sub">${all?'كل المنتجات النشطة':`المنتجات اللي تحرّكت آخر ${RCP_DAYS} يوم (${esc(rcpFrom())} إلى ${esc(todayISO())})`}</span></div>
  <div class="kpis"><div class="kpi" style="--c:var(--s1)"><span class="lb">${ic('orders')}المنتجات</span><span class="v">${fmt(list.length)}</span></div>
  <div class="kpi" style="--c:var(--good)"><span class="lb">${ic('orders')}وصفتها مكتملة</span><span class="v">${fmt(done)}</span></div>
  <div class="kpi" style="--c:var(--warn)"><span class="lb">${ic('orders')}بدون وصفة</span><span class="v">${fmt(list.length-done)}</span></div></div>
  <div class="card actions"><input id="rcp-q" placeholder="ابحث عن منتج" value="${esc(draft.rcpQ||'')}" style="flex:1;min-width:160px">
  <button type="button" class="sm${all?'':' pri'}" data-rcpall="0">المتحركة آخر ${RCP_DAYS} يوم</button><button type="button" class="sm${all?' pri':''}" data-rcpall="1">كل المنتجات</button>
  <button type="button" class="sm" id="rcpPrint">🖨️ طباعة الوصفات</button></div>
  ${ed?'':'<div class="note info">عرض فقط. تعديل الوصفات للمالك والمدير.</div>'}
  <div class="note info">كميات المكونات لإنتاج كل يوم تجدها في صفحة <a href="#production">الإنتاج اليومي</a>.</div>
  ${!list.length?`<div class="note info">ما فيه منتجات تحرّكت آخر ${RCP_DAYS} يوم في بيانات التطبيق. اضغط "كل المنتجات" لعرضها كلها.</div>`:''}
  <div class="grid2">${shown.map(card).join('')}</div>`}
/* ---------- link to daily production: the day's quantities × each recipe ---------- */
/* the day's production: the transferred production calculation if there is one, otherwise the approved orders file */
function rcpDayLines(d){const c=typeof calcDoc==='function'&&calcDoc(d);if(c)return {lines:(c.lines||[]).map(l=>({p:l.p,q:String(l.q)})),src:c.status==='approved'?'حسبة الإنتاج المعتمدة':'حسبة الإنتاج (بانتظار الاعتماد)'};
  const F=orderFile(onDay('orders',d));return {lines:F.rows.map(r=>({p:r.id,q:String(r.q)})),src:F.rows.length?'ملف الطلبات (لم يُحوَّل لحسبة الإنتاج بعد)':''}}
/* per product: pieces to make today and the grams of each ingredient */
function rcpProdBlock(lines,title){const R=calcCompute(lines);if(!R.prods.length)return '';
  const miss=R.prods.filter(x=>!x.bom.length);
  const card=x=>`<div class="card" style="display:flex;flex-direction:column;gap:6px;border-inline-start:4px solid ${x.bom.length?'var(--good)':'var(--warn)'}">
    <div class="sechead" style="margin:0"><b>${esc(x.p.name)}</b><span class="chip ${x.bom.length?'done':'low'}">${fmt(x.q)} حبة</span></div>
    ${x.bom.length?tbl('<th>المكوّن</th><th class="n">للحبة</th><th class="n">لإنتاج اليوم</th>',x.bom.map(b=>`<tr><td>${esc(mName(b.m))}</td><td class="n">${fmt(num(b.q))} جم</td><td class="n"><b>${kg(num(b.q)*x.q)}</b> كجم</td></tr>`),`<td>الإجمالي</td><td class="n">${fmt(+x.gp.toFixed(2))} جم</td><td class="n"><b>${kg(x.g)}</b> كجم</td>`,'')
      :`<span class="muted" style="font-size:.85rem">${pieceType(x.p)?'تُحسب بتركيبة المحل (عجين + هرشي + جالكسي). ':''}ما لها وصفة بالمكونات بعد. <a href="#recipes">أضف وصفتها</a></span>`}</div>`;
  return `<section class="sec"><div class="sechead"><h3>${title||'الإنتاج حسب الوصفات'}</h3><span class="actions"><span class="sub">${fmt(R.prods.length)} منتج · ${fmt(R.prods.reduce((a,x)=>a+x.q,0))} حبة</span><button type="button" class="sm" data-rcpprod="1">🖨️ ورقة الإنتاج</button></span></div>
  ${miss.length?`<div class="note">${fmt(miss.length)} منتج بدون وصفة: ${esc(miss.map(x=>x.p.name).join('، '))}. <a href="#recipes">عبّها من وصفات المنتجات</a></div>`:''}
  <div class="grid2">${R.prods.map(card).join('')}</div></section>`}
/* two separate steps for the day: 1) record/approve the production, 2) issue the materials */
function rcpStepBar(){const c=calcDoc(day),F=orderFile(onDay('orders',day)),is=onDay('issues',day);
  const box=(n,t,body)=>`<div class="card" style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px"><b>${n} ${t}</b>${body}</div>`;
  let p;
  if(c&&c.status==='approved')p=`<span class="chip done">الإنتاج معتمد ✓</span>`;
  else if(!canDo('approve'))p=`<span class="chip ${c?'prog':'low'}">${c?'بانتظار اعتماد الإدارة':'لم يُسجَّل بعد'}</span>`;
  else if(c)p=`<button type="button" class="pri" id="approveCalc">اعتماد الحسبة</button><span class="muted" style="font-size:.82rem">الحسبة مسجّلة وبانتظار الاعتماد</span>`;
  else p=`<button type="button" class="pri" id="toCalc"${F.rows.length?'':' disabled'}>تسجيل الإنتاج</button><span class="muted" style="font-size:.82rem">يحوّل الطلبات المعتمدة لحسبة الإنتاج</span>`;
  const s=canDo('issues')?`<button type="button" class="pri" data-rcpissue="1">صرف المواد</button><span class="muted" style="font-size:.82rem">${is.length?`مسجّل اليوم ${fmt(is.length)} إذن صرف · <a href="#issues">عرضها</a>`:'يفتح إذن الصرف معبّأ بإنتاج اليوم'}</span>`
    :`<span class="chip ${is.length?'done':'low'}">${is.length?`${fmt(is.length)} إذن صرف`:'لم تُصرف المواد بعد'}</span>`;
  return `<div style="display:flex;flex-wrap:wrap;gap:10px;margin:8px 0">${box(ic('orders'),'الإنتاج',p)}${box(ic('issue'),'صرف المواد',s)}</div>`}
/* the daily production page: what is made today and the ingredients it needs */
function vProduction(){const {lines,src}=rcpDayLines(day),R=calcCompute(lines),tot=R.mats.reduce((a,m)=>a+m.g,0),pcs=R.prods.reduce((a,x)=>a+x.q,0),trays=R.prods.reduce((a,x)=>a+x.traysUp,0);
  let h=`<div class="sechead"><h2>الإنتاج اليومي · ${esc(dayLabel(day))}</h2><span class="sub">${src?`المصدر: ${esc(src)}`:''}</span></div>`;
  const wait=orderFile(onDay('orders',day)).pend.length;
  if(wait)h+=`<div class="note">${fmt(wait)} طلب بانتظار موافقة الإنتاج ولم يدخل هنا. <a href="#orders">افتح الطلبات اليومية</a></div>`;
  h+=newerNote(day);
  if(!R.prods.length)return h+`<div class="note info">ما فيه إنتاج مسجّل ليوم ${esc(dayLabel(day))}. الإنتاج يجي من <a href="#orders">الطلبات اليومية</a> بعد موافقة الإنتاج عليها وتحويلها لـ<a href="#calc">حسبة الإنتاج</a>. غيّر اليوم من الأعلى لعرض يوم آخر.</div>`+finStockBlock();
  h+=rcpStepBar();
  h+=`<div class="kpis"><div class="kpi" style="--c:var(--s1)"><span class="lb">${ic('orders')}المنتجات</span><span class="v">${fmt(R.prods.length)}</span></div>
  <div class="kpi" style="--c:var(--s2)"><span class="lb">${ic('orders')}الحبات</span><span class="v">${fmt(pcs)}</span><span class="s">بعد تفكيك البوكسات</span></div>
  <div class="kpi" style="--c:var(--s3)"><span class="lb">${ic('orders')}الصواني</span><span class="v">${fmt(trays)}</span><span class="s">${fmt(R.T)} حبة للصينية</span></div>
  <div class="kpi" style="--c:var(--accent)"><span class="lb">${ic('issue')}وزن المكونات</span><span class="v">${kg(tot)} كجم</span></div></div>`;
  h+=rcpProdBlock(lines,'المنتجات ومكونات كل منتج');
  h+=`<section class="sec"><h3>إجمالي المكونات لليوم</h3>${tbl('<th>المكوّن</th><th class="n">كجم</th><th class="n">العبوات</th><th class="n">الرصيد الحالي</th>',R.mats.map(m=>{const M=byId('materials',m.id),pk=M&&num(M.pack);return `<tr><td>${esc(mName(m.id))}</td><td class="n"><b>${kg(m.g)}</b></td><td class="n">${pk?`${fmt(Math.ceil(m.g/pk-1e-9))} ${esc(M.packName||'عبوة')}`:'—'}</td><td class="n">${fmt(materialBalance(m.id))} <span class="muted">${esc(mUnit(m.id))}</span></td></tr>`}),R.mats.length?`<td>الإجمالي</td><td class="n">${kg(tot)}</td><td></td><td></td>`:'','عبّي وصفات المنتجات لتظهر المكونات.')}</section>
  ${finStockBlock()}
  <div class="actions"><a class="sm" href="#recipes" style="padding:6px 12px;border-radius:8px;text-decoration:none;border:1px solid var(--line)">وصفات المنتجات</a></div>`;
  return h}
function rcpProdPrint(d){const {lines,src}=rcpDayLines(d),R=calcCompute(lines);if(!R.prods.length){toast('ما فيه إنتاج مسجّل لهذا اليوم');return}
  const tot=R.mats.reduce((a,m)=>a+m.g,0);
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ورقة الإنتاج ${esc(d)}</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:6px 0 12px}th,td{border:1px solid #bbb;padding:4px 7px;text-align:start}th{background:#f1ece4}td.n{text-align:center}h2{font-size:13px;margin:12px 0 2px}.x{color:#b3261e;font-weight:700}.chk{width:40px}</style></head><body>
  ${brandHead('زيزكوكيز · ورقة الإنتاج اليومي',`${esc(dayLabel(d))} · المصدر: ${esc(src)} · طُبع ${esc(new Date().toLocaleString('ar'))}`)}
  ${R.prods.map(x=>`<h2>${esc(x.p.name)} · ${fmt(x.q)} حبة · ${fmt(x.traysUp)} صينية</h2>${x.bom.length?`<table><tr><th>المكوّن</th><th>للحبة (جم)</th><th>المطلوب (كجم)</th><th class="chk">✓</th></tr>${x.bom.map(b=>`<tr><td>${esc(mName(b.m))}</td><td class="n">${fmt(num(b.q))}</td><td class="n"><b>${kg(num(b.q)*x.q)}</b></td><td></td></tr>`).join('')}</table>`:'<div class="x">بدون وصفة</div>'}`).join('')}
  <h2>إجمالي المواد لليوم</h2><table><tr><th>المادة</th><th>كجم</th><th>العبوات</th></tr>${R.mats.map(m=>{const M=byId('materials',m.id),pk=M&&num(M.pack);return `<tr><td>${esc(mName(m.id))}</td><td class="n"><b>${kg(m.g)}</b></td><td class="n">${pk?`${fmt(Math.ceil(m.g/pk-1e-9))} ${esc(M.packName||'عبوة')}`:'—'}</td></tr>`}).join('')}<tr><th>الإجمالي</th><th class="n">${kg(tot)}</th><th></th></tr></table>
  <p class="sub">استلم المواد: ____________ &nbsp; المشرف: ____________</p></body></html>`)}
/* find the material by name, or add it as a raw material */
async function rcpMat(name){const n=String(name).trim(),k=lc(n),m=S.materials.find(x=>lc(String(x.name).trim())===k);if(m)return m.id;
  const rec={id:uid(),name:n,kind:'raw',unit:'جرام',opening:0};return await rawPut('materials',rec)?rec.id:null}
async function rcpSave(pid){const p=byId('products',pid);if(!p)return;const R=(draft.rcp||{})[pid]||[];
  const rows=R.filter(r=>String(r.n).trim()||num(r.q));if(rows.some(r=>!String(r.n).trim()||!(num(r.q)>0))){toast('كل مكوّن يحتاج اسم ووزن أكبر من صفر');return}
  const bom=[];for(const r of rows){const m=await rcpMat(r.n);if(!m){toast('تعذّر إضافة المكوّن '+r.n);return}const ex=bom.find(b=>b.m===m);if(ex)ex.q+=num(r.q);else bom.push({m,q:num(r.q)})}
  if(await put('products',{...p,bom,contents:[]})){delete draft.rcp[pid];if(draft.rcpBox)delete draft.rcpBox[pid];toast('تم حفظ وصفة '+p.name)}}
async function rcpSaveBox(pid){const p=byId('products',pid);if(!p)return;const R=(draft.rcpC||{})[pid]||[];
  const cont=R.filter(r=>r.p&&num(r.n)>0).map(r=>({p:r.p,n:num(r.n)}));if(!cont.length){toast('اختر حبة واحدة على الأقل مع عددها');return}
  if(await put('products',{...p,contents:cont})){delete draft.rcpC[pid];if(draft.rcpBox)delete draft.rcpBox[pid];toast('تم حفظ محتوى '+p.name)}}
function rcpPrint(){const list=draft.rcpAll?sortByName(S.products.filter(p=>!p.inactive)).map(p=>({p,s:0,r:0})):rcpMoving();
  const row=x=>{const p=x.p,c=(p.contents||[]).filter(c=>c.p);
    const what=c.length?c.map(k=>`${esc(pName(k.p))} × ${fmt(k.n)}`).join('<br>'):(p.bom||[]).length?(p.bom||[]).map(b=>`${esc(mName(b.m))} ${fmt(b.q)} جم`).join('<br>'):'<span class="x">بدون وصفة</span>';
    const g=c.length?'':(p.bom||[]).reduce((a,b)=>a+num(b.q),0);return `<tr><td>${esc(p.name)}</td><td class="n">${x.s?fmt(Math.round(x.s)):'—'}</td><td>${what}</td><td class="n">${g?fmt(+g.toFixed(2))+' جم':'—'}</td></tr>`};
  printHTML(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>وصفات المنتجات</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:11px;margin:0}.sub{color:#666}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:5px 7px;text-align:start;vertical-align:top}th{background:#f1ece4}td.n{text-align:center}.x{color:#b3261e;font-weight:700}</style></head><body>
  ${brandHead('زيزكوكيز · وصفات المنتجات',`${draft.rcpAll?'كل المنتجات النشطة':`المنتجات المتحركة من ${esc(rcpFrom())} إلى ${esc(todayISO())}`} · طُبع ${esc(new Date().toLocaleString('ar'))}`)}
  <table><tr><th>المنتج</th><th>المبيع آخر ${RCP_DAYS} يوم</th><th>المكونات / المحتوى</th><th>الوزن</th></tr>${list.map(row).join('')}</table></body></html>`)}
/* this module's own events */
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset)return;
  if(t.id==='rcp-q'){draft.rcpQ=t.value;clearTimeout(window._rcpT);window._rcpT=setTimeout(()=>{render();const el=document.getElementById('rcp-q');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}},250);return}
  if(t.dataset.rcp!==undefined){const R=(draft.rcp||{})[t.dataset.rcp];if(R&&R[+t.dataset.i])R[+t.dataset.i][t.dataset.k]=t.value}
  if(t.dataset.rcc!==undefined){const R=(draft.rcpC||{})[t.dataset.rcc];if(R&&R[+t.dataset.i])R[+t.dataset.i][t.dataset.k]=t.value}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.rcc!==undefined){const R=(draft.rcpC||{})[t.dataset.rcc];if(R&&R[+t.dataset.i]){R[+t.dataset.i][t.dataset.k]=t.value;render()}}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  /* re-render without restoring stale inputs: the draft already holds every typed value */
  const fresh=()=>{document.querySelectorAll('#main [id^="rcp-n-"],#main [id^="rcp-q-"],#main [id^="rcc-"]').forEach(x=>x.removeAttribute('id'));render()};
  if(d.rcpall!==undefined){draft.rcpAll=d.rcpall==='1';render();return}
  if(b.id==='rcpPrint'){rcpPrint();return}
  if(d.rcpprod){rcpProdPrint(day);return}
  /* open the issue form already filled with the day's production; the materials are computed from the recipes there */
  if(d.rcpissue){const L=rcpDayLines(day).lines.filter(l=>l.p&&+l.q>0);if(!L.length){toast('لا يوجد إنتاج مسجّل لهذا اليوم');return}
    draft.issueProds=L.map(l=>({p:l.p,q:String(l.q)}));reindex('ip');issueFromProds();view='issues';history.replaceState(null,'','#issues');render();window.scrollTo({top:0});toast('تم تحميل إنتاج اليوم في إذن الصرف، راجع الكميات ثم سجّل');return}
  if(d.rcpadd){(draft.rcp[d.rcpadd]||[]).push({n:'',q:''});fresh();const i=draft.rcp[d.rcpadd].length-1,el=document.getElementById(`rcp-n-${d.rcpadd}-${i}`);if(el)el.focus();return}
  if(d.rcprm){const R=draft.rcp[d.rcprm]||[];R.splice(+d.i,1);fresh();return}
  if(d.rccadd){(draft.rcpC[d.rccadd]||[]).push({p:'',n:''});fresh();return}
  if(d.rccrm){const R=draft.rcpC[d.rccrm]||[];R.splice(+d.i,1);fresh();return}
  if(d.rcpmode){(draft.rcpBox=draft.rcpBox||{})[d.rcpmode]=d.box==='1';fresh();return}
  if(d.rcpsave){rcpSave(d.rcpsave);return}
  if(d.rccsave){rcpSaveBox(d.rccsave);return}});
