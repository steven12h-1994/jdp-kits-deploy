/* One line above a store the visitor just opened from the website: the address to send to their team. Loaded by kits/_app/store.js. */
(function(){if(document.getElementById('jdpLink'))return;
  var u='https://justdealspromotions.com'+location.pathname,s=document.createElement('style');
  s.textContent='#jdpLink{display:flex;align-items:center;justify-content:center;gap:8px 16px;background:#111418;color:#c9ced6;padding:8px 16px;font:400 15px/1.35 Inter,sans-serif;box-sizing:border-box}#jdpLink b{color:#fff;font-weight:600;overflow-wrap:anywhere}#jdpLink button{flex:none;height:44px;padding:0 18px;border:0;border-radius:8px;background:#cf8720;color:#1a1408;font:700 15px Inter,sans-serif;cursor:pointer;min-width:104px}@media(max-width:760px){#jdpLink{justify-content:space-between;font-size:13px;padding:8px 12px}#jdpLink span i{display:block}}#jdpLink i{font-style:normal}';
  document.head.appendChild(s);
  var d=document.createElement('div');d.id='jdpLink';d.innerHTML='<span><i>Share your store: </i><b></b></span><button type="button">Copy link</button>';d.querySelector('b').textContent=u.replace('https://','').replace(/\/$/,'');
  document.body.insertBefore(d,document.body.firstChild);
  var b=d.querySelector('button');b.onclick=function(){var ok=function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy link';},2200);};
    var old=function(){var t=document.createElement('textarea');t.value=u;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(_){window.prompt('Your store link',u);}t.remove();};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,old);else old();};
})();
