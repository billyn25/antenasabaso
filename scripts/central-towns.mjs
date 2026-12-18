/** Centro: fichas editoriales compactas, con una necesidad concreta y enlaces
 * a las guías existentes. No se reciclan tarjetas ni bloques locales del Norte. */
import metadata from '../content/central-metadata.json' with {type:'json'};
import entries from '../content/central-editorial.json' with {type:'json'};
import {illescasCaseId,renderIllescasReception} from './illescas-tdt.mjs';
export const centralSlugs = new Set(['madrid','toledo','guadalajara']);
export const isCentral = slug => centralSlugs.has(slug);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const byTown=new Map(entries.map(e=>[normalize(e.province)+'/'+normalize(e.municipality),e]));
const serviceLinks=[
 ['Antenas TDT y averías de señal','/servicios/reparacion-antenas-tdt/'],
 ['Antenas colectivas','/servicios/antenas-colectivas/'],
 ['Parabólicas y televisión por satélite','/servicios/antenas-parabolicas/'],
 ['Porteros y videoporteros','/servicios/videoporteros/'],
 ['Averías eléctricas, diferenciales y apagones','/servicios/averias-electricas/'],
 ['Cámaras en viviendas, comercios y garajes','/servicios/instalacion-camaras-seguridad/'],
 ['Cámaras 4G y solares para fincas','/servicios/camaras-fincas-sin-luz/'],
 ['Instalación de Starlink','/servicios/instalacion-starlink/'],
 ['Llaveros RFID y accesos','/servicios/control-accesos-rfid-mifare/']
];
export function centralEditorial(province,town){ return byTown.get(province+'/'+normalize(town)); }
export function centralMeta(province,town){return metadata[province]?.[town];}
export function centralLinks(){return serviceLinks.map(([label,url])=>`<a href="${url}">${esc(label)} <span aria-hidden="true">→</span></a>`).join('');}
const themes={
 madrid:{head:'Instalaciones en edificios, viviendas y urbanizaciones',paragraph:'La zona centro se organiza desde San Sebastián de los Reyes. Para los trabajos en comunidades conviene concretar el portal y las viviendas afectadas; en un chalet, los puntos de televisión, el lugar de montaje de cámaras y el acceso a Internet. En zonas rurales se valora el suministro eléctrico y la cobertura antes de elegir cámaras 4G o conexión por satélite.'},
 toledo:{head:'Instalaciones en cascos urbanos, urbanizaciones y viviendas aisladas',paragraph:'En una vivienda habitada de forma permanente y en una finca que se usa por temporadas no se plantean igual la televisión, el acceso a Internet o la videovigilancia. Indica si existe corriente, qué conexión hay disponible y si necesitas aviso en el móvil o grabación. Desde San Sebastián de los Reyes se confirma el desplazamiento según dirección y disponibilidad.'},
 guadalajara:{head:'Instalaciones en núcleos urbanos y terrenos dispersos',paragraph:'Tanto una comunidad del corredor del Henares como una casa aislada necesitan una solución ajustada a su edificio. En una finca sin red eléctrica se estudian las opciones de energía, cobertura y almacenamiento; en una comunidad se identifica si la incidencia afecta a un acceso, un portal o varios vecinos. El equipo de zona centro sale desde San Sebastián de los Reyes.'}
};
export function renderCentralProvinceIntro(province){const x=themes[province.slug];return `<section class="central-province-panel" id="servicios-centro"><div class="wrap"><span class="eyebrow">Cobertura zona centro</span><h2>${esc(x.head)}</h2><p>${esc(x.paragraph)}</p><nav class="central-guide-links" aria-label="Guías técnicas">${centralLinks()}</nav></div></section>`;}
function linkFor(entry){
 const s=String(entry.service||'').toLowerCase();
 const topic=String(entry.heading||'').toLowerCase();
 if(s.includes('starlink')){const anchor=/obst[aá]cul|[aá]rbol|cubierta|tejado/.test(topic)?'visibilidad':/wifi|habitaci[oó]n|router/.test(topic)?'wifi-interior':/energ[ií]a|sin luz|bater[ií]a/.test(topic)?'energia':'internet-rural';return [serviceLinks[7][0],serviceLinks[7][1]+'#'+anchor];}
 if(/solar|finca|4g|sin.luz|sin electricidad/.test(s+' '+topic)&&/cam|video|vigilan/.test(s))return serviceLinks[6];
 if(/cam|cctv|vigilan/.test(s)){const a=/coaxial|anal[oó]gic/.test(topic)?'analogico-coaxial':/dvr|nvr|grabador/.test(topic)?'dvr-nvr':/sin wifi|sin internet/.test(topic)?'garaje-sin-wifi':/garaje|comunidad/.test(topic)?'garajes-comunidades':/poe|cable|wifi/.test(topic)?'poe-wifi':'viviendas';return [serviceLinks[5][0],serviceLinks[5][1]+'#'+a];}
 if(/elect|apag|difer|autom[aá]tico/.test(s)&&!s.includes('portero')){const anchor=/diferencial/.test(topic)?'diferencial':/magnetot|automático/.test(topic)?'automaticos':/potencia|contador/.test(topic)?'potencia-contratada':/enchufe|luz|alumbrado/.test(topic)?'enchufes-alumbrado':'apagones';return [serviceLinks[4][0],serviceLinks[4][1]+'#'+anchor];}
 if(/portero|interfono/.test(s))return serviceLinks[3];
 if(/sat[eé]lite|parab[oó]lica/.test(s))return serviceLinks[2];
 if(/colectiv|cabecera/.test(s+' '+topic))return serviceLinks[1];
 if(s.includes('amplificacion'))return ['Amplificadores y tomas de televisión','/servicios/amplificadores-antena/'];
 if(/rfid|llavero|acceso/.test(s))return serviceLinks[8];
 return serviceLinks[0];
}
export function renderCentralTown(province,town,app){
 const editorial=centralEditorial(province.slug,town), data=centralMeta(province.slug,town);
 if(!editorial||!data)throw Error('Falta contenido propio o datos de desplazamiento: '+province.slug+'/'+town);
 const route=`/${province.slug}/${normalize(town)}/`;
 const illescas=route==='/toledo/illescas/';
 const heading=editorial.heading, paragraphs=editorial.paragraphs;
 if(!heading||paragraphs?.length<2)throw Error('Ficha editorial incompleta '+route);
 const guide=linkFor(editorial);
 const shortTitle=`Antenista en ${town} | ${app.phone}`;
 const title=(`Antenas y servicios técnicos en ${town} | ${app.phone}`).length<=70?`Antenas y servicios técnicos en ${town} | ${app.phone}`:shortTitle;
 const base=`Antenista en ${town}, ${province.name}. `;
 let description=base+heading+'. Antenas, cámaras y asistencia técnica. '+app.phone+'.';
 if(description.length>176||description.length<105||description.indexOf(app.phone)>165) description=base+'Antenas, cámaras, averías eléctricas, porteros y Starlink. '+app.phone+'.';
 const road=Number.isFinite(data.roadKm)&&Number.isFinite(data.roadMinutes);
 const km=road?Math.round(data.roadKm):Math.round(data.distanceKm);
 const time=road?Math.round(data.roadMinutes):null;
 const distance=km===0?'0 km · Municipio de salida':road?`Aprox. ${km} km por carretera · ${Math.max(1,time)} min de conducción estimada`:`Aprox. ${km} km en línea recta`;
 const structured=app.structured(title,description,route,town,province);
 const html=`${app.head(title,description,route,structured)}<body>${app.header()}<main class="local-page central-local-page" id="contenido"><nav class="wrap breadcrumb" aria-label="Ruta"><a href="/">Inicio</a><span>/</span><a href="/${province.slug}/">${esc(province.name)}</a><span>/</span><span aria-current="page">${esc(town)}</span></nav><section class="local-hero"><div class="wrap local-hero-grid"><div><span class="eyebrow">Zona centro · ${esc(province.name)}</span><h1>Antenista en ${esc(town)}, ${esc(province.name)}</h1><p class="hero-statement">${esc(app.phrase)}</p><p class="local-lead">Antenas, cámaras de seguridad, averías eléctricas, porteros, videoporteros e instalación de Starlink. Indícanos qué necesitas y dónde.</p><div class="hero-actions"><a class="btn btn-primary" href="${app.tel()}">Llamar ${app.phone}</a><a class="btn btn-whatsapp" href="${esc(app.wa('Hola, necesito asistencia técnica en '+town+', '+province.name+'.'))}">WhatsApp</a></div><nav class="local-shortcuts" aria-label="Información local">${illescas?`<a href="#${illescasCaseId}">CMM y Telemadrid</a>`:''}<a href="#caso-local">Caso y solución técnica</a><a href="#frecuencias-tdt">Frecuencias TDT</a><a href="#pueblos-cercanos">Localidades próximas</a></nav></div><aside class="local-contact central-distance"><small>Desplazamiento desde San Sebastián de los Reyes</small><strong>${esc(distance)}</strong><p>Distancia y tiempo aproximados por carretera.</p><a href="#contacto">Preparar consulta →</a></aside></div></section>${illescas?renderIllescasReception():''}<section class="central-case" id="caso-local"><div class="wrap central-case-grid"><article><span class="eyebrow">Orientación técnica local</span><h2>${esc(heading)}</h2>${paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}<a class="central-case-link" href="${guide[1]}">${esc(guide[0])} →</a></article><aside class="central-guide-aside"><h3>Otros servicios disponibles</h3><nav class="central-guide-links" aria-label="Servicios y guías">${serviceLinks.filter(x=>x[1]!==guide[1].split('#')[0]).map(([label,url])=>`<a href="${url}">${esc(label)} <span aria-hidden="true">→</span></a>`).join('')}</nav></aside></div></section>${app.capitalLink||''}${app.budget(province,town)}${app.reception(province,town)}${app.nearby(province,town)}</main>${app.footer(town)}</body></html>`;
 return html;
}
