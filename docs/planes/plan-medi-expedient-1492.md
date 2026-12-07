# Plan: Medi 6è · "Expedient 1492" (Colom i el descobriment d'Amèrica)

> **Estado: vigente** · 2026-12-07. R1–R6 hechas y desplegadas (2026-12-07). El mismo día el modo pasó de Reptes a **Medi** (§9). Queda la revisión de las preguntas por el usuario (§8).
> Los apartados 1–8 se escribieron cuando el tema iba en Reptes: donde dicen Reptes, `reptes-pregunta` o `reptes-expedient-1492-6`, ahora es Medi, `medi-test` y `medi-expedient-1492-6` (§9).
> Temario transcrito: `docs/medi/temari-expedient-1492.md`.

## 1. Objetivo
Preparar el examen de Reptes de 6è sobre la Edat Moderna, los grandes viajes y el descubrimiento de América. El examen será **tipo test con 3 respuestas posibles**, así que la web practicará exactamente eso: preguntas de opción múltiple con 3 opciones, en catalán.

## 2. Qué ya existe (no hace falta código nuevo, en principio)
- El formato de banco `opcio_multiple` ya admite de 2 a 6 opciones (`backend/src/validacion/preguntas.js`), así que 3 opciones funcionan tal cual.
- Hay un precedente idéntico: la asignatura **Medi** de 6è con el modo "Canvis en el relleu" y el banco `medi-canvis-relleu-6` (tipo `medi-pregunta`).
- Las preguntas se pueden cargar desde la consola (`/profesorat` → importar) o en `backend/datos/contenido.json` + `make seed`.

## 3. Bloques de preguntas (según las misiones del cuaderno)
| Bloque | Contenido | Nº aprox. |
|---|---|---|
| A. Ens situem en el temps | etapas de la historia, fechas que las separan, siglos (romanos, a qué siglo pertenece un año), duraciones (dècada, segle, mil·lenni) | 15 |
| B. Un món que canvia | brúixola, astrolabi, cartografia, caravel·la, impremta; otros inventos | 8 |
| C. Ruta de la Seda i Marco Polo | productos, ciudades, intermediarios, fechas de Marco Polo, Kublai Khan, *Il Milione*, Cambaluc | 12 |
| D. Noves rutes | Portugal (sur, vorejar l'Àfrica) vs. Castella (oest), Vasco da Gama, Cap de Bona Esperança, Calicut | 7 |
| E. Colom: projecte i primer viatge | proposta, finançament, Capitulacions de Santa Fe, Palos, Canàries, tres naus, 12-10-1492, Bahames, Cuba, Santo Domingo, "creia que eren les Índies" | 14 |
| F. Conquesta de Mèxic i del Perú | Cortés, Moctezuma, Tenochtitlan (1519–1521), Pizarro, Atahualpa, Huáscar, guerra civil; los 5 factores | 14 |
| G. Conseqüències i canvis | malalties, pèrdua de població, explotació, esclavitud, imposició cultural; intercambio de productos entre continentes; cambios en Europa | 12 |
| H. Altres dades de l'examen (solo nivel 3) | Reis Catòlics (Isabel i Ferran), Moctezuma II, Las Casas, Vespucci, Enric de Portugal, Brasil, xocolata, tabac, or i plata, segles XV i XVI | 10 |
| **Total** | | **~90** (con 5 opciones cada una) |

Criterios para las preguntas:
- Solo lo que dice el cuaderno (no meter datos de fuera, p. ej. el origen de Colom).
- Distractores plausibles y del propio temario (otras etapas, otros personajes, otras fechas), nunca absurdos.
- Enunciados cortos, una sola idea por pregunta.

## 4. Decisiones

### Confirmadas (2026-12-07)
- **Dónde va**: nueva asignatura **"Reptes"** en 6è, con un modo "Expedient 1492". No va en Medi.
- **Por niveles**, y **cada nivel debe explicar al alumno qué incluye** (texto visible junto al selector de nivel). Reparto propuesto:
  - **Nivell 1 · Abans de Colom**: les etapes de la història i els segles, els invents per navegar, la Ruta de la Seda i Marco Polo (bloques A–C).
  - **Nivell 2 · Colom i la conquesta**: les noves rutes de Portugal i Castella, el projecte i el primer viatge de Colom, la conquesta de Mèxic i del Perú, i les conseqüències (bloques D–G).
  - **Nivell 3 · Com l'examen**: preguntes de tot el tema barrejades.
- Las 18 fotos son el cuaderno completo (los números de algunas páginas quedan tapados por las grapas).
- Describir los niveles en **todas** las asignaturas queda apuntado para más adelante en `docs/pendiente.md` §4.

### Examen de ejemplo (recibido el 2026-12-07)
Transcrito en `docs/medi/examen-exemple-america.md`. Lo que cambia respecto a lo previsto:
- Tiene **5 opciones (A–E)**, no 3.
- Distractores mezclados: unos **muy cercanos** (fechas con las cifras cambiadas, otro conquistador, otro imperio) y otros **absurdos o anacrónicos** (petróleo, GPS, turismo).
- Alguna pregunta en **negativo** ("Quins productes **no** eren…") y el mismo dato preguntado de varias maneras.
- Pregunta cosas que **no están en el cuaderno**: Reis Catòlics (Isabel i Ferran), Moctezuma II, Bartolomé de Las Casas, Amerigo Vespucci, Enric de Portugal, Joan I de Portugal, Brasil, xocolata, tabac, or i plata, "segles XV i XVI".
- Incluye una **actividad de localización** en un mapa del mundo (Portugal, Índia, Xina, Mèxic, Perú, Atlàntic, Brasil, Àfrica).

### Confirmadas tras el examen (2026-12-07)
- **5 opciones** por pregunta, como en el examen.
- El contenido que sale en el examen y no en el cuaderno entra como **tema H** ("Altres dades de l'examen": Reis Catòlics, Las Casas, Vespucci, Enric de Portugal…), **solo en el nivel 3**.
- **El mapa se hace** (es importante): nuevo tipo de ejercicio generado, ver §5.3.

- Mapa: las cuatro formas a)–d) de §5.3, con el reparto por niveles propuesto (confirmado 2026-12-07).
- Preguntas marcadas por tema y filtro por nivel (§5.2), confirmado 2026-12-07.

