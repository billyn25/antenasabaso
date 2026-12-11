import test from 'node:test';
import assert from 'node:assert/strict';
import {guides,extraRoutes,serviceGuideLinks,enhanceHome,guideRoute,GUIDE_CSS_PATH} from '../scripts/service-guides.mjs';
const fixture='<html><head></head><body><main>'+['tdt','parabolicas','tdt-satelite','amplificacion','porteros','videoporteros','cobertura-movil','electricidad','control-accesos'].map(id=>`<article class="service-card" id="servicio-${id}"><h3>${id}</h3><p>Texto conservado</p></article>`).join('')+'</main><footer>Original</footer></body></html>';
test('twelve distinct guides and index; compatible routes and editorial metadata',()=>{
 assert.equal(guides.length,12);assert.equal(new Set(extraRoutes).size,13);
 const text=new Set();
 for(const g of guides){if(g.image)assert(g.title.includes('670 042 626'));assert(g.title.length<=70);assert(g.description.length>=105&&g.description.length<=180);if(g.image)assert(g.description.includes('670 042 626'));assert.equal(g.intake.length,3);assert.equal(g.faq.length,['averias-electricas','control-accesos-rfid-mifare'].includes(g.slug)?5:3);assert(g.sections.length>=3);for(const p of g.sections.flatMap(s=>s.paragraphs)){assert(!text.has(p),'No duplicated paragraphs');text.add(p);}for(const slug of g.related)assert(guides.some(x=>x.slug===slug)&&slug!==g.slug);for(const [name,url] of g.sources){assert(name);assert.equal(new URL(url).protocol,'https:');}assert(extraRoutes.includes(guideRoute(g)));}
});
test('home links add resources without removing original content or changing contacts',()=>{
 const h=enhanceHome(fixture);assert.equal((h.match(/class="abaso-guide-link"/g)||[]).length,8);
 const stripped=h.replace(/<a class="abaso-guide-link"[^>]*>[\s\S]*?<\/a>/g,'').replace(`<link rel="stylesheet" href="${GUIDE_CSS_PATH}">`,'');assert.equal(stripped,fixture);
 assert(serviceGuideLinks('electricidad').includes('/servicios/averias-electricas/'));assert(serviceGuideLinks('control-accesos').includes('/servicios/control-accesos-rfid-mifare/'));assert.equal(serviceGuideLinks('inventado'),'');
 assert.throws(()=>enhanceHome(fixture.replace('id="servicio-porteros"','id="otro"')));
});

test('new Abaso content is distinct and linked from existing services',()=>{
 const damages=guides.find(g=>g.slug==='danos-antena-portero-seguro');
 assert(damages.sections.some(s=>s.id==='documentacion'));
 assert(guides.find(g=>g.slug==='antenas-colectivas').related.includes(damages.slug));
 const electricity=guides.find(g=>g.slug==='averias-electricas');
 assert(electricity.sections.some(s=>s.id==='tras-apagon'));
 assert(electricity.related.includes(damages.slug));
});

test('technical catalogue expands existing routes with distinct topic anchors',()=>{
 const expected={
  'antenas-colectivas':['torretas','centrales-programables'],
  'amplificadores-antena':['coaxial-humedad'],
  'reparacion-antenas-tdt':['pixelacion-canales'],
  'antenas-parabolicas':['canales-internacionales','tdt-rural'],
  'videoporteros':['dos-hilos-ip','estrella-cascada','llamada-movil']
 };
 for(const [slug,ids] of Object.entries(expected)){
  const sections=guides.find(g=>g.slug===slug).sections;
  assert.equal(new Set(sections.map(s=>s.id)).size,sections.length);
  for(const id of ids)assert(sections.some(s=>s.id===id&&s.paragraphs.length>=2));
 }
 assert.equal(extraRoutes.length,13);
});
