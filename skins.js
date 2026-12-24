// زيزكوكيز · شكل النظام: كل متصفح يختار شكله (نعناعي، ليلي ذهبي، مخبز دافئ، جريء)، ويتحفظ في هذا المتصفح فقط
(function(){
  const SKINS=[
    {id:'',   name:'نعناعي',     sw:['#0e6b5a','#f2f4f3','#ffffff']},
    {id:'night',  name:'ليلي ذهبي',  sw:['#0d1220','#e8c27a','#161d31'], font:'Tajawal:wght@400;500;700;800'},
    {id:'bakery', name:'مخبز دافئ',  sw:['#7a3e1d','#f2b45c','#fbf5ec'], font:'Almarai:wght@400;700;800&family=Amiri:wght@700'},
    {id:'bold',   name:'جريء',       sw:['#1f1f1f','#f97316','#f6f6f4'], font:'Cairo:wght@400;600;700;800'},
    {id:'gold',   name:'أبيض وذهبي',  sw:['#ffffff','#c9971c','#241c14'], bar:'#ffffff', font:'Alexandria:wght@400;500;600;700'},
    {id:'cocoa',  name:'شوكولاتة ليلية',  sw:['#26130d','#eeb765','#3a2017'], bar:'#26130d', font:'Tajawal:wght@400;500;700;800'},
    {id:'pist',   name:'فستق ولوتس',  sw:['#c6d36a','#f29a3f','#6b1420'], bar:'#6b1420', font:'Rubik:wght@400;500;600;700;800'},
    {id:'ask',    name:'المساعد أولاً',  sw:['#6b1420','#f5f1f1','#ffffff'], bar:'#ffffff', font:'Almarai:wght@400;700;800'}
  ];
  // icon styles for the section bar and page links; '' = the plain line icons
  const ICONS=[
    {id:'',     name:'أيقونات خطية (الحالية)'},
    {id:'soft', name:'بطاقة ذهبية فاتحة'},
    {id:'solid',name:'بطاقة ذهبية مصمتة'},
    {id:'ring', name:'دائرة بحد ذهبي'}
  ];
  const IKEY='ziz-icons',SAMPLE='<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>';
  const KEY='ziz-skin',root=document.documentElement;
  const curIcons=()=>root.dataset.icons||'';
  function applyIcons(id){
    const s=ICONS.find(x=>x.id===id)||ICONS[0];
    if(s.id)root.dataset.icons=s.id;else delete root.dataset.icons;
    try{if(s.id)localStorage.setItem(IKEY,s.id);else localStorage.removeItem(IKEY)}catch(e){}
    paint();
  }
  const loadFont=s=>{if(!s||!s.font||document.getElementById('skinfont-'+s.id))return;const l=document.createElement('link');l.id='skinfont-'+s.id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+s.font+'&display=swap';document.head.appendChild(l)};
  const cur=()=>root.dataset.skin||'';
  function apply(id){
    const s=SKINS.find(x=>x.id===id)||SKINS[0];
    if(s.id)root.dataset.skin=s.id;else delete root.dataset.skin;
    if(s.bar)root.dataset.look=s.id;else delete root.dataset.look;
    try{if(s.id)localStorage.setItem(KEY,s.id);else localStorage.removeItem(KEY)}catch(e){}
    loadFont(s);
    const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',s.bar||s.sw[0]);
    paint();
    try{if(typeof render==='function')render()}catch(e){}
  }
  function paint(){
    const m=document.getElementById('skinMenu');if(!m)return;
    const c=cur();
    m.innerHTML=SKINS.map(s=>`<button type="button" role="menuitemradio" aria-checked="${s.id===c}" data-skin="${s.id}"><span class="sk" aria-hidden="true">${s.sw.map(x=>`<i style="background:${x}"></i>`).join('')}</span>${s.name}</button>`).join('')
      +'<div class="mh" role="presentation">شكل الأيقونات</div>'
      +ICONS.map(s=>`<button type="button" role="menuitemradio" aria-checked="${s.id===curIcons()}" data-icons="${s.id}"><span class="ik ${s.id}" aria-hidden="true"><svg viewBox="0 0 24 24">${SAMPLE}</svg></span>${s.name}</button>`).join('');
  }
  function toggle(open){
    const m=document.getElementById('skinMenu'),b=document.getElementById('skinBtn');if(!m||!b)return;
    const o=open==null?m.hidden:open;m.hidden=!o;b.setAttribute('aria-expanded',String(o));
    if(o){paint();const f=m.querySelector('[aria-checked="true"]');if(f)f.focus()}
  }
  document.addEventListener('click',e=>{
    const t=e.target;
    if(t.closest&&t.closest('#skinBtn')){toggle();return}
    const it=t.closest&&t.closest('#skinMenu button[data-skin]');
    if(it){apply(it.dataset.skin);toggle(false);document.getElementById('skinBtn')?.focus();return}
    const ic=t.closest&&t.closest('#skinMenu button[data-icons]');
    if(ic){applyIcons(ic.dataset.icons);toggle(false);document.getElementById('skinBtn')?.focus();return}
    if(!(t.closest&&t.closest('#skinMenu')))toggle(false);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=document.getElementById('skinMenu');if(m&&!m.hidden){toggle(false);document.getElementById('skinBtn')?.focus()}}});
  // the inline head script already set data-skin before paint; load its font now
  {const s=SKINS.find(x=>x.id===cur()),m=document.querySelector('meta[name="theme-color"]');loadFont(s);if(s&&s.bar&&m)m.setAttribute('content',s.bar)}
  window.zizSkins={apply,list:SKINS,applyIcons,icons:ICONS};
})();