## 5. Lo que hay que programar (detectado al revisar el código)
Hoy un nivel solo cambia los **tipos de ejercicio y la dificultad** (`operaciones` + `params`, migración `007_nivells.sql`); el **banco es del modo**, igual para todos los niveles, y los niveles no tienen texto. Hacen falta dos cosas genéricas (servirán para otras asignaturas):

1. **Descripción de cada nivel** (`descripcio`, texto corto opcional): el del nivel 1 va en el modo (es el propio modo) y los de los niveles 2 y 3 en `modo.nivells[]`. Se edita en la consola (`FormModo.jsx`), viaja por la API y se muestra bajo el selector de nivel en `PracticaModo` (`pages/Practica.jsx`). Sin descripción, todo se ve como ahora.
2. **Filtrar las preguntas del banco por nivel**: un campo **`tema`** opcional en cada pregunta (A–G de la tabla del §3) y un parámetro del nivel con los temas que entran (vacío = todas). Así hay **un solo banco** (sin duplicar preguntas) y el nivel 3 simplemente no filtra. Implica: migración 008 (`preguntas.tema`), validación, importar/exportar (una columna más), formulario de pregunta en la consola y el filtro al cargar el banco en la práctica.
   - Alternativa descartada: un banco por nivel → habría que duplicar todas las preguntas en el del nivel 3.
3. **Mapa del mundo** (tipos generados, no de banco, como `direccions.js` + `MapaCiutat.jsx` de anglès):
   - **Dibujo**: mapa del mundo simplificado en SVG (continentes a partir de Natural Earth, de dominio público, reducido para que pese poco), con océanos rotulados solo cuando no se pregunta por ellos.
   - **Lugares** (lista comprobada por test: nombre, coordenadas, tipo): los 8 del examen (Portugal, Índia, Xina, Mèxic, Perú, Atlàntic, Brasil, Àfrica) + los del cuaderno (Castella, Palos, Canàries, Bahames, Cuba, Lisboa, Cap de Bona Esperança, Calicut, Venècia, Istanbul, Samarcanda, Xi'an/Cambaluc, Pacífic, Índic, Amèrica, Europa, Àsia).
   - **Tres formas de preguntar** (propuesta):
     - **a) "Què hi ha al punt marcat?"**: un solo marcador en el mapa y 5 nombres para elegir. La más fácil.
     - **b) "Quin número és el Perú?"**: mapa con 5–8 marcadores numerados y 5 números para elegir. Es una pregunta de la tabla del examen.
     - **c) "Completa la taula"** (igual que el examen): mapa con 8 marcadores numerados; para cada lugar se elige su número con botones (como `ConstruirRuta`). Cuenta como una pregunta, bien si están todos.
     - **d) Rutas** (opcional): se dibuja una ruta (Colom, Vasco da Gama, Marco Polo, Ruta de la Seda) y se pregunta de quién es.
   - **Niveles**: nivel 1 → a) con lugares de la Ruta de la Seda y Marco Polo; nivel 2 → a) y b) con lugares de Colom, Vasco da Gama, Mèxic y Perú; nivel 3 → b), c) y d) con todo, mezclado con las preguntas del banco.

