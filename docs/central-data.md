# Ampliación territorial de Abaso: datos independientes

Fecha de preparación: 11/12/2026.

## Archivos
- `central-provinces.json`: inventario publicado de 180 municipios: Madrid 71, Toledo 54, Guadalajara 55. Los municipios principales por población se complementan con localidades de interés territorial y núcleos rurales a distintas distancias.
- Inventario de referencia completo (671): Madrid 179, Toledo 204, Guadalajara 288; se publica solo la selección con contenido propio.
- `central-reception.json`: 671 registros compatibles con `content/local-reception.json`; los nombres son oficiales según IGN y los códigos INE de cinco cifras son únicos. La clave `zones` contiene los canales UHF por orden RGE1, RGE2, MPE1, MPE2, MPE3, MPE4, MPE5, MAUT. No se asigna una zona por provincia: se cruza código INE exacto del anexo I con canales del anexo II del Real Decreto 225/2025.
- `central-metadata.json`: población y superficie según ficha IGN (revisión 20/10/2025), capital municipal, densidad calculada, distancia geodésica, recorrido aproximado por carretera y estimación de duración. `snappedMetres` indica el desplazamiento realizado en el ajuste del punto al viario; máximo 119 m. No es un cálculo para un inmueble particular o tráfico en tiempo real.
- `prepare.py`, `select.py`: reproducción de la extracción y selección, sin copia de textos ni reutilización de datos derivados de otras marcas.

## Fuentes
- IGN, municipios, revisión 20/10/2025, licencia CC BY 4.0: https://www.ign.es/resources/ane/Informacion_Geografica_Destacada/IGN_INFOGEO_MUNICIPIOS.xlsx (SHA256 69c5eccb29e19582e81249201d5cfcb43f5097361428e1f0a1a7996478afd4bb). Los puntos de mapa del IGN son las coordenadas de cada referencia municipal. Origen: San Sebastián de los Reyes INE 28134, 40.547563,-3.626397.
- BOE, Real Decreto 225/2025, anexo I (municipios) y II (planificación): https://www.boe.es/buscar/act.php?id=BOE-A-2025-6004. Las áreas técnicas pueden atravesar los límites de provincia y comunidad autónoma. No acreditar la recepción autonómica o local por el área técnica; se mide en el inmueble.
- OSRM, API de tabla con `sources=0&annotations=distance,duration`, perfil driving, nueve consultas sobre el punto IGN y 80 destinos por consulta, 11/12/2026. Documentación: https://project-osrm.org/docs/v5.24.0/api/#table-service. Datos de rutas de © OpenStreetMap contributors, https://www.openstreetmap.org/copyright. Mostrar atribución en el sitio y la aclaración de que las distancias y los tiempos son aproximados, no promesas de llegada de técnicos. Duración redondeada al minuto superior; punto de partida y destino fijos municipales, no domicilio exacto. El resultado para San Sebastián de los Reyes es 0 km y 0 min, no un tiempo real de intervención.

## Validación
671 códigos únicos; 671 slug/provincia distintos; 671 coordenadas, asignaciones de área y distancias por carretera; todos los valores UHF entre 21 y 48. 180 fichas en la selección; ningún municipio inexistente. Las tres provincias suman 95,4%, 74,9%, 92,9% de población según las fichas IGN para Madrid, Toledo y Guadalajara, respectivamente.
