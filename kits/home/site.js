/* JDP homepage add-ons (JDP Website Manager). Served from /kits/home/ so they can change without a root deploy.
   1) Customer showcase: static markup in the page; refreshed from showcase.json when that has newer orders.
   2) Catalog step: before the catalog opens, offer the catalog with the visitor's own logo on it (work email
      + company -> the free company store pipeline). "Just browse" is always one tap away and never asked twice. */
(function(){
  var BASE='/kits/home/';
  var LEAD_ENDPOINT='https://hook.us2.make.com/bl9aboo8dvddndyckerm51y1rbe63a0o';
  var FS='https://formsubmit.co/ajax/steven@justdealspromotions.com';
  var FREEMAIL=('gmail.com googlemail.com yahoo.com yahoo.ca ymail.com rocketmail.com hotmail.com hotmail.ca outlook.com outlook.ca live.com live.ca msn.com aol.com icloud.com me.com mac.com protonmail.com proton.me pm.me gmx.com gmx.net mail.com yandex.com zoho.com shaw.ca telus.net rogers.com bell.net sympatico.ca videotron.ca cogeco.ca eastlink.ca sasktel.net mts.net primus.ca bellnet.ca').split(' ');
  var IS_TEST=/[?&]test=1\b/.test(location.search);
  function $(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function track(e,x){try{if(typeof window.siteTrack==='function')window.siteTrack(e,x);}catch(err){}}
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
  function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){return null;}}

  /* ---------- 1. showcase ---------- */
  function tile(c){
    return '<figure class="cs-i"><img src="'+BASE+'img/'+c.id+'-s.webp" srcset="'+BASE+'img/'+c.id+'-s.webp 360w, '+BASE+'img/'+c.id+'.webp 720w" sizes="(min-width:1100px) 190px, (min-width:700px) 24vw, 47vw" alt="'+esc((c.alt||('Branded gear made for '+c.name)))+'" loading="lazy" decoding="async" width="360" height="450"><figcaption><b>'+esc(c.name)+'</b><span>'+esc(c.industry)+'</span></figcaption></figure>';
  }
  var grid=$('csGrid');
  if(grid){
    var more=$('csMore');
    if(more)more.addEventListener('click',function(){grid.classList.remove('clip');more.style.display='none';track('showcase_more');});
    fetch(BASE+'showcase.json?h='+Math.floor(Date.now()/600000),{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      var L=d&&(d.items||d);if(!L||!L.length)return;
      var ver=String(d.ver||L.length);
      if(grid.getAttribute('data-ver')===ver)return;
      grid.innerHTML=L.map(tile).join('');grid.setAttribute('data-ver',ver);
      var n=$('csCount');if(n)n.textContent=L.length;
    }).catch(function(){});
  }

  /* ---------- 2. catalog step ---------- */
  var origOpen=window.cxOpen;
  if(typeof origOpen!=='function')return;
  var PICS=['c01','c02','c05','c07'];
  var pending='';
  function converted(){return !!ls('jdp_lead_email')||ls('jdp_exit_v1')==='converted';}
  function build(){
    if($('lgModal'))return;
    var m=document.createElement('div');m.className='lg-modal';m.id='lgModal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','lgT');
    m.innerHTML='<div class="lg-card"><button class="lg-x" type="button" id="lgX" aria-label="Close">&times;</button>'+
      '<div class="lg-pics">'+PICS.map(function(p){return '<img src="'+BASE+'img/'+p+'-s.webp" alt="" width="360" height="450">';}).join('')+'</div>'+
      '<div class="lg-bd"><h2 id="lgT">See the catalog with <em>your logo on it.</em></h2>'+
      '<p class="lg-sub">Tell us where you work. We\'ll email you your own store: your logo on 30+ jackets, hi-vis, hoodies and hats, every price shown. Usually within the hour.</p>'+
      '<ul class="lg-pts"><li>Free</li><li>No logo file needed</li><li>No commitment</li></ul>'+
      '<form id="lgForm" novalidate><input type="email" id="lgEmail" placeholder="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" aria-label="Work email">'+
      '<div class="lg-msg" id="lgEmMsg"></div>'+
      '<input type="text" id="lgCo" placeholder="Company name" autocomplete="organization" aria-label="Company name"><div class="lg-msg" id="lgCoMsg">Please add your company.</div>'+
      '<div id="lgLogo" aria-live="polite"></div><div class="lg-hp" aria-hidden="true"><input type="text" id="lgHoney" tabindex="-1" autocomplete="off"></div>'+
      '<button class="lg-go" type="submit" id="lgGo">Email my store Send me my store &amp; open the catalogamp; open catalog</button></form>'+
      '<button class="lg-skip" type="button" id="lgSkip">No thanks, just browse the catalog</button>'+
      '<p class="lg-fine">Just Deals Promotions will email you your company store and follow up about it. You can unsubscribe at any time. <a href="/kits/privacy-policy/" target="_blank" rel="noopener">Privacy</a></p></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click',function(e){if(e.target===m)skip('backdrop');});
    $('lgX').addEventListener('click',function(){skip('x');});
    $('lgSkip').addEventListener('click',function(){skip('skip');});
    $('lgForm').addEventListener('submit',submit);
    var coTouched=false,autoCo='',lastDom='',tm=null;
    $('lgCo').addEventListener('input',function(){coTouched=true;});
    function onEm(){
      var em=$('lgEmail').value.trim().toLowerCase(),d=(em.split('@')[1]||'').replace(/^www\./,'');
      if(!d||FREEMAIL.indexOf(d)>-1||!/\.[a-z]{2,}$/.test(d))return;
      var cv=$('lgCo').value.trim();
      if(!cv||(cv===autoCo&&!coTouched)){autoCo=d.split('.')[0].replace(/[-_]+/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();});$('lgCo').value=autoCo;}
      if(d!==lastDom&&typeof window.JDP_FS_logoPreview==='function'){lastDom=d;try{window.JDP_FS_logoPreview(d,$('lgLogo'));}catch(e){}}
    }
    $('lgEmail').addEventListener('blur',onEm);
    $('lgEmail').addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(onEm,700);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.classList.contains('show'))skip('esc');});
    if(!window.JDP_FS_logoPreview){var s=document.createElement('script');s.src=BASE+'logo_preview.js';s.defer=true;document.head.appendChild(s);}
  }
  function show(href){
    build();pending=href||'/kits/demo/';
    $('lgModal').classList.add('show');document.body.style.overflow='hidden';
    track('catalog_step_view',{href:pending});
    try{if(window.fbq)fbq('trackCustom','CatalogStepView');}catch(e){}
    if(window.matchMedia&&matchMedia('(min-width:700px)').matches)setTimeout(function(){try{$('lgEmail').focus();}catch(e){}},60);
  }
  function hide(){var m=$('lgModal');if(m)m.classList.remove('show');document.body.style.overflow='';}
  function go(){hide();origOpen(pending);}
  function skip(how){ss('jdp_cat_step','skipped');track('catalog_step_skip',{how:how});go();}
  function submit(e){
    e.preventDefault();
    if($('lgHoney').value)return;
    var em=$('lgEmail').value.trim().toLowerCase(),co=$('lgCo').value.trim(),d=(em.split('@')[1]||'').replace(/^www\./,'');
    var bad=!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)?'Please enter a valid email.':(FREEMAIL.indexOf(d)>-1?'Please use your work email, so we can put your company logo on the gear.':'');
    $('lgEmail').classList.toggle('bad',!!bad);var mm=$('lgEmMsg');mm.textContent=bad;mm.classList.toggle('show',!!bad);
    $('lgCo').classList.toggle('bad',!co);$('lgCoMsg').classList.toggle('show',!co);
    if(bad||!co){try{(bad?$('lgEmail'):$('lgCo')).focus();}catch(err){}track('catalog_step_invalid',{email:bad?1:0});return;}
    var btn=$('lgGo');btn.disabled=true;btn.textContent='Sending…';
    var site='https://'+d,eventId='hplead_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
    var q=new URLSearchParams(location.search);
    var p={source:'website_free_store',form:'homepage-catalog',page:location.origin+location.pathname,step:1,event_id:eventId,
      name:'',companyName:co,companyWebsite:site,website:site,email:em,products:'',notes:'Asked from the homepage, before opening the catalog',
      status:'pending',scope:'all',country:'CA',full_name:'',work_email:em,company_name:co,whats_coming_up:'',team_size:'',casl_consent:'',
      wants_product:'',utm_source:q.get('utm_source')||'',utm_medium:q.get('utm_medium')||'',utm_campaign:q.get('utm_campaign')||'',
      utm_content:q.get('utm_content')||'',fbclid:q.get('fbclid')||'',referrer:(document.referrer||'').slice(0,200),
      test:IS_TEST,submittedAt:new Date().toISOString(),airtable:{base:'appCYDBvfvfaLfzyi',table:'tbl3ctjDqg6nyQDao'}};
    try{fetch(LEAD_ENDPOINT,{method:'POST',body:JSON.stringify(p),keepalive:true}).catch(function(){});}catch(err){}
    if(!IS_TEST){try{fetch(FS,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},keepalive:true,
      body:JSON.stringify({Email:em,Company:co,Website:site,Source:'Homepage, before the catalog'+(p.utm_source?(' · '+p.utm_source):''),
        _replyto:em,_subject:'🏪 Catalog store request (copy) — '+co,_template:'table',_captcha:'false'})}).catch(function(){});}catch(err){}}
    if(!IS_TEST){try{if(window.fbq){fbq('init',window.JDP_PIXEL_ID||'1155074774046153',{em:em});
      fbq('track','Lead',{content_name:'Catalog with your logo',content_category:'website_free_store',currency:'CAD',value:0},{eventID:eventId});}}catch(err){}}
    ls('jdp_lead_email',em);ls('jdp_exit_v1','converted');
    track('catalog_step_lead',{src:p.utm_source});
    try{if(typeof window.toastMsg==='function')window.toastMsg('Got it. Your store is on its way to '+em);}catch(err){}
    try{var bar=$('cxBar');if(bar)bar.classList.add('done');}catch(err){}
    setTimeout(go,350);
  }
  window.cxOpen=function(href){
    if(converted()||ss('jdp_cat_step')==='skipped'||(href&&href.indexOf('lg=0')>-1))return origOpen(href);
    show(href);return false;
  };
})();
