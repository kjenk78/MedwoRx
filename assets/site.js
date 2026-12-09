// Mobile menu
(function(){
  var h=document.querySelector('.site-header'),b=document.querySelector('.menu-btn');
  if(h&&b)b.addEventListener('click',function(){var o=h.classList.toggle('open');b.setAttribute('aria-expanded',o)});
})();
// Contact form -> /api/contact
(function(){
  var f=document.getElementById('contact-form');if(!f)return;
  var m=document.getElementById('form-msg'),btn=f.querySelector('button[type=submit]');
  f.addEventListener('submit',async function(e){
    e.preventDefault();m.className='form-msg';m.textContent='Sending…';btn.disabled=true;
    var d=Object.fromEntries(new FormData(f).entries());
    try{
      var r=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});
      var x=await r.json().catch(function(){return{}});
      if(r.ok&&x.ok){f.reset();m.className='form-msg ok';m.textContent='Thanks for reaching out! We’ll get back to you soon.'}
      else{m.className='form-msg err';m.textContent=x.error==='fields'?'Please add your name, email, and a message.':'Sorry, your message didn’t send. Please call or text 866-300-4213.'}
    }catch(err){m.className='form-msg err';m.textContent='Sorry, your message didn’t send. Please call or text 866-300-4213.'}
    btn.disabled=false;
  });
})();
// Announcements: banners under the header and one pop-up, managed at /admin.
(function(){
  var path=location.pathname.replace(/\/+$/,'').replace(/\.html$/,'');
  var page={'':'home','/index':'home','/services':'services','/faq':'faq','/contact':'contact'}[path];
  if(!page||!window.fetch)return;
  function get(s,k){try{return s.getItem(k)}catch(e){return null}}
  function put(s,k,v){try{s.setItem(k,v)}catch(e){}}
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
  function para(box,text){String(text).split(/\n{2,}/).forEach(function(p){var e=el('p');p.split('\n').forEach(function(l,i){if(i)e.appendChild(document.createElement('br'));e.appendChild(document.createTextNode(l))});box.appendChild(e)})}
  function btn(a,cls){var b=el('a','btn '+cls,a.btn||'Learn more');b.href=a.link;if(/^https?:/i.test(a.link)&&a.link.indexOf(location.host)<0){b.target='_blank';b.rel='noopener'}return b}
  var X='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  fetch('/api/announcements?page='+page).then(function(r){return r.json()}).then(function(x){
    if(!x||!x.ok)return;
    var header=document.querySelector('.site-header');
    (x.banners||[]).forEach(function(a){
      var key='mw-banner-'+a.id+'-'+a.v;if(get(sessionStorage,key))return;
      var bar=el('div','ann-bar ann-'+a.style);bar.setAttribute('role','region');bar.setAttribute('aria-label','Announcement');
      var w=el('div','wrap'),t=el('div','ann-text');
      if(a.title)t.appendChild(el('strong','',a.title+' '));
      t.appendChild(document.createTextNode(a.text.replace(/\s*\n+\s*/g,' ')));w.appendChild(t);
      if(a.link)w.appendChild(btn(a,'ann-btn'));
      var c=el('button','ann-x');c.type='button';c.setAttribute('aria-label','Dismiss announcement');c.innerHTML=X;
      c.addEventListener('click',function(){bar.remove();put(sessionStorage,key,'1')});w.appendChild(c);
      bar.appendChild(w);
      if(header&&header.parentNode)header.parentNode.insertBefore(bar,header.nextSibling);else document.body.insertBefore(bar,document.body.firstChild);
    });
    var a=x.popup;if(!a)return;
    var pk='mw-popup-'+a.id+'-'+a.v;if(get(localStorage,pk))return;
    setTimeout(function(){
      var last=document.activeElement,ov=el('div','ann-ov'),box=el('div','ann-pop ann-'+a.style);
      box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ann-pop-t');
      var c=el('button','ann-x');c.type='button';c.setAttribute('aria-label','Close');c.innerHTML=X;box.appendChild(c);
      var h=el('h2','',a.title||'Announcement');h.id='ann-pop-t';box.appendChild(h);
      var body=el('div','ann-body');para(body,a.text);box.appendChild(body);
      var row=el('div','row');if(a.link)row.appendChild(btn(a,'btn-red'));
      var no=el('button','btn btn-outline',a.link?'No thanks':'Close');no.type='button';row.appendChild(no);box.appendChild(row);
      ov.appendChild(box);document.body.appendChild(ov);document.body.style.overflow='hidden';
      function close(){put(localStorage,pk,'1');ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',key);if(last&&last.focus)last.focus()}
      function key(e){if(e.key==='Escape')close();if(e.key==='Tab'){var f=box.querySelectorAll('a,button'),A=f[0],Z=f[f.length-1];if(e.shiftKey&&document.activeElement===A){e.preventDefault();Z.focus()}else if(!e.shiftKey&&document.activeElement===Z){e.preventDefault();A.focus()}}}
      c.addEventListener('click',close);no.addEventListener('click',close);ov.addEventListener('click',function(e){if(e.target===ov)close()});
      box.querySelectorAll('a').forEach(function(l){l.addEventListener('click',function(){put(localStorage,pk,'1')})});
      document.addEventListener('keydown',key);(box.querySelector('.row a')||no).focus();
    },1200);
  }).catch(function(){});
})();
