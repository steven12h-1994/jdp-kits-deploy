/* INSTANT COMPANY STORE (Dec 24 2026). kits/<company>/index.html, written by kits/_api/logo.php?mk=1 the moment a company asks for its
   store, loads this file: the full catalogue in their logo, as a normal company store (exact prices, quote, share), at the address the
   finished store will have. When the Studio publishes the real store under the same name it replaces that page; under another name the
   page forwards to it. The logo code is the same as in site.js (generated from it by build_inst.py). */
(function(){'use strict';
  var app=document.getElementById('app'),me={};try{me=JSON.parse(document.getElementById('jdpinst').textContent);}catch(e){}
  function img(src){return new Promise(function(ok,bad){var i=new Image();i.onload=function(){ok(i);};i.onerror=bad;i.src=src;});}
  function svg(t){var vb=/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(t),w=vb?+vb[1]:0,g=vb?+vb[2]:0;
    if(!(w>0&&g>0)){var a=/<svg[^>]*\swidth\s*=\s*["']?([\d.]+)/i.exec(t),b=/<svg[^>]*\sheight\s*=\s*["']?([\d.]+)/i.exec(t);w=a?+a[1]:400;g=b?+b[1]:200;}
    var W=1000,H=Math.max(1,Math.round(W*g/w));
    t=t.replace(/<svg\b([^>]*)>/i,function(m,at){at=at.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'');if(!/viewBox/i.test(at))at+=' viewBox="0 0 '+w+' '+g+'"';return '<svg'+at+' width="'+W+'" height="'+H+'">';});
    return URL.createObjectURL(new Blob([t],{type:'image/svg+xml'}));}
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


  function boot(cfg,c){delete cfg.demo;delete cfg.cta;delete cfg.cta_form;delete cfg.logo_ver;cfg.client=me.client;cfg.accent='#1b2027';cfg.heroes=[];cfg.favicon='/kits/demo/img/favicon.png';
    if(c){var K=inks(c),ar=+(c.width/c.height).toFixed(4);cfg.logos=[{id:'full',label:'Full logo',ar:ar,inks:K}];cfg.cover_logo=K.white;cfg.logo_scale=ar<1.5?Math.max(.55,Math.sqrt(ar/1.7)):(ar>5?1.4:(ar>3?1.2:1));}
    else{cfg.demo=true;cfg.logos.forEach(function(l){Object.keys(l.inks).forEach(function(k){l.inks[k]='/kits/demo/'+l.inks[k];});});cfg.cover_logo='/kits/demo/'+cfg.cover_logo;}
    if(cfg.copy){cfg.copy.close_h2='Let\u2019s get your crew kitted out.';cfg.copy.cover_p='';}
    var j=document.createElement('script');j.id='jdpcfg';j.type='application/json';j.textContent=JSON.stringify(cfg);document.body.appendChild(j);
    var e=document.createElement('script');e.charset='utf-8';e.src='/kits/_app/store.js?h'+Math.floor(Date.now()/120000);document.body.appendChild(e);}
  function json(u){return fetch(u,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r;});}
  /* the real store, when it exists somewhere else, wins */
  var real=json('/kits/_api/logo.php?j=1&d='+encodeURIComponent(me.d)).then(function(r){return r.json();}).then(function(j){return j.store&&j.store!=='/kits/'+me.slug+'/'?j.store:'';}).catch(function(){return '';});
  var quick=Promise.race([real,new Promise(function(r){setTimeout(function(){r('');},2500);})]);
  var logo=json('/kits/_api/logo.php?inst='+encodeURIComponent(me.slug)).then(function(r){return /svg/.test(r.headers.get('content-type')||'')?r.text().then(function(t){return img(svg(t));}):r.blob().then(function(b){return img(URL.createObjectURL(b));});}).then(trim).catch(function(){return null;});
  var cfg=json('/kits/demo/').then(function(r){return r.text();}).then(function(t){return JSON.parse(new DOMParser().parseFromString(t,'text/html').getElementById('jdpcfg').textContent);});
  Promise.all([quick,cfg,logo]).then(function(a){if(a[0]){location.replace(a[0]+location.search+location.hash);return;}boot(a[1],a[2]);})
    .catch(function(){app.innerHTML='<p style="padding:80px 20px;text-align:center;font:500 17px Inter,sans-serif">This store didn\u2019t load. <a href="">Try again</a> or call (416) 638-3862.</p>';});
})();
