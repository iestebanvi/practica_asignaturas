# practica_asignaturas — guía para orientarse

Web para que alumnos de primaria practiquen por curso y asignatura. React/Vite (frontend) + Express (backend) en un único contenedor desplegado en Railway.

## Cómo orientarse

- **No leas todos los documentos.** Busca el tema en el mapa de abajo y abre solo el fichero/apartado que indica.
- Si un tema no está en el mapa, búscalo con `grep` en `docs/` antes de abrir ficheros enteros.

## Estado del proyecto

- **Plan vigente**: `docs/planes/plan-contenido-dinamico-cursos.md` → apartado 6 (tabla de fases) y apartado 9 (decisiones).
- **Hechas y desplegadas** (2026-11-22/23): fases 0–5 y 7. Resumen de cada una en el plan (§12–§17).
  - Web por cursos (1r–6è; 2n–5è inactivos y vacíos), interfaz en catalán, pantalla completa.
  - Todo el contenido en Supabase y editable desde la consola del profesorado (`/profesorat`, contraseña `TEACHER_PASSWD`): preguntas, importar/exportar, cursos, asignaturas, modos, bancos, vista previa.
  - Alumnos con àlies + PIN por curso: bloques de preguntas, récords personales y del curso, "Per repassar" en la BD.
- **En curso**: plan de matemáticas de 5è y 6è (`docs/planes/plan-matematiques-5e-6e.md`, fases M1–M9): **M1–M8b hechas** (raíces, dificultad por modo, 6è al nivel del currículum con problemas nuevos y básicos en catalán, decimales, fracciones, operaciones combinadas, porcentajes y proporcionalidad, divisibilidad, medida); **niveles 1/2/3 dentro de un modo hechos** (plan general §18) y **configurados en los modos de 6è** (plan de mates §15: abiertos 1 y 2, el 3 cerrado); 30 problemas "situacions" (estilo de las fichas de clase, §17) repartidos entre "Problemes de repàs" y "Problemes 6è"; siguiente M9 (5è). **Català en 6è** (accents y diacríticos) hecho: `docs/planes/plan-catala-accents.md`. **Anglès: routes and directions** (fases A y B) hecho: `docs/planes/plan-angles-directions.md`. **Castellà en 6è** (nombres, determinantes, adjetivos y sintagma nominal) hecho: `docs/planes/plan-castella-sintagma-nominal.md`. **Puntuación con constancia** (ranking del curso = suma de los 3 mejores bloques con al menos la mitad de aciertos; blocs fets) hecha: `docs/planes/plan-puntuacio-constancia.md`. **Medi 6è "Expedient 1492"** (Colom i el descobriment d'Amèrica; empezó en Reptes y pasó a Medi el mismo día, Reptes queda desactivada): hecho y desplegado el 2026-12-07 (105 preguntas por temas, 3 niveles con descripción, mapa del mundo con 4 formas de preguntar); falta que el usuario revise las preguntas (plan §8): `docs/planes/plan-medi-expedient-1492.md`. **Consola nueva + MCP para agentes**: plan hecho, redistribución de la consola acordada (§3.1), C1 hecha (historial de cambios, tokens, apartados con nombre), M1 y M2 hechas (MCP en `/mcp`: lectura y escritura; lo nuevo nace en borrador y solo `publica` lo enseña), C1b hecha (árbol de la consola plegable por asignatura), C2 hecha (consola nueva en `/profesorat/c`, ya la de entrada: temas por asignatura y ficha del tema con Resum, Preguntes, Historial con «Desfés» y publicar; plan §8), C3 hecha (pestaña Nivells en lenguaje de alumno con Opcions avançades, y pestaña Avançat; plan §9), C4 hecha (asistente «Nou tema», «Següents passos» y «Pendent de revisar»; plan §10), C5 hecha entera (plan §11): C5a (asignaturas y orden de los temas en Contingut, sección Alumnes), C5b hecha (Administració: Cursos, Bancs, Tokens, Historial de todo y Còpia), C5c (consola antigua retirada; sus direcciones llevan a la nueva); la fase P (cuentas de profesor y sus tokens) queda aplazada sin fecha, hasta que entre un profesor real (apuntada en `docs/pendiente.md` §4); M3 opcional, `docs/planes/plan-consola-i-mcp.md`. Lo demás pendiente (checklist de pruebas, mantenimiento, ideas, riesgos) en `docs/pendiente.md`.
- **Despliegue**: push a `main` = producción (ver README). Antes, `make test`, `make test-backend` y `make test-e2e`; después, `make test-e2e-prod`.

## Mapa de temas

| Tema | Dónde |
|---|---|
| **Qué queda pendiente / próximos pasos** | `docs/pendiente.md` |
| Visión general, capas (BD / API / frontend) | `docs/planes/plan-contenido-dinamico-cursos.md` §1–2 |
| ¿Por qué evolucionar y no empezar de cero? | ídem §2 |
| Contenido de banco vs. contenido generado | ídem §2 ("La clave conceptual") |
| Modelo de datos (tablas) | ídem §3; alumnos/partidas en §11 |
| API pública y de profesorado, seguridad | ídem §4 |
| Rutas del frontend, consola, diseño a pantalla completa | ídem §5 |
| Fases y orden de trabajo | ídem §6 |
| Decisiones confirmadas y pendientes | ídem §9 |
| Puntuación: decisiones (bloques, récords por modo, del curso) | ídem §11; el ranking del curso cambió el 2026-12-03 → `docs/planes/plan-puntuacio-constancia.md` |
| Puntuación con constancia: suma de los 3 mejores bloques, bloque válido (≥ mitad de aciertos), blocs fets | `docs/planes/plan-puntuacio-constancia.md` |
| Fase 7: modelo de datos y subfases 7a–7d | ídem §17 |
| Niveles 1/2/3 dentro de un modo (modelo, API, récords por nivel, consola) | ídem §18 |
| Detalle de la fase 1 | ídem §12 |
| Detalle de la fase 2 (tablas, bancos, seed, API, dev=prod) | ídem §13 |
| Detalle de la fase 3 (frontend sobre la API, caché, copia del contenido) | ídem §14 |
| Detalle de la fase 4 (login, sesiones, límite de intentos) | ídem §15 |
| Fase 5: subfases 5a–5f y decisiones (borrar, slugs, ediciones simultáneas) | ídem §16 |
| Diseño técnico antiguo de BD + PIN (referencia, sustituido) | `docs/planes/plan-base-datos-usuarios.md` |
| Matemáticas: currículum oficial (XTEC) vs. ejercicios de la web | `docs/matematiques/comparativa-curriculum.md` |
| Problemas de 6è (nuevos) y traducción de los básicos: fuentes y tabla de revisión | `docs/matematiques/problemes-6e.json`, `problemes-basics-ca.json`, `problemes-revisio.md` |
| Problemas "situacions contextualitzades" (estilo de las fichas de clase): comparación y reparto entre bancos | `docs/planes/plan-matematiques-5e-6e.md` §17; `docs/matematiques/problemes-6e-situacions.json` y `problemes-6e-situacions-revisio.md` |
| Niveles de cada modo de 6è (qué tiene el 1, el 2 y el 3) | `docs/planes/plan-matematiques-5e-6e.md` §15 |
| Plan de matemáticas de 5è y 6è (reparto de bloques, parámetros por modo, fases M1–M9) | `docs/planes/plan-matematiques-5e-6e.md` (vigente; M1–M8b hechas: decimales §10, fracciones §11, combinadas §12, porcentajes §13, divisibilidad §14, medida §16) |
| Català: accents (fuentes, norma IEC, tipos de ejercicio, niveles, diacríticos) | `docs/planes/plan-catala-accents.md`; temario de clase en `docs/catala/temari-accents-6e.md`; frases de diacríticos en `docs/catala/diacritics-6e.csv` |
| Anglès: routes and directions (mapa, rutas generadas, intérprete, tipos, niveles; fase B: construir y ordenar la ruta con botones) | `docs/planes/plan-angles-directions.md`; vocabulario en `docs/ingles/routes-and-directions-vocabulari.csv` |
| Castellà: nombres, determinantes, adjetivos y sintagma nominal (dossier, tipos, niveles, casos dudosos) | `docs/planes/plan-castella-sintagma-nominal.md`; temario y casos dudosos en `docs/castella/temari-sintagma-nominal-6e.md` |
| Anglès: Past Simple (nivel 1: verbos regulares e irregulares, tipos; ideas para niveles 2 y 3) | `docs/planes/plan-angles-past-simple.md` (borrador) |
| Medi: "Expedient 1492" (antes en Reptes; Edat Moderna, Marco Polo, noves rutes, Colom, conquesta de Mèxic i Perú, conseqüències; test de 5 opcions) | `docs/planes/plan-medi-expedient-1492.md` (vigente; cómo quedó en §8; paso de Reptes a Medi en §9); preguntas en `docs/medi/preguntes-expedient-1492.csv`; temario transcrito en `docs/medi/temari-expedient-1492.md`; examen de ejemplo (5 opciones, estilo, contenido extra) en `docs/medi/examen-exemple-america.md` |
| Medi: "Expedient 1492" contado como historia (prompts para NotebookLM: historia escrita por capítulos y resumen en audio) | `docs/medi/notebooklm-expedient-1492.md`; la historia final (corregida, con la «Fitxa de l'investigador») en `docs/medi/historia-expedient-1492.md` |
| Consola del profesorado nueva (el "tema" como unidad, apartados con nombre, historial de cambios) y servidor MCP para agentes de IA | `docs/planes/plan-consola-i-mcp.md` (hecho, fase P aplazada; decisiones en §6, detalle de C1, MCP, tokens y C1b en §7, reparto de C2 en §8, C3 en §9, C4 en §10, C5 en §11) |
| Descripción de los niveles en todas las asignaturas (textos propuestos por modo, cómo aplicarlos) | `docs/planes/plan-descripcions-nivells.md` (hecho; script `backend/scripts/descripcions-nivells.js`) |
| Contenido fuente: vocabulario Unit 3 | `docs/ingles/vocabulario-unit3-palabras-nuevas.txt` |
| Contenido fuente: temario Medi "Canvis en el relleu" | `docs/medi/canvis-en-el-relleu-temari.txt` |
| Cómo arrancar, testear y desplegar | `README.md` y `Makefile` (`make help`; `make test-e2e-prod` = e2e contra producción) |
| Despliegue (push a `main` = producción) | `README.md` § Despliegue en Railway + `railway.json` |

### En el código
| Tema | Dónde |
|---|---|
| Carga de datos de la API (con caché) | `frontend/src/logic/api.js` + `frontend/src/hooks/useApi.js` + `frontend/src/components/AmbDades.jsx` |
| Búsquedas en el árbol de un curso | `frontend/src/logic/cursos.js` |
| Textos de la interfaz (catalán) | `frontend/src/textos.js` |
| Rutas | `frontend/src/App.jsx` |
| Generadores de ejercicios y comprobación | `frontend/src/logic/ejercicios.js` (+ un fichero por tipo) |
| Esquema de la BD | `backend/src/db/migraciones/*.sql` (runner: `backend/src/db/migrar.js`) |
| Consultas de lectura (árbol de curso, bancos) | `backend/src/db/contenido.js` |
| Copia del contenido (backup en git, fuente de `make seed` y de los tests) | `backend/datos/contenido.json` (`make export-contenido`) |
| Carga y exportación | `backend/src/db/sembrar.js`, `backend/src/db/exportar.js`, `backend/scripts/` |
| Rutas de la API | `backend/src/app.js` → `backend/src/routes/` (`admin.js` = consola, protegida) |
| Autenticación del profesorado | `backend/src/auth/` (contraseña, sesiones, límite de intentos) |
| Consola del profesorado por temas (`/profesorat/c`, la única desde C5c; asignaturas en `Contingut.jsx`, àlies en `AlumnesCurs.jsx`, Administració en `Administracio.jsx` y `Admin*.jsx`; las direcciones antiguas `/profesorat/consola/...` las redirige `RedireccioAntiga.jsx` con `rutaNovaDe`) | `frontend/src/pages/profesorat/nova/` + `frontend/src/logic/consolaNova.js`; API `GET /api/admin/temes…` sobre `backend/src/temes/consulta.js`; plan consola §8–§11 |
| Piezas comunes de la consola (formularios de pregunta, curso/asignatura, importar, apartados, dificultad, àlies, tokens, login, vista previa) | `frontend/src/pages/profesorat/*.jsx` + cliente de la API en `frontend/src/logic/admin.js` |
| Lecturas de la consola (incluye lo inactivo) | `backend/src/db/admin.js` |
| Crear/editar/borrar preguntas y su validación | `backend/src/db/preguntas.js` + `backend/src/validacion/preguntas.js` |
| Cursos y asignaturas: validación, slugs reservados, sombra, orden | `backend/src/validacion/estructura.js` + `backend/src/db/estructura.js`; formulario `frontend/src/pages/profesorat/FormEstructura.jsx`; en la consola, Administració › Cursos (`nova/AdminCursos.jsx`) y las asignaturas en `nova/Contingut.jsx` |
| Importar/exportar preguntas (formato `;`, CSV) | `backend/src/validacion/importar.js` + `backend/src/db/importar.js`; panel en `frontend/src/pages/profesorat/PanelImportar.jsx` |
| Nombres legibles de tipos de ejercicio, formatos y grupos del formulario | `frontend/src/logic/tiposEjercicio.js` |
| Catálogo de tipos para validar en el servidor (¡sincronizado con el frontend por test!) | `backend/src/catalogo/tiposEjercicio.js` |
| Decimales: tipos, lectura de respuestas con coma y formato | `frontend/src/logic/decimals.js` + `parseNumero`/`numerosIguals`/`formatDecimal` en `frontend/src/logic/common.js`; plan M4 en `docs/planes/plan-matematiques-5e-6e.md` §10 |
| Fracciones: tipos, comprobación de equivalentes, dibujo y entrada de dos casillas | `frontend/src/logic/fraccions.js`; `components/TextFraccions.jsx`, `FraccioDibuix.jsx`, `EntradaFraccio.jsx`; plan M5 en `docs/planes/plan-matematiques-5e-6e.md` §11 |
| Operaciones combinadas: plantillas, evaluador con prioridad y la "trampa" | `frontend/src/logic/combinades.js`; plan M6 en `docs/planes/plan-matematiques-5e-6e.md` §12 |
| Porcentajes y proporcionalidad: tipos, tabla, respuesta en fracción con `formatResposta` | `frontend/src/logic/percentatges.js`, `components/TaulaProporcio.jsx`; plan M7 en `docs/planes/plan-matematiques-5e-6e.md` §13 |
| Divisibilidad: múltiplos, divisores, criterios, primos | `frontend/src/logic/divisibilitat.js`; plan M8 en `docs/planes/plan-matematiques-5e-6e.md` §14 |
| Medida: conversiones (unidades como potencias de 10), tiempo, comparar, escalas; punto de miles en las respuestas | `frontend/src/logic/mesura.js` + `parseNumeroAmbMilers` en `common.js`; plan M8b en `docs/planes/plan-matematiques-5e-6e.md` §16 |
| Accents: lista de palabras (sílabas + tónica, comprobada contra la norma por test), análisis (posición, diptongos/hiatos) y generadores | `frontend/src/logic/accentsParaules.js` + `accents.js` |
| Diacrítics: las 15 parejas con su significado, frases marcadas (comprobadas por test) y generadores | `frontend/src/logic/diacritics.js` |
| Castellà: listas (familias, clases de nombres, formación de adjetivos, tabla de determinantes, sintagmas marcados) y generadores | `frontend/src/logic/castellaNom.js`, `castellaDeterminants.js`, `castellaSintagma.js` (tests en `castella.test.js`) |
| Routes and directions: mapa en cuadrícula, rutas generadas en inglés, intérprete que las sigue (tests) y generadores; dibujo del mapa; construir/ordenar la ruta con botones | `frontend/src/logic/direccions.js` + `components/MapaCiutat.jsx` + `components/ConstruirRuta.jsx` |
| Parámetros de dificultad por modo (definición única; consola y validación) | `backend/src/catalogo/parametres.js`; formulario `frontend/src/pages/profesorat/CampsParams.jsx`; generadores en `frontend/src/logic/` (`PARAMETRES_ACCEPTATS`) |
| Àlies de alumnos: API pública, PIN, sesiones por curso | `backend/src/routes/alumnes.js` + `backend/src/db/alumnes.js` + `backend/src/validacion/alies.js`; frontend `frontend/src/logic/alumne.js`, `components/AliesCapcalera.jsx`, `components/DialegAlies.jsx`; consola `pages/profesorat/LlistaAlies.jsx` |
| Récords: consultas (récord personal, suma de los 3 mejores bloques válidos, `BLOC_VALID`) y pantalla | `backend/src/db/records.js`; `GET /api/alumnes/records` y `/records-curs`; `frontend/src/logic/records.js`, `pages/RecordsCurs.jsx` |
| "Per repassar" (fallos por àlies) y migración desde el navegador | `backend/src/db/fallos.js` + rutas `/api/alumnes/fallos` en `backend/src/routes/alumnes.js`; `frontend/src/logic/fallos.js`, `pages/ParaRepasar.jsx` |
| Niveles de un modo (frontend) | `frontend/src/logic/nivells.js`; selector en `PracticaModo` (`pages/Practica.jsx`, con la descripción de cada nivel); consola en la pestaña Nivells del tema (`pages/profesorat/nova/NivellsTema.jsx`, `TipusNivell.jsx` y `frontend/src/logic/nivellsTema.js`) |
| Descripción de los niveles y tema de las preguntas (filtro por nivel con el parámetro `temes`) | migración `backend/src/db/migraciones/008_descripcio_tema.sql`; `frontend/src/logic/mediTest.js`; plan de Expedient 1492 §5 y §8 |
| Medi (Expedient 1492): mapa del mundo (lugares, rutas, generadores, encuadre), dibujo y "completa la taula" | `frontend/src/logic/mapaMon.js` + `mapaMonGeo.js` (generado con `frontend/scripts/mapa-mon-topo2svg.py`); `components/MapaMon.jsx`, `components/TaulaMapa.jsx` |
| Historial de cambios del contenido (quién, qué, antes/después) y «Desfés» | `backend/src/db/canvis.js`; tabla `canvis` (migraciones 009 y 011); `GET /api/admin/canvis` y el de todo con enlaces `GET /api/admin/historial` (`historialGlobal` en `backend/src/temes/consulta.js`); deshacer en `backend/src/temes/desfer.js`; lista compartida `frontend/src/pages/profesorat/nova/LlistaCanvis.jsx`; frases en catalán en `frontend/src/logic/historial.js`; plan consola §8 (C2c) |
| Tokens de agente (MCP): crear, revocar, comprobar; pantalla de la consola | `backend/src/db/tokens.js` + `backend/src/validacion/tokens.js`; `frontend/src/pages/profesorat/TokensAgent.jsx`; plan `docs/planes/plan-consola-i-mcp.md` §7.3 |
| Servidor MCP (`/mcp`): autenticación con token, límite, herramientas de lectura y escritura; capa de temas con el alcance del token; borradores (`preguntas.esborrany`) y `publica` | `backend/src/routes/mcp.js` + `backend/src/mcp/servidor.js` + `backend/src/temes/consulta.js` (lectura) y `escriptura.js` (escritura y permisos de banco compartido); nombres de tipos para el MCP en `backend/src/catalogo/nomsTipus.js`; plan §7.2 y §7.4 |
| Apartados con nombre de un banco (`bancos.apartats`) | `validarApartats` en `backend/src/validacion/modos.js`; `frontend/src/pages/profesorat/EditorApartats.jsx` |
| Bloques de preguntas (lógica pura) y su guardado | `frontend/src/logic/blocs.js`; `POST /api/alumnes/blocs` en `backend/src/routes/alumnes.js` |
| Vista previa de un modo (pantalla de práctica reutilizable con "entorno") | `frontend/src/pages/profesorat/VistaPrevia.jsx` + `PracticaModo` en `frontend/src/pages/Practica.jsx` |
| Modos y bancos: validación y operaciones | `backend/src/validacion/modos.js` + `backend/src/db/modos.js`; en la consola, el asistente «Nou tema» (`nova/NouTema.jsx`; el banco se crea con el tema) y Administració › Bancs (`nova/AdminBancs.jsx`) |
| Entorno de los e2e (esquema `e2e`, puertos 3199/5199, contraseña de prueba) | `e2e/entorno.js` + `playwright.config.js` + `backend/scripts/preparar-e2e.js` |
| Tests de la API | `backend/test/*.test.js` (esquema `test`, en serie; helper `preparar.js`) |

## Convenciones de los documentos

- Planes en `docs/planes/`; resto de documentación en `docs/` (por asignatura en `docs/<asignatura>/` para material fuente).
- Documentos en castellano. La interfaz de la web va en catalán.
- Cada plan empieza con un aviso de estado (borrador / vigente / sustituido) y fecha.
- Decisiones pendientes marcadas con ❓; al cerrarlas, se pasan a "Confirmadas" con fecha.

## Mantenimiento de este índice

**Obligatorio**: al crear, mover o ampliar un documento (o un apartado relevante), actualiza el mapa de temas y, si cambia la fase, el apartado "Estado del proyecto".