## 6. Fases
- **R1** (hecha): transcribir el temario → `docs/medi/temari-expedient-1492.md`.
- **R2** (hecha, pendiente de revisión del usuario): 105 preguntas en `docs/medi/preguntes-expedient-1492.csv` (columna `tema` 1–8 = bloques A–H del §3). Antes:
  redactar las ~80 preguntas en `docs/medi/preguntes-expedient-1492.csv` (formato de importación `;`, con su tema A–G) para revisarlas antes de cargarlas. Ajustar al examen de ejemplo cuando llegue.
- **R3** (hecha): descripción de los niveles (§5.1), con tests.
- **R4** (hecha): tema de la pregunta y filtro por nivel (§5.2), con tests.
- **R4b** (hecha): mapa del mundo: lista de lugares, dibujo SVG, tipos a)–d) y tests (§5.3).
- **R5** (hecha en `backend/datos/contenido.json`): crear la asignatura Reptes, el modo, el banco y los 3 niveles con su descripción; cargar las preguntas; `make export-contenido`.
- **R6**: `make test`, `make test-backend`, `make test-e2e`; push a `main` y `make test-e2e-prod`.

## 7. Muestra de preguntas (para validar el estilo)
1. En quina etapa de la història va tenir lloc el descobriment d'Amèrica? → **Edat Moderna** · Edat Mitjana · Edat Contemporània
2. Quin fet marca el final de l'Edat Moderna? → **La Revolució Francesa (1789)** · La caiguda de l'Imperi Romà (476) · El descobriment d'Amèrica (1492)
3. A quin segle pertany l'any 1492? → **XV** · XIV · XVI
4. Quants anys té un mil·lenni? → **1.000** · 100 · 10
5. Per a què servia l'astrolabi? → **Per calcular la posició a partir dels astres** · Per fer còpies de llibres · Per assenyalar el nord
6. Com es deia el llibre de Marco Polo? → ***Il Milione*** · El Quixot · Diari de bord
7. Qui era Kublai Khan? → **L'emperador de la Xina** · Un comerciant venecià · Un navegant portuguès
8. Per què augmentava el preu dels productes de la Ruta de la Seda? → **Perquè cada intermediari hi afegia un benefici** · Perquè es feien malbé pel camí · Perquè els pagaven amb or
9. Quina ruta va triar Portugal per arribar a l'Índia? → **Vorejar l'Àfrica cap al sud** · Navegar cap a l'oest per l'Atlàntic · Seguir la Ruta de la Seda
10. Com es diuen els acords entre Colom i la Corona de Castella? → **Capitulacions de Santa Fe** · Tractat de Tordesillas · Il Milione
11. Quan va arribar Colom a les Bahames? → **12 d'octubre de 1492** · 12 d'octubre de 1519 · 12 d'octubre de 1789
12. Qui era l'emperador inca quan van arribar els castellans? → **Atahualpa** · Moctezuma · Kublai Khan
13. Quin producte va arribar d'Amèrica a Europa? → **La patata** · El blat · El cavall
14. Per què les malalties europees van afectar tant els indígenes? → **Perquè no hi tenien defenses** · Perquè no tenien metges · Perquè feia molt fred

## 8. Cómo quedó (2026-12-07)

### Modelo y API
- Migración `008_descripcio_tema.sql`: `modos.descripcio` (texto del nivel 1) y `preguntas.tema` (1–99, opcional). Los textos de los niveles 2 y 3 van en `modos.nivells[].descripcio`.
- Validación: descripción ≤ 200 caracteres (`backend/src/validacion/modos.js`); tema entero 1–99 o vacío (`backend/src/validacion/preguntas.js`).
- Importar/exportar: en opción múltiple se puede poner una primera columna con el tema (`tema;enunciat;correcta;…`); el CSV exportado la incluye si alguna pregunta tiene tema.
- Parámetro `temes` (lista) en `reptes-pregunta` y en los 4 tipos de mapa (`backend/src/catalogo/parametres.js`): vacío = todos.

