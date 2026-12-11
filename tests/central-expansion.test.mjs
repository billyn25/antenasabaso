import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {provinces,totalTowns} from '../content/municipios.mjs';
import {centralEditorial,centralMeta,isCentral} from '../scripts/central-towns.mjs';
import {zoneTel,zoneWa,renderMobileContact,renderFooterContact} from '../scripts/zone-contact.mjs';
import {guides,extraRoutes} from '../scripts/service-guides.mjs';
const center=provinces.filter(p=>isCentral(p.slug));
test('Central local pages are backed by distinct authored texts and actual routing data',()=>{
 const texts=new Set(), headings=new Set(), all=center.flatMap(p=>p.towns.map(t=>[p,t]));
 assert.equal(center.length,3);
 assert.equal(all.length,180);assert.equal(totalTowns,1624+all.length);
 for(const [p,t] of all){
  const entry=centralEditorial(p.slug,t), d=centralMeta(p.slug,t);
  assert(entry?.paragraphs.length>=2,t);assert(!headings.has(entry.heading),entry.heading);headings.add(entry.heading);
  for(const paragraph of entry.paragraphs){assert(paragraph.length>70);assert(!texts.has(paragraph));texts.add(paragraph);}
  assert(Number.isFinite(d.roadKm)&&Number.isFinite(d.roadMinutes));
  assert(d.roadKm>=0&&d.roadMinutes>=0);
  assert.equal(zoneTel(p),'tel:+34614789945');assert.equal(new URL(zoneWa(p,'localidad '+t)).pathname,'/34614789945');
 }
 assert.equal(zoneTel('bizkaia'),'tel:+34670042626');
 const shingles=s=>{const t=s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];return new Set(t.slice(0,-4).map((_,i)=>t.slice(i,i+5).join(' ')));};
 const docs=all.map(([p,t])=>shingles(centralEditorial(p.slug,t).paragraphs.join(' ')));
 for(let i=0;i<docs.length;i++)for(let j=0;j<i;j++){const common=[...docs[i]].filter(x=>docs[j].has(x)).length;assert(common/(docs[i].size+docs[j].size-common)<.25,'Similar local scenario');}
 assert.deepEqual(Object.fromEntries(center.map(p=>[p.slug,p.towns.length])),{madrid:71,toledo:54,guadalajara:55});
});
test('Contact panel displays both brands and preserves zone-specific locality',()=>{
 for(const [p,t] of [['madrid','Alcobendas'],['toledo','Toledo'],['guadalajara','Guadalajara'],['bizkaia','Zalla']]){
  const html=renderMobileContact(t,p),footer=renderFooterContact(t,p);
  for(const n of ['34670042626','34614789945'])assert(html.includes('tel:+'+n)&&footer.includes('tel:+'+n));
  assert(html.includes('data-zone-contact-open'));assert(html.includes('Preferimos WhatsApp.'));
  assert(html.includes('href="#abaso-contactos"'));assert(html.includes('id="abaso-contact-dialog"'));
  const link=[...html.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map(m=>new URL(m[1])).find(u=>u.pathname==='/'+(isCentral(p)?'34614789945':'34670042626'));
  assert(link.searchParams.get('text').includes(t));
 }
});
test('New service guides are standalone, related pages stay valid',()=>{
 const targets=['instalacion-camaras-seguridad','camaras-fincas-sin-luz','instalacion-starlink'];
 for(const slug of targets){const guide=guides.find(g=>g.slug===slug);assert(guide&&guide.sections.length>=5);assert(extraRoutes.includes('/servicios/'+slug+'/'));}
 assert(guides.find(g=>g.slug==='averias-electricas').sections.some(s=>s.id==='potencia-contratada'));
});
