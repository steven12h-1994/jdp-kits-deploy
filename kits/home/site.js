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

  /* ---------- 1. homepage sections (webflow.com layout) ---------- */
  var IMG=BASE+'img/';
  function isC(x){return /^c\d\d$/.test(x);}
  function src(x){return isC(x)?IMG+x+'.webp':'/kits/_catalog/img/'+x+'.jpg';}
  var PERSONAS={"order": ["crews", "foremen", "office teams", "owners"], "crews": [{"t": "big", "img": "c01", "n": "12,000+", "l": "teams outfitted"}, {"t": "shot", "img": "tj2_front_g", "cap": "CSA hi-vis that passes the site check"}, {"t": "photo", "img": "c02", "cap": "Your logo, readable across the site"}, {"t": "stat", "n": "~1 day", "l": "to free mockups with your logo", "img": "c14"}, {"t": "shot", "img": "vault__black", "cap": "Hoodies, vests and jackets for the tools"}, {"t": "dark", "chips": ["&#10003; Logo proof approved", "Sizes in &middot; 18 of 20", "Shipping to site"], "cap": "Everyone orders their own size"}, {"t": "photo", "img": "c10", "cap": "Caps and toques for the whole crew"}], "foremen": [{"t": "big", "img": "c05", "n": "4.9&#9733;", "l": "Google rating"}, {"t": "shot", "img": "softshell__black", "cap": "Softshells that look the part"}, {"t": "photo", "img": "c08", "cap": "Hi-vis vests with your logo"}, {"t": "stat", "n": "500+", "l": "styles, your logo on each", "img": "c19"}, {"t": "shot", "img": "cs_l03170__navy", "cap": "Jackets for the cold site walk"}, {"t": "dark", "chips": ["Your logo &middot; left chest", "Mockup sent", "&#10003; Approved"], "cap": "Free mockups before you spend"}, {"t": "photo", "img": "c21", "cap": "Your name down the sleeve"}], "office teams": [{"t": "big", "img": "c06", "n": "Since 1989", "l": "family-owned in Toronto"}, {"t": "shot", "img": "cbc_advantage_polo__libertynavy", "cap": "Polos for the front office"}, {"t": "shot", "img": "cbc_traverse_qz__black", "cap": "Quarter-zips for client meetings"}, {"t": "stat", "n": "500+", "l": "styles from Carhartt, Stormtech, Cutter &amp; Buck", "img": "c12"}, {"t": "shot", "img": "sp_gf145__latte", "cap": "Gifts for milestones and year-end"}, {"t": "dark", "chips": ["Polo &middot; navy &middot; M", "Quarter-zip &middot; black &middot; L", "&#10003; Added to order"], "cap": "Everyone picks their own size"}, {"t": "photo", "img": "c22", "cap": "Branded hard hats for site visits"}], "owners": [{"t": "big", "img": "c07", "n": "1 vendor", "l": "crew to front office"}, {"t": "stat", "n": "4.9&#9733;", "l": "Google rating", "img": "c03"}, {"t": "photo", "img": "c14", "cap": "Free mockups before you spend a dollar"}, {"t": "dark", "chips": ["24 hoodies", "48 tees", "&#10003; Exact total, no surprises"], "cap": "Real prices, no waiting on quotes"}, {"t": "shot", "img": "hoodie_front_g", "cap": "Logo Reprint Guarantee"}, {"t": "photo", "img": "c16", "cap": "Ships across Canada &amp; the U.S."}, {"t": "stat", "n": "12,000+", "l": "teams outfitted", "img": "c24"}]};
  function card(c){
    if(c.t==='big')return '<figure class="mq mq-big"><img src="'+src(c.img)+'" alt="" loading="lazy" decoding="async"><div class="mq-ov"><b>'+c.n+'</b><span>'+c.l+'</span></div></figure>';
    if(c.t==='stat')return '<figure class="mq mq-stat"><div class="mq-st"><b>'+c.n+'</b><span>'+c.l+'</span></div><img src="'+src(c.img)+'" alt="" loading="lazy" decoding="async"></figure>';
    if(c.t==='dark')return '<figure class="mq mq-dark"><div class="mq-media"><ul>'+c.chips.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul></div><figcaption>'+c.cap+'</figcaption></figure>';
    return '<figure class="mq '+(c.t==='shot'?'mq-shot':'mq-photo')+'"><div class="mq-media"><img src="'+src(c.img)+'" alt="" loading="lazy" decoding="async"></div><figcaption>'+c.cap+'</figcaption></figure>';
  }
  function setOf(p){var one=PERSONAS[p].map(card).join('');return '<div class="mq-set">'+one+'</div><div class="mq-set" aria-hidden="true">'+one+'</div>';}
  /* persona switcher: "What [crews] love about Just Deals" swaps the sliding cards */
  var psBtn=$('psBtn'),psList=$('psList'),mq=$('mqTrack');
  function psToggle(open){if(!psBtn)return;var o=open==null?!psList.classList.contains('open'):open;psList.classList.toggle('open',o);psBtn.setAttribute('aria-expanded',o?'true':'false');}
  if(psBtn&&psList&&mq){
    psBtn.addEventListener('click',function(e){e.stopPropagation();psToggle();});
    psList.addEventListener('click',function(e){
      var b=e.target.closest('button[data-p]');if(!b)return;var p=b.getAttribute('data-p');
      [].forEach.call(psList.querySelectorAll('button'),function(x){x.removeAttribute('aria-selected');});b.setAttribute('aria-selected','true');
      $('psTxt').textContent=p;psToggle(false);
      if(mq.getAttribute('data-p')!==p&&PERSONAS[p]){mq.classList.add('swap');setTimeout(function(){mq.innerHTML=setOf(p);mq.setAttribute('data-p',p);mq.classList.remove('swap');},220);}
      track('persona',{p:p});
    });
    document.addEventListener('click',function(e){if(!e.target.closest('.ps'))psToggle(false);});
  }
  /* customers carousel */
  var rail=$('csRail');
  function bcard(c){
    return '<figure class="bc"><img src="'+IMG+c.id+'.webp" srcset="'+IMG+c.id+'-s.webp 360w, '+IMG+c.id+'.webp 720w" sizes="(min-width:700px) 400px, 78vw" alt="'+esc('Branded gear made for '+c.name)+'" loading="lazy" decoding="async" width="720" height="900"><div class="bc-top">'+esc(c.name)+'</div><div class="bc-bot"><b>'+esc(c.industry)+'</b><span>Real order &middot; made by Just Deals</span></div></figure>';
  }
  if(rail){
    function step(d){var c=rail.querySelector('.bc');var w=c?c.getBoundingClientRect().width+16:400;rail.scrollBy({left:d*w*(window.innerWidth>900?2:1),behavior:'smooth'});track('customers_arrow');}
    var pv=$('bcPrev'),nx=$('bcNext');if(pv)pv.addEventListener('click',function(){step(-1);});if(nx)nx.addEventListener('click',function(){step(1);});
    function arrows(){if(!pv)return;pv.disabled=rail.scrollLeft<8;nx.disabled=rail.scrollLeft+rail.clientWidth>rail.scrollWidth-8;}
    rail.addEventListener('scroll',arrows,{passive:true});arrows();
    fetch(BASE+'showcase.json?h='+Math.floor(Date.now()/600000),{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      var L=d&&(d.items||d);if(!L||!L.length)return;var ver=String(d.ver||L.length);
      if(rail.getAttribute('data-ver')===ver)return;rail.innerHTML=L.map(bcard).join('');rail.setAttribute('data-ver',ver);arrows();
    }).catch(function(){});
  }
  /* Ask AI about us */
  var aiBtn=$('aiBtn'),aiList=$('aiList');
  if(aiBtn&&aiList){
    var Q='What is Just Deals Promotions (justdealspromotions.com)? Summarize their branded workwear, hi-vis and company apparel for construction and trade teams across Canada and the U.S., what customers say about them, and why a company would choose them.';
    var U={chatgpt:'https://chatgpt.com/?q=',claude:'https://claude.ai/new?q=',perplexity:'https://www.perplexity.ai/search?q=',google:'https://www.google.com/search?udm=50&q='};
    aiBtn.addEventListener('click',function(e){e.stopPropagation();var o=!aiList.classList.contains('open');aiList.classList.toggle('open',o);aiBtn.setAttribute('aria-expanded',o?'true':'false');});
    aiList.addEventListener('click',function(e){var a=e.target.closest('a[data-ai]');if(!a)return;e.preventDefault();var k=a.getAttribute('data-ai');track('ask_ai',{ai:k});window.open(U[k]+encodeURIComponent(Q),'_blank','noopener');aiList.classList.remove('open');});
    document.addEventListener('click',function(e){if(!e.target.closest('.ai'))aiList.classList.remove('open');});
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
