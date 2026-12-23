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

/* v15 (auto-scroll past the store's intro) retired Dec 23 2026: the store's first screen is now the gear itself. */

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
/* v22 (Steven, Dec 23 2026: "someone goes onto the website, hits browse catalog, inputs their email, gets their company store. make this
   funnel optimal" + "it used the wrong logo this is bad!"): Browse the Catalog opens on one question, with the visitor's own logo landing
   on the garment as they type; a company that already has a store goes to that real store; a logo we are not sure of is never applied
   until the visitor picks it; no logo means "add yours" or skip, never their web address typed out in capitals. */
/* v21: "your logo, right now" (Steven, Dec 23 2026: "demo store catalog on the website is low converting for them entering their email!
   fix!"). The old ask traded an email for something that arrives later. Now the trade is instant: the visitor types a work email and
   the whole catalog reloads wearing the logo from their own website. The lead is captured first, always, before anything visual, so a
   missing logo never costs a lead. One field everywhere (catalog's first screen, bottom bar, inside every product), no pop-up in the
   way. When no logo can be found we typeset the company name and say so. */
(function(){try{
  var $=function(i){return document.getElementById(i);},KEY='jdp_mylogo',N={st:'',need:false,sent:{},key:'',typed:''},FM=window.FREEMAIL||{};
  if(typeof window.captureEmail!=='function'||!$('cxBar'))return;
  function tr(e,x){try{window.siteTrack(e,x||{});}catch(_){}}
  function mine(){try{var m=JSON.parse(localStorage.getItem(KEY)||'null');return m&&m.inks&&m.inks.brand?m:null;}catch(e){return null;}}
  function known(){try{return leadEmail();}catch(e){return '';}}
  function okEmail(v){return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);}
  function h(s){return String(s||'').replace(/[<>&"]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];});}

  /* ---- the logo on their own website ---- */
  function img(src){return new Promise(function(ok,bad){var i=new Image();i.onload=function(){ok(i);};i.onerror=bad;i.src=src;});}
  function svg(t){var vb=/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(t),w=vb?+vb[1]:0,g=vb?+vb[2]:0;
    if(!(w>0&&g>0)){var a=/<svg[^>]*\swidth\s*=\s*["']?([\d.]+)/i.exec(t),b=/<svg[^>]*\sheight\s*=\s*["']?([\d.]+)/i.exec(t);w=a?+a[1]:400;g=b?+b[1]:200;}
    var W=1000,H=Math.max(1,Math.round(W*g/w));
    t=t.replace(/<svg\b([^>]*)>/i,function(m,at){at=at.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'');if(!/viewBox/i.test(at))at+=' viewBox="0 0 '+w+' '+g+'"';return '<svg'+at+' width="'+W+'" height="'+H+'">';});
    return URL.createObjectURL(new Blob([t],{type:'image/svg+xml'}));}
  /* what we know about a company: {store,client,name,conf,n} and its images. conf "high" = safe to apply without asking */
  var L={},I={};
  function info(d,all){var k=d+(all?'+':'');if(L[k])return L[k];
    var p=fetch('/kits/_api/logo.php?j=1&d='+encodeURIComponent(d)+(all?'&all=1':''),{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(j){j=j||{};if(j.name)j.name=ent(j.name);
      if(j.ok&&!j.conf&&!j.store)j.conf='low';if(!all)I[d]=j;return j;});
    var q=Promise.race([p,new Promise(function(_,no){setTimeout(function(){no(0);},all?18000:11000);})]).catch(function(){delete L[k];return {ok:false,name:''};});L[k]=q;return q;}
  function ent(t){var x=document.createElement('textarea');x.innerHTML=String(t);return x.value.slice(0,42);}
  function pic(d,i){return fetch('/kits/_api/logo.php?d='+encodeURIComponent(d)+'&i='+i,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;
      return /svg/.test(r.headers.get('content-type')||'')?r.text().then(function(t){return img(svg(t));}):r.blob().then(function(b){return img(URL.createObjectURL(b));});}).then(trim);}
  var P={};
  /* {store,client,logo} | {c:canvas,sure:true} | {pick:[canvas..]} | {none:1} */
  function look(d){if(P[d])return P[d];
    return P[d]=info(d).then(function(j){
      if(j.store)return j.logo?img(j.logo).then(trim).then(function(c){j.c=c;return j;},function(){return j;}):j;
      if(j.ok&&j.conf==='high')return pic(d,0).then(function(c){return c.odd?more(d):{c:c,sure:true};},function(){return more(d);});
      return j.ok?more(d):{none:1};}).catch(function(){return {none:1};});}
  function more(d){return info(d,1).then(function(j){var a=[];for(var i=0;i<Math.min(5,j.n||0);i++)a.push(pic(d,i).catch(function(){return null;}));
      return Promise.all(a).then(function(cs){var seen={};cs=cs.filter(function(c){if(!c||c.odd)return false;var k=c.width+'x'+c.height;if(seen[k])return false;return seen[k]=1;}).slice(0,4);return cs.length?{pick:cs}:{none:1};});});}
  function sn(o,d){o=o||{};o.s=sureName(d)?1:0;return o;}
  function nameOf(d){var j=I[d];return (j&&(j.client||j.name))||co(d);}
  function sureName(d){var j=I[d];return (j&&(j.client||j.name))||'';}
  function lin(c){c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);}
  /* page-white knocked out, trimmed to the mark. A mark on its own solid tile stays a tile (it prints as a patch). */
  function trim(im){var w0=im.naturalWidth||im.width,h0=im.naturalHeight||im.height;if(!w0||!h0)throw 0;
    var s=Math.min(1,760/Math.max(w0,h0)),w=Math.max(1,Math.round(w0*s)),g=Math.max(1,Math.round(h0*s)),c=document.createElement('canvas');c.width=w;c.height=g;
    var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,g);var D=x.getImageData(0,0,w,g),p=D.data,n=w*g,i,clear=0,tile=false;
    for(i=0;i<n;i++)if(p[i*4+3]<200)clear++;
    if(clear/n<.03){var seen=new Uint8Array(n),st=[],cut=0,wh=function(k){var o=k*4;return p[o]>232&&p[o+1]>232&&p[o+2]>232;};
      for(i=0;i<w;i++)st.push(i,n-w+i);for(i=0;i<g;i++)st.push(i*w,i*w+w-1);
      while(st.length){var k=st.pop();if(seen[k]||!wh(k))continue;seen[k]=1;cut++;p[k*4+3]=0;var cx=k%w;if(cx>0)st.push(k-1);if(cx<w-1)st.push(k+1);if(k>=w)st.push(k-w);if(k<n-w)st.push(k+w);}
      if(cut/n<.04)tile=true;else{
        /* enclosed white counters (the inside of an O) are page-white too, when the mark is not itself built on white */
        x.putImageData(D,0,0);}}
    var x0=w,y0=g,x1=-1,y1=-1,cnt=0;
    for(var yy=0;yy<g;yy++)for(var xx=0;xx<w;xx++){if(p[(yy*w+xx)*4+3]<40)continue;cnt++;if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy;}
    if(x1<0||cnt<60)throw 0;
    var t=document.createElement('canvas');t.width=x1-x0+1;t.height=y1-y0+1;var z=t.getContext('2d',{willReadFrequently:true});z.drawImage(c,x0,y0,t.width,t.height,0,0,t.width,t.height);t.tile=tile;
    var Q=z.getImageData(0,0,t.width,t.height).data,B={},nb=0,top=0,tot=0,op=0;for(i=0;i<Q.length;i+=4){if(Q[i+3]<128)continue;op++;if((i>>2)%3)continue;tot++;var kk=(Q[i]>>4)<<8|(Q[i+1]>>4)<<4|Q[i+2]>>4;if(!B[kk]){B[kk]=0;nb++;}B[kk]++;if(B[kk]>top)top=B[kk];}
    var full=op/(t.width*t.height);t.odd=(full>.96&&top/Math.max(1,tot)>.985)||(full>.93&&nb>420&&top/Math.max(1,tot)<.22);return t;}
  function word(name){var c=document.createElement('canvas'),x=c.getContext('2d'),t=String(name||'Your company').toUpperCase().slice(0,34),f='800 92px "Archivo Expanded",Archivo,Inter,Arial,sans-serif',a=[t];x.font=f;
    if(t.length>13&&t.indexOf(' ')>0){var W=t.split(' '),b=1,best=1e9;for(var i=1;i<W.length;i++){var m=Math.max(x.measureText(W.slice(0,i).join(' ')).width,x.measureText(W.slice(i).join(' ')).width);if(m<best){best=m;b=i;}}a=[W.slice(0,b).join(' '),W.slice(b).join(' ')];}
    var w=Math.ceil(Math.max.apply(null,a.map(function(s){return x.measureText(s).width;})))+8;c.width=w;c.height=a.length*96+6;x.font=f;x.fillStyle='#14171a';x.textBaseline='alphabetic';a.forEach(function(s,i){x.fillText(s,4,(i+1)*96-18);});c.word=1;return c;}
  /* the same five inks every company store carries */
  function inks(c){function v(fn){var o=document.createElement('canvas');o.width=c.width;o.height=c.height;var x=o.getContext('2d');x.drawImage(c,0,0);
      if(fn&&!c.tile){var d=x.getImageData(0,0,o.width,o.height),p=d.data;for(var i=0;i<p.length;i+=4){if(!p[i+3])continue;var r=fn(p[i],p[i+1],p[i+2]);if(r){p[i]=r[0];p[i+1]=r[1];p[i+2]=r[2];}}x.putImageData(d,0,0);}
      return o.toDataURL('image/png');}
    var lum=function(r,g,b){return .2126*lin(r)+.7152*lin(g)+.0722*lin(b);},W=[255,255,255],K=[24,27,32];
    var lt=0,md=0,al=0,on,q=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    for(var j=0;j<q.length;j+=4)if(q[j+3]>120){var lm=lum(q[j],q[j+1],q[j+2]);al++;if(lm>.62)lt++;if(lm>.5)md++;}
    var ko=al&&md/al>.06,plate=al/(c.width*c.height)>.72;on=(plate&&lt/al<.97)?v():v(function(r,g,b){return lum(r,g,b)>.62?K:null;});   /* light lettering inside a coloured shape: whitening the shape would erase the letters */
    /* `dark` is also what the store's header shows: keep the real artwork unless it is mostly white and would vanish */
    return {brand:v(),white:v(function(){return W;}),dark:(al&&lt/al>.5&&!(plate&&lt/al<.97))?on:v(),ondark:v(function(r,g,b){return lum(r,g,b)<.16&&!(ko&&Math.max(r,g,b)-Math.min(r,g,b)>28)?W:null;}),onlight:on};}

  function cfs0(d){var b=String(d||'').split('.')[0];return b.replace(/[-_]+/g,' ').replace(/\b[a-z]/g,function(c){return c.toUpperCase();});}
  function co(d){var n=cfs0(d);return n.length<=4?n.toUpperCase():n;}   /* pcl.com is PCL, not Pcl */
  /* ---- capture, then the reveal ---- */
  function frame(){return $('cxFrame');}
  function wait(on,c,msg){if(on&&doorOn()){doorBusy(c,msg);return;}if(!on)doorHide();
    var w=$('cxWait');if(!w){w=document.createElement('div');w.id='cxWait';w.className='cx-wait';w.innerHTML='<div><div class="cx-wl" id="cxWl"></div><b id="cxWm"></b><i></i></div>';var p=document.querySelector('#cxModal .cx-frame');if(!p)return;p.appendChild(w);}
    if(on)$('cxWm').textContent=msg||'Opening your store\u2026';
    if(c&&c.toDataURL){var L2=$('cxWl');L2.innerHTML='';var i=new Image();i.src=show(c);i.alt='';L2.appendChild(i);}
    w.classList.toggle('on',!!on);if(!on)$('cxWl').innerHTML='';}
  function show(c){return inks(c).dark;}
  function open(){if(!(window.CX&&CX.open)){N.pass=1;try{sessionStorage.setItem('jdp_cat_step','skipped');}catch(e){}window.cxOpen('/kits/demo/');N.pass=0;}}
  /* email in, store out */
  function wear(domain,name,o){o=o||{};N.d=domain;N.o2=o;var t0=Date.now();open();wait(true);
    return look(domain).then(function(R){
      if(R.store){tr('store_open',{kit:R.store.split('/')[2],ms:Date.now()-t0});wait(true,R.c,'Opening the '+(R.client||name)+' store\u2026');
        var u=R.store+(o.item?'?item='+encodeURIComponent(o.item):(o.view?'?view='+o.view:''));
        /* the buyer already told us who they are: don't ask again inside their store */
        try{var K='jdpkit_contact',old=JSON.parse(localStorage.getItem(K)||'null')||{};if(!old.email)localStorage.setItem(K,JSON.stringify({name:old.name||'',email:known(),company:old.company||R.client||''}));}catch(e){}
        return new Promise(function(r){setTimeout(r,Math.max(R.c?1100:300,1400-(Date.now()-t0)));}).then(function(){return Promise.race([Promise.resolve(N.cap),new Promise(function(r){setTimeout(r,2500);})]);}).then(function(){location.href=u;});}
      if(R.c)return dressAll(R.c,sureName(domain)||name,sn(o,domain),t0,'found');
      picker(R.pick||[],domain,o,t0);});}
  function dressAll(c,name,o,t0,how){hidePick();wait(true,c);var K=inks(c),x={d:N.d,co:name,s:o&&o.s?1:0,ar:+(c.width/c.height).toFixed(4),w:c.word?1:0,t:Date.now(),inks:K};
      try{localStorage.setItem(KEY,JSON.stringify(x));}catch(e){try{x.inks={brand:K.brand,white:K.white,dark:K.brand,ondark:K.ondark,onlight:K.brand};localStorage.setItem(KEY,JSON.stringify(x));}catch(_){}}
      tr('logo_shown',{found:c.word?0:1,how:how,ms:t0?Date.now()-t0:0});N.st='mine';N.on=1;bar();
      return new Promise(function(r){setTimeout(r,Math.max(700,1500-(Date.now()-(t0||0))));}).then(function(){reload(o||{});});}
  /* no logo and no thanks: the store opens anyway, and says so */
  function plain(o){hidePick();tr('logo_skip');var nm=sureName(N.d);if(nm)return dressAll(word(nm),nm,sn(o,N.d),0,'name');
    N.st='plain';bar();wait(true);reload(o||{});}
  /* ---- "Which one is yours?" ---- */
  function light(c){var q=c.getContext('2d').getImageData(0,0,c.width,c.height).data,l=0,n=0;for(var i=0;i<q.length;i+=16){if(q[i+3]<120)continue;n++;if(.2126*lin(q[i])+.7152*lin(q[i+1])+.0722*lin(q[i+2])>.62)l++;}return n&&l/n>.5&&!c.tile;}
  function hidePick(){var p=$('cxPick');if(p)p.classList.remove('on');}
  function picker(cs,d,o,t0,back){var p=$('cxPick');if(!p){p=document.createElement('div');p.id='cxPick';p.className='cx-pick';document.querySelector('#cxModal .cx-frame').appendChild(p);}
    N.o2=o||{};tr('logo_ask',{n:cs.length});
    p.innerHTML='<div><h2>'+(cs.length?'Which logo is yours?':'Add your logo.')+'</h2><p>'+(cs.length?'Pick it and it goes on every style.':back?'Upload it and it goes on every style.':'We couldn\u2019t find it on your website. Add it and it goes on every style.')+'</p>'+
      (cs.length?'<div class="cxp-g">'+cs.map(function(c,i){return '<button type="button" data-i="'+i+'" class="'+(light(c)?'dk':'')+'" aria-label="Use logo '+(i+1)+'"><img alt="" src="'+c.toDataURL('image/png')+'"></button>';}).join('')+'</div>':'')+
      '<div class="cxp-a"><label class="btn '+(cs.length?'cxp-o':'btn-gold')+'" tabindex="0">Upload my logo<input type="file" id="cxpF" accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg"></label>'+
      '<button type="button" class="cxp-s" id="cxpS">'+(back?'Go back':(cs.length?'None of these, open my store':'Skip, open my store'))+'</button></div><p class="cxp-e" id="cxpE" role="alert"></p></div>';
    p.classList.add('on');
    p.onclick=function(e){var b=e.target.closest('button');if(!b)return;if(b.id==='cxpS'){if(back){hidePick();return;}return plain(N.o2);}
      var c=cs[+b.getAttribute('data-i')];if(c){tr('logo_pick',{i:+b.getAttribute('data-i')});dressAll(c,sureName(d)||co(d||''),sn(N.o2,d),Date.now(),'picked');}};
    p.onkeydown=function(e){if((e.key==='Enter'||e.key===' ')&&e.target.tagName==='LABEL'){e.preventDefault();$('cxpF').click();}};
    $('cxpF').onchange=function(){var f=this.files[0];if(!f)return;var er=function(){$('cxpE').textContent='We couldn\u2019t open that file. Please try a PNG, JPG or SVG.';};if(f.size>12e6)return er();
      var go=/svg/.test(f.type)||/\.svg$/i.test(f.name)?f.text().then(function(t){return img(svg(t));}):img(URL.createObjectURL(f));
      go.then(trim).then(function(c){tr('logo_upload');note('They added their own logo in the catalog ('+f.name+'). Ask them for the original file.','\u21AA '+known()+' added their logo');(function(){var m=mine(),nm=sureName(N.d)||(m&&m.s?m.co:'')||co(N.d||''),q=sn(N.o2,N.d);if(m&&m.s)q.s=1;dressAll(c,nm,q,Date.now(),'upload');})();}).catch(er);};
    try{(p.querySelector('.cxp-g button')||p.querySelector('label')).focus({preventScroll:true});}catch(e){}}

  /* ---- the door: Browse the Catalog opens on one question ---- */
  function doorOn(){var d=$('cxDoor');return !!(d&&d.classList.contains('on'));}
  function doorHide(){var d=$('cxDoor');if(d)d.classList.remove('on');document.documentElement.classList.remove('cxd-on');}
  function onChest(c,how){var h=$('cxdL');if(!h)return;if(!c){h.className='cxd-l';h.innerHTML='<span>Your logo</span>';return;}
    var ar=c.width/c.height,w=Math.max(9,Math.min(23,17.5*Math.sqrt(ar/2.1)));h.style.width=w+'%';h.style.left=(60-Math.max(0,w-16)*.55).toFixed(1)+'%';h.className='cxd-l in';h.innerHTML='<img alt="Your logo" src="'+show(c)+'">';}
  function doorBusy(c,msg){var b=$('cxdB');if(b){b.disabled=true;b.textContent='Opening\u2026';}var m=$('cxdM');if(m)m.textContent=msg||'Opening your store\u2026';$('cxDoor').classList.add('busy');if(c)onChest(c);}
  function door(){var d=$('cxDoor');if(!d){d=document.createElement('div');d.id='cxDoor';d.className='cx-door';document.querySelector('#cxModal .cx-frame').appendChild(d);
      d.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var i=$('cxdI'),v=i.value.trim();
        if(N.dm==='site'){if(!siteStep(v,{}))bad(i,'Your company name');return;}
        var r=give(v,'Catalog \u2014 opening step','',{});if(!r)return bad(i,'Enter your work email');i.blur();
        if(r==='freemail'){N.dm='site';paint();try{$('cxdI').focus();}catch(e){}}});
      d.addEventListener('input',function(e){e.target.classList.remove('bad');N.typed=N.dm==='site'?'':e.target.value;peek(N.dm==='site'?site(e.target.value):siteFromEmail(e.target.value.trim()));});
      d.addEventListener('click',function(e){if(e.target.id==='cxdS'){tr('door_skip',{step:N.dm||'email'});try{sessionStorage.setItem('jdp_door','skip');}catch(_){}doorHide();if(N.dm==='site'){N.st='plain';}bar();}});}
    N.dm='';d.classList.remove('busy');paint();d.classList.add('on');document.documentElement.classList.add('cxd-on');tr('door_view',{w:innerWidth});
    if(matchMedia('(min-width:761px)').matches)setTimeout(function(){try{$('cxdI').focus({preventScroll:true});}catch(e){}},80);}
  function paint(){var s2=N.dm==='site';$('cxDoor').innerHTML='<div class="cxd-t"><div><h2>'+(s2?'Which company is it for?':'See every style with your logo.')+'</h2><p id="cxdM">'+(s2?'Your company website, so we can find your logo.':'Enter your work email and your store opens right here.')+'</p>'+
      '<form novalidate><input id="cxdI" type="'+(s2?'text':'email')+'" placeholder="'+(s2?'yourcompany.ca':'Work email')+'" aria-label="'+(s2?'Company website':'Work email')+'" '+(s2?'inputmode="url" autocomplete="url"':'inputmode="email" autocomplete="email"')+' autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="submit" class="btn btn-gold" id="cxdB">Open my store</button></form>'+
      '<small>'+(s2?'No website? Type your company name.':'Free. We\u2019ll follow up by email.')+'</small><button type="button" class="cxd-s" id="cxdS">Just browse the catalog</button></div></div>'+
      '<div class="cxd-p" aria-hidden="true"><div class="cxd-i"><img src="/kits/home/img/s/usteam.webp" alt=""><div class="cxd-l" id="cxdL"><span>Your logo</span></div></div></div>';}
  /* the logo lands on the chest while they type. Only one we are sure of: a wrong guess here is worse than none */
  var pk=null,pkd='';function peek(d){clearTimeout(pk);pk=setTimeout(function(){if(!d||!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)||FM[d]){if(pkd){pkd='';onChest(null);}return;}if(d===pkd)return;pkd=d;look(d).then(function(R){if(pkd===d&&doorOn())onChest(R.c||null);});},500);}
  var was=window.cxOpen;window.cxOpen=function(h){var r=was.apply(this,arguments),sk='';try{sk=sessionStorage.getItem('jdp_door');}catch(e){}
    if(!N.pass&&!known()&&!mine()&&!sk&&(!h||h==='/kits/demo/')&&!/[?&]go=catalog/.test(location.search))door();else if(!N.pass)doorHide();return r;};
  window.addEventListener('popstate',function(){hidePick();doorHide();});
  /* website or company name, from anyone on a personal email */
  function siteStep(v,o){v=String(v||'').trim();if(v.length<2)return false;var d=site(v);
    if(/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)&&!/\s/.test(v)){if(FM[d])return false;note('Their company website: '+d,'\u21AA '+known()+' added their website');N.st='';wear(d,co(d),o);return true;}
    note('Their company: '+v,'\u21AA '+known()+' told us their company');N.st='';N.d='';N.o2=o;open();var nm=v.slice(0,34);o.s=1;dressAll(word(nm),nm,o,Date.now(),'name');return true;}
  function reload(o){var f=frame(),u='/kits/demo/',q=new URLSearchParams();try{q=new URLSearchParams(f.contentWindow.location.search);}catch(e){}
    if(o.view){q=new URLSearchParams();q.set('view',o.view);}q.delete('item');q.delete('c');if(o.item)q.set('item',o.item);q.set('mine',Date.now().toString(36));
    N.wait=1;var s=u+'?'+q.toString();if(window.CX)CX.src='/kits/demo/';
    try{f.contentWindow.location.replace(s);}catch(e){f.src=s;}
    setTimeout(function(){wait(false);},8000);}
  /* the lead carries the company's real name, and says when a store already exists so nobody builds a second one */
  var cfs=window.companyFromSite;window.companyFromSite=function(x){var d=site(x),j=I[d];return (j&&(j.client||j.name))||cfs(x);};
  var SL=window.sendLead;if(typeof SL==='function')window.sendLead=function(n,c,st){var j=I[site(st||'')],nf=window.fetch;if(!j||!j.store)return SL.apply(this,arguments);
    window.fetch=function(u,x){try{if(x&&typeof x.body==='string'&&/webhooks\//.test(String(u))){var q=JSON.parse(x.body),url='https://justdealspromotions.com'+j.store;q.existing_store=url;q.notes=(q.notes?q.notes+'. ':'')+'Already has a store, do not build another: '+url;x.body=JSON.stringify(q);}}catch(e){}return nf.apply(this,arguments);};
    try{return SL.apply(this,arguments);}finally{window.fetch=nf;}};
  /* one door for every ask in the catalog */
  function give(email,via,product,o){o=o||{};email=String(email||'').trim().toLowerCase();if(!okEmail(email))return false;
    var d=siteFromEmail(email),name=co(d);
    if(known()!==email||o.need||!localStorage.getItem('jdp_exit_v1')){var sent=0,send=function(){if(sent)return;sent=1;N.cap=window.captureEmail(email,via,product||'',o.need||'');};
      /* the store lookup answers in well under a second: let the lead say which store it belongs to, but never wait on it */
      if(!d||I[d])send();else{info(d).then(send);setTimeout(send,1200);window.addEventListener('pagehide',send);}}
    try{localStorage.setItem('jdp_lead_email',email);localStorage.setItem('jdp_exit_v1','converted');}catch(e){}   /* now, not after the network answers */
    if(o.need)N.need=true;if(product)N.sent[product]=1;
    if(!d){N.st='site';N.o=o;bar();if(!doorOn()){var b=$('cxbIn');if(b&&window.CX&&CX.open)try{b.focus();}catch(e){}}return 'freemail';}
    wear(d,name,o);return true;}
  /* a follow-up from someone we already have goes to the inbox only: the intake makes one record per post */
  function note(txt,subj){var em=known();if(!em)return;var m=mine();tr('follow_up',{});
    try{fetch(FS,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({Email:em,Company:(m&&m.co)||'',Message:txt,Source:'Website catalog, follow-up',_replyto:em,_subject:subj,_template:'table',_captcha:'false'})}).catch(function(){});}catch(e){}}

  /* ---- the bottom bar: one line, one field ---- */
  var B=$('cxBar');
  function form(id,ph,btn,type){return '<form class="cxb-f" id="'+id+'" novalidate><input id="cxbIn" type="'+type+'" placeholder="'+ph+'" aria-label="'+ph+'" autocapitalize="off" autocorrect="off" spellcheck="false" '+(type==='email'?'autocomplete="email" inputmode="email"':(type==='url'?'autocomplete="url" inputmode="url"':'autocomplete="off"'))+'><button type="submit" class="btn btn-gold">'+btn+'</button></form>';}
  function bar(){var m=mine(),H='';
    if(N.st==='site')H='<div class="cxb-t"><b>Got it.</b> Add your company website to see your logo now.</div>'+form('cxbSite','yourcompany.ca','Show my logo','text');
    else if(known()&&(m||N.st==='plain'||N.need)){
      var wrong='<button type="button" class="cxb-w" id="cxbWrong">'+(m&&!m.w?'Change logo':'Add your logo')+'</button>';
      if(N.need)H='<div class="cxb-t ok"><b>&#10003; Got it.</b> Steven will reply by email. '+wrong+'</div>';
      else H='<div class="cxb-t"><b>'+(m&&!m.w?'This is your store.':'Your store is open.')+'</b> What do you need first? '+wrong+'</div>'+form('cxbNeed','e.g. 40 hoodies','Get my price','text');}
    else if(known())H='<div class="cxb-t"><b>See everything with your logo.</b></div>'+form('cxbSite','yourcompany.ca','Show my logo','text');
    else H='<div class="cxb-t"><b>See everything with your logo on it.</b> Free, and it takes a second.</div>'+form('cxbAsk','Work email','Show my logo','email');
    var tx0=$('cxTx');if(tx0)tx0.innerHTML='<b>'+(m&&m.s?h(m.co)+' store':'Just Deals catalog')+'</b>';
    B.className='cx-bar cxb'+(m?' cxb-m':'');B.innerHTML=H;try{dress(frame().contentDocument);}catch(e){}}
  function bad(i,msg){i.classList.add('bad');i.value='';i.placeholder=msg;try{i.focus();}catch(e){}}
  function site(v){return String(v||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').split(/[\/?#\s]/)[0];}
  B.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var i=$('cxbIn'),v=i.value.trim(),id=e.target.id;
    if(id==='cxbAsk'){if(!give(v,XIVIA.bar,'',{item:openKey()}))bad(i,'Enter your work email');else i.blur();}
    else if(id==='cxbSite'){if(!siteStep(v,N.o||{item:openKey()}))return bad(i,'yourcompany.ca');i.blur();N.o=null;}
    else if(id==='cxbNeed'){if(!v)return bad(i,'e.g. 40 hoodies by March');note('What they need first: '+v,'\u21AA '+known()+' told us what they need');tr('head_start');N.need=true;bar();}});
  B.addEventListener('input',function(e){e.target.classList.remove('bad');warm(e.target.value);});
  B.addEventListener('click',function(e){if(e.target.id==='cxbWrong'){tr('wrong_logo');var m=mine(),d=(m&&m.d)||siteFromEmail(known())||'',o={item:openKey()};N.d=d;if(!d||(m&&m.w&&!d))return picker([],'',o,0,1);var t=e.target;t.textContent='One moment\u2026';more(d).catch(function(){return {};}).then(function(R){bar();picker(R.pick||[],d,o,0,1);});}});
  /* look the logo up while they are still typing, so the reveal is instant */
  var wt=null;function warm(v){clearTimeout(wt);wt=setTimeout(function(){v=String(v||'').trim();if(!okEmail(v))return;var d=siteFromEmail(v);if(d)look(d);},500);}

  /* ---- inside the catalog ---- */
  function openKey(){try{var d=frame().contentDocument,s=d.getElementById('sheet');return s&&s.classList.contains('on')?N.key:'';}catch(e){return '';}}
  var IN='#jdpAskF{display:flex;gap:8px;width:100%}#jdpAskF input,.r31ask input{flex:1 1 auto;min-width:0;height:50px;box-sizing:border-box;border:1.5px solid #c9ced6;border-radius:10px;padding:0 14px;font:500 16px Inter,sans-serif;color:#0d1117;background:#fff}'+
    '#jdpAskF input:focus,.r31ask input:focus{outline:0;border-color:#0d1117}#jdpAskF .bad,.r31ask .bad{border-color:#c8321f}'+
    '#jdpAskF button,.r31ask button{flex:none;height:50px;border:0;border-radius:10px;padding:0 20px;background:#cf8720;color:#1a1408;font:700 15.5px Inter,sans-serif;cursor:pointer;white-space:nowrap}'+
    '.r31ask{margin-top:14px;max-width:520px}.r31ask form{display:flex;gap:8px}.r31ask i{display:block;font:400 13px Inter,sans-serif;color:#6b7280;margin-top:8px}'+
    '@media(max-width:820px){.jdpAskOn .r5ftx{display:none!important}.jdpAskOn #jdpAskF{flex:1 1 100%;grid-column:1/-1}#jdpAskF button,.r31ask button{padding:0 14px;font-size:15px}.r31ask i{display:none}}';
  function wire(form,via,get){var i=form.querySelector('input');
    i.addEventListener('input',function(){i.classList.remove('bad');N.typed=i.value;warm(i.value);});
    form.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var g=get();if(!give(i.value,via,g.p,{item:g.k})){i.classList.add('bad');i.value='';i.placeholder='Enter your work email';i.focus();}else i.blur();});
    if(N.typed)i.value=N.typed;}
  function dress(d){
    var slot=d.getElementById('r31ask');
    if(slot&&!slot.firstChild&&!known()){slot.innerHTML='<form novalidate><input type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"><button type="submit">Open my store</button></form><i>Free. We\u2019ll follow up by email.</i>';
      wire(slot.querySelector('form'),'Catalog \u2014 first screen',function(){return {p:'',k:''};});}
    var a=d.getElementById('shAdd'),sh=d.getElementById('sheet');if(!a||!sh)return;
    var nm=((sh.querySelector('h2')||{}).textContent||'').trim(),F=d.getElementById('jdpAskF');
    if(!known()){if(!F){F=d.createElement('form');F.id='jdpAskF';F.noValidate=true;
        F.innerHTML='<input type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"><button type="submit">Show my logo</button>';
        a.parentNode.insertBefore(F,a);wire(F,XIVIA.item,function(){var s=d.getElementById('sheet');return {p:((s.querySelector('h2')||{}).textContent||'').trim(),k:N.key};});}
      if(a.style.display!=='none')a.style.display='none';var ft=F||d.getElementById('jdpAskF');if(ft&&!ft.parentNode.classList.contains('jdpAskOn'))ft.parentNode.classList.add('jdpAskOn');}
    else{if(!a.parentNode.classList.contains('jdpAskOn'))a.parentNode.classList.add('jdpAskOn');if(F)F.remove();if(a.style.display==='none')a.style.display='';var t=N.sent[nm]?'\u2713 Sent to Steven':'Quote this for me';if(a.textContent!==t)a.textContent=t;a.disabled=false;}
    var q=d.getElementById('shQuote');if(q&&q.style.display!=='none')q.style.display='none';}
  function enter(){var f=frame(),d;try{d=f.contentDocument;}catch(e){return;}if(!d||d.__v21||!d.body||!/\/kits\/demo\//.test(f.contentWindow.location.pathname))return;d.__v21=1;
    var s=d.createElement('style');s.textContent=IN;(d.head||d.documentElement).appendChild(s);
    d.addEventListener('click',function(e){var k=e.target.closest&&e.target.closest('[data-key]');if(k)N.key=k.getAttribute('data-key');},true);
    var im=/[?&]item=([^&#]+)/.exec(f.contentWindow.location.search);if(im)N.key=decodeURIComponent(im[1]);
    var busy=0;new (f.contentWindow.MutationObserver)(function(){if(busy)return;busy=1;f.contentWindow.requestAnimationFrame(function(){busy=0;dress(d);first(d);});}).observe(d.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    f.contentWindow.addEventListener('scroll',function(){first(d);},{passive:true});
    var n=0,t=setInterval(function(){n++;if(d.querySelector('.r31,.r12hero')||n>60){clearInterval(t);dress(d);first(d);if(N.wait){N.wait=0;setTimeout(function(){wait(false);},450);}}},120);}
  /* while the first screen's own field is in view, the bar would be the same question twice */
  function first(d){var r=d.getElementById('r31ask'),hide=false;if(r&&r.firstChild&&!known()){var b=r.getBoundingClientRect(),sh=d.getElementById('sheet');hide=b.bottom>0&&b.height>0&&!(sh&&sh.classList.contains('on'));}
    var sh2=d.getElementById('sheet');if(!known()&&sh2&&sh2.classList.contains('on'))hide=true;   /* the product carries the field itself */
    B.classList.toggle('cxb-hide',hide);}
  frame().addEventListener('load',enter);enter();setInterval(function(){if(window.CX&&CX.open)enter();},700);

  /* ---- the existing asks ---- */
  var ask=window.jdpAsk;
  window.jdpAsk=function(kind,label){var em=known();
    if(em&&window.CX&&CX.open&&/^(item|program|gifts|samples)$/.test(kind)){var l=label||(kind==='gifts'?'Employee gifts':'Sample visit');
      if(!N.sent[l]){N.sent[l]=1;note((kind==='samples'?'Wants to see samples: ':'Wants a quote for: ')+l,'\u21AA '+em+' wants a quote \u00b7 '+l);tr('one_tap',{kind:kind});}
      try{dress(frame().contentDocument);}catch(e){}try{toastMsg('Sent to Steven: '+l);}catch(e){}return false;}
    return ask.apply(this,arguments);};
  /* once we know them, programs and gifts simply open */
  window.JDP_PASS=function(sel){return !!known()&&/data-reco|gfEntry/.test(sel);};
  var X=window.XICOPY;
  if(X){X.cta={h:'See everything with <span class="gold">your logo.</span>',p:'Just your work email. It takes a second.',btn:'Open my store',alt:false};
    X.browse={h:'Like what you see? <span class="gold">See it in your logo.</span>',p:'Just your work email. It takes a second.',btn:'Show my logo',alt:false};
    X.auto.h='See the gear with <span class="gold">your logo.</span>';X.auto.p='Your work email puts your logo on the whole catalog. Free.';X.auto.btn='Show my logo';
    X.program.h=function(l){return 'See the '+h(String(l).replace(/\s*\u00b7.*$/,''))+' <span class="gold">with your logo.</span>';};X.program.p='Just your work email. It opens right away.';X.program.btn='Show my logo';
    X.gifts.p='Just your work email. It opens right away.';X.gifts.btn='Show my logo';}
  window.submitExit=async function(e){e.preventDefault();var i=$('xiEmail'),em=i.value.trim(),need=(($('xiNeed')||{}).value||'').trim();
    if(document.querySelector('#xiForm [name=_honey]').value||!okEmail(em))return false;
    var mode=XIMODE,pr=XIPRODUCT,o={need:need,item:mode==='item'?N.key:''};if(mode==='program')o.view='programs';if(mode==='gifts')o.view='gifts';
    window.xiClose();
    if(mode==='need'||mode==='samples'){await window.captureEmail(em,XIVIA[mode],pr,need);bar();showThankYou();return false;}
    if(give(em,XIVIA[mode]||'Popup',pr,o)==='freemail'&&!(window.CX&&CX.open))showThankYou();return false;};
  /* the homepage form says "See your logo on it, free": now it does */
  window.submitQuote=async function(e){e.preventDefault();var i=$('qEmail'),em=i.value.trim(),need=(($('qNeed')||{}).value||'').trim();
    if(document.querySelector('#quoteForm [name=_honey]').value||!okEmail(em))return false;
    $('quoteForm').reset();if(give(em,XIVIA.form,'',{need:need})==='freemail')showThankYou();return false;};
  [].forEach.call(document.querySelectorAll('#qEmail,#xiEmail'),function(i){i.addEventListener('input',function(){warm(i.value);});});
  var qb=$('quoteBtn');if(qb)qb.textContent='Show me my logo';
  var cap=window.captureEmail;window.captureEmail=function(){var r=cap.apply(this,arguments);B.classList.remove('done');return Promise.resolve(r).then(function(v){if(!N.on)bar();B.classList.remove('done');return v;});};
  bar();
  var st=document.createElement('style');st.textContent=
    '.cxb{background:#111418;padding:11px 18px;gap:12px 22px;min-height:46px;box-sizing:border-box}.cxb.cxb-hide{display:none}.cxb-t{font:400 15px/1.35 Inter,sans-serif;color:#c9ced6}.cxb-t b{color:#fff;font-weight:700}'+
    '.cxb-f{display:flex;gap:8px}.cxb-f input{width:250px;height:46px;box-sizing:border-box;border:1.5px solid transparent;border-radius:8px;padding:0 14px;font:500 16px Inter,sans-serif;background:#fff;color:#0d1117}.cxb-f input.bad{border-color:#e5533d}.cxb-f input:focus{outline:0;border-color:#cf8720}'+
    '.cxb-f .btn{height:46px!important;min-height:0!important;box-sizing:border-box;white-space:nowrap;padding:0 20px;display:inline-flex;align-items:center}.cxb-w{background:none;border:0;padding:4px;margin-left:4px;color:#c9ced6;font:500 13px Inter,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}'+
    '.cx-wait{position:absolute;inset:0;z-index:5;background:#fff;display:flex;align-items:center;justify-content:center;text-align:center;opacity:0;pointer-events:none;transition:opacity .3s}.cx-wait.on{opacity:1;pointer-events:auto}'+
    '.cx-wait b{display:block;font:700 20px Inter,sans-serif;letter-spacing:-.02em;color:#0d1117}.cx-wait i{display:block;width:180px;height:3px;border-radius:3px;margin:18px auto 0;background:linear-gradient(90deg,#e6e8ec 0 35%,#cf8720 50%,#e6e8ec 65%) 0 0/300% 100%;animation:cxw 1.2s linear infinite}@keyframes cxw{from{background-position:100% 0}to{background-position:0 0}}'+
    '.cx-wl{height:110px;display:flex;align-items:center;justify-content:center;margin-bottom:22px}.cx-wl img{max-width:240px;max-height:100px;animation:cxl .4s ease-out;background:#fff}@keyframes cxl{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}'+
    '@media(max-width:760px){.cxb{padding:9px 12px;gap:7px;display:block}.cxb-t{font-size:13px;margin-bottom:7px}.cxb:not(.cxb-m) .cxb-t:has(+#cxbAsk){display:none}.cxb-f input{flex:1 1 auto;width:auto;min-width:0;height:44px}.cxb-f .btn{height:44px!important;padding:0 14px}.cxb-t.ok{margin:0}#cxModal .cx-top{padding:5px 8px 5px 14px}}'+
    '.cx-door,.cx-pick{position:absolute;inset:0;z-index:4;background:#fff;display:none;font-family:Inter,sans-serif;color:#0d1117}.cx-door.on{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cxd-on #cxBar{display:none}'+
    '.cxd-t{display:flex;align-items:center;padding:32px clamp(28px,5vw,76px);overflow:auto}.cxd-t>div{width:100%;max-width:500px}.cx-door h2,.cx-pick h2{font:700 clamp(32px,3.7vw,52px)/1.05 "Archivo Expanded",Archivo,Inter,sans-serif;letter-spacing:-.025em;margin:0;color:#0d1117;text-wrap:balance}.cx-door p,.cx-pick p{font-size:18px;line-height:1.45;color:#565e6b;margin:16px 0 26px}'+
    '.cx-door form{display:flex;gap:10px}.cx-door input{flex:1 1 auto;min-width:0;height:56px;box-sizing:border-box;border:1.5px solid #b9bfc9;border-radius:10px;padding:0 16px;font:500 17px Inter,sans-serif;color:#0d1117;background:#fff}.cx-door input:focus{outline:0;border-color:#0d1117;box-shadow:0 0 0 3px rgba(207,135,32,.28)}.cx-door input.bad{border-color:#c8321f}.cx-door .btn{height:56px!important;min-height:0!important;box-sizing:border-box;white-space:nowrap;padding:0 24px;border-radius:10px;display:inline-flex;align-items:center;font-size:16.5px}.cx-door .btn:disabled{opacity:.75}'+
    '.cx-door small{display:block;font-size:14px;color:#6b7280;margin-top:12px}.cxd-s{display:inline-flex;align-items:center;min-height:44px;margin-top:20px;background:none;border:0;padding:0;font:600 16px Inter,sans-serif;color:#0d1117;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;cursor:pointer}.cx-door.busy .cxd-s,.cx-door.busy small{visibility:hidden}'+
    '.cxd-p{position:relative;overflow:hidden;background:#cfd4da;container-type:size}.cxd-i{position:absolute;left:50%;top:50%;width:max(142cqw,118cqh);aspect-ratio:900/1069;transform:translate(-56%,-52%)}.cxd-i>img{width:100%;height:100%;object-fit:cover;display:block}'+
    '.cxd-l{position:absolute;left:60%;top:56%;width:17%;transform:translate(-50%,-50%) rotate(1.5deg);display:flex;justify-content:center}.cxd-l span{border:1.5px dashed rgba(13,17,23,.55);border-radius:6px;padding:.5em .7em;font:600 clamp(11px,1.7cqw,15px)/1 Inter,sans-serif;color:rgba(13,17,23,.75);white-space:nowrap}.cxd-l img{width:100%;height:auto;display:block;mix-blend-mode:multiply;opacity:.94}.cxd-l.in img{animation:cxl .45s cubic-bezier(.2,.8,.2,1)}'+
    '.cx-pick{z-index:6;overflow:auto;padding:32px 20px}.cx-pick.on{display:grid;place-items:center}.cx-pick>div{width:100%;max-width:640px;text-align:center}.cx-pick h2{font-size:clamp(28px,3.2vw,42px)}.cx-pick p{margin:12px 0 26px}.cxp-g{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-bottom:26px}.cxp-g button{flex:0 1 200px;height:128px;border:1.5px solid #d5d9df;border-radius:12px;background:#fff;padding:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}.cxp-g button.dk{background:#2a3038;border-color:#2a3038}.cxp-g button:hover,.cxp-g button:focus-visible{border-color:#cf8720;box-shadow:0 0 0 3px rgba(207,135,32,.28);outline:0}.cxp-g img{max-width:100%;max-height:100%;display:block}'+
    '.cxp-a{display:flex;flex-direction:column;align-items:center;gap:10px}.cxp-a label{position:relative;overflow:hidden;cursor:pointer;height:50px;box-sizing:border-box;display:inline-flex;align-items:center;padding:0 24px;border-radius:10px}.cxp-a label:focus-visible{outline:3px solid rgba(207,135,32,.5)}.cxp-a input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.cxp-o{background:#fff;color:#0d1117;border:1.5px solid #0d1117;font-weight:700}.cxp-s{background:none;border:0;min-height:44px;font:600 15.5px Inter,sans-serif;color:#0d1117;text-decoration:underline;text-underline-offset:4px;cursor:pointer}.cx-pick .cxp-e{color:#b42318;font-size:15px;margin:10px 0 0;min-height:1.4em}'+
    '@media(max-width:760px){.cx-door.on{grid-template-columns:1fr;grid-template-rows:minmax(150px,1fr) auto}.cxd-p{order:-1}.cxd-i{width:124cqw;top:0;transform:translate(-55%,-34%)}.cxd-t{padding:22px 20px max(18px,env(safe-area-inset-bottom));align-items:flex-start}.cx-door h2{font-size:31px}.cx-door p{font-size:16.5px;margin:10px 0 18px}.cx-door form{flex-direction:column}.cx-door input,.cx-door .btn{flex:none;width:100%;height:54px;justify-content:center}.cxd-l span{font-size:12px}.cx-door small{margin-top:10px;text-align:center}.cxd-s{margin:6px auto 0;display:flex}.cxp-g button{flex:0 1 calc(50% - 6px);height:104px;padding:14px}.cxp-a label{width:100%;justify-content:center}}'+
    '@media(prefers-reduced-motion:reduce){.cx-wait i,.cx-wl img,.cxd-l.in img{animation:none}}';
  document.head.appendChild(st);
}catch(e){try{console.error('v22',e);}catch(_){}}})();