### Frontend
- Selector de nivel: si los niveles tienen descripción, cada botón la enseña (`SelectorNivell` en `pages/Practica.jsx`); un modo sin niveles pero con descripción la enseña debajo del título.
- Consola: campo "Què inclou el nivell N" en cada nivel (`FormModo.jsx`) y "Tema" en las preguntas de opción múltiple (`FormPregunta.jsx`; se ve como etiqueta en la lista del banco).
- `logic/reptes.js`: pregunta del banco filtrada por temas (si ningún tema coincide, todas).
- Mapa: `logic/mapaMon.js` (30 lugares con coordenadas reales, 5 rutas, generadores, reglas para no juntar puntos que se tapan o se contienen, encuadre `vista`), `logic/mapaMonGeo.js` (contorno generado de Natural Earth 110m con `frontend/scripts/mapa-mon-topo2svg.py`), `components/MapaMon.jsx` y `components/TaulaMapa.jsx`.
- Cuando un modo mezcla preguntas y mapa, el mapa sale 1 de cada 4 veces (`elegirTipoOperacion`). Los fallos de mapa no van a "Per repassar" (sin el mapa no se entienden).

### Contenido (6è → Reptes → Expedient 1492, banco `reptes-expedient-1492-6`)
| Nivel | Tipos | Temas |
|---|---|---|
| 1 · Abans de Colom | preguntas + "quin lloc està marcat" | 1, 2, 3 |
| 2 · Colom i la conquesta | preguntas + lloc marcat + quin número | 4, 5, 6, 7 |
| 3 · Com l'examen | preguntas + quin número + completa la taula + quina ruta | todos (incluido el 8) |

### Pendiente
- Revisión de las 105 preguntas por el usuario.
- En el móvil, con puntos repartidos por todo el mundo, los números del mapa quedan pequeños (el mapa se acerca a la zona de la pregunta cuando puede).
- **Despliegue (R6), hecho el 2026-12-07** (migración 008, commit 6a745f0, seed: 1 asignatura, 1 modo, 1 banco, 105 preguntas; `make test-e2e-prod` en verde), en este orden porque dev y prod comparten la BD: `make migrate` (columnas nuevas, compatibles con el código desplegado) → push a `main` → `make seed` (crea la asignatura, el modo y el banco; no toca lo existente) → `make test-e2e-prod`.


## 9. "Expedient 1492" pasa de Reptes a Medi (hecho, 2026-12-07)
El tema es de **Medi**, no de Reptes (corrección del usuario, 2026-12-07; sustituye la decisión 1 de §4).

**Confirmadas (2026-12-07)**
- Mover el modo (no borrarlo y crearlo): conserva niveles, descripciones, banco, los **bloques jugados y sus récords** (cuelgan de `modo_id`) y "Per repassar". URL nueva: `/6-primaria/medi/expedient-1492`.
- Reptes, vacía, se **desactiva** (no se borra), por si algún día hay reptes de verdad.
- **Nombres internos también cambian**: tipo `reptes-pregunta` → `medi-test`; `logic/reptes.js` → `logic/mediTest.js` (`generarMediTest`); banco `reptes-expedient-1492-6` → `medi-expedient-1492-6` ("Medi: Expedient 1492 (6è)"); textos de la consola "Reptes, mapa…" → "Medi, mapa…"; `e2e/reptes.spec.js` → `e2e/expedient-1492.spec.js`; `docs/reptes/` → `docs/medi/`; este plan → `plan-medi-expedient-1492.md`. Los tipos de mapa (`mapa-*`) no llevaban "reptes" y no cambian.

**Cómo se hizo**
- Script de una vez `backend/scripts/expedient-1492-a-medi.js` (una transacción; sin `--aplica` hace ROLLBACK): mueve el modo a Medi (al final), cambia el tipo en `operaciones`, `params` y `nivells`, renombra el banco y los fallos de "Per repassar" (`fallos_alumnes.tipo`; si un alumno ya tuviera el mismo fallo con el tipo nuevo, los suma) y desactiva Reptes. Comprueba al final que no queda ningún `reptes-pregunta`. Aplicado el 2026-12-07 tras el despliegue (commit 3f705b7): 9 bloques jugados conservados y 11 fallos renombrados; `make export-contenido` sin cambios de contenido y `make test-e2e-prod` en verde.
- Orden (BD compartida): tests en local → push → en cuanto Railway sirve el código nuevo, `--aplica` (unos minutos con el modo roto entre el despliegue y el script) → `make export-contenido` (debe salir igual que el `contenido.json` ya editado) → `make test-e2e-prod`.
