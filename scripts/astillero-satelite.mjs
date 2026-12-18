const route='/cantabria/astillero-el/';
export const astilleroCaseId='canal-sur-satelite';

export function renderAstilleroProvinceLink(){
  return `<section class="province-quick-links" aria-labelledby="cantabria-satelite-title"><div class="wrap"><h2 id="cantabria-satelite-title">Cómo ver Canal Sur por satélite en Cantabria</h2><p>Una parabólica orientada a Astra puede recibir Canal Sur Andalucía. La ficha de El Astillero explica qué hacer si tienes antena propia, toma comunitaria o solo TDT.</p><a class="province-back" href="${route}#${astilleroCaseId}">Ver la instalación de El Astillero y la guía de sintonización →</a></div></section>`;
}
export function renderAstilleroSatellite(){
  return `<section class="priority-local-section abaso-sat-case" id="${astilleroCaseId}" aria-labelledby="astillero-sat-title">
    <div class="wrap">
      <div class="priority-local-heading">
        <span class="eyebrow">Instalación en El Astillero · Cantabria</span>
        <h2 id="astillero-sat-title">Cómo ver Canal Sur por satélite en Cantabria</h2>
        <p>En Cantabria puedes recibir <strong>Canal Sur Andalucía</strong> por <strong>Astra 19,2° Este</strong>, si la parabólica y la toma de tu vivienda reciben esa señal. Es la versión por satélite, no el mismo canal autonómico que se capta por TDT en Andalucía. Una búsqueda de TDT en Cantabria no la añade a la lista.</p>
      </div>
      <div class="abaso-sat-layout">
        <div class="abaso-sat-copy">
          <h3>Sintonización manual en Astra</h3>
          <p>En la tele, abre el modo <strong>Satélite</strong> (DVB-S o DVB-S2), no el modo Antena/TDT. Utiliza la entrada SAT o un receptor de satélite conectado a la toma correspondiente. Si ese receptor va al televisor por HDMI, haz la búsqueda en el menú del receptor.</p>
          <dl class="abaso-sat-params">
            <div><dt>Satélite</dt><dd>Astra 19,2° E</dd></div>
            <div><dt>Frecuencia</dt><dd>10 847 MHz</dd></div>
            <div><dt>Polarización</dt><dd>Vertical (V)</dd></div>
            <div><dt>Tasa de símbolos</dt><dd>22 000 kS/s</dd></div>
            <div><dt>Sistema</dt><dd>DVB-S</dd></div>
            <div><dt>Emisión</dt><dd>En abierto, SD</dd></div>
          </dl>
          <p>Si el receptor te pide FEC, prueba con <strong>Auto</strong>. Selecciona «solo canales libres» si aparece esa opción y guarda el canal que se identifica como <strong>Canal Sur Andalucía</strong>. No requiere tarjeta ni suscripción para esa emisión.</p>
          <p class="fine">Frecuencia y disponibilidad comprobadas en la lista de Astra el 18 de diciembre de 2026. Si cambian, haz una nueva búsqueda de canales libres.</p>
        </div>
        <figure class="abaso-sat-photo">
          <img src="/assets/trabajos/parabolica-televes-astillero.webp" width="864" height="1536" loading="lazy" decoding="async" alt="Vista lateral de la parabólica Televes de la instalación en El Astillero">
          <figcaption>Parabólica Televes en El Astillero, Cantabria.</figcaption>
        </figure>
      </div>
      <div class="priority-local-grid abaso-sat-options">
        <article class="priority-local-card"><h3>Si tienes parabólica propia</h3><p>Si ya está orientada a Astra, empieza por la búsqueda manual anterior. Si el receptor no indica calidad de señal, no muevas la antena sin comprobar primero la toma, el cable y la orientación con un técnico.</p></article>
        <article class="priority-local-card"><h3>Si la antena es comunitaria</h3><p>Que haya parabólica en la azotea no garantiza que la frecuencia llegue al piso. Pregunta al administrador si la instalación distribuye Astra hasta tu toma SAT o si la cabecera convierte algunos canales a TDT. En ese último caso, busca en modo TDT solo si el administrador confirma que la comunidad incluye el canal.</p></article>
        <article class="priority-local-card"><h3>Si solo tienes TDT o no hay toma SAT</h3><p>Antes de comprar un receptor, comprueba si hay señal de satélite en esa toma. Si no puedes recibirla por antena, también puedes probar el directo de <a href="https://www.canalsur.es/television/directo-television/">Canal Sur</a> por Internet.</p></article>
      </div>
      <nav class="priority-local-links" aria-label="Instalación y revisión de televisión por satélite">
        <a href="/servicios/antenas-parabolicas/">Instalación y orientación de parabólicas <span aria-hidden="true">→</span></a>
        <a href="/servicios/antenas-colectivas/">Revisión de antena comunitaria <span aria-hidden="true">→</span></a>
        <a href="#contacto">Consultar tu toma en El Astillero <span aria-hidden="true">→</span></a>
      </nav>
    </div>
  </section>`;
}
