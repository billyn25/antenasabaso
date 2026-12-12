import {districts} from '../content/madrid-districts.mjs';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const directory='/madrid/#distritos-madrid';
const featured=['san-blas-canillejas','villaverde','puente-de-vallecas','villa-de-vallecas','carabanchel','hortaleza'];
const links={
  portero:['Porteros y videoporteros','/servicios/videoporteros/'],
  tdt:['Diagnóstico de problemas de TDT','/servicios/reparacion-antenas-tdt/'],
  colectiva:['Cómo se revisa una antena colectiva','/servicios/antenas-colectivas/'],
  acceso:['Llaveros y control de accesos','/servicios/control-accesos-rfid-mifare/'],
  electricidad:['Averías eléctricas y protecciones','/servicios/averias-electricas/'],
  camaras:['Cámaras en garajes y comunidades','/servicios/instalacion-camaras-seguridad/#garajes-comunidades'],
  sat:['Parabólicas y recepción por satélite','/servicios/antenas-parabolicas/'],
};

export const districtSearchEntries=districts.map(({name,slug,path,areas})=>({
  name,slug,path,province:'Madrid',provinceSlug:'madrid',kind:'district',keywords:areas
}));

export function renderMadridDistrictDirectory(){
  const sorted=[...districts].sort((a,b)=>a.name.localeCompare(b.name,'es'));
  return `<section class="province-quick-links madrid-district-directory" id="distritos-madrid" aria-labelledby="distritos-titulo"><div class="wrap"><span class="eyebrow">Madrid capital</span><h2 id="distritos-titulo">Antenas y porteros por distrito</h2><p>Elige tu zona para ver qué comprobaciones ayudan a localizar la avería. Vallecas cuenta con dos fichas, Puente y Villa, para encontrar el acceso correcto.</p><nav class="district-links" aria-label="Distritos de Madrid capital">${sorted.map(d=>`<a href="${d.path}">${esc(d.name)} <span aria-hidden="true">→</span></a>`).join('')}</nav><a class="province-back" href="#municipios-provincia">Consultar también los municipios de Madrid →</a></div></section>`;
}
export function renderMadridCapitalLink(){
  return `<p class="district-directory-link"><a class="province-back" href="${directory}">Ver los 21 distritos de Madrid capital →</a></p>`;
}

export function renderMadridDistrict(d,app){
  const title=`Antenas y porteros en ${d.name} | ${app.phone}`;
  const description=`Antenista en ${d.name}, Madrid capital. Diagnóstico de antenas, porteros y averías de comunidades. Contacto: ${app.phone}.`;
  const recommended=[links[d.topic],...['colectiva','portero','acceso','electricidad','camaras'].filter(key=>key!==d.topic).slice(0,3).map(key=>links[key])];
  const otherVallecas=d.slug.endsWith('-de-vallecas')?districts.find(x=>x.slug.endsWith('-de-vallecas')&&x!==d):null;
  const navigation=(otherVallecas?[otherVallecas,...districts.filter(x=>['villaverde','moratalaz'].includes(x.slug))]:featured.filter(slug=>slug!==d.slug).slice(0,4).map(slug=>districts.find(x=>x.slug===slug)));
  const contact=esc(app.wa(`Hola, necesito asistencia técnica en ${d.name}, Madrid capital.`));
  return `${app.head(title,description,d.path,app.structured(title,description,d.path,d.name))}<body>${app.header()}<main class="local-page central-local-page madrid-district-page" id="contenido"><nav class="wrap breadcrumb" aria-label="Ruta"><a href="/">Inicio</a><span>/</span><a href="/madrid/">Madrid</a><span>/</span><span aria-current="page">${esc(d.name)}</span></nav><section class="local-hero"><div class="wrap local-hero-grid"><div><span class="eyebrow">Madrid capital</span><h1>Antenista en ${esc(d.name)}</h1><p class="hero-statement">Antenas, porteros y videoporteros en ${esc(d.name)}.</p><p class="local-lead">Atendemos consultas para viviendas y comunidades en ${esc(d.areas)} y el resto del distrito.</p><div class="hero-actions"><a class="btn btn-primary" href="${app.tel()}">Llamar ${app.phone}</a><a class="btn btn-whatsapp" href="${contact}">WhatsApp</a></div><nav class="local-shortcuts" aria-label="Información del distrito"><a href="#averia">Qué revisar</a><a href="#contacto">Preparar aviso</a><a href="${directory}">Todos los distritos</a></nav></div><aside class="local-contact central-distance"><small>Desplazamiento desde</small><strong>San Sebastián de los Reyes</strong><p>La visita se concreta según la dirección y el acceso al inmueble.</p></aside></div></section><section class="central-case" id="averia"><div class="wrap central-case-grid"><article><span class="eyebrow">Averías en viviendas y comunidades</span><h2>${esc(d.heading)}</h2><p>${esc(d.diagnosis)}</p><h3>Qué indicar en el aviso</h3><p>${esc(d.prep)}</p><a class="central-case-link" href="${recommended[0][1]}">${esc(recommended[0][0])} →</a></article><aside class="central-guide-aside"><h3>Otros servicios para comunidades</h3><nav class="central-guide-links" aria-label="Guías para comunidades">${recommended.slice(1).map(([label,url])=>`<a href="${url}">${esc(label)} <span aria-hidden="true">→</span></a>`).join('')}</nav></aside></div></section>${app.budget(d.name)}<section class="province-quick-links madrid-district-directory"><div class="wrap"><h2>${otherVallecas?'¿Buscabas la otra zona de Vallecas?':'Más distritos de Madrid capital'}</h2><nav class="district-links" aria-label="Otros distritos de Madrid">${navigation.map(x=>`<a href="${x.path}">${esc(x.name)} <span aria-hidden="true">→</span></a>`).join('')}</nav><a class="province-back" href="${directory}">Ver todos los distritos →</a></div></section></main>${app.footer(d.name)}</body></html>`;
}

export function renderMadridCommunitySection(){
  return `<section class="central-province-panel" id="averias-comunidades"><div class="wrap"><span class="eyebrow">Comunidades de vecinos</span><h2>Averías de antena, portero y electricidad en zonas comunes</h2><p>Si falla una sola vivienda, indica qué toma o telefonillo no responde. Si fallan varias, apunta los pisos o el portal afectado. Y si dejan de funcionar a la vez el portero y la iluminación, cuenta qué otras zonas conservan el suministro: eso separa una avería de comunicación de un posible corte eléctrico común.</p><nav class="central-guide-links" aria-label="Ayuda para averías de comunidades">${['colectiva','portero','electricidad','acceso'].map(key=>`<a href="${links[key][1]}">${esc(links[key][0])} <span aria-hidden="true">→</span></a>`).join('')}</nav></div></section>`;
}
