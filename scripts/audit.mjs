import fs from 'node:fs';
import path from 'node:path';
import services from '../content/services.json' with { type: 'json' };
import {nearestTowns} from './local-reception.mjs';
import {isCentral,centralEditorial,centralMeta} from './central-towns.mjs';
import {extraRoutes} from './service-guides.mjs';
import {getPriorityLocalContent} from './priority-local-content.mjs';
import {districts} from '../content/madrid-districts.mjs';
import { provinces, totalTowns } from '../content/municipios.mjs';
import { comarcaFor, townsInComarca, comarcaGroups } from '../content/comarcas.mjs';

const ROOT=path.resolve('dist');
const DOMAIN='https://antenasabaso.com';
const PHONE='670 042 626';
const PHRASE='Técnico en instalación, reparación y mantenimiento de antenas, porteros automáticos y videoporteros';
const errors=[], warnings=[];
const buildInfo=JSON.parse(fs.readFileSync(path.join(ROOT,'build-manifest.json'),'utf8'));
const production=buildInfo.mode==='production';
const requested=process.argv.includes('--production')?'production':(process.env.SITE_MODE||'preview');
const expectedMode=['deploy-preview','branch-deploy'].includes(process.env.CONTEXT)?'preview':requested;
if(buildInfo.mode!==expectedMode) errors.push('Modo generado distinto del solicitado');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const decode=s=>String(s).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const slugify=value=>String(value).toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const htmlFiles=walk(ROOT).filter(f=>f.endsWith('.html'));
const htmlByFile=new Map(htmlFiles.map(f=>[path.relative(ROOT,f).split(path.sep).join('/'),fs.readFileSync(f,'utf8')]));
const manifestFile=path.join(ROOT,'local-pages-manifest.json');
if(!fs.existsSync(manifestFile)) errors.push('Falta local-pages-manifest.json');
const searchManifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')):[];
const manifest=searchManifest.filter(p=>p.kind!=='district');
const districtManifest=searchManifest.filter(p=>p.kind==='district');
if(districts.length!==21||districtManifest.length!==districts.length||buildInfo.districts!==districts.length) errors.push('Inventario de distritos de Madrid incorrecto');
if(new Set(searchManifest.map(p=>p.path)).size!==searchManifest.length) errors.push('Buscador: ruta duplicada');
const expectedCounts={madrid:71,toledo:54,guadalajara:55,bizkaia:113,gipuzkoa:88,alava:51,burgos:371,cantabria:102,palencia:191,leon:211,navarra:272,valladolid:225};
const legalRoutes=new Set(['/aviso-legal/','/privacidad/','/cookies/']);
const expectedTownTotal=Object.values(expectedCounts).reduce((sum,n)=>sum+n,0);
if(totalTowns!==expectedTownTotal||manifest.length!==expectedTownTotal) errors.push(`Inventario alterado: esperado=${expectedTownTotal}, dataset=${totalTowns}, manifiesto=${manifest.length}`);
if(new Set(manifest.map(p=>p.path)).size!==manifest.length) errors.push('Manifiesto: rutas duplicadas');
for(const province of provinces){
  if(province.towns.length!==expectedCounts[province.slug]) errors.push(`${province.slug}: ${province.towns.length} municipios`);
  if(!htmlByFile.has(province.slug+'/index.html')) errors.push(`${province.slug}: falta página provincial`);
}
const comarcaTownSet=new Set();
for(const province of provinces){
  const groups=comarcaGroups[province.slug]||{};
  for(const towns of Object.values(groups)) for(const town of towns){
    const key=province.slug+'|'+town;
    if(comarcaTownSet.has(key)) errors.push(`Comarcas: municipio duplicado ${key}`);
    comarcaTownSet.add(key);
  }
  if(groups && Object.keys(groups).length){
    for(const town of province.towns) if(!comarcaFor(province.slug,town)) errors.push(`Comarcas: falta ${province.name} / ${town}`);
    if([...comarcaTownSet].filter(x=>x.startsWith(province.slug+'|')).length!==province.towns.length) errors.push(`Comarcas: cobertura incompleta en ${province.name}`);
  }
}

