(()=>{
  const key='antenas-abaso-cookie-info-v1';
  const notice=document.querySelector('[data-cookie-notice]');
  if(!notice) return;
  let dismissed=false;
  try{ dismissed=localStorage.getItem(key)==='hidden'; }catch{}
  if(!dismissed) notice.hidden=false;
  const button=notice.querySelector('[data-cookie-dismiss]');
  if(!button) return;
  button.addEventListener('click',()=>{
    notice.hidden=true;
    try{ localStorage.setItem(key,'hidden'); }catch{}
  });
})();

/* Consulta local de frecuencias. Las tablas completas permanecen visibles. */
(()=>{
  if(typeof document.querySelectorAll!=='function') return;
  document.querySelectorAll('[data-tdt-finder]').forEach(form=>{
    if(typeof form.closest!=='function' || typeof form.addEventListener!=='function') return;
    const section=form.closest('.local-reception');
    if(!section || typeof section.querySelectorAll!=='function') return;
    const select=form.querySelector('select');
    const result=form.querySelector('[data-tdt-result]');
    const rows=[...section.querySelectorAll('[data-tdt-mux]')];
    if(!select || !result || !rows.length) return;
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const selection=select.value;
      const matches=rows.filter(row=>row.dataset.tdtMux===selection || row.dataset.tdtServices?.split(' ').includes(selection));
      rows.forEach(row=>row.classList.toggle('tdt-selected',selection!=='' && matches.includes(row)));
      if(!selection || !matches.length){
        result.textContent='Selecciona una cadena para consultar su frecuencia.';
        return;
      }
      const frequencies=matches.map(row=>{
        const uhf=Number(row.dataset.tdtUhf),mhz=Number(row.dataset.tdtMhz);
        if(!Number.isInteger(uhf) || uhf<21 || uhf>48 || !Number.isFinite(mhz)) return '';
        return `${row.dataset.tdtZone}: UHF ${uhf} (${mhz} MHz)${row.dataset.tdtPlanned==='true'?' — frecuencia planificada':''}`;
      }).filter(Boolean);
      const channel=String(select.selectedOptions?.[0]?.textContent||selection).trim();
      const mux=[...new Set(matches.map(row=>row.dataset.tdtMux))].join(' / ');
      const withoutFrequency=matches.filter(row=>!Number.isInteger(Number(row.dataset.tdtUhf)) || Number(row.dataset.tdtUhf)<21 || Number(row.dataset.tdtUhf)>48 || !Number.isFinite(Number(row.dataset.tdtMhz)));
      const coverageNote=withoutFrequency.length?` ${[...new Set(withoutFrequency.map(row=>row.dataset.tdtZone))].join(' / ')}: consulta la cobertura y la frecuencia para tu dirección en las fuentes de la tabla.`:'';
      if(!frequencies.length){
        result.textContent=`${channel} · ${mux}. No hay una frecuencia confirmada en esta ficha.${coverageNote}`;
        return;
      }
      const compatibility=selection==='RGE2'?' Para UHD necesitas un receptor compatible con DVB-T2 y HEVC/H.265.':'';
      result.textContent=`${channel} · ${mux}. ${frequencies.join('; ')}. Usa el canal UHF en la búsqueda manual de Antena/TDT.${compatibility}${coverageNote} La recepción depende del repetidor.`;
    });
    form.hidden=false;
  });
})();

(()=>{
  const button=document.querySelector('[data-menu-toggle]');
  if(!button || typeof button.closest!=='function') return;
  const header=button.closest('.site-header');
  const nav=header?.querySelector('#site-navigation');
  if(!nav) return;
  const setOpen=open=>{
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');
    header.dataset.menuOpen=String(open);
  };
  header.dataset.mobileNav='ready';
  setOpen(false);
  button.addEventListener('click',()=>setOpen(button.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',event=>{
    if(event.target.closest('a')) setOpen(false);
  });
  header.addEventListener('keydown',event=>{
    if(event.key==='Escape' && button.getAttribute('aria-expanded')==='true'){
      setOpen(false);
      button.focus({preventScroll:true});
    }
  });
})();


