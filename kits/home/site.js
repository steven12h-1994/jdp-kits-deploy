/* TEST MODE on the homepage (?dry=1), Dec 29 2026. Same switch, storage and badge as kits/_app/store.js: it carries into the store when the
   email step moves the visitor there, until ?dry=0 or the tab closes. Leads, visit records and new /kits/ pages are answered here and
   listed in window.__dry. The page view recorded before this file loads still counts: add &jdpstaff=1 to keep that out too. */
(function(){
var DRY=false;try{var _dm=/[?&]dry=([01])(?=&|#|$)/.exec(location.search);if(_dm){if(_dm[1]==='1')sessionStorage.setItem('jdp_dry','1');else{Object.keys(sessionStorage).forEach(function(k){if(/^jdp_dry|^dry:/.test(k))sessionStorage.removeItem(k);});}}
  DRY=sessionStorage.getItem('jdp_dry')==='1';}catch(e){DRY=/[?&]dry=1/.test(location.search);}
if(DRY)(function(){
  var SS=window.sessionStorage,P=Storage.prototype,g=P.getItem,s=P.setItem,r=P.removeItem,GONE='\u0000gone',log=window.__dry=[];
  try{(JSON.parse(g.call(SS,'jdp_dry_log')||'[]')||[]).forEach(function(x){log.push(x);});}catch(e){}
  function note(kind,u,b){log.push({t:Date.now(),kind:kind,url:String(u).replace(/^https?:\/\//,'').slice(0,160),body:typeof b==='string'?b.slice(0,20000):(b?'[file]':'')});try{s.call(SS,'jdp_dry_log',JSON.stringify(log.slice(-40)));}catch(e){}}
  /* what the store remembers on this device goes to the tab only, on top of what is already there */
  P.getItem=function(k){if(this!==window.localStorage)return g.call(this,k);var v=g.call(SS,'dry:'+k);return v===GONE?null:(v!==null?v:g.call(this,k));};
  P.setItem=function(k,v){if(this!==window.localStorage)return s.call(this,k,v);s.call(SS,'dry:'+k,String(v));};
  P.removeItem=function(k){if(this!==window.localStorage)return r.call(this,k);s.call(SS,'dry:'+k,GONE);};
  function js(o,c){return Promise.resolve(new Response(JSON.stringify(o),{status:c||200,headers:{'Content-Type':'application/json'}}));}
  function mem(k,v){k='dry:srv:'+k;try{if(v===undefined)return JSON.parse(g.call(SS,k)||'null');s.call(SS,k,JSON.stringify(v));}catch(e){}return null;}
  var F=window.fetch;
  window.fetch=function(u,o){var url=String((u&&u.url)||u),m=String((o&&o.method)||(u&&u.method)||'GET').toUpperCase(),q=function(k){var x=new RegExp('[?&]'+k+'=([^&#]*)').exec(url);return x?decodeURIComponent(x[1]):'';};
    if(m==='GET'||m==='HEAD'){var h=null;   /* read back what this practice run "saved" */
      if(/\/boards\.php/.test(url)&&q('b')){h=mem('b:'+q('kit')+':'+q('b'));if(h)return h.gone?js({ok:false},404):js({ok:true,board:h});}
      if(/\/requests\.php/.test(url)&&q('last')){h=mem('last:'+q('kit')+(q('us')?':us':''));if(h)return js({ok:true,last:h});}
      if(/\/logo\.php/.test(url)){if(/[?&]mk=1/.test(url)){note('blocked page creation',url,'');url=url.replace(/([?&])mk=1&?/,'$1').replace(/[?&]$/,'');return F.call(window,url,o);}return F.apply(window,arguments);}
      if(/[?&](mk|tick|send|d)=/.test(url)&&/\/_api\//.test(url)){note('blocked',url,'');return js({ok:true,dry:true});}
      return F.apply(window,arguments);}
    var b=o&&o.body,B={};note('request',url,b);try{if(typeof b==='string')B=JSON.parse(b)||{};}catch(e){}
    if(/\/boards\.php/.test(url)){if(/delete=1/.test(url)){mem('b:'+q('kit')+':'+q('b'),{gone:1});return js({ok:true,deleted:true});}
      var rev=(B.rev|0)+1;mem('b:'+B.kit+':'+B.b,{name:B.name,items:B.items||{},by:B.by||'',hc:B.hc||0,rev:rev,updated:Math.floor(Date.now()/1000)});return js({ok:true,b:B.b,rev:rev,updated:Math.floor(Date.now()/1000)});}
    if(/\/requests\.php/.test(url)){if(B.q&&B.q.items)mem('last:'+B.kit+(B.q.us?':us':''),Object.assign({t:Math.floor(Date.now()/1000)},B.q));return js({ok:true,id:B.id,mailed:!!B.st});}
    return new Promise(function(z){setTimeout(function(){js({ok:true,success:'true',dry:true}).then(z);},250);});};
  try{window.fbq=function(){};navigator.sendBeacon=function(u,b){note('visit',u,'');try{if(b&&b.text)b.text().then(function(t){log.push({t:Date.now(),kind:'visit',url:'events.php',body:t});});}catch(e){}return true;};}catch(e){}
  var badge=function(){if(document.getElementById('dryb')||!document.body)return;var d=document.createElement('div');d.id='dryb';d.setAttribute('style','position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:2147483000;background:#ffd43b;color:#111;font:700 13px/1.2 Inter,system-ui,sans-serif;padding:6px 12px;border-radius:999px;box-shadow:0 1px 6px rgba(0,0,0,.3);white-space:nowrap;pointer-events:none');d.textContent='Test mode: nothing is saved or sent';document.body.appendChild(d);};
  if(window.self===window.top){if(document.body)badge();else document.addEventListener('DOMContentLoaded',badge);}
})();
})();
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
  function ialt(x){return esc((x.c||x.w)?x.n:'Branded gear made for '+x.n);}
  /* every card is a link: a vendor photo opens that exact product, one of our own orders opens its aisle */
  /* Dec 31 2026, evening (Steven: "too much optionality ... takes them off course"): a product on the homepage starts the four questions with that product already picked,
     instead of dropping the visitor on a catalogue page */
  function gear(u){u=u||'';return u.replace(/^\?item=/,'?route=1&find=');}
  function icards(g){
    var h=g.items.map(function(x){return '<a class="mq mq-co'+(x.o?' mq-ow':'')+'" href="/kits/demo/'+esc(gear(x.u))+'"><span class="mq-media" style="display:block"><img src="'+isrc(x)+'" alt="'+(x.o?esc('Gear we made for '+x.n):esc(x.n))+'" loading="lazy" decoding="async">'+
      (x.o?'<i class="mq-tag" style="font-style:normal">Our work</i>':'')+'</span><span class="mq-c"><b>'+esc(x.n)+'</b><span>'+esc(x.k||'')+'</span></span></a>';}).join('');
    return h+'<a class="mq mq-you" href="/kits/demo/"><span class="mq-media"><span class="mq-plus">+</span><span class="mq-yl">See everything</span></span><span class="mq-c"><b>Browse the Catalog</b><span>Every style with your logo</span></span></a>';
  }
  function itrack(g){return '<div class="mq-set">'+icards(g)+'</div>';}
  function icpGet(){return ICPS?Promise.resolve(ICPS):fetch(BASE+'icps.json?h='+Math.floor(Date.now()/600000),{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){ICPS=d;return d;}).catch(function(){return null;});}
  var psBtn=$('psBtn'),psList=$('psList'),mq=$('mqTrack');
  function psToggle(open){if(!psBtn)return;var o=open==null?!psList.classList.contains('open'):open;psList.classList.toggle('open',o);psBtn.setAttribute('aria-expanded',o?'true':'false');if(o)icpGet();}
  function showIcp(n,how){
    icpGet().then(function(d){
      if(!d||!d[n]||!mq)return;
      [].forEach.call(psList.querySelectorAll('button'),function(x){x.toggleAttribute('aria-selected',x.getAttribute('data-p')===String(n));});
      $('psTxt').textContent=d[n].p;var pre=$('psPre');if(pre)pre.textContent=d[n].cat?'Gear for':'Recent orders for';
      if(mq.getAttribute('data-p')===String(n))return;
      mq.classList.add('swap');
      setTimeout(function(){mq.innerHTML=itrack(d[n]);mq.setAttribute('data-p',String(n));mq.parentNode.scrollLeft=0;mq.classList.remove('swap');poAr();},230);
      try{sessionStorage.setItem('jdp_icp2',String(n));}catch(e){}
      track('industry',{p:d[n].ind,how:how||'pick'});
    });
  }
  var poP=$('poPrev'),poN=$('poNext');
  function poAr(){if(!poP||!mq)return;var w=mq.parentNode;poP.disabled=w.scrollLeft<8;poN.disabled=w.scrollLeft+w.clientWidth>w.scrollWidth-8;}
  function poGo(d){var w=mq.parentNode,c=mq.querySelector('.mq'),s=c?c.getBoundingClientRect().width+20:300;w.scrollBy({left:d*s*Math.max(1,Math.floor(w.clientWidth/s)-1),behavior:'smooth'});track('gear_arrow',{d:d});}
  if(poP&&mq){poP.addEventListener('click',function(){poGo(-1);});poN.addEventListener('click',function(){poGo(1);});mq.parentNode.addEventListener('scroll',poAr,{passive:true});window.addEventListener('resize',poAr);poAr();}
  if(mq)mq.addEventListener('click',function(e){var a=e.target.closest('a.mq');if(!a)return;var hf=a.getAttribute('href');track('gear_card',{u:hf.replace('/kits/demo/',''),p:mq.getAttribute('data-p')});
    if(/[?&]find=/.test(hf)&&window.jdpGear&&!(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)){e.preventDefault();e.stopPropagation();window.jdpGear(hf.replace('/kits/demo/',''));}});
  if(psBtn&&psList&&mq){
    psBtn.addEventListener('click',function(e){e.stopPropagation();psToggle();});
    psList.addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;psToggle(false);showIcp(+b.getAttribute('data-p'));});
    document.addEventListener('click',function(e){if(!e.target.closest('.ps'))psToggle(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')psToggle(false);});
    var saved=null;try{saved=sessionStorage.getItem('jdp_icp2');}catch(e){}
    var q=(location.search.match(/[?&]ind=(\d+)/)||[])[1];
    if(q!=null)showIcp(+q,'url');else if(saved&&saved!=='0')showIcp(+saved,'return');
    else icpGet().then(function(d){if(d&&d[0]&&mq.getAttribute('data-p')==='0'){/* refresh if the data changed since the page was built */var c=mq.querySelectorAll('.mq-set:first-child .mq').length;if(c!==d[0].items.length+1)mq.innerHTML=itrack(d[0]);}});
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
    return origOpen(href);   /* the old pre-catalog pop-up is gone for good */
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
      if(mode==='browse')return false; /* nudge after 4 products, not 2 */
      return orig.apply(this,arguments);};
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
/* v25 (Steven, Dec 24 2026: "cut the fluff further for converting leads! keep it simple and highly valuable for our ICP!"): one main button on
   the page, one screen behind every button, one field on it. Gone from the homepage: "Get a quote" (a second form with no store behind it),
   the team-store section, the "what do you need" box, "Ask AI about us". The four need tiles open the visitor's store on that aisle. */
/* v24 (Steven, Dec 24 2026: "you should be using justdealspromotions.com/kits/ to share not justdealspromotions.com/?store="): every company
   gets /kits/<company>/ the moment it asks (kits/_api/logo.php?mk=1) and the visitor lands there, so the address bar is the link. Old
   /?store= links forward to it. Browse the Catalog takes a returning visitor back to their own store. */
/* v23 (Steven, Dec 24 2026: "you have overcomplicated the funnel with gimmicky things. The leads we get are serious decision makers with no
   time for fluff"): email in, store open, link to share. Gone: the logo appearing while they type, "Which logo is yours?", upload/change logo,
   "what do you need first?", staged waits, every automatic pop-up. A logo we are not sure of is never shown: the store opens without one and
   the Studio's checked store follows by email. /?store=<company domain> opens that company's store for anyone they send it to. */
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
  /* {store,client} | {c:canvas} (only a logo we are sure of) | {none:1} */
  function look(d){if(P[d])return P[d];
    return P[d]=info(d).then(function(j){if(j.store)return j;
      if(j.ok&&j.conf==='high')return pic(d,0).then(function(c){return c.odd?{none:1}:{c:c};});
      return {none:1};}).catch(function(){return {none:1};});}
  /* their store's address: the real store, or one opened for them on the spot when we are sure of the logo. {store,client} | {c} | {none} */
  var CL={};function claim(d){if(CL[d])return CL[d];
    return CL[d]=look(d).then(function(R){if(R.store||!R.c)return R;
      return fetch('/kits/_api/logo.php?mk=1&d='+encodeURIComponent(d),{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(j){
        if(!j.ok||!j.store)return R;if(I[d]){if(j.instant)I[d].inst=j.store;else I[d].store=j.store;}return {store:j.store,client:j.client?ent(j.client):'',inst:j.instant?1:0};}).catch(function(){return R;});});}
  var SK='jdp_store';function myStore(){try{var m=JSON.parse(localStorage.getItem(SK)||'null');return m&&/^\/kits\/[a-z0-9-]+\/$/.test(m.u)?m:null;}catch(e){return null;}}
  function sn(o,d){o=o||{};o.s=sureName(d)?1:0;return o;}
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
  function wait(on,msg){if(on&&doorOn()){doorBusy(msg);return;}if(!on)doorHide();
    var w=$('cxWait');if(!w){w=document.createElement('div');w.id='cxWait';w.className='cx-wait';w.innerHTML='<b id="cxWm" role="status"></b>';var p=document.querySelector('#cxModal .cx-frame');if(!p)return;p.appendChild(w);}
    if(on)$('cxWm').textContent=msg||'Opening your store\u2026';w.classList.toggle('on',!!on);}
  function open(){if(!(window.CX&&CX.open)){N.pass=1;try{sessionStorage.setItem('jdp_cat_step','skipped');}catch(e){}window.cxOpen('/kits/demo/');N.pass=0;}}
  /* email in, store out */
  function wear(domain,name,o){o=o||{};N.d=domain;var t0=Date.now(),m=mine();open();
    if(m&&m.d===domain&&o.shared&&I[domain]&&!I[domain].store){N.st='mine';bar();return;}
    wait(true);
    return Promise.race([claim(domain),new Promise(function(r){setTimeout(function(){r({none:1,late:1});},7000);})]).then(function(R){
      if(R.store){tr('store_open',{kit:R.store.split('/')[2],inst:R.inst?1:0,ms:Date.now()-t0,shared:o.shared?1:0});wait(true,'Opening the '+(R.client||name)+' store\u2026');
        var u=R.store+qs(o);
        if(o.shared){location.replace(u);return;}
        try{localStorage.setItem(SK,JSON.stringify({u:R.store,co:R.client||name,d:domain}));localStorage.removeItem(KEY);sessionStorage.setItem('jdp_new',R.store);
          /* they asked for the quote here, so their store opens on the finished quote instead of asking them to tap again */
          if(o.prog&&o.need&&/[?&]people=\d/.test(o.x||''))sessionStorage.setItem('jdp_ask',JSON.stringify({p:R.store,t:Date.now()}));}catch(e){}
        /* the buyer already told us who they are: don't ask again inside their store */
        try{var K='jdpkit_contact',old=JSON.parse(localStorage.getItem(K)||'null')||{};if(!old.email||o.need)localStorage.setItem(K,JSON.stringify({name:old.name||'',email:known(),company:old.company||R.client||''}));}catch(e){}
        return Promise.race([Promise.resolve(N.cap),new Promise(function(r){setTimeout(r,1500);})]).then(function(){location.href=u;});}
      if(R.c)return dressAll(R.c,sureName(domain)||name,sn(o,domain),t0);
      plain(o,R.late);});}
  function dressAll(c,name,o,t0){var K=inks(c),x={d:N.d,co:name,s:o&&o.s?1:0,ar:+(c.width/c.height).toFixed(4),w:0,t:Date.now(),inks:K};
      try{localStorage.setItem(KEY,JSON.stringify(x));}catch(e){try{x.inks={brand:K.brand,white:K.white,dark:K.brand,ondark:K.ondark,onlight:K.brand};localStorage.setItem(KEY,JSON.stringify(x));}catch(_){}}
      tr('logo_shown',{found:1,ms:Date.now()-t0});N.st='mine';N.on=1;bar();reload(o||{});}
  /* no logo we can vouch for: the store opens straight away without one, and the bar says what happens next */
  function plain(o,late){try{localStorage.removeItem(KEY);}catch(e){}tr('logo_none',{late:late?1:0});N.st='plain';bar();wait(true);reload(o||{});}

  /* ---- the door: Browse the Catalog opens on one question ---- */
  function doorOn(){var d=$('cxDoor');return !!(d&&d.classList.contains('on'));}
  function doorHide(){var d=$('cxDoor');if(d)d.classList.remove('on');document.documentElement.classList.remove('cxd-on');}
  function doorBusy(msg){var b=$('cxdB');if(b){b.disabled=true;b.textContent='Opening\u2026';}var m=$('cxdM');if(m)m.textContent=msg||'Opening your store\u2026';$('cxDoor').classList.add('busy');}
  var FACT='From 12 pieces per style. Written quote and free logo proof before anything is made.';
  function door(go){N.go=go||{};var d=$('cxDoor');if(!d){d=document.createElement('div');d.id='cxDoor';d.className='cx-door';document.querySelector('#cxModal .cx-frame').appendChild(d);
      d.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var i=$('cxdI'),v=i.value.trim();
        if(N.dm==='site'){if(!siteStep(v,N.go))bad(i,'Your company name');return;}
        var r=give(v,'Catalog \u2014 opening step',N.go.p||'',N.go);if(!r)return bad(i,'Enter your work email');i.blur();
        if(r==='freemail'){N.dm='site';paint();try{$('cxdI').focus();}catch(e){}}});
      d.addEventListener('input',function(e){e.target.classList.remove('bad');N.typed=N.dm==='site'?'':e.target.value;warm(e.target.value);});
      d.addEventListener('click',function(e){if(e.target.id==='cxdS'){tr('door_skip',{step:N.dm||'email'});try{sessionStorage.setItem('jdp_door','skip');}catch(_){}doorHide();if(N.hold)N.hold();if(N.dm==='site'){N.st='';}bar();if(N.go.cat||N.go.view){wait(true,'Opening the catalog\u2026');reload(N.go);}}});}
    N.dm='';d.classList.remove('busy');paint();d.classList.add('on');document.documentElement.classList.add('cxd-on');tr('door_view',{w:innerWidth});
    if(matchMedia('(min-width:761px)').matches)setTimeout(function(){try{$('cxdI').focus({preventScroll:true});}catch(e){}},80);}
  function paint(){var s2=N.dm==='site';$('cxDoor').innerHTML='<div class="cxd-t"><h2>'+(s2?'Which company is it for?':'Open your company store.')+'</h2><p id="cxdM">'+(s2?'Your company name or website.':'Your logo and prices on every style. We\u2019ll email you the link too.')+'</p>'+
      '<form novalidate><input id="cxdI" type="'+(s2?'text':'email')+'" placeholder="'+(s2?'Company name or website':'Work email')+'" aria-label="'+(s2?'Company name or website':'Work email')+'" '+(s2?'autocomplete="organization"':'inputmode="email" autocomplete="email"')+' autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="submit" class="btn btn-gold" id="cxdB">Open my store</button></form>'+
      '<small>'+(s2?'':FACT)+'</small><button type="button" class="cxd-s" id="cxdS">Just browse the catalog</button></div>';}
  var was=window.cxOpen;window.cxOpen=function(h){
    if(!N.pass&&known()&&myStore()&&(!h||h==='/kits/demo/')&&!/[?&](go=catalog|store=)/.test(location.search)){location.href=myStore().u;return false;}
    /* a product, program or aisle picked on the homepage: people who have a store see it there, with their logo */
    if(!N.pass&&known()&&myStore()&&/^\/kits\/demo\/\?/.test(h||'')){location.href=myStore().u+String(h).slice(11);return false;}
    var r=was.apply(this,arguments),sk='';try{sk=sessionStorage.getItem('jdp_door');}catch(e){}
    if(!N.pass&&!known()&&!mine()&&!sk&&(!h||h==='/kits/demo/')&&!/[?&]go=catalog/.test(location.search))door();else if(!N.pass)doorHide();return r;};
  window.addEventListener('popstate',function(){doorHide();});
  /* website or company name, from anyone on a personal email */
  function siteStep(v,o){v=String(v||'').trim();if(v.length<2)return false;var d=site(v),H=N.hold;
    if(/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)&&!/\s/.test(v)){if(FM[d])return false;N.st='';
      if(H){var g=function(){H({d:d,name:''});};claim(d).then(g);setTimeout(g,6500);}else claim(d).then(function(){note('Their company website: '+d,'\u21AA '+known()+' added their website');});
      wear(d,co(d),o);return true;}
    if(H)H({d:'',name:v.slice(0,60)});else note('Their company: '+v,'\u21AA '+known()+' told us their company');N.st='';N.d='';open();plain(o);return true;}
  /* a personal email says nothing about the company, and without it nobody can build a store: the lead waits for that answer,
     but goes out regardless if they leave, skip it or take more than a minute */
  function holdLead(email,via,product,need){var done=0;N.hold=function(c){if(done)return;done=1;N.hold=null;if(c)N.co={em:email,d:c.d,name:c.name};N.cap=window.captureEmail(email,via,product,need);};
    var H=N.hold;setTimeout(function(){H();},60000);window.addEventListener('pagehide',function(){H();});}
  var sfe=window.siteFromEmail;window.siteFromEmail=function(e){var d=sfe(e);return d||(N.co&&N.co.em===String(e||'').trim().toLowerCase()?N.co.d:'');};
  function reload(o){var f=frame(),u='/kits/demo/',q=new URLSearchParams();try{q=new URLSearchParams(f.contentWindow.location.search);}catch(e){}
    if(o.prog){q=new URLSearchParams(qs(o));}else if(o.view||o.cat){q=new URLSearchParams();q.set(o.view?'view':'cat',o.view||o.cat);}q.delete('item');q.delete('c');if(o.item)q.set('item',o.item);q.set('mine',Date.now().toString(36));
    N.wait=1;if(o.prog&&o.need&&/[?&]people=\d/.test(o.x||''))try{var ms=mine();sessionStorage.setItem('jdp_ask',JSON.stringify({p:u,t:Date.now(),sent:1,em:known(),co:(ms&&ms.co)||(N.d?sureName(N.d):'')||(N.co&&N.co.name)||''}));}catch(e){}
    var s=u+'?'+q.toString();if(window.CX)CX.src='/kits/demo/';
    try{f.contentWindow.location.replace(s);}catch(e){f.src=s;}
    setTimeout(function(){wait(false);},8000);}
  /* the lead carries the company's real name, and says when a store already exists so nobody builds a second one */
  var cfs=window.companyFromSite;window.companyFromSite=function(x){var d=site(x),j=I[d];return (j&&(j.client||j.name))||(!d&&N.co&&N.co.name)||cfs(x);};
  /* v23: leads go to the Make hook that starts the store email. The old root address (hyperagent cms69...) stopped creating records, so from
     Dec 11 to Dec 24 2026 only the FormSubmit copy arrived. One post per lead; anything they add later repeats the event_id with step 2. */
  var HOOK='https://hook.us2.make.com/bl9aboo8dvddndyckerm51y1rbe63a0o',HS='https://justdealspromotions.com';
  function isTest(){return /[?&](jdpstaff|test)=1\b/.test(location.search);}
  function post(b){b.test=isTest();b.submittedAt=new Date().toISOString();try{fetch(HOOK,{method:'POST',body:JSON.stringify(b),keepalive:true}).catch(function(){});}catch(e){}}
  function base(email,company,d,id,step){var j=I[d]||{},U=typeof window.JDP_UTM==='function'?window.JDP_UTM():{},b={source:'website_catalog',form:'homepage-catalog',step:step,event_id:id,work_email:email,email:email,company_name:company||'',companyName:company||'',
      website:d||'',companyWebsite:d||'',full_name:'',name:'',country:'CA',scope:'all',status:'pending',page:location.origin+location.pathname};
    ['utm_source','utm_medium','utm_campaign','utm_content','fbclid','referrer'].forEach(function(k){b[k]=U[k]||'';});
    if(d){var su=j.store||j.inst||'';b.store_link=su?HS+su:'';b.store_link_has_logo=!!su;b.store_slug=su?su.split('/')[2]:'';}
    if(j.store)b.existing_store=HS+j.store;return b;}
  if(typeof window.sendLead==='function')window.sendLead=function(name,company,st,email,products,notes){
    var d=site(st||''),id='hplead_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8),b=base(email||'',company,d,id,1);
    b.full_name=b.name=name||'';b.products=products||'';b.wants_product=products||'';b.whats_coming_up=notes||'';b.notes=(notes?'What they need: '+notes:'')+(b.existing_store?(notes?'. ':'')+'Already has a store, do not build another: '+b.existing_store:'');
    N.more=notes?[notes]:[];try{localStorage.setItem('jdp_lead_id',JSON.stringify({id:id,co:company||'',d:d}));}catch(e){}
    post(b);};
  function step2(txt){var L0=null;try{L0=JSON.parse(localStorage.getItem('jdp_lead_id')||'null');}catch(e){}if(!L0||!L0.id||!txt)return;
    N.more=(N.more||[]).concat(txt);var b=base(known(),L0.co,L0.d,L0.id,2);b.whats_coming_up=N.more.join('; ');post(b);}
  var tyF=$('tyNeed');if(tyF)tyF.addEventListener('submit',function(){step2((($('tyNeedTx')||{}).value||'').trim());},true);
  /* one door for every ask in the catalog */
  function give(email,via,product,o){o=o||{};email=String(email||'').trim().toLowerCase();if(!okEmail(email))return false;
    var d=siteFromEmail(email),name=co(d);
    if(known()!==email||o.need||!localStorage.getItem('jdp_exit_v1')){var sent=0,send=function(){if(sent)return;sent=1;N.cap=window.captureEmail(email,via,product||'',o.need||'');};
      /* the store lookup answers in well under a second: let the lead say which store it belongs to, but never wait on it */
      if(!d)holdLead(email,via,product||'',o.need||'');else if(I[d]&&(I[d].store||I[d].inst))send();else{claim(d).then(send);setTimeout(send,6500);window.addEventListener('pagehide',send);}}
    try{localStorage.setItem('jdp_lead_email',email);localStorage.setItem('jdp_exit_v1','converted');}catch(e){}   /* now, not after the network answers */
    if(o.need){N.need=true;N.sent[o.need]=1;}if(product)N.sent[product]=1;
    if(!d){N.st='site';N.o=o;bar();if(!doorOn()){var b=$('cxbIn');if(b&&window.CX&&CX.open)try{b.focus();}catch(e){}}return 'freemail';}
    wear(d,name,o);return true;}
  /* a follow-up from someone we already have goes to the inbox only: the intake makes one record per post */
  function note(txt,subj){var em=known();if(!em)return;var m=mine();tr('follow_up',{});step2(txt);
    try{fetch(FS,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({Email:em,Company:(m&&m.co)||'',Message:txt,Source:'Website catalog, follow-up',_replyto:em,_subject:subj,_template:'table',_captcha:'false'})}).catch(function(){});}catch(e){}}

  /* a quote asked for inside the sample store (a product, or the Advisor's picks): the store emails the quote itself; this makes the lead, so
     they get their own store and their name is on it. Someone we already have gets a second step on the same lead, not a new one. Dec 29 2026 */
  window.jdpStoreQuote=function(email,det){email=String(email||'').trim().toLowerCase();if(!okEmail(email)||N.sent[det])return;N.sent[det]=1;var d=siteFromEmail(email),old=known()===email,sent=0;
    try{localStorage.setItem('jdp_lead_email',email);localStorage.setItem('jdp_exit_v1','converted');}catch(e){}
    if(old){step2(det);return;}
    var send=function(){if(sent)return;sent=1;window.sendLead(nameFromEmail(email),companyFromSite(d),d,email,'',det);tr('capture',{via:'store_quote',need:1,product:0,freemail:d?0:1});};
    if(d){claim(d).then(send,send);setTimeout(send,6500);window.addEventListener('pagehide',send);}else send();
    N.st='plain';bar();};

  /* ---- the bottom bar: one line, one field ---- */
  var B=$('cxBar');
  function form(id,ph,btn,type){return '<form class="cxb-f" id="'+id+'" novalidate><input id="cxbIn" type="'+type+'" placeholder="'+ph+'" aria-label="'+ph+'" autocapitalize="off" autocorrect="off" spellcheck="false" '+(type==='email'?'autocomplete="email" inputmode="email"':(type==='url'?'autocomplete="url" inputmode="url"':'autocomplete="off"'))+'><button type="submit" class="btn btn-gold">'+btn+'</button></form>';}
  function bar(){var m=mine(),H='',go='Open my store';
    if(N.st==='site')H='<div class="cxb-t"><b>Which company is it for?</b></div>'+form('cxbSite','Company name or website',go,'text');
    else if(known()&&m)H='<div class="cxb-t"><b>'+h(m.co)+' store.</b> Your link is coming to '+h(known())+'.</div>';
    else if(known()&&(N.st==='plain'||N.need))H='<div class="cxb-t"><b>We\u2019re adding your logo.</b> We\u2019ll email it to '+h(known())+' when it\u2019s ready.</div>';
    else if(known())H='<div class="cxb-t"><b>See it with your logo.</b></div>'+form('cxbSite','Company name or website',go,'text');
    else if(m)H='<div class="cxb-t"><b>'+h(m.co)+' store</b></div>'+form('cxbAsk','Work email','Get a quote','email');
    else H='<div class="cxb-t"><b>See it with your logo.</b></div>'+form('cxbAsk','Work email',go,'email');
    var tx0=$('cxTx');if(tx0)tx0.innerHTML='<b>'+(m?h(m.co)+' store':'Just Deals catalog')+'</b>';
    B.className='cx-bar cxb'+(m?' cxb-m':'');B.innerHTML=H;try{dress(frame().contentDocument);}catch(e){}}
  function bad(i,msg){i.classList.add('bad');i.value='';i.placeholder=msg;try{i.focus();}catch(e){}}
  function site(v){return String(v||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').split(/[\/?#\s]/)[0];}
  B.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var i=$('cxbIn'),v=i.value.trim(),id=e.target.id;
    if(id==='cxbAsk'){if(!give(v,XIVIA.bar,'',{item:openKey()}))bad(i,'Enter your work email');else i.blur();}
    else if(id==='cxbSite'){if(!siteStep(v,N.o||{item:openKey()}))return bad(i,'Company name or website');i.blur();N.o=null;}
});
  B.addEventListener('input',function(e){e.target.classList.remove('bad');warm(e.target.value);});
  /* look the logo up while they are still typing, so the reveal is instant */
  var wt=null;function warm(v){clearTimeout(wt);wt=setTimeout(function(){v=String(v||'').trim();if(!okEmail(v))return;var d=siteFromEmail(v);if(d)look(d);},500);}

  /* ---- inside the catalog ---- */
  function openKey(){try{var d=frame().contentDocument,s=d.getElementById('sheet');return s&&s.classList.contains('on')?N.key:'';}catch(e){return '';}}
  var IN='#jdpAskF{display:flex;gap:8px;width:100%}#jdpAskF input,.r31ask input{flex:1 1 auto;min-width:0;height:50px;box-sizing:border-box;border:1.5px solid #c9ced6;border-radius:10px;padding:0 14px;font:500 16px Inter,sans-serif;color:#0d1117;background:#fff}'+
    '#jdpAskF input:focus,.r31ask input:focus{outline:0;border-color:#0d1117}#jdpAskF .bad,.r31ask .bad{border-color:#c8321f}'+
    '#jdpAskF button,.r31ask button{flex:none;height:50px;border:0;border-radius:10px;padding:0 20px;background:#0f1214;color:#fff;font:700 15.5px Inter,sans-serif;cursor:pointer;white-space:nowrap}'+
    '@media(max-width:860px){.p43demo .p32s .p32buy{display:block!important}.p43demo .p32bar .pvadd{background:#0f1214;color:#fff}}.jdpAskP{display:flex;flex-direction:column;gap:8px;width:100%}.jdpAskP input{flex:none;width:100%;height:50px;box-sizing:border-box;border:1.5px solid #c9ced6;border-radius:10px;padding:0 14px;font:500 16px Inter,sans-serif;color:#0d1117;background:#fff}.jdpAskP input:focus{outline:0;border-color:#0d1117}.jdpAskP .bad{border-color:#c8321f}.jdpAskP button{flex:none;height:52px;border:0;border-radius:10px;padding:0 18px;background:#0f1214;color:#fff;font:700 15.5px Inter,sans-serif;cursor:pointer;white-space:nowrap}'+
    '.r31ask{margin-top:14px;max-width:520px}.r31ask form{display:flex;gap:8px}.r31ask i{display:block;font:400 13px Inter,sans-serif;color:#6b7280;margin-top:8px}'+
    '@media(max-width:820px){.jdpAskOn .r5ftx{display:none!important}.jdpAskOn #jdpAskF{flex:1 1 100%;grid-column:1/-1}#jdpAskF button,.r31ask button{padding:0 14px;font-size:15px}.r31ask i{display:none}}';
  function wire(form,via,get){var i=form.querySelector('input');
    i.addEventListener('input',function(){i.classList.remove('bad');N.typed=i.value;warm(i.value);});
    form.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var g=get();if(!give(i.value,via,g.p,{item:g.k})){i.classList.add('bad');i.value='';i.placeholder='Enter your work email';i.focus();}else i.blur();});
    if(N.typed)i.value=N.typed;}
  function progOf(d){var p=d.getElementById('progv');return p&&p.classList.contains('on')&&p.dataset.prog?p:null;}
  /* Dec 27 2026: one email field per screen. It lives in the price card; the phone's bottom bar has one full button that takes them to it
     (the field used to share the bar with the total and shrank to a sliver). What was sent is remembered by the order, not the program. */
  function dressProg(d){var p=progOf(d);if(!p)return;var kn=known(),W=d.defaultView,wide='Get my quote';[].forEach.call(p.querySelectorAll('.p32buy'),function(w){
    var b=w.querySelector('.pvadd'),bar=!!w.closest('.p32bar');if(!b)return;
    if(kn||bar){var f0=w.querySelector('form');if(f0)f0.remove();b.style.display='';var t=kn&&N.sent[p.dataset.det]?'\u2713 Sent to Steven':wide;if(b.textContent!==t)b.textContent=t;return;}
    b.style.display='none';if(w.querySelector('form'))return;
    var F=d.createElement('form');F.className='jdpAskP';F.noValidate=true;F.innerHTML='<input type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"><button type="submit">'+(w.closest('.gq')?'Show my program':'Get my quote')+'</button>';
    w.insertBefore(F,b);var i=F.querySelector('input');i.addEventListener('input',function(){i.classList.remove('bad');N.typed=i.value;warm(i.value);});if(N.typed)i.value=N.typed;
    F.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();var q=progOf(d)||p;if(noHead(q))return;
      if(!give(i.value,'Catalog \u2014 program',q.dataset.prog==='team'?'Whole team':q.dataset.nm||'',{prog:q.dataset.prog,x:q.dataset.x||'',need:q.dataset.det||''})){i.classList.add('bad');i.value='';i.placeholder='Enter your work email';i.focus();}else i.blur();});});
    var bb=p.querySelector('.p32bar'),cb=p.querySelector('.p32s .p32buy');
    if(bb&&cb&&!cb.__io&&W.IntersectionObserver){cb.__io=1;new W.IntersectionObserver(function(x){bb.classList.toggle('hid',x[x.length-1].isIntersecting);},{root:p,threshold:.6}).observe(cb);}}
  /* the whole-team page has nothing to quote until someone is entered: point at the headcount first */
  function noHead(p){if(!p||p.dataset.prog!=='team'||/[?&]people=\d/.test(p.dataset.x||''))return false;p.classList.add('p45ask');p.scrollTop=0;var h=p.querySelector('[data-tm]');if(h)try{h.focus({preventScroll:true});}catch(e){}return true;}
  function toEmail(d){var p=progOf(d),i=p&&p.querySelector('.p32s form input');if(!i||noHead(p))return;d.getElementById('p43s').scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){try{i.focus({preventScroll:true});}catch(e){}},420);}
  function dress(d){
    dressProg(d);
    if(known()&&!mine()){var hp=d.querySelector('.r31h p');if(hp&&hp.style.display!=='none')hp.style.display='none';}
    var slot=d.getElementById('r31ask');
    if(slot&&!slot.firstChild&&!known()){slot.innerHTML='<form novalidate><input type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"><button type="submit">Open my store</button></form>';
      wire(slot.querySelector('form'),'Catalog \u2014 first screen',function(){return {p:'',k:''};});}
    var a=d.getElementById('shAdd'),sh=d.getElementById('sheet');if(!a||!sh)return;
    var nm=((sh.querySelector('h2')||{}).textContent||'').trim(),F=d.getElementById('jdpAskF');
    if(!known()){if(!F){F=d.createElement('form');F.id='jdpAskF';F.noValidate=true;
        F.innerHTML='<input type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"><button type="submit">Get a quote</button>';
        a.parentNode.insertBefore(F,a);wire(F,XIVIA.item,function(){var s=d.getElementById('sheet');return {p:((s.querySelector('h2')||{}).textContent||'').trim(),k:N.key};});}
      if(a.style.display!=='none')a.style.display='none';var ft=F||d.getElementById('jdpAskF');if(ft&&!ft.parentNode.classList.contains('jdpAskOn'))ft.parentNode.classList.add('jdpAskOn');}
    else{if(!a.parentNode.classList.contains('jdpAskOn'))a.parentNode.classList.add('jdpAskOn');if(F)F.remove();if(a.style.display==='none')a.style.display='';var t=N.sent[nm]?'\u2713 Sent to Steven':'Quote this for me';if(a.textContent!==t)a.textContent=t;a.disabled=false;}
    var q=d.getElementById('shQuote');if(q&&q.style.display!=='none')q.style.display='none';}
  function enter(){var f=frame(),d;try{d=f.contentDocument;}catch(e){return;}if(!d||d.__v21||!d.body||!/\/kits\/demo\//.test(f.contentWindow.location.pathname))return;d.__v21=1;
    var s=d.createElement('style');s.textContent=IN;(d.head||d.documentElement).appendChild(s);
    d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.pvadd');if(!a)return;var p=progOf(d);if(!p)return;e.preventDefault();e.stopPropagation();if(!known())return toEmail(d);if(noHead(p))return;window.jdpAsk('program',p.dataset.lab,p.dataset.det);dressProg(d);},true);
    d.addEventListener('click',function(e){var k=e.target.closest&&e.target.closest('[data-key]');if(k)N.key=k.getAttribute('data-key');},true);
    var im=/[?&]item=([^&#]+)/.exec(f.contentWindow.location.search);if(im)N.key=decodeURIComponent(im[1]);
    var busy=0;new (f.contentWindow.MutationObserver)(function(){if(busy)return;busy=1;f.contentWindow.requestAnimationFrame(function(){busy=0;dress(d);first(d);});}).observe(d.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    f.contentWindow.addEventListener('scroll',function(){first(d);},{passive:true});
    var n=0,t=setInterval(function(){n++;if(d.querySelector('.r31,.r12hero')||n>60){clearInterval(t);dress(d);first(d);if(N.wait){N.wait=0;setTimeout(function(){wait(false);},150);}}},120);}
  /* while the first screen's own field is in view, the bar would be the same question twice */
  function first(d){var r=d.getElementById('r31ask'),hide=false;if(r&&r.firstChild&&!known()){var b=r.getBoundingClientRect(),sh=d.getElementById('sheet');hide=b.bottom>0&&b.height>0&&!(sh&&sh.classList.contains('on'));}
    var sh2=d.getElementById('sheet');if(!known()&&((sh2&&sh2.classList.contains('on'))||progOf(d)))hide=true;   /* the product carries the field itself */
    B.classList.toggle('cxb-hide',hide);var cm=$('cxModal');if(cm)cm.classList.toggle('cx-in',!!d.querySelector('#r7.on'));}
  frame().addEventListener('load',enter);enter();setInterval(function(){if(window.CX&&CX.open)enter();},700);

  /* ---- the existing asks ---- */
  var ask=window.jdpAsk;
  window.jdpAsk=function(kind,label,det){var em=known();
    if(em&&window.CX&&CX.open&&/^(item|program|gifts|samples)$/.test(kind)){var l=label||(kind==='gifts'?'Employee gifts':'Sample visit');
      var sk=det||l;if(!N.sent[sk]){N.sent[sk]=1;note((kind==='samples'?'Wants to see samples: ':'Wants a quote for: ')+l+(det?'. '+det:''),'\u21AA '+em+' wants a quote \u00b7 '+l);tr('one_tap',{kind:kind});}
      try{dress(frame().contentDocument);}catch(e){}try{toastMsg('Sent to Steven: '+l);}catch(e){}return false;}
    if(!(window.CX&&CX.open)&&!/^(item|samples)$/.test(kind)){enterAt(TILE[label]||{});return false;}
    return ask.apply(this,arguments);};
  /* every button on the homepage: their own store if they have one, the catalog if we know them, otherwise the one screen */
  /* Dec 25 2026 (Steven: "when someone clicks a program they should go to the program page") */
  /* Dec 31 2026 (Steven: "Let's put it live. Be inspired from Ethos UI"): one way in. Every program button opens the four questions, full screen, and the
     email is asked at the end, with the price already on the page. who = the team they tapped, or nothing. */
  var TILE={'Crew Uniform Program':{who:'site',p:'Crew uniforms'},'CSA Hi-Vis Program':{who:'traffic',p:'CSA hi-vis'},'Premium \u00b7 In Front of the Client':{who:'office',p:'Client-facing apparel'},'Employee Gifts':{view:'gifts',p:'Employee gifts'},'Whole Team':{who:'',p:'Whole team'}};
  function r7in(){try{return frame().contentDocument.querySelector('#r7.on');}catch(e){return null;}}
  window.jdpR7X=function(){window.cxClose();};
  /* the phone's Back button goes back one question, not out of the questions */
  (function(){var ch=window.cxHide,cc=window.cxClose,cl=0;if(typeof ch!=='function'||typeof cc!=='function')return;window.cxClose=function(){cl=1;try{return cc.apply(this,arguments);}finally{cl=0;}};
    window.cxHide=function(){var r=!cl&&window.CX&&CX.open&&r7in(),b=r&&r.querySelector('.back');if(b){try{history.pushState({cx:1},'');}catch(x){}b.click();return;}return ch.apply(this,arguments);};})();
  (function(){var o=window.cxOpen;window.cxOpen=function(u){var m=$('cxModal'),q=/[?&]route=1/.test(u||'');if(m)m.classList.toggle('cx-r7',q);if(q){var l=$('cxLoad');if(l)l.textContent='One moment\u2026';try{if(CX.src===u&&!r7in())CX.src='';}catch(e){}}return o.apply(this,arguments);};
    var y=document.createElement('style');y.textContent='.cx-modal.cx-r7{padding:0;background:#fff}.cx-r7 .cx-card{width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;border-radius:0!important;box-shadow:none!important}.cx-r7.cx-in .cx-top{display:none!important}.cx-in #cxBar{display:none!important}.cx-r7 .cx-frame{background:#fff}';document.head.appendChild(y);})();
  function qs(o){return o.who!=null?'?route=1'+(o.who?'&who='+o.who:''):o.item?'?item='+encodeURIComponent(o.item):o.prog?'?program='+o.prog+(o.x||''):o.view?'?view='+o.view:o.cat?'?cat='+o.cat:'';}
  window.jdpGear=function(q){var m=myStore();if(known()&&m){location.href=m.u+q;return;}window.cxOpen('/kits/demo/'+q);};
  function enterAt(go){var m=myStore(),sk='';try{sk=sessionStorage.getItem('jdp_door');}catch(e){}
    if(go.p)tr('tile',{p:go.p});
    if(known()&&m){location.href=m.u+qs(go);return;}
    if(go.prog||go.view||go.who!=null){window.cxOpen('/kits/demo/'+qs(go));return;}
    open();if(known()||mine()||sk){if(go.cat||go.view){wait(true,'Opening the catalog\u2026');reload(go);}}else door(go);}
  (function(){var hide=function(q){[].forEach.call(document.querySelectorAll(q),function(e){e.style.display='none';});},put=function(q,t){var e=document.querySelector(q);if(e)e.textContent=t;};
    hide('.nav-q,.ph-q,a[href="#store"],#store,#qNeedWrap,footer .ai,footer a[onclick*="jdpAsk"]');
    put('#request h2','Open your company store.');put('#request .wf-sub','Free for your company. All we need is your work email.');
    var f=document.querySelector('#request .wf-fine');if(f)f.innerHTML=FACT+' Prefer to talk? <a href="tel:+14166383862">(416)&nbsp;638-3862</a>';})();
  /* Dec 27 2026: each program tile says what is in it, on a phone too (it was hidden there) */
  (function(){var W={crew:'Tees, hoodies, jackets and work pants',hivis:'Tees, vests, hoodies and parkas'};
    for(var k in W){var t=document.querySelector('#programs .pp[href*="program='+k+'"]>span:last-child');if(t)t.textContent=W[k];}
    var y=document.createElement('style');y.textContent='@media(max-width:900px){#programs .pp>span:last-child{display:block;bottom:auto;top:calc(100% - 50px);font-size:14px;line-height:1.3}#programs .pp b{bottom:56px}}@media(min-width:601px) and (max-width:900px){#programs .pp>span:last-child{top:calc(100% - 42px);font-size:16px}#programs .pp b{bottom:50px}}';
    document.head.appendChild(y);})();
  /* Dec 29 2026, evening (Steven: "the main website and the advisor should be centered around the prospect building their Personalized Apparel Program").
     The homepage IS the program builder: the headcounts sit on the first screen, every main button leads to them, and the sections below show what is in
     the program. Tesla's lesson: open on the thing being bought, already set up, and ask only what changes the price. The catalogue stays one link away.
     The lead form lower down is hidden, not deleted: it was a second offer ("Open your company store") for the same email. */
  (function(){var g=document.querySelector('#programs .pp-g'),hero=document.querySelector('.wf-hero .ph-in'),btns=hero&&hero.querySelector('.wf-btns');if(!g||!btns||document.getElementById('wtF'))return;
    var G=[['crew','Job site crew','Jackets, hoodies, work pants and hi-vis'],['shop','Shop or warehouse','Work shirts, pants, hoodies and caps'],['office','Office and sales','Polos, quarter-zips, vests and jackets']],WH={crew:'site',shop:'shop',office:'office'},P={crew:'hivis',shop:'crew',office:'premium'},S={crew:'Field crew',shop:'Shop team',office:'Office staff'},
      AR='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>',F=document.createElement('form'),h1=hero.querySelector('h1'),sub=hero.querySelector('.wf-sub'),ln=h1.textContent.replace(/[.\s]+$/,''),k=document.createElement('p');
    k.className='hb-k';k.innerHTML='<b>4.9</b><span class="hb-s" aria-hidden="true">\u2605\u2605\u2605\u2605\u2605</span><span>on Google</span>';k.setAttribute('aria-label','Rated 4.9 out of 5 on Google');k.setAttribute('role','img');var pf=$('socProof');if(pf)[].forEach.call(pf.children,function(x){if(/on Google/.test(x.textContent))x.textContent=ln;});h1.parentNode.insertBefore(k,h1);h1.textContent='Build your apparel program.';
    /* 16:30 (Steven: "guided series of questions followed by a personalized, fully priced program"): the first screen has one button, and it opens the
       questions. The headcount boxes that sat here asked for numbers before anyone knew what they were for. */
    if(sub)sub.textContent='A few quick questions. Then your gear, your logo and your price.';
    F=document.createElement('div');F.id='wtF';F.className='hb';F.innerHTML='<button type="button" class="hb-b"><span>See my gear and price</span>'+AR+'</button><p class="hb-o"><a href="/kits/demo/" data-o="cat">Browse the Catalog</a></p>';
    btns.style.display='none';btns.parentNode.insertBefore(F,btns);
    function build(e){if(e){e.preventDefault();e.stopPropagation();}var m=$('mnav');if(m)m.classList.remove('open');tr('build_tap',{});enterAt({who:'',p:'Whole team'});}
    F.querySelector('.hb-b').addEventListener('click',build);F.querySelector('[data-o]').addEventListener('click',function(e){e.preventDefault();e.stopPropagation();window.cxOpen('/kits/demo/');});
    [].forEach.call(document.querySelectorAll('.nav .navcta,.mnav .btn,.mbar .btn'),function(a){a.textContent=a.closest('.nav')?'See my price':'See my gear and price';a.setAttribute('href','/kits/demo/?route=1');a.addEventListener('click',build,true);});
    [].forEach.call(document.querySelectorAll('.nav-links,.mnav'),function(n){var p=n.querySelector('a[href="#programs"]'),o=n.querySelector('a[href="#orders"]');if(p)p.textContent='Teams';
      var c=n.querySelector('a[href="/kits/demo/"]')||document.createElement('a');c.textContent='Browse the Catalog';c.setAttribute('href','/kits/demo/');c.style.display='';if(o)o.parentNode.replaceChild(c,o);else if(p)p.parentNode.insertBefore(c,p.nextSibling);});
    /* what is in it: the same three groups, each opening its full set */
    var H2=document.querySelector('#programs h2');if(H2)H2.textContent='Who are we outfitting?';
    var W=document.createElement('div');W.className='wt';W.innerHTML='<div class="wt-h"><b aria-hidden="true">Who are we outfitting?</b><span>Start with one team. Add the others as you go.</span></div><div class="wt-7">'+[['site','Construction and trades','Builders, electricians, plumbers, roofers, landscapers','A builder in a high-visibility shirt on a steel frame site'],['traffic','Roadwork and utilities','Paving, survey, sewer, hydro and traffic control crews','A surveyor in a high-visibility vest looking through his instrument'],['shop','Warehouse and manufacturing','Plants, distribution centres and repair shops','A plant worker in navy work clothes and a hard hat'],['road','Drivers and service techs','Delivery, HVAC, equipment repair, property maintenance','A driver holding a tablet in front of a row of trucks'],['office','Office and sales','Front desk, sales reps and managers','Two colleagues in matching blue company shirts'],['event','Events','Trade shows, tournaments, conferences','Four people talking at a business event'],['gift','Corporate gifts','Employee recognition, client appreciation','A gift box with a candle and a blanket']].map(function(x){
        return '<a class="w7 w7-'+x[0]+'" href="/kits/demo/?route=1&who='+x[0]+'" data-p="'+x[0]+'" data-n="'+x[1]+'"><img src="/kits/home/r7/q-'+x[0]+'.webp" alt="'+x[3]+'" width="'+(x[0]==='site'?1200:720)+'" height="'+(x[0]==='site'?560:600)+'" loading="lazy" decoding="async"><span><b>'+x[1]+'</b><i>'+x[2]+'</i></span></a>';}).join('')+'</div>';
    g.style.display='none';g.parentNode.insertBefore(W,g);
    W.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(!a)return;e.preventDefault();e.stopPropagation();if(a.dataset.o)window.jdpAsk('program','Employee Gifts');else enterAt({who:a.dataset.p,p:a.dataset.n});});
    [].forEach.call(document.querySelectorAll('span'),function(e){if(!e.children.length&&/^Tell the Advisor what your team needs/.test(e.textContent))e.textContent='We recommend one piece at a time and say why. Swap any of them, and the price updates.';});
    /* the closing section: the same offer, not a second one */
    var q=document.querySelector('#request'),qf=$('quoteForm'),q2=q&&q.querySelector('h2'),qs2=q&&q.querySelector('.wf-sub');
    if(q&&qf){if(q2)q2.textContent='Your whole program on one page.';if(qs2)qs2.textContent='Your logo, your people and one total, ready to share with whoever signs off.';qf.style.display='none';var qi=q.querySelector('.wf-cta-img img');if(qi){qi.src='/kits/home/img/p/z-program2.webp';qi.width=1600;qi.height=1098;qi.alt='An apparel program on a computer and a phone: three groups, every piece with the company logo, and one total';}
      var z=document.createElement('div');z.className='hb-z';z.innerHTML='<button type="button" class="hb-b"><span>See my gear and price</span>'+AR+'</button><p>'+FACT+' Prefer to talk? <a href="tel:+14166383862">(416)&nbsp;638-3862</a></p>';qf.parentNode.insertBefore(z,qf);z.querySelector('button').addEventListener('click',build);}
    /* the phone bar would be the same button twice while the numbers are in view */
    var mb=document.querySelector('.mbar');if(mb&&window.IntersectionObserver){mb.classList.add('hb-off');new IntersectionObserver(function(L){mb.classList.toggle('hb-off',L[0].isIntersecting);},{threshold:.15}).observe(F);}
    var y=document.createElement('style');y.textContent=
      '.ph .hb-k{display:flex;align-items:center;gap:8px;margin:0 0 16px;color:#fff;font-size:17px;line-height:1.3}.hb-k b{font-weight:600}.hb-s{color:#f59e0b;letter-spacing:1px}.ph h1{font-size:clamp(44px,5vw,84px)!important;max-width:9.6em!important;margin-bottom:18px!important}'+
      '.hb{max-width:380px;margin-top:30px}.hb-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.hb-c{display:block;cursor:text}.hb-c span{display:block;color:#fff;font-size:16px;line-height:1.25;margin-bottom:8px}'+
      '.hb-c input{display:block;width:100%;height:68px;box-sizing:border-box;border:2px solid #fff;border-radius:4px;background:#fff;color:#0f1214;font-weight:600;font-size:28px;line-height:1;text-align:center;padding:0;-webkit-appearance:none;appearance:none}.hb-c input::placeholder{color:#8a919c;opacity:1}.hb-c input:focus{outline:3px solid #f59e0b;outline-offset:2px}.hb-bad .hb-c input{border-color:#e74c3c}'+
      '.hb-b{display:flex;align-items:center;justify-content:space-between;width:100%;height:60px;padding:0 22px;margin-top:12px;border:0;border-radius:8px;background:#f59e0b;color:#0f1214;font-family:inherit;font-weight:600;font-size:18px;line-height:1;cursor:pointer}.hb-b:hover{background:#ffb02e}.hb-b:focus-visible,.hb-o a:focus-visible,.wt a:focus-visible{outline:3px solid #fff;outline-offset:3px}'+
      '.ph .hb-m{margin:10px 0 0;color:#fff;font-size:15.5px;line-height:1.35}.hb-m:empty{display:none}.ph .hb-o{display:flex;flex-wrap:wrap;gap:0 28px;margin:6px 0 0}.hb-o a{display:inline-flex;align-items:center;min-height:44px;font-size:16px;color:#fff;text-decoration:underline;text-underline-offset:4px}.ph .ph-proof{margin-top:14px}'+
      '.hb-z{max-width:380px;margin-top:28px}.hb-z p{margin:14px 0 0;font-size:15px;line-height:1.5;color:#b9bfc4}.hb-z a{color:#fff}.mbar.hb-off{display:none!important}'+
      '.wt{display:block;background:#0f1214;color:#fff}.wt-h{padding:clamp(48px,5vw,80px) var(--pad,28px) clamp(26px,2.6vw,40px)}.wt-h b{display:block;font-weight:500;font-size:clamp(34px,4vw,64px);line-height:1.02;letter-spacing:-.03em}.wt-h span{display:block;font-size:19px;line-height:1.45;color:#d9dcde;margin-top:14px}.wt-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.wt-c{position:relative;display:block;overflow:hidden;background:#0f1214;height:clamp(360px,36vw,620px)}.wt-i,.wt-i img{display:block;width:100%;height:100%}.wt-i img{object-fit:cover;object-position:50% 22%}.wt-c:after{content:"";position:absolute;inset:40% 0 0;background:linear-gradient(rgba(9,11,13,0),rgba(9,11,13,.9))}'+
      '.wt-t{position:absolute;z-index:1;left:28px;right:28px;bottom:26px;color:#fff}.wt-t b{display:block;font-weight:500;font-size:28px;line-height:1.12;letter-spacing:-.02em}.wt-t i{display:block;font-style:normal;font-size:16.5px;line-height:1.4;color:#e3e6ea;margin-top:8px}.wt-t u{display:inline-block;margin-top:12px;font-size:16px;text-underline-offset:4px}'+
      '.wt-7{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:0 var(--pad,28px) clamp(40px,4vw,64px)}.w7{display:flex;flex-direction:column;background:#fff;border-radius:10px;overflow:hidden;color:#0f1214;text-decoration:none}.w7-site{grid-column:span 2}.w7 img{display:block;width:100%;height:auto;aspect-ratio:1.2;object-fit:cover}.w7-site img{aspect-ratio:auto;flex:1 1 0;min-height:0}.w7 span{display:block;padding:14px 16px 18px}.w7 b{display:block;font-weight:600;font-size:20px;line-height:1.2;letter-spacing:-.01em}.w7 i{display:block;font-style:normal;font-size:16px;line-height:1.35;color:#4b5563;margin-top:5px}.w7:hover b{text-decoration:underline;text-underline-offset:4px}.w7:focus-visible{outline:3px solid #f59e0b;outline-offset:3px}@media(max-width:900px){.wt-7{grid-template-columns:1fr 1fr;gap:12px;padding:0 20px 36px}.w7-site img{aspect-ratio:2.14;flex:none}.w7 span{padding:11px 12px 14px}.w7 b{font-size:17px}.w7 i{font-size:15px}}'+
      '.wt-o{margin:0;padding:14px var(--pad,28px) 20px;display:grid;grid-template-columns:1fr 1fr;gap:14px}.wt-o a{display:block;padding:16px 20px;border:1.5px solid rgba(255,255,255,.32);border-radius:10px;color:#fff;text-decoration:none}.wt-o a:hover{border-color:#fff}.wt-o b{display:block;font-size:19px;font-weight:600;line-height:1.25}.wt-o i{display:block;font-style:normal;font-size:16px;line-height:1.35;color:#d5dae0;margin-top:3px}@media(max-width:700px){.wt-o{grid-template-columns:1fr!important;gap:10px!important}}'+
      '@media(max-width:900px){.wf-hero.ph{height:auto!important;min-height:0!important}.ph .ph-l{position:relative!important;inset:auto!important;padding-top:clamp(206px,56vw,380px)!important}.ph .ph-r{height:clamp(236px,64vw,430px)!important}.ph .ph-r img{object-position:50% 38%!important}.ph .ph-r::after{background:linear-gradient(0deg,rgba(15,18,20,1) 0,rgba(15,18,20,0) 34%),linear-gradient(180deg,rgba(15,18,20,.72) 0,rgba(15,18,20,0) 34%)!important}.ph h1{font-size:clamp(31px,9.3vw,60px)!important;line-height:1!important;max-width:none!important;margin-bottom:12px!important}.ph .hb-k{font-size:15px;margin-bottom:10px}.ph .wf-sub{font-size:16.5px!important;line-height:1.4}.hb{margin-top:18px;max-width:none}.hb-g{gap:10px}.hb-c span{font-size:14.5px;margin-bottom:6px}.hb-c input{height:58px;font-size:24px}.hb-b{height:56px;margin-top:10px}.ph .hb-o{gap:0 22px;margin-top:4px}.ph .ph-proof{margin-top:4px;font-size:14px;gap:2px 16px}.ph .ph-in{padding-bottom:18px}}'+
      '@media(max-width:380px){.ph .hb-o{gap:0 14px}.hb-o a{font-size:15px}}@media(max-width:700px){.wt-h{padding:40px 20px 20px}.wt-h span{font-size:17px;margin-top:10px}.wt-g{display:block}.wt-c{display:grid;grid-template-columns:120px minmax(0,1fr);align-items:center;gap:16px;height:auto;background:#fff;border-bottom:1px solid #e3e6ea;padding:0 20px 0 0}.wt-c:after{display:none}.wt-i{height:148px}.wt-i img{object-position:50% 18%}.wt-crew .wt-i img{object-position:50% 24%}.wt-t{position:static;color:#0f1214}.wt-t b{font-size:20px}.wt-t i{font-size:15px;color:#4b5563;margin-top:4px}.wt-t u{font-size:15px;margin-top:8px}.wt-o{padding:8px 20px 10px}.hb-z{max-width:none}}';
    document.head.appendChild(y);})();
  /* once we know them, programs and gifts simply open */
  window.JDP_PASS=function(sel){return /data-reco|gfEntry/.test(sel);};
  var X=window.XICOPY;
  if(X){var P1='Your logo and prices on every style. We\u2019ll email you the link too.';
    X.cta={h:'Open your <span class="gold">company store.</span>',p:P1,btn:'Open my store',alt:false};X.browse=X.auto=X.cta;
    X.program.h=function(l){return 'See the '+h(String(l).replace(/\s*\u00b7.*$/,''))+' <span class="gold">with your logo.</span>';};X.program.p=P1;X.program.btn='Open my store';
    X.gifts.p=P1;X.gifts.btn='Open my store';}
  function co2(){open();door();N.dm='site';paint();}   /* a personal email: the one thing we still need is the company */
  window.submitExit=async function(e){e.preventDefault();var i=$('xiEmail'),em=i.value.trim(),need=(($('xiNeed')||{}).value||'').trim();
    if(document.querySelector('#xiForm [name=_honey]').value||!okEmail(em))return false;
    var mode=XIMODE,pr=XIPRODUCT,o={need:need,item:mode==='item'?N.key:''};if(mode==='program')o.view='programs';if(mode==='gifts')o.view='gifts';
    window.xiClose();
    if(mode==='need'||mode==='samples'){await window.captureEmail(em,XIVIA[mode],pr,need);bar();showThankYou();return false;}
    if(give(em,XIVIA[mode]||'Popup',pr,o)==='freemail'&&!doorOn())co2();return false;};
  /* the homepage form says "See your logo on it, free": now it does */
  window.submitQuote=async function(e){e.preventDefault();var i=$('qEmail'),em=i.value.trim(),need=(($('qNeed')||{}).value||'').trim();
    if(document.querySelector('#quoteForm [name=_honey]').value||!okEmail(em))return false;
    $('quoteForm').reset();if(give(em,XIVIA.form,'',{need:need})==='freemail')co2();return false;};
  [].forEach.call(document.querySelectorAll('#qEmail,#xiEmail'),function(i){i.addEventListener('input',function(){warm(i.value);});});
  var qb=$('quoteBtn');if(qb)qb.textContent='Open my store';
  var cap=window.captureEmail;window.captureEmail=function(){var r=cap.apply(this,arguments);B.classList.remove('done');return Promise.resolve(r).then(function(v){if(!N.on)bar();B.classList.remove('done');return v;});};
  bar();
  /* /?store=bird.ca : links sent on the morning of Dec 24 2026, before the /kits/ ones */
  (function(){var d=site(new URLSearchParams(location.search).get('store')||'');if(!d||!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)||FM[d])return;
    tr('store_link',{d:d});var m=mine();if(m&&m.d!==d)try{localStorage.removeItem(KEY);}catch(e){}
    wear(d,co(d),{shared:1});})();
  var st=document.createElement('style');st.textContent=
    '.cxb{background:#111418;padding:11px 18px;gap:12px 22px;min-height:46px;box-sizing:border-box}.cxb.cxb-hide{display:none}.cxb-t{font:400 15px/1.35 Inter,sans-serif;color:#c9ced6}.cxb-t b{color:#fff;font-weight:700}'+
    '.cxb-f{display:flex;gap:8px}.cxb-f input{width:250px;height:46px;box-sizing:border-box;border:1.5px solid transparent;border-radius:8px;padding:0 14px;font:500 16px Inter,sans-serif;background:#fff;color:#0d1117}.cxb-f input.bad{border-color:#e5533d}.cxb-f input:focus{outline:0;border-color:#fff}'+
    '.cxb-f .btn{height:46px!important;min-height:0!important;box-sizing:border-box;white-space:nowrap;padding:0 20px;display:inline-flex;align-items:center}.cxb-w{background:none;border:0;padding:4px;margin-left:4px;color:#c9ced6;font:500 13px Inter,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}'+
    '.cxb-c{height:46px!important;min-height:0!important;box-sizing:border-box;white-space:nowrap;padding:0 20px;display:inline-flex;align-items:center}'+
    '.cx-wait{position:absolute;inset:0;z-index:5;background:#fff;display:none;align-items:center;justify-content:center}.cx-wait.on{display:flex}.cx-wait b{font:700 20px Inter,sans-serif;letter-spacing:-.02em;color:#0d1117}'+
    '@media(max-width:760px){.cxb{padding:9px 12px;gap:7px;display:block}.cxb-t{font-size:13px;margin-bottom:7px}.cxb:not(.cxb-m) .cxb-t:has(+#cxbAsk){display:none}.cxb-f input{flex:1 1 auto;width:auto;min-width:0;height:44px}.cxb-f .btn{height:44px!important;padding:0 14px}.cxb-t:last-child{margin:0}.cxb-m:has(.cxb-c){display:flex;justify-content:space-between;align-items:center}.cxb-m:has(.cxb-c) .cxb-t{margin:0}.cxb-c{height:44px!important}#cxModal .cx-top{padding:5px 8px 5px 14px}}'+
    '.cx-door{position:absolute;inset:0;z-index:4;background:#fff;display:none;overflow:auto;font-family:Inter,sans-serif;color:#0d1117;padding:32px 20px;box-sizing:border-box}.cx-door.on{display:flex}.cxd-on #cxBar{display:none}'+
    '.cxd-t{width:100%;max-width:520px;margin:auto}.cx-door h2{font:700 clamp(30px,3.6vw,46px)/1.08 Archivo,Inter,sans-serif;font-stretch:112%;letter-spacing:-.025em;margin:0;color:#0d1117;text-wrap:balance}.cx-door p{font-size:18px;line-height:1.45;color:#565e6b;margin:14px 0 24px}'+
    '.cx-door form{display:flex;gap:10px}.cx-door input{flex:1 1 auto;min-width:0;height:56px;box-sizing:border-box;border:1.5px solid #b9bfc9;border-radius:10px;padding:0 16px;font:500 17px Inter,sans-serif;color:#0d1117;background:#fff}.cx-door input:focus{outline:0;border-color:#0d1117;box-shadow:0 0 0 3px rgba(15,18,20,.12)}.cx-door input.bad{border-color:#c8321f}.cx-door .btn{height:56px!important;min-height:0!important;box-sizing:border-box;white-space:nowrap;padding:0 24px;border-radius:10px;display:inline-flex;align-items:center;font-size:16.5px}.cx-door .btn:disabled{opacity:.75}'+
    '.cx-door small{display:block;font-size:14px;color:#6b7280;margin-top:12px}.cx-door small:empty{display:none}.cxd-s{display:inline-flex;align-items:center;min-height:44px;margin-top:18px;background:none;border:0;padding:0;font:600 16px Inter,sans-serif;color:#0d1117;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;cursor:pointer}.cx-door.busy .cxd-s,.cx-door.busy small{visibility:hidden}'+
    '@media(max-width:760px){.cxd-t{margin:0 auto}.cx-door{padding-top:12vh}.cx-door p{font-size:17px;margin:10px 0 20px}.cx-door form{flex-direction:column}.cx-door input,.cx-door .btn{flex:none;width:100%;height:54px;justify-content:center}}';
  document.head.appendChild(st);
}catch(e){try{console.error('v25',e);}catch(_){}}})();

/* Dec 25 2026: the header sits on the hero photograph and turns solid once the page moves */
(function(){try{var h=document.documentElement,f=function(){h.classList.toggle('scr',(window.pageYOffset||0)>40);};f();window.addEventListener('scroll',f,{passive:true});}catch(e){}})();
