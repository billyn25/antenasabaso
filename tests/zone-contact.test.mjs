import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {renderFooterContact,renderMobileContact,enhanceHomeContact,contactForProvince,zoneTel,zoneWa} from '../scripts/zone-contact.mjs';

for (const p of ['Madrid','toledo','Guadalajara','Comunidad de Madrid',{slug:'madrid'}]) {
 test('central routes '+JSON.stringify(p),()=>{
  assert.equal(contactForProvince(p).phone,'614 78 99 45');
  assert.equal(zoneTel(p),'tel:+34614789945');
  assert.equal(new URL(zoneWa(p,'Hola á')).pathname,'/34614789945');
  assert.equal(new URL(zoneWa(p,'Hola á')).searchParams.get('text'),'Hola á');
 });
}
test('existing north contact unchanged and regional numbers both present',()=>{
 const footer=renderFooterContact('Zalla','Bizkaia');
 assert.equal(zoneTel('Bizkaia'),'tel:+34670042626');
 assert.equal((footer.match(/id="abaso-contactos"/g)||[]).length,1);
 for(const d of ['34670042626','34614789945']){
  assert(footer.includes('href="tel:+'+d+'"'));
  assert(footer.includes('href="https://wa.me/'+d+'?'));
 }
 assert.match(footer,/data-contact-zone="north".*?Tu zona/s);
 assert.match(footer,/servicio%20en%20Zalla/);
 assert.match(footer,/Preferimos WhatsApp/);
});
test('modal is accessible and no-js anchor resolves to actual footer',()=>{
 const bar=renderMobileContact('Toledo','Toledo');
 assert.match(bar,/href="#abaso-contactos"/);
 assert.match(bar,/<dialog id="abaso-contact-dialog" class="zone-contact-dialog" aria-labelledby="abaso-contact-title">/);
 assert.match(bar,/data-zone-contact-close aria-label="Cerrar ventana de contacto"/);
 assert.match(bar,/data-contact-zone="central".*?Tu zona/s);
 assert(!bar.includes('role="dialog"')); // native semantics
 assert.match(bar,/servicio%20en%20Toledo/);
 assert(!bar.match(/href="javascript:/));
});
test('home uses a single generated footer and dialog, central form options without duplicating an existing one',()=>{
 const source=fs.readFileSync('index.html','utf8');
 const html=enhanceHomeContact(source);
 assert.equal((html.match(/id="abaso-contact-dialog"/g)||[]).length,1);
 assert.equal((html.match(/id="abaso-contactos"/g)||[]).length,1);
 for(const name of ['Madrid','Toledo','Guadalajara'])assert.equal((html.match(new RegExp('value="'+name+'"','g'))||[]).length,1);
 assert.match(html,/<noscript><div class="budget-copy">.*?href="#abaso-contactos"/s);
 assert(!/<div class="mobile-bar">/.test(html));
});
test('home/local budget submit routes by selected/hidden province without loss of details',()=>{
 const old=fs.readFileSync('site.js','utf8');
 const script=old;
 for(const province of ['Madrid','Toledo','Guadalajara','Bizkaia','Álava','Valladolid']){
  let handler;let nav;
  const fields={service:'Videoportero',province,town:'Consulta local',problem:'No recibe imagen'};
  const form={hidden:true,addEventListener(t,f){if(t==='submit')handler=f},querySelector(){return null}};
  const document={querySelector:s=>s==='[data-budget-form]'?form:null,querySelectorAll:()=>[]};
  const window={location:{set href(value){nav=value}}};
  class FormData{get(key){return fields[key]??null}}
  vm.runInNewContext(script,{document,window,FormData});
  handler({preventDefault(){}});
  const u=new URL(nav);
  assert.equal(u.pathname,['Madrid','Toledo','Guadalajara'].includes(province)?'/34614789945':'/34670042626');
  assert(u.searchParams.get('text').includes('Municipio: Consulta local'));
  assert(u.searchParams.get('text').includes('Provincia: '+province));
  assert(u.searchParams.get('text').includes('Problema: No recibe imagen'));
 }
});
test('native dialog opens, focuses, closes on button/backdrop, and restores opener',()=>{
 const handlers=()=>({events:{},addEventListener(k,f){this.events[k]=f}});
 const trigger=Object.assign(handlers(),{isConnected:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}});
 const close=Object.assign(handlers(),{focus(){this.focused=true}});
 const dialog=Object.assign(handlers(),{
  id:'abaso-contact-dialog',open:false,querySelector(){return close},
  showModal(){this.open=true},
  close(){this.open=false;this.events.close()},
  getBoundingClientRect(){return {left:0,right:390,top:320,bottom:800}}
 });
 const locking=new Set();
 const document={documentElement:{classList:{add:x=>locking.add(x),remove:x=>locking.delete(x)}},querySelector:()=>dialog,querySelectorAll:()=>[trigger]};
 vm.runInNewContext(fs.readFileSync('site.js','utf8').slice(fs.readFileSync('site.js','utf8').lastIndexOf('(()=>{')),{document});
 let prevented=0;
 const event={button:0,preventDefault(){prevented++}};
 trigger.events.click(event);
 assert.equal(prevented,1);assert(dialog.open);assert(close.focused);assert(locking.has('zone-contact-open'));assert.equal(trigger.attrs['aria-controls'],dialog.id);
 dialog.events.click({target:dialog,clientX:15,clientY:400});assert(dialog.open);
 close.events.click();assert(!dialog.open);assert(trigger.focused);assert.equal(locking.size,0);
 trigger.events.click(event);dialog.events.click({target:dialog,clientX:20,clientY:50});assert(!dialog.open);assert.equal(locking.size,0);
 trigger.events.click({button:0,metaKey:true,preventDefault(){throw new Error('unexpected')}});assert(!dialog.open);
});
test('unsupported older browser keeps ordinary footer link untouched',()=>{
 const document={querySelector:()=>({}),querySelectorAll(){throw new Error('should leave browser alone')}};
 assert.doesNotThrow(()=>vm.runInNewContext(fs.readFileSync('site.js','utf8').slice(fs.readFileSync('site.js','utf8').lastIndexOf('(()=>{')),{document}));
});
