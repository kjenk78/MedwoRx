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
