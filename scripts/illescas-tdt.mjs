const route='/toledo/illescas/';
export const illescasCaseId='cmm-telemadrid';

export function renderIllescasProvinceLink(){
  return `<section class="province-quick-links" aria-labelledby="toledo-autonomicas-title"><div class="wrap"><h2 id="toledo-autonomicas-title">CMM y Telemadrid por TDT en Illescas</h2><p>Si ves una autonómica pero la otra no aparece, la ficha de Illescas explica qué comprobar en el televisor y cuándo conviene medir la señal.</p><a class="province-back" href="${route}#${illescasCaseId}">Ver la guía de recepción de Illescas →</a></div></section>`;
}
export function renderIllescasReception(){
  return `<section class="priority-local-section" id="${illescasCaseId}" aria-labelledby="illescas-recepcion-title">
    <div class="wrap">
      <div class="priority-local-heading">
        <span class="eyebrow">Recepción de TDT · Illescas, Toledo</span>
        <h2 id="illescas-recepcion-title">Cómo comprobar si puedes ver CMM y Telemadrid en Illescas</h2>
        <p>En Illescas puede verse una autonómica y faltar la otra. El municipio pertenece a Toledo, pero el Plan Técnico de la TDT lo incluye en el área geográfica de Madrid. Eso no garantiza qué señales recibe tu tejado ni cuáles distribuye el edificio a tu toma.</p>
      </div>
      <div class="abaso-sat-layout">
        <div class="abaso-sat-copy">
          <h3>Empieza por comprobar lo que llega a la toma</h3>
          <ol class="abaso-recepcion-steps">
            <li><strong>Abre el menú de sintonización en modo Antena/TDT.</strong> Comprueba si CMM o Telemadrid ya aparecen en la lista, incluso entre los canales al final. No es una búsqueda de satélite.</li>
            <li><strong>Para Telemadrid, prueba el canal UHF 38 (610 MHz).</strong> Es la frecuencia planificada del múltiple autonómico del área de Madrid, no el número de la cadena en la lista. Si el televisor no detecta calidad, repetir la búsqueda no crea la señal.</li>
            <li><strong>Para CMM, identifica primero de dónde llega la señal.</strong> Si tu antena recibe una emisión de Castilla-La Mancha, un instalador puede medirla y confirmar el canal UHF que corresponde antes de hacer una búsqueda manual. No uses la frecuencia de otra provincia sin comprobarla.</li>
          </ol>
          <p>Si faltan ambas o la imagen se corta, compara lo que ocurre en otra toma o pregunta a un vecino del mismo portal. Esa diferencia orienta la revisión sin cambiar de antena a ciegas.</p>
        </div>
        <figure class="abaso-sat-photo">
          <img src="/assets/trabajos/antena-tdt-illescas.webp" width="864" height="1536" loading="lazy" decoding="async" alt="Antena terrestre de televisión montada sobre un mástil en Illescas">
          <figcaption>Antena terrestre de la instalación fotografiada en Illescas.</figcaption>
        </figure>
      </div>
      <div class="priority-local-grid abaso-sat-options">
        <article class="priority-local-card"><h3>Antena individual</h3><p>Si hay problemas, se comprueba la calidad en la toma y en la antena antes de decidir si hay que corregir la orientación, el cable o la amplificación. Moverla a ciegas puede perjudicar los canales que ya ves.</p></article>
        <article class="priority-local-card"><h3>Antena de la comunidad</h3><p>Si falla a varios vecinos, el administrador puede pedir que se compruebe si cada señal llega al tejado y si la central comunitaria la distribuye. Si no entra en condiciones, añadirla a la central no resuelve la recepción.</p></article>
        <article class="priority-local-card"><h3>La alternativa por Internet</h3><p>Si la señal terrestre no llega bien a tu dirección, puedes consultar los directos de <a href="https://www.cmmplay.es/live/469/Television">CMMPlay</a> y <a href="https://www.telemadrid.es/emision-en-directo/">Telemadrid</a>.</p></article>
      </div>
      <nav class="priority-local-links" aria-label="Ayuda para diagnosticar la recepción de TDT en Illescas">
        <a href="#frecuencias-tdt">Ver tabla de frecuencias de la ficha <span aria-hidden="true">→</span></a>
        <a href="/servicios/reparacion-antenas-tdt/">Diagnóstico de problemas de señal <span aria-hidden="true">→</span></a>
        <a href="/servicios/antenas-colectivas/">Revisión de la antena de la comunidad <span aria-hidden="true">→</span></a>
        <a href="#contacto">Consultar tu toma en Illescas <span aria-hidden="true">→</span></a>
      </nav>
    </div>
  </section>`;
}
