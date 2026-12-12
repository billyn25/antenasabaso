import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {districts} from '../content/madrid-districts.mjs';
import {districtSearchEntries,renderMadridDistrictDirectory} from '../scripts/madrid-districts.mjs';

test('Madrid capital has 21 unique district routes, distinct case text and both Vallecas',()=>{
  assert.equal(districts.length,21);
  for(const key of ['path','heading','diagnosis','prep']){
    assert.equal(new Set(districts.map(d=>d[key])).size,21);
  }
  const html=renderMadridDistrictDirectory();
  for(const d of districts){
    assert(html.includes('href="'+d.path+'"'));
    assert(d.diagnosis.length>145);
  }
  assert.equal(districtSearchEntries.filter(x=>x.name.endsWith('Vallecas')).length,2);
});
test('district form keeps local context and routes to the existing Madrid contact',()=>{
  const script=fs.readFileSync(new URL('../site.js',import.meta.url),'utf8');
  const begin=script.indexOf("const form=document.querySelector('[data-budget-form]');");
  const block=script.slice(begin,script.indexOf('})();',begin));
  for(const [town,locationKind,province,expectedNumber,expectedLine] of [
    ['San Blas-Canillejas','district','Madrid','34614789945','Distrito de Madrid: San Blas-Canillejas'],
    ['Leganés',null,'Madrid','34614789945','Municipio: Leganés'],
    ['Zalla',null,'Bizkaia','34670042626','Municipio: Zalla'],
  ]){
    const data=new Map(Object.entries({town,locationKind,province,service:'Portero automático',property:'Comunidad de vecinos',problem:'Prueba de formulario'}));
    let handler;
    const window={location:{}};
    const form={addEventListener:(event,fn)=>{assert.equal(event,'submit');handler=fn;},hidden:true};
    vm.runInNewContext('(()=>{'+block+'})();',{window,document:{querySelector:()=>form},FormData:function(){return data;}});
    assert.equal(form.hidden,false);
    handler({preventDefault(){}});
    const result=new URL(window.location.href);
    assert.equal(result.hostname,'wa.me');
    assert.equal(result.pathname,'/'+expectedNumber);
    assert(result.searchParams.get('text').split('\n').includes(expectedLine));
  }
});
