/** Abaso's contact destinations. No cross-brand phone numbers or remote code. */
export const NORTH = Object.freeze({ id:'north', label:'Zona norte y Castilla y León', phone:'670 042 626', digits:'34670042626' });
export const CENTRAL = Object.freeze({ id:'central', label:'Madrid, Toledo y Guadalajara', phone:'614 78 99 45', digits:'34614789945' });
export const zones = Object.freeze([NORTH,CENTRAL]);
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const isCentral = p => ['madrid','toledo','guadalajara','comunidad de madrid'].includes(slug(p?.slug || p?.name || p));
export const contactForProvince = p => isCentral(p) ? CENTRAL : NORTH;
export const zoneTel = (p) => 'tel:+'+contactForProvince(p).digits;
export const zoneWa = (p,text='Hola, necesito consultar un servicio con Antenas Abaso.') => 'https://wa.me/'+contactForProvince(p).digits+'?text='+encodeURIComponent(text);
const inZone = (p) => !p?'':(p==='central'||p==='north')?p:contactForProvince(p).id;
function message(location,zone,current){
 const base = location&&zone.id===current?'Hola, necesito consultar un servicio en '+location+' con Antenas Abaso.':'Hola, necesito consultar un servicio con Antenas Abaso.';
 return base;
}
function renderZone(zone,location,current){
 const selected=current===zone.id;
 const msg=message(location,zone,current);
 const tel='tel:+'+zone.digits;
 const wa='https://wa.me/'+zone.digits+'?text='+encodeURIComponent(msg);
 return `<div class="zone-contact-zone${selected?' is-local-zone':''}" data-contact-zone="${zone.id}"><div class="zone-contact-label"><strong>${esc(zone.label)}</strong>${selected?'<span class="zone-contact-badge">Tu zona</span>':''}</div><a class="zone-contact-number" href="${tel}" aria-label="Llamar al ${esc(zone.phone)}, ${esc(zone.label)}">${zone.phone}</a><div class="zone-contact-actions"><a class="zone-contact-call" href="${tel}" aria-label="Llamar, ${esc(zone.label)}">Llamar</a><a class="zone-contact-wa" href="${esc(wa)}" aria-label="WhatsApp, ${esc(zone.label)}">WhatsApp</a></div></div>`;
}
function preference(){
 return '<p class="zone-contact-preference"><strong>Preferimos WhatsApp.</strong> Déjanos un mensaje y nos pondremos en contacto contigo lo antes posible.</p>';
}
/** Footer contact panel; the #abaso-contactos anchor is also a no-script dialog fallback. */
export function renderFooterContact(location='',province=''){
 const current=inZone(province);
 return `<section class="footer-contact-card zone-contact-footer" id="abaso-contactos" aria-label="Contactos por zona"><h2 class="zone-contact-footer-title">Contactar con el técnico</h2>${zones.map(z=>renderZone(z,location,current)).join('')}${preference()}</section>`;
}
/** One mobile floating CTA opens a native modal. With JS disabled, the same link reaches the two actual contacts in the footer. */
export function renderMobileContact(location='',province=''){
 const current=inZone(province);
 return `<div class="mobile-bar zone-contact-bar"><a class="zone-contact-launch" data-zone-contact-open href="#abaso-contactos">Contactar con el técnico <span aria-hidden="true">↑</span></a></div><dialog id="abaso-contact-dialog" class="zone-contact-dialog" aria-labelledby="abaso-contact-title"><div class="zone-contact-sheet"><div class="zone-contact-sheet-head"><h2 id="abaso-contact-title">Contactar con el técnico</h2><button type="button" class="zone-contact-close" data-zone-contact-close aria-label="Cerrar ventana de contacto">×</button></div>${zones.map(z=>renderZone(z,location,current)).join('')}${preference()}</div></dialog>`;
}
/** Reuse exactly the same generated UI on the static homepage. */
export function enhanceHomeContact(html){
 const footerPattern=/<div class="footer-contact-card">[\s\S]*?<\/div>/g;
 const barPattern=/<div class="mobile-bar">[\s\S]*?<\/div>/g;
 if((html.match(footerPattern)||[]).length!==1) throw new Error('Portada: no se encontró una única tarjeta de contacto original');
 if((html.match(barPattern)||[]).length!==1) throw new Error('Portada: no se encontró una única barra de contacto original');
 let result=html.replace(footerPattern,renderFooterContact()).replace(barPattern,renderMobileContact());
 // Ensure the home form can select all three new provinces, preserving any already added by the caller.
 const provincePattern=/<select name="province" required>[\s\S]*?<\/select>/;
 if(!provincePattern.test(result))throw new Error('Portada: falta selector de provincia');
 result=result.replace(provincePattern,select=>{
  const extra=['Madrid','Toledo','Guadalajara'].filter(name=>!select.includes('value="'+name+'"')).map(name=>'<option value="'+name+'">'+name+'</option>').join('');
  return select.replace('</select>',extra+'</select>');
 });
 // No-script visitors should choose the correct regional phone or WhatsApp rather than default to the north.
 return result.replace(/<noscript><div class="budget-copy">[\s\S]*?<\/div><\/noscript>/,'<noscript><div class="budget-copy"><p>Elige tu zona para consultar el servicio directamente.</p><a class="btn btn-whatsapp-light" href="#abaso-contactos">Consultar contactos por zona</a></div></noscript>');
}
