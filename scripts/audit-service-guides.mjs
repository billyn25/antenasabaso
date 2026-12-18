import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {guides,guideRoute,extraRoutes,serviceGuideLinks,GUIDE_CSS_PATH} from './service-guides.mjs';
import {districts} from '../content/madrid-districts.mjs';
import {provinces,totalTowns} from '../content/municipios.mjs';
import {isCentral,centralEditorial} from './central-towns.mjs';
import {getPriorityLocalContent} from './priority-local-content.mjs';
const root='dist',base='https://antenasabaso.com';
const build=JSON.parse(fs.readFileSync(root+'/build-manifest.json'));
const coverage=JSON.parse(fs.readFileSync(root+'/local-pages-manifest.json'));
const towns=coverage.filter(t=>t.kind!=='district');
const htmlFor=route=>fs.readFileSync(path.join(root,route.slice(1),'index.html'),'utf8');
const hrefs=h=>[...h.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
assert.equal(guides.length,12);assert.equal(new Set(extraRoutes).size,13);assert.equal(build.htmlCount,districts.length+totalTowns+provinces.length+1+extraRoutes.length+4);
const index=htmlFor("/servicios/");
assert(htmlFor("/").includes('href="/servicios/">Guías técnicas'));
for(const g of guides) for(const section of g.sections) assert(hrefs(index).includes(guideRoute(g)+"#"+section.id),section.id);
const report={domain:base,mode:build.mode,checkedAt:new Date().toISOString(),guides:[],towns:towns.length,townGuideLinks:0,allPagesAtMostTwoClicks:true,ok:false};
for(const g of guides){
 const h=htmlFor(guideRoute(g));assert(h.includes('<h1>'+g.name+'</h1>'));
 assert(h.includes('href="'+GUIDE_CSS_PATH+'"'));
 assert.equal((h.match(/<h1\b/g)||[]).length,1);
 for(const id of ['presupuesto','preguntas','localidad','contacto',...g.sections.map(s=>s.id)])assert(h.includes('id="'+id+'"'));
 for(const [name,url] of g.sources)assert(!hrefs(h).includes(url),'No mostrar referencia editorial: '+name);
 assert(!h.includes('abaso-guide-sources'));
 for(const related of g.related)assert(hrefs(h).includes('/servicios/'+related+'/'));
 assert(!/aggregateRating|reviewCount|streetAddress|latitude|longitude/.test(h));
 for(const x of hrefs(h).filter(x=>x.startsWith('tel:')))assert(['tel:+34670042626','tel:+34614789945'].includes(x));
 for(const x of hrefs(h).filter(x=>x.startsWith('https://wa.me/')))assert(['/34670042626','/34614789945'].includes(new URL(x).pathname));
 report.guides.push({route:guideRoute(g),sections:g.sections.length,faq:g.faq.length,ok:true});
}
assert.equal(towns.length,totalTowns);
for(const t of towns){
 const h=htmlFor(t.path);
 if(isCentral(t.provinceSlug)){assert(centralEditorial(t.provinceSlug,t.name)); assert(h.includes('id="caso-local"')); continue;}
 const displayName=getPriorityLocalContent(t.path)?.displayName||t.name;
 assert(h.includes('Antenas, porteros y otros servicios en '+displayName));
 let count=0;
 for(const id of ['tdt','parabolicas','amplificacion','porteros','videoporteros','electricidad','control-accesos']){
  const block=h.match(new RegExp('<article[^>]*id="servicio-'+id+'"[^>]*>([\\s\\S]*?)</article>'))?.[1]||'';
  assert(block.includes(serviceGuideLinks(id)),t.path+' '+id);
  count+=(block.match(/class="abaso-guide-link"/g)||[]).length;
 }
 assert.equal(count,8);report.townGuideLinks+=count;
}
const irun=htmlFor('/gipuzkoa/irun/');assert(irun.includes('id="tdt-francesa"'));assert(irun.includes('href="#tdt-francesa"'));
assert(htmlFor('/').includes('href="/servicios/danos-antena-portero-seguro/"'));
assert(!htmlFor('/gipuzkoa/eibar/').includes('id="tdt-francesa"'));
if(build.mode==='production'){
 const gpx=fs.readFileSync(root+'/sitemaps/gipuzkoa.xml','utf8');
 assert(gpx.includes('<loc>'+base+'/gipuzkoa/irun/</loc><lastmod>2026-12-03</lastmod>'));
 assert(gpx.includes('<loc>'+base+'/gipuzkoa/eibar/</loc><lastmod>2026-11-26</lastmod>'));
}
// Independent breadth-first traversal of actual HTML links, not the sitemap.
const routes=['/',...new Set(towns.map(t=>'/'+t.provinceSlug+'/')),...coverage.map(t=>t.path),...extraRoutes];
const set=new Set(routes),links=new Map(routes.map(route=>[route,hrefs(htmlFor(route)).map(h=>new URL(h,base+route)).filter(u=>u.origin===base).map(u=>u.pathname).filter(p=>set.has(p))]));
const distance=new Map([['/',0]]),queue=['/'];
for(let i=0;i<queue.length;i++){const p=queue[i];for(const next of links.get(p)||[]){if(distance.has(next))continue;distance.set(next,distance.get(p)+1);queue.push(next);}}
for(const r of routes)assert(distance.has(r)&&distance.get(r)<=2,'Ruta huérfana o lejana '+r);
// Keep editorial evidence in source data, not customer-facing blocks.
const publicSources=new Set(['www.ign.es','creativecommons.org','www.openstreetmap.org']);
// These links open the broadcasters' players; they are not source credits.
const broadcasterPlayers=new Map([
 ['/cantabria/astillero-el/', ['https://www.canalsur.es/television/directo-television/']],
 ['/toledo/illescas/', ['https://www.cmmplay.es/live/469/Television','https://www.telemadrid.es/emision-en-directo/']]
]);
let geographicCredits=0,osmCredits=0;
for(const route of routes){
 const h=htmlFor(route);
 const main=h.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
 const anchors=[...main.matchAll(/<a\b[^>]*\bhref="(https?:\/\/[^"]+)"[^>]*>/g)].map(m=>new URL(m[1]));
 const players=broadcasterPlayers.get(route)||[];
 const external=anchors.filter(url=>!['wa.me','antenasabaso.com'].includes(url.hostname)).map(url=>url.href);
 assert.deepEqual(external.sort(),[...players].sort(),route+' enlaces externos del contenido');
 assert(!/(?:Estimación OSRM|Referencias técnicas|class="tdt-sources")/.test(main),route+' texto de fuente visible');
 const footer=h.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1]||'';
 const ext=[...footer.matchAll(/<a\b[^>]*\bhref="(https?:\/\/[^"]+)"[^>]*>/g)].map(m=>new URL(m[1]).hostname).filter(host=>!['wa.me','antenasabaso.com'].includes(host));
 assert(ext.every(host=>publicSources.has(host)),route+' fuente no obligatoria en pie');
 const credit=(footer.match(/class="wrap footer-data-credits"/g)||[]).length;
 const geoProvince=provinces.find(p=>route.startsWith('/'+p.slug+'/'));
 assert.equal(credit,geoProvince?1:0,route+' crédito geográfico');
 if(credit){geographicCredits++;assert(footer.includes('Municipios IGN 2025')&&footer.includes('CC BY 4.0'));}
 if(geoProvince&&isCentral(geoProvince.slug)){osmCredits++;assert(footer.includes('© OpenStreetMap y colaboradores'));}else assert(!footer.includes('OpenStreetMap'),route);
}
report.geographicCredits=geographicCredits;report.osmCredits=osmCredits;
report.indexableRouteCount=routes.length;assert.equal(routes.length,districts.length+totalTowns+provinces.length+1+extraRoutes.length);report.maxDepth=Math.max(...distance.values());report.ok=true;
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/service-guides-build.json',JSON.stringify(report,null,2));
console.log('GUÍAS ABASO OK:',JSON.stringify(report));
