/* v14: short campaign links (Dec 16 2026). justdealspromotions.com/linkedin (root 301) and the no-login backstop
   justdealspromotions.com/?li both become the tracked LinkedIn showcase URL before anything else reads the query.
   ?p=<post> becomes utm_content so each showcase can be compared. */
(function(){try{var q=new URLSearchParams(location.search);if(!q.has('li')||q.get('utm_source'))return;
  var p=(q.get('p')||'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40);q.delete('li');q.delete('p');
  q.set('utm_source','linkedin');q.set('utm_medium','social');q.set('utm_campaign','showcase');if(p)q.set('utm_content',p);if(!q.has('go'))q.set('go','catalog');
  history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash);
}catch(e){}})();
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
  /* industry switcher: "What [concrete forming teams] love about Just Deals" swaps the sliding row to
     that industry's real customer orders. Data: /kits/home/icps.json (12 industries, company + photo). */
  var ICPS=null;
  function isrc(x){return x.c?'/kits/_catalog/img/'+x.img+'.jpg':(isC(x.img)?IMG+x.img+'.webp':IMG+'icp/'+x.img+'.webp');}
  function ialt(x){return esc(x.c?x.n+' from our catalog':'Branded gear made for '+x.n);}
  function icards(g,hid){
    var it=g.items,ti=hid?' tabindex="-1"':'',cat=!!g.cat,f=it[0];
    var h='<figure class="mq mq-ind'+(cat?' mq-ind-cat':'')+'"><img src="'+isrc(f)+'" alt="'+ialt(f)+'" loading="lazy" decoding="async"><div class="mq-ov">'+(cat?'':'<span>'+esc(f.n)+'</span>')+'<b>'+esc(g.ind)+'</b><i>'+(cat?'Popular picks from our catalog':'Completed customer orders')+'</i></div></figure>';
    for(var k=1;k<it.length;k++){var x=it[k];h+='<figure class="mq mq-co'+(x.c?' mq-pick':'')+'"><div class="mq-media"><img src="'+isrc(x)+'" alt="'+ialt(x)+'" loading="lazy" decoding="async"></div><figcaption><b>'+esc(x.n)+'</b>'+(x.k?'<span>'+esc(x.k)+'</span>':'')+'</figcaption></figure>';}
    h+='<a class="mq mq-you" href="/kits/demo/"'+ti+'><div class="mq-media"><span class="mq-plus">+</span><span class="mq-yl">Your logo here</span></div><figcaption><b>Your company next</b><span>Browse the Catalog &rarr;</span></figcaption></a>';
    return h;
  }
  function itrack(g){return '<div class="mq-set">'+icards(g)+'</div><div class="mq-set" aria-hidden="true">'+icards(g,1)+'</div>';}
  function icpGet(){return ICPS?Promise.resolve(ICPS):fetch(BASE+'icps.json?h='+Math.floor(Date.now()/600000),{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){ICPS=d;return d;}).catch(function(){return null;});}
  var psBtn=$('psBtn'),psList=$('psList'),mq=$('mqTrack');
  function psToggle(open){if(!psBtn)return;var o=open==null?!psList.classList.contains('open'):open;psList.classList.toggle('open',o);psBtn.setAttribute('aria-expanded',o?'true':'false');if(o)icpGet();}
  function showIcp(n,how){
    icpGet().then(function(d){
      if(!d||!d[n]||!mq)return;
      [].forEach.call(psList.querySelectorAll('button'),function(x){x.toggleAttribute('aria-selected',x.getAttribute('data-p')===String(n));});
      $('psTxt').textContent=d[n].p;var pre=$('psPre');if(pre)pre.textContent=d[n].cat?'Popular picks for':'Recent orders for';
      if(mq.getAttribute('data-p')===String(n))return;
      mq.classList.add('swap');
      setTimeout(function(){mq.innerHTML=itrack(d[n]);mq.setAttribute('data-p',String(n));mq.style.animation='none';void mq.offsetWidth;mq.style.animation='';mq.classList.remove('swap');mq.classList.add('in');setTimeout(function(){mq.classList.remove('in');},900);},230);
      try{sessionStorage.setItem('jdp_icp2',String(n));}catch(e){}
      track('industry',{p:d[n].ind,how:how||'pick'});
    });
  }
  if(psBtn&&psList&&mq){
    psBtn.addEventListener('click',function(e){e.stopPropagation();psToggle();});
    psList.addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;psToggle(false);showIcp(+b.getAttribute('data-p'));});
    document.addEventListener('click',function(e){if(!e.target.closest('.ps'))psToggle(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')psToggle(false);});
    var saved=null;try{saved=sessionStorage.getItem('jdp_icp2');}catch(e){}
    var q=(location.search.match(/[?&]ind=(\d+)/)||[])[1];
    if(q!=null)showIcp(+q,'url');else if(saved&&saved!=='0')showIcp(+saved,'return');
    else icpGet().then(function(d){if(d&&d[0]&&mq.getAttribute('data-p')==='0'){/* refresh if the data changed since the page was built */var c=mq.querySelectorAll('.mq-set:first-child .mq').length;if(c!==d[0].items.length+(d[0].cat?2:1))mq.innerHTML=itrack(d[0]);}});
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
    var Q='What is Just Deals Promotions (justdealspromotions.com)? Summarize their branded workwear, hi-vis and company apparel for construction and trade teams across Canada, what customers say about them, and why a company would choose them.';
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
      '<button class="lg-go" type="submit" id="lgGo">Email my store &amp; open the catalog</button></form>'+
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
    var q=new URLSearchParams(location.search),U=(typeof window.JDP_UTM==='function')?window.JDP_UTM():null;
    if(!U){U={};['utm_source','utm_medium','utm_campaign','utm_content','fbclid'].forEach(function(k){U[k]=q.get(k)||'';});
      try{var st=JSON.parse(localStorage.getItem('jdp_utm')||'null');if(st&&!U.utm_source&&Date.now()-(st.t||0)<2592e6)['utm_source','utm_medium','utm_campaign','utm_content','fbclid'].forEach(function(k){U[k]=st[k]||'';});
        else if(U.utm_source){var o={t:Date.now()};['utm_source','utm_medium','utm_campaign','utm_content','fbclid'].forEach(function(k){o[k]=U[k];});localStorage.setItem('jdp_utm',JSON.stringify(o));}}catch(e){}}
    var p={source:'website_free_store',form:'homepage-catalog',page:location.origin+location.pathname,step:1,event_id:eventId,
      name:'',companyName:co,companyWebsite:site,website:site,email:em,products:'',notes:'Asked from the homepage, before opening the catalog',
      status:'pending',scope:'all',country:'CA',full_name:'',work_email:em,company_name:co,whats_coming_up:'',team_size:'',casl_consent:'',
      wants_product:'',utm_source:U.utm_source||'',utm_medium:U.utm_medium||'',utm_campaign:U.utm_campaign||'',
      utm_content:U.utm_content||'',fbclid:U.fbclid||'',referrer:(document.referrer||'').slice(0,200),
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

/* v8: new logo B site icon (root file keeps the old data-URI icon until re-uploaded) */
(function(){try{var h=document.head;[].slice.call(h.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')).forEach(function(l){if(!/\/img\/brand\/wh-/.test(l.href))l.parentNode.removeChild(l);});
if(!h.querySelector('link[href*="/img/brand/wh-symbol.svg"]')){var a=document.createElement('link');a.rel='icon';a.type='image/svg+xml';a.href='/kits/home/img/brand/wh-symbol.svg';h.appendChild(a);var b=document.createElement('link');b.rel='apple-touch-icon';b.href='/kits/home/img/brand/wh-apple-touch.png';h.appendChild(b);}}catch(e){}})();

/* v12: social-media arrivals (Dec 13 2026). Visitors from Instagram / Facebook / LinkedIn / TikTok land from a
   bio link on a phone, cold, after seeing a customer's gear. Give them message match + proof above the fold,
   keep "Browse the Catalog" as the one action, and credit every lead path to the network they came from. */
(function(){try{
  var q=new URLSearchParams(location.search),src=(q.get('utm_source')||'').toLowerCase(),ref=(document.referrer||'').toLowerCase(),net='';
  var M={instagram:'Instagram',ig:'Instagram',facebook:'Facebook',fb:'Facebook',linkedin:'LinkedIn',tiktok:'TikTok',youtube:'YouTube'};
  if(M[src])net=M[src];
  else if(/instagram\.com/.test(ref))net='Instagram';else if(/facebook\.com|fb\.com|fb\.me/.test(ref))net='Facebook';
  else if(/linkedin\.com|lnkd\.in/.test(ref))net='LinkedIn';else if(/tiktok\.com/.test(ref))net='TikTok';
  if(!net){try{net=sessionStorage.getItem('jdp_social')||'';}catch(e){}}
  if(!net)return;
  try{sessionStorage.setItem('jdp_social',net);}catch(e){}
  /* attribution for visitors whose referrer says social but whose link had no tags */
  try{if(!src&&!localStorage.getItem('jdp_utm'))localStorage.setItem('jdp_utm',JSON.stringify({utm_source:net.toLowerCase(),utm_medium:'social',utm_campaign:'referrer',utm_content:'',fbclid:'',t:Date.now()}));}catch(e){}
  var U={};try{U=JSON.parse(localStorage.getItem('jdp_utm')||'{}');}catch(e){}
  var tag={utm_source:U.utm_source||net.toLowerCase(),utm_medium:U.utm_medium||'social',utm_campaign:U.utm_campaign||''};
  /* every funnel event and every lead carries the network (root sendLead/siteTrack are globals) */
  if(typeof window.siteTrack==='function'&&!window.siteTrack._soc){var st=window.siteTrack;window.siteTrack=function(e,x){x=x||{};x.src=x.src||tag.utm_source;return st(e,x);};window.siteTrack._soc=1;}
  if(typeof window.sendLead==='function'&&!window.sendLead._soc){var sl=window.sendLead;window.sendLead=function(n,c,s,em,p,no){
      var nf=window.fetch;window.fetch=function(u,o){try{if(o&&typeof o.body==='string'&&/webhooks\//.test(String(u))){var b=JSON.parse(o.body);if(!b.utm_source){for(var k in tag)b[k]=tag[k];b.source='Website · '+net;o.body=JSON.stringify(b);}}}catch(e){}return nf.apply(this,arguments);};
      try{return sl.apply(this,arguments);}finally{window.fetch=nf;}};window.sendLead._soc=1;}
  try{window.siteTrack&&window.siteTrack('social_arrival',{net:net,w:window.innerWidth});}catch(e){}
  /* message match: the first lines they read say where they came from */
  var tb=document.querySelector('.topbar .amb');if(tb)tb.textContent='Welcome from '+net+' 👋';
  var sub=document.querySelector('.wf-hero .wf-sub');
  if(sub)sub.textContent='You saw the gear on '+net+'. Now see your logo on 500+ styles, free.';
  /* proof directly under the main button, so it's above the fold on a phone */
  var btns=document.querySelector('.wf-hero .wf-btns');
  if(btns&&!document.getElementById('socProof')){
    var P=['c05','c01','c02','c07','c14'],d=document.createElement('a');d.id='socProof';d.className='soc-proof';d.href='#wfPs';
    d.innerHTML='<span class="soc-av">'+P.map(function(p){return '<img src="/kits/home/img/'+p+'-s.webp" alt="" width="40" height="40" decoding="async">';}).join('')+'</span>'+
      '<span class="soc-tx"><b>4.9★ on Google</b> · 12,000+ teams outfitted since 1989</span>';
    d.addEventListener('click',function(e){e.preventDefault();var t=document.getElementById('mqWrap')||document.getElementById('wfPs');if(t)t.scrollIntoView({behavior:'smooth',block:'center'});window.siteTrack&&window.siteTrack('social_proof_tap',{});});
    btns.parentNode.insertBefore(d,btns.nextSibling);
  }
  /* catalogue pop-up: same ask, one line that matches their arrival */
  var lgw=setInterval(function(){var s=document.querySelector('#lgModal .lg-sub');if(!s)return;clearInterval(lgw);
    if(!document.getElementById('lgSoc')){var b=document.createElement('p');b.id='lgSoc';b.className='lg-soc';b.textContent='👋 Thanks for coming over from '+net+'.';s.parentNode.insertBefore(b,s.previousSibling);}},400);
  setTimeout(function(){clearInterval(lgw);},120000);
  document.documentElement.classList.add('from-social');
  /* browse first, ask at the moment of intent: social visitors skip the pre-catalog pop-up. The catalog still asks
     for the work email when they tap an item ("Get a free mockup") and in its bottom bar. */
  try{if(!sessionStorage.getItem('jdp_cat_step'))sessionStorage.setItem('jdp_cat_step','skipped');}catch(e){}
}catch(e){}})();

/* ?go=catalog opens the catalogue straight away (bio links, ads); the homepage stays behind it as proof */
(function(){try{var q=new URLSearchParams(location.search);if(q.get('go')!=='catalog')return;
  var n=0,t=setInterval(function(){n++;if(typeof window.cxOpen==='function'&&document.getElementById('cxModal')){clearInterval(t);
    try{window.siteTrack&&window.siteTrack('direct_catalog',{});}catch(e){}window.cxOpen('/kits/demo/');}else if(n>40)clearInterval(t);},150);
}catch(e){}})();

/* v13: "Built for Canada's Workforce" + Canadian flag signature (Steven, Dec 14 2026). Root file gets the same copy at
   the next SiteGround upload; this block applies it to the live root now. */
(function(){try{
  var LINE="Built for Canada\u2019s Workforce";
  document.title="Just Deals Promotions | "+LINE+": Custom Workwear & Hi-Vis";
  var md=document.querySelector('meta[name="description"]');
  if(md)md.setAttribute('content',"Branded workwear, hi-vis, jackets and company apparel for teams across Canada, from the field to the front office. See any item with your logo. 12,000+ teams outfitted since 1989.");
  var flagSrc=document.querySelector('.caflag');
  function flag(){if(flagSrc){var f=flagSrc.cloneNode(true);f.setAttribute('aria-hidden','true');f.removeAttribute('role');return f;}var s=document.createElement('span');s.textContent='\uD83C\uDDE8\uD83C\uDDE6';return s;}
  /* signature beside the logo (never inside it) */
  var br=document.querySelector('.nav .brand');
  if(br&&!document.getElementById('navSig')){var g=document.createElement('a');g.id='navSig';g.className='nav-sig';g.href='#top';g.setAttribute('aria-label',LINE);g.title=LINE;
    g.appendChild(flag());var t=document.createElement('span');t.className='nav-sig-tx';t.innerHTML='Built for<br>Canada\u2019s Workforce';g.appendChild(t);br.parentNode.insertBefore(g,br.nextSibling);}
  /* one flag up top: the signature carries it, so the top bar drops its own */
  document.documentElement.classList.add('ca-sig');
  /* hero */
  var h1=document.querySelector('.wf-hero h1');if(h1)h1.textContent=LINE+'.';
  var sub=document.querySelector('.wf-hero .wf-sub');
  if(sub&&!document.documentElement.classList.contains('from-social'))sub.textContent='Workwear, hi-vis and company apparel with your logo, for every crew from the field to the front office.';
  /* proof under the main button for every visitor (social visitors already have it) */
  var btns=document.querySelector('.wf-hero .wf-btns');
  if(btns&&!document.getElementById('socProof')){
    var P=['c05','c01','c02','c07','c14'],d=document.createElement('a');d.id='socProof';d.className='soc-proof';d.href='#wfPs';
    d.innerHTML='<span class="soc-av">'+P.map(function(p){return '<img src="/kits/home/img/'+p+'-s.webp" alt="" width="40" height="40" decoding="async">';}).join('')+'</span>'+
      '<span class="soc-tx"><b>4.9\u2605 on Google</b> \u00b7 12,000+ teams outfitted since 1989</span>';
    d.addEventListener('click',function(e){e.preventDefault();var x=document.getElementById('mqWrap')||document.getElementById('wfPs');if(x)x.scrollIntoView({behavior:'smooth',block:'center'});window.siteTrack&&window.siteTrack('proof_tap',{});});
    btns.parentNode.insertBefore(d,btns.nextSibling);
  }
  /* footer */
  var fb=document.querySelector('footer .foot-brand p');
  if(fb&&!/Workforce/.test(fb.textContent))fb.textContent=LINE+'. Workwear, hi-vis, jackets and company apparel with your logo, for teams across Canada, from field crews to the front office. Family-owned in Toronto since 1989.';
  var fbt=document.querySelector('footer .foot-bot');
  if(fbt){var sp=fbt.querySelectorAll('span'),last=sp[sp.length-1];
    if(last&&!document.getElementById('footSig')){var n=document.createElement('span');n.id='footSig';n.className='foot-sig';n.appendChild(flag());n.appendChild(document.createTextNode(LINE+' \u00b7 Since 1989'));
      if(last.querySelector('.caflag'))last.parentNode.replaceChild(n,last);else fbt.appendChild(n);}}
}catch(e){}})();

/* v15: social / campaign visitors land on products, not on a second intro (Dec 16 2026). The embedded store opens
   on its own intro + "How would you like to start?" choice, so a phone visitor who already tapped Browse the
   Catalog saw no product on the first screen. For social arrivals and ?go=catalog links, take the store's own
   "Browse the catalogue" step once, so the first screen is gear. Store untouched; same-origin frame. */
(function(){try{
  var soc=false;try{soc=!!sessionStorage.getItem('jdp_social');}catch(e){}
  var go=new URLSearchParams(location.search).get('go')==='catalog';
  if(!soc&&!go)return;
  var done=false;
  function tryShop(f){if(done)return;var n=0,t=setInterval(function(){n++;try{
      var d=f.contentDocument,w=f.contentWindow;if(!d||!/\/kits\/demo\/?$/.test(w.location.pathname)||w.location.search){if(n>60)clearInterval(t);return;}
      var b=d.querySelector('[data-r12="shop"]');
      if(b){clearInterval(t);done=true;b.click();try{window.siteTrack&&window.siteTrack('catalog_autoshop',{});}catch(e){}}
      else if(n>60)clearInterval(t);
    }catch(e){clearInterval(t);}},150);}
  var w8=0,iv=setInterval(function(){var f=document.getElementById('cxFrame');w8++;
    if(f){clearInterval(iv);f.addEventListener('load',function(){tryShop(f);});if(f.getAttribute('src'))tryShop(f);}else if(w8>80)clearInterval(iv);},150);
}catch(e){}})();

/* v16: Steven's fixes (Dec 17 2026).
   1) Close the catalog for real. The root cxClose() did history.back(), but every click inside the store pushes
      its own history entry, so after one click "Close" only stepped the store back a page and the catalog stayed
      open. Now Close hides it at once and unwinds exactly the entries the store added (phone Back still steps
      back through the catalog first, then closes it).
   2) "Everyone picks their own size." was not true -> the Advisor recommendation.
   3) Pop-ups: no pre-catalog pop-up for anyone (Browse the Catalog opens the catalog); the automatic pop-up waits
      longer and says one short line; the in-catalog nudge waits for real interest. */
(function(){try{
  /* 1 */
  var depth=0;
  function hook(){var f=document.getElementById('cxFrame');if(!f)return;try{var w=f.contentWindow;if(!w||!w.history||w.__jdpDepth)return;w.__jdpDepth=1;
    var o=w.history.pushState;w.history.pushState=function(){depth++;return o.apply(this,arguments);};
    w.addEventListener('popstate',function(){if(depth>0)depth--;});}catch(e){}}
  var hw=0,hi=setInterval(function(){var f=document.getElementById('cxFrame');hw++;if(f){clearInterval(hi);f.addEventListener('load',hook);hook();}else if(hw>80)clearInterval(hi);},150);
  var cm=document.getElementById('cxModal');
  if(cm)new MutationObserver(function(){if(cm.classList.contains('show')&&!cm.__on){cm.__on=1;depth=0;hook();}else if(!cm.classList.contains('show'))cm.__on=0;}).observe(cm,{attributes:true,attributeFilter:['class']});
  window.cxClose=function(){
    var n=depth+1,st=!!(history.state&&history.state.cx);depth=0;
    try{if(typeof cxHide==='function')cxHide();else{cm.classList.remove('show');document.body.style.overflow='';}}catch(e){}
    if(st){try{history.go(-n);}catch(e){}}
    try{window.siteTrack&&window.siteTrack('catalog_close',{n:n});}catch(e){}
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&window.CX&&CX.open){var xi=document.getElementById('xiModal');if(!(xi&&xi.classList.contains('show')))window.cxClose();}});

  /* 2 */
  [].forEach.call(document.querySelectorAll('li'),function(li){if(/Everyone picks their own size/.test(li.textContent))li.textContent='Our Advisor recommends the right gear for each crew.';});

  /* 3a: no pre-catalog pop-up; the ask comes when they reach for an item, or from the catalog's own bar */
  try{if(!sessionStorage.getItem('jdp_cat_step'))sessionStorage.setItem('jdp_cat_step','skipped');}catch(e){}
  /* 3b: one short line per ask */
  try{var X=window.XICOPY;if(X){
    X.auto.h='Want ideas for <span class="gold">your team?</span>';X.auto.p='Your work email gets you picks with your logo and pricing. Free.';
    X.cta.p='Just your work email. Picks with your logo and exact pricing.';
    X.browse.h='Like what you see? <span class="gold">We\'ll price it.</span>';X.browse.p='Your work email gets you these with your logo, priced.';
    if(X.item)X.item.p=function(l){return (l?'<b>'+String(l).replace(/[<>&"]/g,'')+'</b>: y':'Y')+'our work email gets you a mockup with your logo and the price.';};
  }}catch(e){}
  var bd=document.querySelector('#xiModal .xi-badge');if(bd)bd.style.display='none';
  /* 3c: the automatic pop-up waits for real reading: 45 s on the page and most of the page seen, or (desktop)
     leaving after 20 s. Root triggers (3 s arm / 40% scroll / 25 s) are ignored. */
  var t0=Date.now(),maxS=0,autoDone=false;
  window.addEventListener('scroll',function(){var h=document.body.scrollHeight-window.innerHeight;if(h>0)maxS=Math.max(maxS,window.scrollY/h);},{passive:true});
  var orig=window.xiShow;
  function blocked(){var cooling=false;try{cooling=(Date.now()-(+localStorage.getItem('jdp_exit_seen_v1')||0))<864e5;}catch(e){}
    var conv=false;try{conv=localStorage.getItem('jdp_exit_v1')==='converted'||!!localStorage.getItem('jdp_lead_email');}catch(e){}
    var busy=(window.CX&&CX.open);['thankYouModal','qvModal','xiModal','lgModal'].forEach(function(id){var m=document.getElementById(id);if(m&&m.classList.contains('show'))busy=true;});
    return autoDone||cooling||conv||busy;}
  function fireAuto(why){if(blocked())return;autoDone=true;try{window.siteTrack&&window.siteTrack('auto_ask',{why:why});}catch(e){}orig('auto');}
  if(typeof orig==='function'){
    window.xiShow=function(mode,label){
      if(mode==='auto')return false;                                       /* replaced by fireAuto */
      if(mode==='browse'&&window.CX&&CX.views<4){CX.nudged=false;return false;} /* nudge after 4 products, not 2 */
      return orig.apply(this,arguments);};
    setInterval(function(){if(!autoDone&&Date.now()-t0>45000&&maxS>0.7)fireAuto('read');},2000);
    document.addEventListener('mouseout',function(e){if(e.clientY<=0&&!e.relatedTarget&&Date.now()-t0>20000)fireAuto('exit');});
  }
}catch(e){}})();

/* v17: market-aware branding (Steven, Dec 17 2026). Canadian visitors (the default, and what search engines see)
   get Canada only, no "U.S." anywhere. U.S. visitors (device time zone in the U.S.) don't get Canada-first
   branding: neutral line, no flag, U.S. shipping. Test with ?geo=us or ?geo=ca. */
(function(){try{
  var q=new URLSearchParams(location.search),g=(q.get('geo')||'').toLowerCase(),mk='ca';
  if(g==='us'||g==='ca'){mk=g;try{sessionStorage.setItem('jdp_geo',g);}catch(e){}}
  else{var s='';try{s=sessionStorage.getItem('jdp_geo')||'';}catch(e){}
    if(s)mk=s;
    else if(!/bot|crawl|spider|slurp|google|bing|facebookexternalhit|linkedinbot/i.test(navigator.userAgent)){
      var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
      var US=/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Juneau|Sitka|Yakutat|Nome|Metlakatla|Adak|Boise|Detroit|Indiana\/.*|Kentucky\/.*|North_Dakota\/.*|Menominee|Puerto_Rico)|Pacific\/Honolulu|US\/.*)$/;
      if(US.test(tz))mk='us';}}
  document.documentElement.classList.add('mk-'+mk);
  var CA=[[/ (?:&|and) the U\.S\./g,'']];
  var USR=[[/Built for Canada\u2019s Workforce/g,'Built for Your Workforce'],[/Family-owned in Toronto since 1989/g,'Family-owned since 1989'],
    [/Canada (?:&|and) the U\.S\./g,'the U.S.'],[/[Aa]cross Canada(?! &)/g,function(m){return m.charAt(0)+'cross the U.S.';}],[/Teams Across the U\.S\./g,'Teams']];
  var R=mk==='us'?USR:CA;
  function fix(root){var w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,null),n,t;
    while((n=w.nextNode())){if(n.parentNode&&/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName))continue;t=n.nodeValue;var o=t;R.forEach(function(r){t=t.replace(r[0],r[1]);});if(t!==o)n.nodeValue=t;}
    var tt=document.title,o2=tt;R.forEach(function(r){tt=tt.replace(r[0],r[1]);});if(mk==='us')tt='Just Deals Promotions | Custom Workwear & Hi-Vis for Your Workforce';if(tt!==o2)document.title=tt;
    [].forEach.call(document.querySelectorAll('[aria-label*="Canada"],[title*="Canada"]'),function(e){if(mk!=='us')return;['aria-label','title'].forEach(function(a){var v=e.getAttribute(a);if(v)e.setAttribute(a,v.replace(/Built for Canada\u2019s Workforce/,'Built for Your Workforce'));});});}
  fix();setTimeout(fix,1500);setTimeout(fix,4000);
  if(mk==='us'){var st=document.createElement('style');st.textContent='.mk-us .caflag,.mk-us #navSig{display:none!important}';document.head.appendChild(st);}
  try{window.siteTrack&&window.siteTrack('market',{mk:mk});}catch(e){}
}catch(e){}})();