const titles=new Set(), metas=new Set(), canonicals=new Set();
const metadata=[];
let checkedLinks=0, checkedCrumbs=0, serviceContacts=0;
const similarityDocs=[];
const technicalProfiles=new Set();
const auxiliaryIntentLabels=['Resintonización TDT y canales UHD','Comprobar compatibilidad para TDT UHD','Ordenar canales y eliminar duplicados','Montaje de televisión en soporte de pared','Soporte fijo, inclinable o articulado para TV','Ordenar y canalizar cables detrás del televisor','Montaje de proyector en techo o pared','Instalación de pantalla de proyección','Cableado HDMI y señal entre equipos','Configuración de receptor TDT o satélite','Mover la televisión y preparar un nuevo punto','HDMI largo para bar u oficina','Distribuir una fuente HD a varias televisiones','Mejorar Wi‑Fi con puntos de acceso Reyee','Automatizar una puerta de portal'];
const auxiliaryIntentCounts=new Map(auxiliaryIntentLabels.map(label=>[label,0]));
const stripText=html=>decode(String(html).replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim().toLowerCase();
const shingles=(text,size=5)=>{const words=text.split(/\s+/).filter(Boolean);const set=new Set();for(let i=0;i<=words.length-size;i++) set.add(words.slice(i,i+size).join(' '));return set;};
const jaccard=(a,b)=>{let common=0;for(const x of a) if(b.has(x)) common++;const union=a.size+b.size-common;return union?common/union:0;};
function fileFor(url){
  const pathname=decodeURIComponent(url.pathname);
  return pathname.endsWith('/')?pathname.slice(1)+'index.html':pathname.slice(1);
}
for(const [rel,html] of htmlByFile){
  const route=rel==='index.html'?'/':'/'+rel.replace(/index\.html$/,'');
  const current=new URL(route,DOMAIN);
  const h1=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if(h1.length!==1) errors.push(`${rel}: debe existir exactamente un H1`);
  const expectedRobots=production && rel!=='404.html' ? (legalRoutes.has(route)?'noindex,follow':'index,follow') : 'noindex,nofollow';
  if(!html.includes(`<meta name="robots" content="${expectedRobots}">`)) errors.push(`${rel}: robots incorrecto para ${buildInfo.mode}`);
  for(const resource of [...html.matchAll(/(?:src|href)="(\/[^"?#]+\.(?:webp|png|ico|svg|css|js))[^" ]*"/g)]){
    if(!fs.existsSync(path.join(ROOT,resource[1].slice(1)))) errors.push(`${rel}: recurso ausente ${resource[1]}`);
  }
  if(/(?:src|url)=["']https?:|<iframe|googletagmanager|google-analytics|fbq\(/i.test(html)) errors.push(`${rel}: recurso o rastreo externo inesperado`);
  if(!html.includes('href="/favicon.svg"')) errors.push(`${rel}: falta favicon`);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  if(new Set(ids).size!==ids.length) errors.push(`${rel}: identificadores duplicados`);
  if(/\+ pueblo|\[localidad\]|Pueblos próximos|Sin puntuaciones inventadas/i.test(html)) errors.push(`${rel}: texto artificial o nota interna`);
  if(rel!=='404.html'){
    const titleMatches=[...html.matchAll(/<title>(.*?)<\/title>/g)];
    const descMatches=[...html.matchAll(/<meta name="description" content="([^"]*)"/g)];
    const canonMatches=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    const title=decode(titleMatches[0]?.[1]||'');
    const description=decode(descMatches[0]?.[1]||'');
    const canonical=decode(canonMatches[0]?.[1]||'');
    if(titleMatches.length!==1||descMatches.length!==1||canonMatches.length!==1) errors.push(`${rel}: title/description/canonical ausente o duplicado`);
    if(canonical!==current.href) errors.push(`${rel}: canonical no coincide con su URL: ${canonical}`);
    const isLegal=legalRoutes.has(route);
    const pagePhone=isCentral(route.split('/')[1])?'614 78 99 45':PHONE;
    const isNewGuide=['/servicios/instalacion-camaras-seguridad/','/servicios/camaras-fincas-sin-luz/','/servicios/instalacion-starlink/'].includes(route);
    if(!isLegal&&!isNewGuide&&!title.includes(pagePhone)) errors.push(`${rel}: title sin teléfono íntegro`);
    if(title.length>70) errors.push(`${rel}: revisar longitud editorial del title (${title.length})`);
    // Rango editorial del proyecto, no supuesto límite ni garantía de snippet de Google.
    if(description.length<105||description.length>180) errors.push(`${rel}: descripción fuera del rango editorial (${description.length})`);
    if(!isLegal&&!isNewGuide&&!description.includes(pagePhone)) errors.push(`${rel}: descripción sin teléfono`);
    if(!isLegal&&!isNewGuide&&description.indexOf(pagePhone)>165) errors.push(`${rel}: teléfono ausente o fuera de la descripción`);
    for(const [set,value,label] of [[titles,title,'title'],[metas,description,'description'],[canonicals,canonical,'canonical']]){
      if(set.has(value)) errors.push(`${rel}: ${label} duplicado`);
      set.add(value);
    }
    for(const [prop,value] of [['og:title',title],['og:description',description],['og:url',canonical]]){
      const matches=[...html.matchAll(new RegExp(`<meta property="${prop}" content="([^"]*)"`,'g'))];
      if(matches.length!==1||decode(matches[0]?.[1]||'')!==value) errors.push(`${rel}: ${prop} inconsistente`);
    }
    if(!legalRoutes.has(route)&&!html.includes(PHRASE)) errors.push(`${rel}: falta frase principal`);
    const jsonScripts=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if(jsonScripts.length!==1) errors.push(`${rel}: datos estructurados ausentes o duplicados`);
    try{
      const data=JSON.parse(jsonScripts[0]?.[1]||'');
      const graph=data['@graph']||[data];
      const page=graph.find(n=>['WebPage','CollectionPage'].includes(n['@type']));
      if(!page||page.url!==canonical||page.description!==description) errors.push(`${rel}: WebPage/CollectionPage inconsistente`);
      if(/aggregateRating|reviewCount/.test(JSON.stringify(data))) errors.push(`${rel}: valoración estructurada no acreditada`);
      const crumb=graph.find(n=>n['@type']==='BreadcrumbList');
      if(rel!=='index.html'){
        if(!crumb) errors.push(`${rel}: faltan breadcrumbs estructurados`);
        else{
          const items=crumb.itemListElement;
          const expected=['/',...current.pathname.split('/').filter(Boolean).map((_,i,parts)=>'/'+parts.slice(0,i+1).join('/')+'/')];
          if(items.length!==expected.length||items.some((it,i)=>it.position!==i+1||it.item!==DOMAIN+expected[i])) errors.push(`${rel}: breadcrumbs no coinciden con la ruta`);
          for(const item of items){
            if(!html.includes(`href="${new URL(item.item).pathname}"`)&&item.item!==current.href) errors.push(`${rel}: breadcrumb no visible ${item.item}`);
          }
          checkedCrumbs++;
        }
      }
    }catch(error){errors.push(`${rel}: JSON-LD inválido: ${error.message}`);}
    metadata.push({path:route,title,description,titleLength:title.length,descriptionLength:description.length,canonical});
  }
  for(const m of html.matchAll(/href="([^"]+)"/g)){
    const href=decode(m[1]);
    if(!href.startsWith('/')&&!href.startsWith('#')) continue;
    const target=new URL(href,current);
    if(target.origin!==DOMAIN) continue;
    const targetFile=fileFor(target);
    if(!fs.existsSync(path.join(ROOT,targetFile))) errors.push(`${rel}: destino inexistente ${href}`);
    if(target.hash&&htmlByFile.has(targetFile)){
      const id=decodeURIComponent(target.hash.slice(1));
      if(!htmlByFile.get(targetFile).includes(`id="${id}"`)) errors.push(`${rel}: ancla inexistente ${href}`);
    }
    checkedLinks++;
  }
}

const madridDirectory=htmlByFile.get('madrid/index.html')||'';
const heads=new Set(), bodies=new Set();
for(const d of districts){
  const page=htmlByFile.get(d.path.slice(1)+'index.html')||'';
  if(!districtManifest.some(m=>m.path===d.path&&m.name===d.name&&m.provinceSlug==='madrid'&&m.keywords===d.areas)) errors.push(d.path+': falta en el buscador');
  if(!madridDirectory.includes(`href="${d.path}"`)||!page.includes('href="/madrid/#distritos-madrid"')) errors.push(d.path+': distrito sin enlace de ida o vuelta');
  if(!page.includes('href="tel:+34614789945"')||!page.includes('https://wa.me/34614789945')||!page.includes('name="locationKind" value="district"')) errors.push(d.path+': contacto del distrito incorrecto');
  if(heads.has(d.heading)||bodies.has(d.diagnosis)||!page.includes(d.heading)||!page.includes(d.diagnosis)||!page.includes(d.prep)) errors.push(d.path+': falta texto propio');
  heads.add(d.heading);bodies.add(d.diagnosis);
}
for(const page of manifest){
  const html=htmlByFile.get(page.provinceSlug+'/'+page.slug+'/index.html');
  if(!html){errors.push(`Falta ${page.path}`);continue;}
  const localContent=getPriorityLocalContent(page.path);
  const displayName=localContent?.displayName||page.name;
  const meta=metadata.find(m=>m.path===page.path);
  if(!meta?.title.includes(displayName)||!meta.description.startsWith(`Antenista en ${displayName}, ${page.province}.`)) errors.push(`${page.path}: metadatos sin localidad real`);
  if(!html.includes(`<h1>Antenista en ${displayName}, ${page.province}</h1>`)) errors.push(`${page.path}: H1 local incorrecto`);
  if(isCentral(page.provinceSlug)){
    const entry=centralEditorial(page.provinceSlug,page.name), data=centralMeta(page.provinceSlug,page.name);
    const main=html.match(/<main class="local-page central-local-page"[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
    if(!entry||!data||!main.includes(entry.heading)||!main.includes('Desplazamiento desde San Sebastián de los Reyes'))errors.push(page.path+': falta guía propia o distancia');
    if(!Number.isFinite(data?.roadKm)||!Number.isFinite(data?.roadMinutes))errors.push(page.path+': falta ruta real');
    if(!main.includes('href="tel:+34614789945"')||!main.includes('https://wa.me/34614789945')||main.includes('tel:+34670042626')||main.includes('wa.me/34670042626'))errors.push(page.path+': contacto central incorrecto');
    if(!main.includes('id="frecuencias-tdt"')||!main.includes('class="tdt-table"')||!main.includes('name="province" value="'+page.province+'"'))errors.push(page.path+': falta frecuencia o provincia del formulario');
    for(const href of ['/servicios/instalacion-camaras-seguridad/','/servicios/camaras-fincas-sin-luz/','/servicios/instalacion-starlink/','/servicios/averias-electricas/'])if(!main.includes(href))errors.push(page.path+': guía no accesible '+href);
    const relatedBlock=main.match(/<div class="related-grid">([\s\S]*?)<\/div>/)?.[1]||'';
    const relatedLinks=[...relatedBlock.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
    const expectedNearby=nearestTowns(page.provinceSlug,page.name).map(x=>x.path);
    if(JSON.stringify(relatedLinks)!==JSON.stringify(expectedNearby))errors.push(page.path+': cercanos incorrectos');
    const dialog=html.match(/<dialog id="abaso-contact-dialog"[^>]*>([\s\S]*?)<\/dialog>/)?.[1]||'';
    if(!dialog.includes('href="tel:+34670042626"')||!dialog.includes('href="tel:+34614789945"')||!dialog.includes('https://wa.me/34614789945?text=')||!html.includes('data-zone-contact-open'))errors.push(page.path+': falta diálogo regional');
    const caseBlock=main.match(/<section class="central-case"[^>]*>([\s\S]*?)<\/section>/)?.[1]||'';
    if(!caseBlock.includes(entry.heading))errors.push(page.path+': contenido local ausente');
    // Uniqueness of actual paragraphs is asserted separately; compare locally useful text, not repeated layout or broadcast tables.
    continue;
  }
  for(const service of services){
    if(!html.includes(`<h3>${service.name} en ${displayName}</h3>`)) errors.push(`${page.path}: falta servicio local ${service.name}`);
    const card=html.match(new RegExp(`<article[^>]+id="servicio-${service.id}"[^>]*>([\\s\\S]*?)<\\/article>`))?.[1]||'';
    const href=decode(card.match(/href="([^"]+)"/)?.[1]||'');
    try{
      const url=new URL(href);
      const message=url.searchParams.get('text')||'';
      if(url.hostname!=='wa.me'||url.pathname!=='/34670042626'||(!message.includes(page.name)&&!message.includes(displayName))||!message.includes(service.name.toLowerCase())) errors.push(`${page.path}: consulta de ${service.id} sin contexto o contacto incorrecto`);
      serviceContacts++;
    }catch{errors.push(`${page.path}: falta consulta específica de ${service.id}`);}
  }
  if(!html.includes(`class="local-trust-strip"`)||!html.includes(`Experiencia</small><strong>20 años</strong>`)||!html.includes(`Ámbito</small><strong>${displayName}</strong>`)) errors.push(`${page.path}: falta franja local de confianza`);
  if(!html.includes(`Así planteamos una intervención en ${displayName}`)) errors.push(`${page.path}: falta proceso local`);
  if(localContent){
    const localHelp=html.match(/<section class="priority-local-section" id="ayuda-local">([\s\S]*?)<\/section>/)?.[1]||'';
    if(!localHelp.includes(localContent.heading)||!html.includes(localContent.intro)) errors.push(`${page.path}: falta contenido editorial propio`);
    if((localHelp.match(/class="priority-local-card"/g)||[]).length!==3) errors.push(`${page.path}: deben existir 3 comprobaciones locales`);
    if((localHelp.match(/<li>/g)||[]).length!==2) errors.push(`${page.path}: faltan los 2 datos para preparar el aviso`);
    if(localHelp.includes('{{')) errors.push(`${page.path}: dato técnico editorial sin resolver`);
    for(const link of localContent.links) if(!localHelp.includes(`href="${link.href}"`)) errors.push(`${page.path}: falta guía relacionada ${link.href}`);
    if(!localHelp.includes('href="#contacto"')) errors.push(`${page.path}: falta acceso a preparar la consulta`);
  }else{
    const prepBlock=html.match(/<section class="local-prep">([\s\S]*?)<\/section>/)?.[1]||'';
    if(!prepBlock.includes(`Qué datos ayudan a preparar el aviso en ${displayName}`)) errors.push(`${page.path}: falta preparación local del aviso`);
    if([...prepBlock.matchAll(/<li>/g)].length!==5) errors.push(`${page.path}: preparación local debe tener 5 datos útiles`);
  }
  const comarca=comarcaFor(page.provinceSlug,page.name);
  if(comarca){
    if(!html.includes(`<h2>${displayName} · ${comarca}</h2>`)||!html.includes(`pertenece a la comarca ${comarca}`)) errors.push(`${page.path}: falta contexto territorial/comarca`);
  }else if(!html.includes(`<h2>${displayName} · ${page.province}</h2>`)||!html.includes(`Esta página corresponde al servicio técnico en ${displayName}, ${page.province}`)) errors.push(`${page.path}: falta contexto territorial provincial`);
  const relatedTitle=`Pueblos cercanos a ${displayName}`;
  if(!html.includes(relatedTitle)) errors.push(`${page.path}: falta bloque de proximidad`);
  const relatedBlock=html.match(/<div class="related-grid">([\s\S]*?)<\/div>/)?.[1]||'';
  const relatedLinks=[...relatedBlock.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  const expectedNearby=nearestTowns(page.provinceSlug,page.name).map(x=>x.path);
  if(JSON.stringify(relatedLinks)!==JSON.stringify(expectedNearby)) errors.push(`${page.path}: cercanos incorrectos o desordenados`);
  for(const link of relatedLinks){
    if(!manifest.some(x=>x.path===link)||link===page.path) errors.push(`${page.path}: enlace cercano inválido: ${link}`);
  }
  if(!html.includes('id="frecuencias-tdt"')||!html.includes('class="tdt-table"')) errors.push(`${page.path}: faltan frecuencias TDT`);
  if(!html.includes(`Marcas que podemos revisar en ${displayName}`)) errors.push(`${page.path}: falta bloque local de marcas`);
  const technicalMatch=html.match(/<section class="local-technical-notes" data-technical-profile="([^"]+)">([\s\S]*?)<\/section>/);
  const technicalProfile=technicalMatch?.[1]||'';
  const technicalBlock=technicalMatch?.[2]||'';
  if(technicalProfile) technicalProfiles.add(technicalProfile);
  if(!localContent&&!technicalBlock.includes(displayName)) errors.push(`${page.path}: contenido técnico variable sin localidad`);
  const technicalCases=(technicalBlock.match(/<article>/g)||[]).length;
  if(!localContent&&(technicalCases<2||technicalCases>4)) errors.push(`${page.path}: contenido técnico variable debe tener entre 2 y 4 casos`);
  if(!localContent&&!technicalBlock.includes('class="local-decision-note"')) errors.push(`${page.path}: falta nota de decisión técnica`);
  const equipmentBlock=html.match(/<section class="local-equipment-showcase"[\s\S]*?<\/section>/)?.[0]||'';
  if(!equipmentBlock.includes(`Antenas y equipos que podemos revisar en ${displayName}`)) errors.push(`${page.path}: falta galería técnica local`);
  for(const label of ['Fagor Rhombus','Tegui · Telefonillo y placa Sfera','Televes · amplificación de vivienda','Parabólica, LNB y cableado']) if(!equipmentBlock.includes(label)) errors.push(`${page.path}: falta equipo visual ${label}`);
  if((equipmentBlock.match(/class="equipment-card /g)||[]).length!==4) errors.push(`${page.path}: la galería técnica debe tener 4 equipos`);
  const intentBlock=html.match(/<section class="local-intents">([\s\S]*?)<\/section>/)?.[1]||'';
  const intentCards=[...intentBlock.matchAll(/<article>/g)].length;
  const faqBlock=html.match(/<section class="local-faq">([\s\S]*?)<\/section>/)?.[1]||'';
  const faqCount=[...faqBlock.matchAll(/<details>/g)].length;
  if(!localContent&&intentCards!==4) errors.push(`${page.path}: deben existir 4 casos locales útiles`);
  if(!localContent&&faqCount!==3) errors.push(`${page.path}: deben existir 3 preguntas frecuentes locales`);
  let auxiliaryHere=0;
  for(const label of auxiliaryIntentLabels) if(intentBlock.includes(label)){ auxiliaryIntentCounts.set(label,auxiliaryIntentCounts.get(label)+1); auxiliaryHere++; }
  if(!localContent&&auxiliaryHere!==2) errors.push(`${page.path}: deben verse exactamente 2 servicios complementarios, encontrados ${auxiliaryHere}`);
  const localBudget=html.match(/<section class="section contact-section local-budget-section"[\s\S]*?<\/section>/)?.[0]||'';
  for(const option of ['Resintonización TDT y UHD','Montaje de TV en pared','Montaje de proyector y pantalla','Cableado HDMI y audiovisual','Configuración de receptor TDT/SAT']) if(!localBudget.includes(option)) errors.push(`${page.path}: formulario local sin servicio auxiliar ${option}`);
  if(!localContent&&(!intentBlock.includes(`Qué podemos revisar en ${displayName}`)||!faqBlock.includes(displayName))) errors.push(`${page.path}: bloque práctico/FAQ sin localidad real`);
  if(html.includes('<small>Bizkaia, Gipuzkoa y Álava</small>')) errors.push(`${page.path}: logo con subtítulo retirado`);
  const bar=html.match(/<div class="mobile-bar zone-contact-bar">([\s\S]*?)<\/div>/)?.[1]||'';
  const dialog=html.match(/<dialog id="abaso-contact-dialog"[^>]*>([\s\S]*?)<\/dialog>/)?.[1]||'';
  const currentZone=['madrid','toledo','guadalajara'].includes(page.provinceSlug)?'central':'north';
  const currentDigits=currentZone==='central'?'34614789945':'34670042626';
  const dialogHrefs=[...dialog.matchAll(/href="(https:\/\/wa\.me[^"]+)"/g)].map(x=>new URL(decode(x[1])));
  if(!bar.includes('href="#abaso-contactos"')||!bar.includes('data-zone-contact-open')||!html.includes('id="abaso-contactos"')||
    !dialogHrefs.some(url=>url.pathname==='/'+currentDigits&&[page.name,displayName].some(name=>url.searchParams.get('text')?.includes(name)))||
    ![...['34670042626','34614789945']].every(d=>dialog.includes('href="tel:+'+d+'"')&&dialogHrefs.some(url=>url.pathname==='/'+d))) errors.push(`${page.path}: contacto móvil regional incompleto o sin localidad`);
  const mainBlock=html.match(/<main class="local-page"[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
  let normalized=stripText(mainBlock);
  for(const value of [page.name,displayName,page.province,comarca,PHONE].filter(Boolean)) normalized=normalized.replaceAll(String(value).toLowerCase(),'{local}');
  normalized=normalized.replace(/\b\d+[a-z]?\b/g,'#');
  similarityDocs.push({path:page.path,set:shingles(normalized)});
}
// Indicador interno de coincidencia textual. No certifica originalidad ni evita penalizaciones de Google.
let highestSimilarity={score:0,a:'',b:''};
for(let i=0;i<similarityDocs.length;i++) for(let j=i+1;j<similarityDocs.length;j++){
  const score=jaccard(similarityDocs[i].set,similarityDocs[j].set);
  if(score>highestSimilarity.score) highestSimilarity={score,a:similarityDocs[i].path,b:similarityDocs[j].path};
  if(score>=0.97) errors.push(`Clon local extremo (${score.toFixed(3)}): ${similarityDocs[i].path} y ${similarityDocs[j].path}`); else if(score>=0.92) warnings.push(`Similitud local alta (${score.toFixed(3)}): ${similarityDocs[i].path} y ${similarityDocs[j].path}; revisar valor útil, no reescribir solo para bajar un porcentaje`);
}
if(technicalProfiles.size<8) errors.push(`Perfiles técnicos insuficientes: ${technicalProfiles.size}/8`);
for(const [label,count] of auxiliaryIntentCounts) if(count<100) errors.push(`Servicio auxiliar con poca presencia: ${label} (${count} pueblos)`);
for(const province of provinces){
  const html=htmlByFile.get(province.slug+'/index.html')||'';
  if(!html.includes('class="alpha-nav"')||!html.includes('class="alpha-group"')) errors.push(`${province.slug}: falta abecedario`);
  for(const town of province.towns){
    const href=`/${province.slug}/${slugify(town)}/`;
    if(!html.includes(`href="${href}"`)) errors.push(`${province.slug}: municipio sin enlace provincial ${town}`);
  }
  for(const town of province.towns){
    const item=manifest.find(x=>x.name===town&&x.provinceSlug===province.slug);
    if(!item||!html.includes(`href="${item.path}"`)) errors.push(`${province.slug}: falta enlace a ${town}`);
  }
}

for(const route of legalRoutes){
  const rel=route.slice(1)+'index.html';
  const html=htmlByFile.get(rel)||'';
  if(!html) errors.push(`Legal: falta ${route}`);
  if(!html.includes('class="legal-page"')) errors.push(`Legal: diseño legal ausente en ${route}`);
  if(!html.includes('href="/aviso-legal/"')||!html.includes('href="/privacidad/"')||!html.includes('href="/cookies/"')) errors.push(`Legal: navegación incompleta en ${route}`);
}
const home=htmlByFile.get('index.html')||'';
for(const forbidden of [/Antenistas en Bizkaia,\s*Gipuzkoa y Álava/i,/Instalador autorizado/i,/\b11024\b/,/\b1104\b/]){
  if(forbidden.test(home)) errors.push(`Portada: conserva texto retirado ${forbidden}`);
}
for(const [rel,html] of htmlByFile){
  for(const forbidden of [/Instalador autorizado/i,/\b11024\b/,/\b1104\b/]){
    if(forbidden.test(html)) errors.push(`${rel}: conserva acreditación/código retirado ${forbidden}`);
  }
}
for(const slug of ['burgos','cantabria']){
  if(!home.includes(`data-province="${slug}"`) || !home.includes(`href="/${slug}/"`)) errors.push(`Portada: ${slug} no está visible en la cobertura local`);
}
if(/<style\b/i.test(home)) errors.push('Portada: quedan estilos inline; deben vivir en styles.css');
if(/<script\s+src="\/script\.js"/i.test(home)) errors.push('Portada: queda JS de scroll redundante');

if(/SERVICIO \+ PUEBLO|\+ pueblo|Antenista en pueblos|Busca tu pueblo/i.test(home)) errors.push('Portada: texto SEO artificial');
for(const province of provinces) if(!home.includes(`href="/${province.slug}/"`)) errors.push(`Portada: falta ${province.slug}`);
for(const target of ['#servicio-tdt','#servicio-parabolicas','#servicio-porteros','#servicio-cobertura-movil','#averias-electricas','#servicio-control-accesos']){
  if(!home.includes(`href="${target}"`)) errors.push(`Hero: falta acceso ${target}`);
}
const featuredBlocks=[...home.matchAll(/<article class="town-province" data-province="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
if(featuredBlocks.length!==provinces.length) errors.push('Portada: faltan provincias destacadas');
const featuredProvinces=new Set();
let featuredCount=0;
for(const [,slug,block] of featuredBlocks){
  const province=provinces.find(p=>p.slug===slug);
  if(!province||featuredProvinces.has(slug)){errors.push(`Portada: provincia desconocida o duplicada ${slug}`);continue;}
  featuredProvinces.add(slug);
  const visibleList=block.match(/<ul class="town-quick-links"[^>]*>([\s\S]*?)<\/ul>/)?.[1]||'';
  const extraList=block.match(/<ul class="town-quick-links town-quick-links-extra"[^>]*>([\s\S]*?)<\/ul>/)?.[1]||'';
  const visibleLinks=[...visibleList.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  const extraLinks=[...extraList.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  const links=[...visibleLinks,...extraLinks];
  if(visibleLinks.length!==6) errors.push(`Portada ${slug}: deben existir seis localidades visibles`);
  if(extraLinks.length!==14) errors.push(`Portada ${slug}: el desplegable debe contener catorce localidades`);
  if(links.length!==20||new Set(links).size!==20) errors.push(`Portada ${slug}: la selección debe conservar veinte localidades distintas`);
  if(!block.includes('class="town-more"')||!block.includes('Ver más pueblos')||!block.includes('aria-hidden="true">+</span>')) errors.push(`Portada ${slug}: falta desplegable + de pueblos`);
  for(const href of links) if(!manifest.some(p=>p.path===href&&p.provinceSlug===slug)) errors.push(`Portada ${slug}: destino inválido ${href}`);
  if(!block.includes(`class="town-all" href="/${slug}/"`)||!block.includes(`Ver los ${province.towns.length} municipios`)) errors.push(`Portada ${slug}: listado completo incoherente`);
  if(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<a\b/i.test(block)) errors.push(`Portada ${slug}: enlaces anidados`);
  featuredCount+=links.length;
}

const equipmentSection=home.match(/<section class="home-equipment" id="equipos"[\s\S]*?<\/section>/)?.[0]||'';
if(!equipmentSection) errors.push('Portada: falta bloque visual de equipos');
else{
  for(const label of ['ANTENA TDT · ALTA GANANCIA','TEGUI · SERIE 8 / LÍNEA 2000','No todas las instalaciones necesitan el mismo equipo','Ikusi','familia Flash','Medición','TDT + SAT','Garantía']) if(!equipmentSection.includes(label)) errors.push(`Portada equipos: falta ${label}`);
  for(const asset of ['/assets/equipment/ikusi-flash-hdtf-c48v.jpg','/assets/equipment/tegui-serie-8-374794.jpg']) if(!equipmentSection.includes(`src="${asset}"`)) errors.push(`Portada equipos: falta recurso ${asset}`);
  if(/<img\b[^>]*src="https?:\/\//i.test(equipmentSection)) errors.push('Portada equipos: imagen externa no permitida');
  for(const file of ['ikusi-flash-hdtf-c48v.jpg','tegui-serie-8-374794.jpg']){
    const full=path.join(ROOT,'assets','equipment',file);
    if(!fs.existsSync(full)||fs.statSync(full).size<5000) errors.push(`Portada equipos: asset local inválido ${file}`);
  }
}
if(home.indexOf('id="equipos"')<home.indexOf('id="servicios"')) errors.push('Portada: servicios debe aparecer antes de equipos');
if(home.includes('class="coverage-list"')) errors.push('Portada: no debe repetir un segundo listado largo de provincias tras el directorio de pueblos');
const workflow=home.match(/<section class="section coverage home-workflow" id="confianza"[\s\S]*?<\/section>/)?.[0]||'';
if(!workflow||!workflow.includes('Diagnóstico antes de cambiar equipos')||!workflow.includes('03 · RESOLVER')) errors.push('Portada: bloque Cómo trabajamos incompleto');

const brandSections=[...home.matchAll(/<section class="abaso-brands" id="marcas"[^>]*>([\s\S]*?)<\/section>/g)];
if(brandSections.length!==1) errors.push('Portada: sección de marcas ausente o duplicada');
const brandSection=brandSections[0]?.[1]||'';
const expectedBrands={antenas:['Televés','Alcad','Ikusi','Fagor','Rover','EK','FTE Maximal','Fringe'],porteros:['Fermax','Tegui','Golmar','Comelit','Bticino','Legrand','Fringe','Galak'],camaras:['Hikvision','Dahua','Nivian','Uniview','EZVIZ']};
const brandFamilies=[...brandSection.matchAll(/<article class="abaso-brand-family" data-brand-family="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
if(brandFamilies.length!==3) errors.push('Marcas: faltan familias');
const foundFamilies=new Set();
for(const [,family,block] of brandFamilies){
  if(!expectedBrands[family]||foundFamilies.has(family)){errors.push(`Marcas: familia incorrecta ${family}`);continue;}
  foundFamilies.add(family);
  const list=[...block.matchAll(/<li>([^<]+)<\/li>/g)].map(m=>m[1].trim());
  if(list.length!==expectedBrands[family].length||new Set(list).size!==list.length) errors.push(`Marcas ${family}: cantidades incorrectas`);
  for(const brand of expectedBrands[family]) if(!list.includes(brand)) errors.push(`Marcas ${family}: falta ${brand}`);
}
if(!brandSection.includes('Porteros automáticos y videoporteros')) errors.push('Marcas: denominación de porteros incompleta');
if(/<a\b|<button\b|<img\b|servicio (?:t[eé]cnico )?oficial|distribuidor oficial|partner oficial|aggregateRating|reviewCount/i.test(brandSection)) errors.push('Marcas: enlaces o afiliación no autorizada');
if(home.indexOf('id="marcas"')<home.indexOf('id="servicios"')) errors.push('Marcas antes de servicios');
for(const title of ['Instalación y reparación de antenas','Porteros automáticos','Averías eléctricas, apagones y diferenciales','Controles de acceso RFID y MIFARE','Pide presupuesto sin compromiso']) if(!home.includes(title)) errors.push(`Portada: falta contenido ${title}`);
if(!home.includes('data-budget-form')||!home.includes('name="service"')||!home.includes('name="province"')||!home.includes('name="town"')||!home.includes('name="problem"')) errors.push('Portada: formulario de presupuesto WhatsApp incompleto');
for(const option of ['HDMI largo para bar u oficina','Distribución COFDM HD','Wi-Fi con puntos de acceso','Cerradura eléctrica de portero','Motor para puerta de portal','Avería eléctrica o apagón','Diferencial que salta o no sube','Cambio de automático o diferencial','Control de acceso RFID y MIFARE','Llaveros: alta, baja o avería']) if(!home.includes(`<option value="${option}">`)) errors.push(`Portada: formulario sin servicio ${option}`);
const homeFooter=home.match(/<footer class="footer">([\s\S]*?)<\/footer>/)?.[1]||'';
for(const province of provinces) if(!homeFooter.includes(`href="/${province.slug}/"`)) errors.push(`Pie: falta provincia ${province.name}`);
if(!homeFooter.includes('Antes de llamar')||!homeFooter.includes('Preparar presupuesto por WhatsApp')) errors.push('Pie: falta ayuda práctica o acceso a presupuesto');
if(!home.includes('class="review-meter"')||!home.includes('PROMAX')||home.includes('★★★★★')) errors.push('Portada: franja técnica de confianza incorrecta');
for(const href of ['/aviso-legal/','/privacidad/','/cookies/']) if(!home.includes(`href="${href}"`)) errors.push(`Portada: falta enlace legal ${href}`);
if(!home.includes('data-cookie-notice')||!home.includes('data-cookie-dismiss')) errors.push('Portada: falta aviso informativo de cookies');
if(!home.includes('property="og:image"')||!home.includes('name="twitter:card"')) errors.push('Portada: faltan metadatos sociales de cierre');
if(!home.includes('<b>20</b> Años de experiencia')||!home.includes('20 años de experiencia')) errors.push('Portada: falta experiencia acreditada en la web anterior');
const gallery=home.match(/<section class="service-gallery"[\s\S]*?<\/section>/)?.[0]||'';
const galleryFigures=[...gallery.matchAll(/<figure class="gallery-item/g)].length;
const galleryImages=[...gallery.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
if(galleryFigures!==6||galleryImages.length!==6) errors.push('Galería: deben existir 6 imágenes de servicio');
if(galleryImages.some(img=>! /loading="lazy"/.test(img)||! /alt="[^"]+"/.test(img))) errors.push('Galería: imágenes sin lazy loading o alt descriptivo');
for(const asset of ['parabolica-realista.webp','cobertura-4g5g-realista.webp','amplificacion-distribucion.webp']){
  if(!fs.existsSync(path.join(ROOT,'assets','gallery',asset))) errors.push(`Galería: falta recurso local ${asset}`);
}
for(const label of ['Antenas TDT','Parabólicas','Porteros y videoporteros','Cobertura móvil 4G/5G','Amplificación y distribución','Reparaciones eléctricas']){
  if(!gallery.includes(`<strong>${label}</strong>`)) errors.push(`Galería: falta bloque ${label}`);
}

const sourceCss=fs.readFileSync(path.resolve('styles.css'),'utf8');
for(const stale of ['hero-phone-focus','local-seo-','province-strip','province-grid','brand-roof','brand-antenna','brand-wave','btn-secondary','btn-outline-light']){
  if(sourceCss.includes(stale)) errors.push(`CSS: queda selector huérfano ${stale}`);
}
const faviconFile=path.join(ROOT,'favicon.svg');
if(!fs.existsSync(faviconFile)) errors.push('Falta favicon.svg');
else{
  const favicon=fs.readFileSync(faviconFile,'utf8');
  if(!favicon.includes('viewBox="0 0 128 128"')||!favicon.includes('<title>Antenas Abaso</title>')) errors.push('Favicon no cuadrado o sin identidad');
  const geometry=[...home.match(/<svg\b[^>]*data-logo="parabolica"[^>]*>[\s\S]*?<\/svg>/)?.[0]?.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)||[]].map(m=>m[1]);
  if(!geometry.length||geometry.some(d=>!favicon.includes(`d="${d}"`))) errors.push('Favicon no procede del logo aprobado');
}
const robots=fs.readFileSync(path.join(ROOT,'robots.txt'),'utf8');
const headers=fs.readFileSync(path.join(ROOT,'_headers'),'utf8');
if(!/^Allow:\s*\/$/mi.test(robots)||/^Disallow:\s*\/$/mi.test(robots)) errors.push('robots.txt impide rastrear las instrucciones');
if(production){
  if(/X-Robots-Tag:\s*noindex/i.test(headers)) errors.push('Producción conserva noindex global');
  if(fs.existsSync(path.join(ROOT,'preview-manifest.json'))) errors.push('Manifiesto preview en producción');
  const sitemapIndex=fs.readFileSync(path.join(ROOT,'sitemap.xml'),'utf8');
  const sitemapLocs=[...sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
  const expectedSitemaps=[
    `${DOMAIN}/sitemaps/principal.xml`,
    ...provinces.map(province=>`${DOMAIN}/sitemaps/${province.slug}.xml`)
  ];
  if(!sitemapIndex.includes('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')||
     sitemapLocs.length!==expectedSitemaps.length||
     new Set(sitemapLocs).size!==sitemapLocs.length||
     expectedSitemaps.some(url=>!sitemapLocs.includes(url))||
     sitemapLocs.some(url=>!expectedSitemaps.includes(url))) errors.push('Índice de sitemaps provincial incompleto o incoherente');
  const sitemapDir=path.join(ROOT,'sitemaps');
  if(!fs.existsSync(sitemapDir)) errors.push('Falta directorio de sitemaps');
  const allSitemapUrls=[];
  const principalFile=path.join(sitemapDir,'principal.xml');
  if(!fs.existsSync(principalFile)) errors.push('Falta sitemap principal');
  else{
    const principal=fs.readFileSync(principalFile,'utf8');
    const urls=[...principal.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
    const expectedMain=['/',...extraRoutes].map(route=>DOMAIN+route);
    if(urls.length!==expectedMain.length||new Set(urls).size!==urls.length||expectedMain.some(u=>!urls.includes(u))) errors.push('Sitemap principal debe contener portada e inventario exacto de servicios');
    allSitemapUrls.push(...urls);
  }
  for(const province of provinces){
    const file=path.join(sitemapDir,`${province.slug}.xml`);
    if(!fs.existsSync(file)){errors.push(`Falta sitemap de ${province.slug}`);continue;}
    const xml=fs.readFileSync(file,'utf8');
    const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
    const expectedProvince=[
      `${DOMAIN}/${province.slug}/`,
      ...searchManifest.filter(page=>page.provinceSlug===province.slug).map(page=>`${DOMAIN}${page.path}`)
    ];
    if(urls.length!==expectedProvince.length||
       new Set(urls).size!==urls.length||
       urls.some(url=>!expectedProvince.includes(url))||
       expectedProvince.some(url=>!urls.includes(url))) errors.push(`Sitemap ${province.slug} no coincide con sus ${expectedProvince.length} URLs`);
    allSitemapUrls.push(...urls);
  }
  const expected=metadata.filter(m=>!legalRoutes.has(m.path)).map(m=>m.canonical);
  const expectedIndexable=districts.length+totalTowns+provinces.length+1+extraRoutes.length;
  if(allSitemapUrls.length!==expectedIndexable||
     new Set(allSitemapUrls).size!==allSitemapUrls.length||
     allSitemapUrls.some(u=>!expected.includes(u))||
     expected.some(u=>!allSitemapUrls.includes(u))) errors.push(`Sitemaps no coinciden con las ${expectedIndexable} URLs indexables`);
  if(!robots.includes(`Sitemap: ${DOMAIN}/sitemap.xml`)) errors.push('robots.txt no declara sitemap');
  const redirects=fs.readFileSync(path.join(ROOT,'_redirects'),'utf8');
  if(!redirects.includes('/index.html / 301!')||/\/\*\s+\/index\.html\s+200/.test(redirects)) errors.push('Redirecciones incorrectas');
}else{
  if(!/X-Robots-Tag:\s*noindex, nofollow/i.test(headers)) errors.push('Preview sin noindex HTTP');
  if(fs.existsSync(path.join(ROOT,'sitemap.xml'))||fs.existsSync(path.join(ROOT,'_redirects'))) errors.push('Preview con configuración de producción');
}
const assetSources=JSON.parse(fs.readFileSync('assets/gallery/sources.json','utf8'));
for(const item of assetSources){
  if(!fs.existsSync(path.join(ROOT,item.file.slice(1)))) errors.push(`Falta imagen original local: ${item.file}`);
  if(!home.includes(item.file)) errors.push(`La portada no utiliza la imagen local: ${item.file}`);
}
if(/https?:\/\/www\.antenasabaso\.com\/img\//.test(home+sourceCss)) errors.push('Quedan imágenes dependientes de la web antigua');
for(const alias of ['Home','Antenas','videoportero','electricidad','formulario']) if(!home.includes(`id="${alias}"`)) errors.push(`Falta ancla histórica ${alias}`);
const expectedHtmlFiles=districts.length+expectedTownTotal+provinces.length+1+legalRoutes.size+1+extraRoutes.length; // locales + provincias + portada + legales + 404
if(htmlFiles.length!==expectedHtmlFiles) errors.push(`HTML=${htmlFiles.length}; esperados ${expectedHtmlFiles}`);
const siteJsFile=path.join(ROOT,'site.js');
if(!fs.existsSync(siteJsFile)) errors.push('Falta site.js');
else{
  const js=fs.readFileSync(siteJsFile,'utf8');
  if(!js.includes('antenas-abaso-cookie-info-v1')||!js.includes('data-cookie-dismiss')) errors.push('site.js: gestión del aviso de cookies incompleta');
  if(!js.includes('data-budget-form')||!js.includes('34670042626')||!js.includes('34614789945')) errors.push('site.js: formulario de presupuesto WhatsApp incompleto');
}

if(warnings.length){
  console.warn(`AUDITORÍA ABASO AVISOS (${warnings.length})`);
  for(const warning of warnings.slice(0,100)) console.warn('- '+warning);
}
if(errors.length){
  console.error(`AUDITORÍA ABASO FALLIDA (${errors.length})`);
  for(const error of errors.slice(0,200)) console.error('- '+error);
  process.exit(1);
}
const lengths=metadata.map(m=>m.descriptionLength);
console.log(`AUDITORÍA ABASO OK: ${manifest.length} páginas locales + 3 páginas legales, ${canonicals.size} canonicals y metas únicos, descripciones de ${Math.min(...lengths)}-${Math.max(...lengths)} caracteres, ${checkedCrumbs} breadcrumbs, ${checkedLinks} enlaces/anclas válidos, ${serviceContacts} consultas por servicio/localidad y ${featuredCount} accesos de portada. Similitud local máxima ${highestSimilarity.score.toFixed(3)} (${highestSimilarity.a} / ${highestSimilarity.b}). Modo ${buildInfo.mode}; recursos locales, comarca, robots, sitemap según modo, cookies informativas, galería y favicon comprobados. Datos fiscales del titular incompletos; revisión editorial SEO pendiente.`);
