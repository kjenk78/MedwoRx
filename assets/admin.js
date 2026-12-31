// Administrator page: sign in, then add, edit, pause and delete announcements.
(function(){
  var app=document.getElementById('app'),out=document.getElementById('out'),S={all:[],edit:null};
  var PAGES=[['home','Home'],['services','Services'],['faq','FAQ'],['contact','Contact']];
  var STY={red:'Red (specials)',blue:'Blue (news)',navy:'Navy (notices)'};
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function $(s){return app.querySelector(s)}
  async function api(url,opt){var r=await fetch(url,opt||{cache:'no-store'});var x={};try{x=await r.json()}catch(e){}x.status=r.status;return x}
  function post(url,body,method){return api(url,{method:method||'POST',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined})}
  function day(ms){return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
  function dIn(ms){if(!ms)return'';var d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function state(a){var n=Date.now();if(!a.on)return['Paused','off'];if(a.start&&n<a.start)return['Scheduled','sched'];if(a.end&&n>a.end)return['Ended','off'];return['Live','live']}

  async function boot(){
    var s=await api('/api/admin-login');
    if(!s.configured){app.innerHTML='<div class="card"><h1 style="font-size:30px">Set up the administrator login</h1><p>In Vercel, open this project’s <b>Settings → Environment Variables</b>, add <code>ADMIN_PASSWORD</code> with the password you want, then redeploy.</p></div>';return}
    if(!s.admin)return login();
    out.hidden=false;
    if(!s.store){app.innerHTML='<div class="card"><h1 style="font-size:30px">Connect storage</h1><p>Announcements are saved in a small database. In Vercel, open this project’s <b>Storage</b> tab, create an <b>Upstash for Redis</b> database (the free plan is enough) and connect it to this project, then redeploy.</p></div>';return}
    var x=await api('/api/announcements?all=1');S.all=x.all||[];draw();
  }
  function login(){
    app.innerHTML='<div class="card" style="max-width:480px"><h1 style="font-size:30px;margin:0">Administrator sign in</h1><p class="muted" style="margin:0 0 8px">For managing site announcements.</p><form id="lf"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required><p class="msg" id="lm" role="status"></p><button class="btn btn-red">Sign in</button></form></div>';
    $('#pw').focus();
    $('#lf').addEventListener('submit',async function(e){e.preventDefault();var m=$('#lm');m.className='msg';m.textContent='Checking…';
      var x=await post('/api/admin-login',{password:$('#pw').value});
      if(x.ok)return boot();m.className='msg err';m.textContent=x.error==='wait'?'Too many tries. Wait 15 minutes and try again.':'That password isn’t right.'});
  }
  function form(a){
    a=a||{kind:'popup',style:'red',pages:['home'],on:true};
    var pg=a.pages||['all'];
    return '<form id="af" class="grid">'+
     '<fieldset class="full"><legend>Type</legend><label><input type="radio" name="kind" value="popup" '+(a.kind==='popup'?'checked':'')+'> Pop-up window <span class="muted">(shows once per visitor, about a second after the page opens)</span></label><br><label><input type="radio" name="kind" value="banner" '+(a.kind==='banner'?'checked':'')+'> Banner <span class="muted">(a strip across the page, under the menu)</span></label></fieldset>'+
     '<div class="full"><label for="at">Headline <span class="muted" style="font-weight:400">(optional)</span></label><input id="at" type="text" maxlength="80" value="'+esc(a.title)+'" placeholder="Holiday special"></div>'+
     '<div class="full"><label for="ax">Message</label><textarea id="ax" rows="4" maxlength="600" required placeholder="Start the new year with a $39 first visit through January 31.">'+esc(a.text)+'</textarea></div>'+
     '<div><label for="ab">Button text <span class="muted" style="font-weight:400">(optional)</span></label><input id="ab" type="text" maxlength="40" value="'+esc(a.btn)+'" placeholder="Book now"></div>'+
     '<div><label for="al">Button link <span class="muted" style="font-weight:400">(optional)</span></label><input id="al" type="text" maxlength="600" value="'+esc(a.link)+'" placeholder="/book, /services or https://…"></div>'+
     '<fieldset class="full"><legend>Show on</legend><label><input type="checkbox" name="pg" value="all" '+(pg.indexOf('all')>-1?'checked':'')+'> Every page</label>'+PAGES.map(function(p){return '<label><input type="checkbox" name="pg" value="'+p[0]+'" '+(pg.indexOf(p[0])>-1?'checked':'')+'> '+p[1]+'</label>'}).join('')+'</fieldset>'+
     '<div><label for="as">Color</label><select id="as">'+Object.keys(STY).map(function(k){return '<option value="'+k+'" '+(a.style===k?'selected':'')+'>'+STY[k]+'</option>'}).join('')+'</select></div>'+
     '<div class="grid" style="gap:12px"><div><label for="a1">Starts <span class="muted" style="font-weight:400">(optional)</span></label><input id="a1" type="date" value="'+dIn(a.start)+'"></div><div><label for="a2">Ends <span class="muted" style="font-weight:400">(optional)</span></label><input id="a2" type="date" value="'+dIn(a.end)+'"></div></div>'+
     '<div class="full row"><button class="btn btn-red">'+(a.id?'Save changes':'Publish announcement')+'</button><button type="button" class="btn btn-outline" id="apv">Preview</button>'+(a.id?'<button type="button" class="btn btn-outline" id="acx">Cancel editing</button>':'')+'</div>'+
     '<p class="msg full" id="am" role="status"></p></form>';
  }
  function read(){
    var pages=[].slice.call(app.querySelectorAll('[name=pg]:checked')).map(function(b){return b.value});
    var s=$('#a1').value,e=$('#a2').value;
    return{id:S.edit,kind:app.querySelector('[name=kind]:checked').value,title:$('#at').value,text:$('#ax').value,btn:$('#ab').value,link:$('#al').value,style:$('#as').value,pages:pages.indexOf('all')>-1?['all']:pages,
      start:s?+new Date(s+'T00:00'):0,end:e?+new Date(e+'T23:59:59.999'):0,on:S.edit?(S.all.find(function(x){return x.id===S.edit})||{}).on!==false:true};
  }
  function draw(){
    if(!document.getElementById('mail-management')){
      const link=document.createElement('a');
      link.id='mail-management';link.className='btn btn-blue-outline';
      link.href='https://mail.medworxweightloss.com/admin/';
      link.textContent='Manage mailboxes';link.rel='noreferrer';
      fetch('/api/mail-status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{
        if(s?.provider==="namecheap")link.href="https://ap.www.namecheap.com/";
        if(["namecheap","self-hosted"].includes(s?.provider) && !out.hidden && !document.getElementById(link.id))out.before(link);
      }).catch(()=>{});
    }
    var editing=S.edit&&S.all.find(function(a){return a.id===S.edit});
    app.innerHTML='<h1 style="font-size:clamp(28px,4vw,40px);margin:0 0 6px">Announcements</h1><p class="muted" style="margin:0 0 22px">Post specials, closures and news as a pop-up window or a banner. Changes appear on the site within about 30 seconds.</p>'+
     '<div class="card"><h2 style="font-size:22px;margin:0 0 8px">'+(editing?'Edit announcement':'New announcement')+'</h2>'+form(editing)+'<div id="pv"></div></div>'+
     '<div class="card"><h2 style="font-size:22px;margin:0 0 8px">All announcements</h2>'+(S.all.length?'<table><thead><tr><th>Announcement</th><th>Type</th><th>Pages</th><th>Dates</th><th>Status</th><th><span style="position:absolute;left:-9999px">Actions</span></th></tr></thead><tbody>'+S.all.map(function(a){var st=state(a);
       return '<tr><td>'+(a.title?'<b>'+esc(a.title)+'</b><br>':'')+esc(a.text.length>140?a.text.slice(0,140)+'…':a.text)+'</td><td>'+(a.kind==='popup'?'Pop-up':'Banner')+'</td><td>'+(a.pages[0]==='all'?'Every page':a.pages.map(function(p){return(PAGES.find(function(x){return x[0]===p})||[p,p])[1]}).join(', '))+'</td><td>'+(a.start?day(a.start):'Now')+' – '+(a.end?day(a.end):'No end')+'</td><td><span class="tag '+st[1]+'">'+st[0]+'</span></td><td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-outline mini" data-e="'+a.id+'">Edit</button><button class="btn btn-outline mini" data-t="'+a.id+'">'+(a.on?'Pause':'Turn on')+'</button><button class="btn btn-outline mini" data-d="'+a.id+'">Delete</button></div></td></tr>'}).join('')+'</tbody></table>':'<p class="muted" style="margin:0">Nothing posted yet.</p>')+'</div>';
    var m=$('#am');
    function say(t,ok){m.className='msg '+(ok?'ok':'err');m.textContent=t}
    $('#af').addEventListener('submit',async function(e){e.preventDefault();var it=read();
      if(!it.text.trim())return say('Add a message.',false);
      if(!it.pages.length)return say('Choose at least one page.',false);
      if(it.start&&it.end&&it.end<=it.start)return say('The end date must be after the start date.',false);
      say('Saving…',true);var x=await post('/api/announcements',{action:'save',item:it});
      if(x.ok){S.all=x.all;var was=!!S.edit;S.edit=null;draw();var mm=$('#am');mm.className='msg ok';mm.textContent=was?'Saved.':'Published. Open the site in a new tab to see it (pop-ups show once per browser).'}
      else if(x.status===401){login()}else say(x.error==='link'?'That button link doesn’t look right. Use a page like /book, or a full address starting with https://.':x.error==='dates'?'The end date must be after the start date.':'That didn’t save. Try again.',false)});
    $('#apv').addEventListener('click',function(){var a=read(),pv=$('#pv');
      var btn=a.link?'<a class="btn '+(a.kind==='popup'?'btn-red':'ann-btn')+'" href="#" onclick="return false">'+esc(a.btn||'Learn more')+'</a>':'';
      pv.innerHTML='<h3 style="font-size:16px;margin:18px 0 8px">Preview</h3><div class="preview">'+(a.kind==='banner'?'<div class="ann-bar ann-'+a.style+'" style="border-radius:10px"><div class="wrap" style="padding:10px 16px"><div class="ann-text">'+(a.title?'<strong>'+esc(a.title)+'</strong> ':'')+esc(a.text)+'</div>'+btn+'</div></div>':'<div class="ann-pop ann-'+a.style+'" style="margin:0 auto;box-shadow:none"><h2>'+esc(a.title||'Announcement')+'</h2><div class="ann-body">'+esc(a.text).split(/\n{2,}/).map(function(p){return '<p>'+p.replace(/\n/g,'<br>')+'</p>'}).join('')+'</div><div class="row">'+btn+'<span class="btn btn-outline">'+(a.link?'No thanks':'Close')+'</span></div></div>')+'</div>'});
    var cx=$('#acx');if(cx)cx.addEventListener('click',function(){S.edit=null;draw()});
    app.querySelectorAll('[data-e]').forEach(function(b){b.addEventListener('click',function(){S.edit=b.dataset.e;draw();$('#af').scrollIntoView({behavior:'smooth',block:'start'})})});
    app.querySelectorAll('[data-t]').forEach(function(b){b.addEventListener('click',async function(){var x=await post('/api/announcements',{action:'toggle',id:b.dataset.t});if(x.ok){S.all=x.all;draw()}})});
    app.querySelectorAll('[data-d]').forEach(function(b){b.addEventListener('click',async function(){
      if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirm delete';setTimeout(function(){if(b.isConnected){b.dataset.sure='';b.textContent='Delete'}},4000);return}
      var x=await post('/api/announcements',{action:'delete',id:b.dataset.d});if(x.ok){S.all=x.all;if(S.edit===b.dataset.d)S.edit=null;draw()}})});
  }
  out.addEventListener('click',async function(){await post('/api/admin-login',null,'DELETE');document.getElementById('mail-management')?.remove();out.hidden=true;login()});
  boot();
})();