/* Formulario de presupuesto: prepara el mensaje y abre WhatsApp. No envía datos a la web. */
(()=>{
  const form=document.querySelector('[data-budget-form]');
  if(!form || typeof form.addEventListener!=='function') return;
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const data=new FormData(form);
    const service=String(data.get('service')||'').trim();
    const province=String(data.get('province')||'').trim();
    const town=String(data.get('town')||'').trim();
    const property=String(data.get('property')||'').trim();
    const problem=String(data.get('problem')||'').trim().slice(0,600);
    if(!service||!province||!town||!problem) return;
    const message=[
      'Hola, quiero pedir presupuesto con Antenas Abaso.',
      '',
      'Servicio: '+service,
      'Provincia: '+province,
      (data.get('locationKind')==='district'&&province==='Madrid'?'Distrito de Madrid: ':'Municipio: ')+town,
      'Inmueble: '+property,
      'Problema: '+problem,
      '',
      'Si hace falta, puedo adjuntar una foto del equipo.'
    ].join('\n');
    const provinceKey=province.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    const destination=['madrid','toledo','guadalajara','comunidad de madrid'].includes(provinceKey)?'34614789945':'34670042626';
    window.location.href='https://wa.me/'+destination+'?text='+encodeURIComponent(message);
  });
  form.hidden=false;
})();


/* Accesos de portada: preparan el servicio y, cuando se indica, el tipo de inmueble. */
(()=>{
  const form=document.querySelector('[data-budget-form]');
  if(!form || typeof form.querySelector!=='function') return;
  const service=form.querySelector('[name="service"]');
  const property=form.querySelector('[name="property"]');
  if(!service) return;
  if(typeof document.querySelectorAll!=='function') return;
  document.querySelectorAll('[data-home-service]').forEach(link=>{
    if(typeof link.addEventListener!=='function') return;
    link.addEventListener('click',()=>{
      const value=link.getAttribute('data-home-service');
      if(value) service.value=value;
      const propertyValue=link.getAttribute('data-home-property');
      if(property && propertyValue) property.value=propertyValue;
    });
  });
})();

/* Selector de contacto regional, sin cambiar la navegación si el navegador no admite dialog. */
(()=>{
  if(typeof document.querySelectorAll!=='function') return;
  const dialog=document.querySelector('#abaso-contact-dialog');
  if(!dialog||typeof dialog.showModal!=='function'||typeof dialog.close!=='function') return;
  const close=dialog.querySelector('[data-zone-contact-close]');
  if(!close) return;
  const triggers=[...document.querySelectorAll('[data-zone-contact-open]')];
  if(!triggers.length) return;
  let opener=null;
  const unlock=()=>{
    document.documentElement.classList.remove('zone-contact-open');
    if(opener?.isConnected) opener.focus({preventScroll:true});
    opener=null;
  };
  const dismiss=()=>{if(dialog.open)dialog.close();};
  for(const trigger of triggers){
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',dialog.id);
    trigger.addEventListener('click',event=>{
      // Modified clicks retain the anchor's ordinary navigation semantics.
      if(event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.defaultPrevented)return;
      if(dialog.open){event.preventDefault();return;}
      try{
        dialog.showModal();
      }catch{
        // The footer remains available when a browser cannot open its native dialog.
        return;
      }
      event.preventDefault();
      opener=trigger;
      document.documentElement.classList.add('zone-contact-open');
      close.focus({preventScroll:true});
    });
  }
  close.addEventListener('click',dismiss);
  // The native dialog implements focus containment and Escape.
  dialog.addEventListener('close',unlock);
  // Backdrop clicks target the dialog; clicks inside its content do not close it.
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dismiss();
  });
})();
