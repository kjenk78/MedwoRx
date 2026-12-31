import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import handler from '../api/mail-status.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('all public pages keep existing links and offer employee access',()=>{
 for(const page of ['index','services','faq','contact','phentermine-hermitage-tn','glp-weight-loss-hermitage-tn']){
  const html=read(page+'.html');
  for(const link of ['href="/employee"','Clinic login','Admin login'])assert.ok(html.includes(link),page);
 }
 assert.ok(read('employee.html').includes('support@medworxweightloss.com'));
 new vm.Script(read('assets/admin.js'));
});
test('mail links fail closed and only allow configured hosts',async()=>{
 for(const [provider,ready,url] of [['namecheap','false'],['invalid','true'],['namecheap','true','https://privateemail.com/'],['self-hosted','true','https://mail.medworxweightloss.com/']]){
  process.env.MEDWORX_MAIL_PROVIDER=provider;process.env.MEDWORX_MAIL_READY=ready;
  const data=handler({method:'GET'},{setHeader(){},status(){return this},json:x=>x});
  const webmail={hidden:true},availability={hidden:false};
  await vm.runInNewContext(read('assets/employee.js'),{fetch:async()=>({ok:true,json:()=>data}),document:{getElementById:id=>({webmail,availability})[id]}});
  assert.equal(webmail.href,url);assert.equal(webmail.hidden,!url);assert.equal(availability.hidden,!!url);
 }
});
