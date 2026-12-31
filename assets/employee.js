fetch('/api/mail-status',{cache:'no-store'})
  .then(r=>r.ok?r.json():null)
  .then(status=>{
    const url=status?.provider==='self-hosted'?'https://mail.medworxweightloss.com/':
      status?.provider==='namecheap'?'https://privateemail.com/':null;
    if(!url)return;
    document.getElementById('webmail').href=url;
    document.getElementById('webmail').hidden=false;
    document.getElementById('availability').hidden=true;
  }).catch(()=>{});