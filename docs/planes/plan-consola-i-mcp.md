# Plan: rehacer la consola del profesorado y servidor MCP para agentes de IA

> **Estado: hecho** · 2026-12-07, actualizado 2026-12-08. Hechas C1, M1, M2 y C1b (§7), C2 entera (C2a, C2b, C2c; §8), C3 (§9), C4 (§10) y C5 (§11): la consola nueva es la única. **La fase P (cuentas de profesor y sus tokens) queda aplazada sin fecha** (2026-12-08, decisión 13): se retomará si algún día entra un profesor real. M3, opcional.

Dos retos relacionados:
- **A. Consola**: hoy no es lo bastante clara para gestionar temas y preguntas. Se propone rehacerla alrededor del **tema**, no de las tablas de la BD.
- **B. MCP**: un servidor MCP para que un agente de IA (Claude Code, claude.ai…) pueda consultar y modificar ejercicios y crear temas nuevos.

Van juntos porque los dos necesitan lo mismo por debajo: **operaciones "de tema"**, con su validación y un registro de cambios. Si se hace esa capa una vez, la consola nueva y el MCP la comparten.

## 1. Cómo está hoy (2026-12-07)
- **Consola** (`frontend/src/pages/profesorat/`, unas 2.000 líneas): árbol a la izquierda (cursos → asignaturas → modos, y aparte los bancos) y una ficha a la derecha.
- **API** (`backend/src/routes/admin.js`, unas 30 rutas): una por tabla (cursos, asignaturas, modos, bancos, preguntas, alumnos) más importar/exportar. Sesión por cookie con una contraseña compartida (`TEACHER_PASSWD`).
- **Contenido**: 6 cursos, 8 bancos, 557 preguntas, unos 120 tipos de ejercicio.

**Lo que más le cuesta al usuario** (2026-12-07):
- El árbol de la izquierda enseña **todas las asignaturas y todos los modos a la vez**: hay que agruparlos y poder plegar/desplegar por asignatura.
- Al abrir un modo (p. ej. Mates → Estimacions) aparece un **cuadro enorme de "Tipus d'exercici"** que no se entiende ("¿qué es eso?"), y después "Dificultat (opcional)". Todo eso parece "cosa de programador": **separar el dato del código**.

**Problemas detectados al revisar la consola:**
1. **Un tema está repartido en varias pantallas**: el modo (tipos, niveles, parámetros) en un sitio y sus preguntas en otro (el banco), enlazados por un desplegable. Para "Expedient 1492" hay que saltar entre la ficha del modo y la del banco.
2. **Se habla el idioma de la BD**: "modo", "banco", "operaciones", "params", slugs… en vez de "tema", "preguntas", "qué se practica en cada nivel".
3. **Elegir tipos**: una lista larga de unos 120 tipos agrupados; no se ve un ejemplo de cómo es cada uno.
4. **Niveles**: cada nivel repite el formulario de tipos y parámetros; no se ve de un vistazo qué cambia entre el 1, el 2 y el 3 (la descripción ayuda, pero se escribe a mano).
5. **Los temas de las preguntas son números** (1–8 en Expedient 1492): en la consola y en los niveles sale "Tema 3", no "Ruta de la Seda". Además "tema" choca con el sentido de "tema = unidad didáctica".
6. **Crear un tema nuevo** son muchos pasos sueltos (banco → importar → modo → tipos → niveles → probar → activar) sin guía.
7. **No hay historial**: no se sabe qué cambió ni quién, y no se puede deshacer. Con un agente escribiendo, esto pasa a ser imprescindible.
8. **Lo que no se puede hacer desde la consola**: tipos de ejercicio nuevos (el mapa del mundo, las rutas de inglés…), que necesitan programarse. Tampoco los podrá hacer un agente por MCP (§4.4).

## 2. Idea central: el "tema" como unidad
En la consola (y en el MCP) se trabaja con **temas**: cada tema es un modo **con sus preguntas y sus niveles**, todo en una ficha.
- **Tema** = modo actual (nombre, descripción, estado, niveles) + su banco de preguntas (si tiene). El banco deja de ser algo que se gestiona aparte; los bancos compartidos (Vocabulari y Vocabulari escrit) siguen funcionando, en "Avançat".
- **Apartats**: los números de tema de las preguntas pasan a tener **nombre** ("1 · Etapes", "3 · Ruta de la Seda"…), guardados en el banco. Los niveles eligen apartados por nombre. Cambio de BD pequeño: `bancos.apartats JSONB` (`[{ num, nom }]`); la columna `preguntas.tema` se queda como está.
- **Registro de cambios**: tabla nueva `canvis` (cuándo, quién (consola o agente), qué tema, qué cambió: antes/después en JSON). Permite ver el historial de un tema y deshacer el último cambio.
- **Estado del tema**: `esborrany` (no lo ven los alumnos) / `publicat`. Lo que crea un agente nace en borrador y se publica cuando el profesor lo pide (§7.4).

## 3. Reto A: consola nueva

### 3.1 Redistribución (fase C0, aceptada 2026-12-07)

#### Inventario: qué hace hoy la consola y adónde iría
| Función | Hoy | Propuesta |
|---|---|---|
| Ver todo el contenido | Árbol de la izquierda con todos los cursos, asignaturas y modos abiertos, y los bancos aparte | **Contingut**: un curso a la vez (selector arriba) y sus asignaturas plegables |
| Crear/editar un modo: nombre, slug, color, tipos, dificultad, niveles, descripción, banco, tamaño de bloque, activo | Ficha del modo + formulario largo (`FormModo`, ~300 líneas) | **Ficha del tema**, repartida en pestañas: Resum / Nivells / Preguntes / Historial / Avançat |
| Preguntas: ver, buscar, crear, editar, activar/desactivar, borrar, importar, descargar CSV | Ficha del banco (otra pantalla, enlazada desde el modo) | Pestaña **Preguntes** del tema, agrupadas por apartado |
| Crear/editar/borrar bancos, banco compartido entre modos | Lista de bancos en el árbol, "Nou banc" | El banco se crea solo con el tema. Los compartidos y los que no usa nadie, en **Administració › Bancs** |
| Probar un modo (vista previa, también inactivo) | Botón en la ficha del modo | Igual, en Resum y en cada nivel ("Prova aquest nivell") |
| Cursos: crear, nombre, icono, color, dificultad del curso, bloque, mayúsculas, celebración, récords, activo, orden, borrar | Ficha del curso | **Administració › Cursos** (se toca poco; solo administrador) |
| Asignaturas: crear, editar, ordenar, activar, borrar | Ficha del curso / de la asignatura | Desde Contingut (botón "+ Assignatura", y "Edita" en la cabecera de cada asignatura); solo administrador |
| Àlies de alumnos: renombrar, PIN nuevo, borrar | Dentro de la ficha del curso | Sección **Alumnes** (por curso) |
| Copia completa (JSON) | Pantalla de inicio de la consola | **Administració › Còpia** |
| Tokens de agente (nuevo) | — | **Administració › Tokens** (fase P: cada profesor, los suyos) |
| Historial de cambios (nuevo) | — | Pestaña del tema y **Administració › Historial** (todo) |

#### Estructura nueva
```
┌ Consola ─────────────────────────────────────────────────────────────────┐
│ [Contingut]  [Alumnes]  [Administració]*          Curs: [6è ▾]   Surt   │   * solo administrador
└──────────────────────────────────────────────────────────────────────────┘

Contingut (6è)                                             [+ Assignatura]*
 ▾ 🔢 Matemàtiques                          16 temes
     Aritmètica             publicat   generat        nivells 1·2 (3 tancat)
     Estimacions            publicat   generat        nivells 1·2 (3 tancat)
     Problemes              publicat   77 preguntes
     …
     [+ Nou tema]
 ▸ 🇬🇧 Anglès                                5 temes
 ▾ 🌋 Medi                                   2 temes
     Canvis en el relleu    publicat   50 preguntes
     Expedient 1492         publicat   105 preguntes  nivells 1·2·3
     [+ Nou tema]
 ▸ ✏️ Català                                 2 temes
 ▸ 📘 Castellà                               3 temes
 ▸ 🧭 Reptes (desactivada)                   0 temes
```
- Cada asignatura se pliega/despliega; se recuerda cuáles tenías abiertas. Un profesor solo ve las suyas (fase P).
- En el móvil, la lista ocupa la pantalla y el tema se abre en otra (sin la columna doble de hoy).

#### Ficha del tema
```
Medi › Expedient 1492                         publicat ●   [Prova'l]  [Despublica]
[Resum] [Nivells] [Preguntes 105] [Historial] [Avançat]

Resum      Nom · Descripció per als alumnes · Enllaç per als alumnes
           105 preguntes en 8 apartats · 9 blocs jugats · últim canvi: fa 2 h (consola)

Nivells    ┌──────────────┬────────────────────────┬────────────────────────┬──────────────────────┐
           │              │ Nivell 1               │ Nivell 2               │ Nivell 3             │
           │ Què inclou   │ Abans de Colom: …      │ Colom i la conquesta…  │ Com l'examen: …      │  ← lo que leen los alumnos
           │ Obert        │ ✓                      │ ✓                      │ ✓                    │
           │ Apartats     │ 1 Etapes, 2 Invents,   │ 4 Noves rutes, 5 Colom │ tots                 │  ← solo si hay preguntas
           │              │ 3 Ruta de la Seda      │ 6 Conquesta, 7 Conseq. │                      │
           │ Exercicis    │ Pregunta tipus test,   │ + quin número és       │ + completa la taula, │
           │              │ lloc marcat al mapa    │                        │ quina ruta           │
           │              │ [Mostra'n un exemple]  │ [Mostra'n un exemple]  │ [Mostra'n un exemple]│
           │              │ [Prova el nivell]      │ [Prova el nivell]      │ [Prova el nivell]    │
           └──────────────┴────────────────────────┴────────────────────────┴──────────────────────┘
           [+ Nivell]   ▸ Opcions avançades (tipus i dificultat de cada nivell)

Preguntes  [Cerca…]  [+ Pregunta]  [Importa]  [Descarrega CSV]   Filtre: [Tots els apartats ▾] [Totes ▾]
           ▾ 1 · Etapes de la història (12)
               En quina etapa…?   Edat Moderna  (+4 opcions)   ● activa   [Edita]
           ▸ 2 · Invents (14)
           …                     [Edita els noms dels apartats]

Historial  Avui 16:20  consola  Ha mogut el tema a Medi            [Desfés]
           Avui 11:02  token: Ismael – Claude Code  +12 preguntes   [Desfés]

Avançat    Adreça (slug) · Color · Preguntes per bloc · Banc de preguntes (compartit amb…) ·
           Esborra el tema
```
- **Nivells**: lo normal es leer y escribir "Què inclou", abrir/cerrar niveles y probarlos. El cuadro de tipos y la dificultad quedan dentro de "Opcions avançades" (§3.2), con los nombres de los tipos más claros.
- **Temas sin niveles** (p. ej. Canvis en el relleu): la pestaña enseña un solo nivel y el botón "+ Nivell".
- **Temas "generats"** (mates, sin preguntas): no tienen pestaña Preguntes.

#### Nou tema (asistente)
1. **Assignatura** (ya elegida si se entra desde ella) y **nom**.
2. **Què es practica**: (a) preguntes tipus test · (b) vocabulari (paraula ↔ traducció) · (c) problemes amb resposta numèrica · (d) exercicis generats que ja existeixen (lista con ejemplo) · (e) copiar un tema existent i canviar-lo.
3. **Apartats** (opcional) y **preguntes**: pegar, importar CSV o escribir. O "ho farà un agent" (deja el tema vacío en borrador).
4. **Nivells**: uno por defecto; "+ Nivell" para dividir por apartados o tipos.
5. **Prova** y **Publica** (o "Desa en esborrany").

#### Administració (solo administrador)
Cursos · Assignatures (crear, ordenar, activar) · Bancs (compartidos o sin usar) · Tokens · Historial global · Còpia completa.

### 3.2 "Tipus d'exercici" y "Dificultat": qué son y cómo separarlos del código
- **Qué son hoy**: hay dos clases de ejercicios. (1) **Del banco**: preguntas escritas (vocabulario, problemas, test de Medi): son datos puros. (2) **Generados**: un programa inventa el ejercicio cada vez (sumas, fracciones, el mapa…). El cuadro "Tipus d'exercici" es la lista de esos unos 120 programas y su casilla dice cuáles se usan en ese modo. "Dificultat" son los números que reciben esos programas (hasta qué número, qué denominadores…).
- **Qué ya es dato y qué es código**: la elección de tipos y la dificultad **ya se guardan en la BD** (por modo y por nivel). Lo que vive en el código es **el catálogo**: qué programas existen y qué parámetros aceptan. Un generador nuevo siempre será código (es un algoritmo).
- **Propuesta**: que el profesor **no vea el catálogo** en el uso normal.
  - La ficha del tema enseña los niveles en lenguaje de alumno ("Nivell 1: sumes i restes fins a 9.999…", con la descripción y un ejemplo generado), no casillas.
  - Cambiar qué se practica se hace con **"receptes"** (combinaciones ya preparadas de tipos + dificultad, con nombre y descripción, guardadas en la BD): "Estimacions · fàcil / mitjà / difícil". Las receptes las prepara el desarrollador o un agente (MCP).
  - El cuadro de tipos y la dificultad fina pasan a **Avançat** (o solo para el rol administrador, §6).

### 3.3 Qué se reutiliza
Validaciones del servidor, vista previa (`PracticaModo` con "entorno"), formularios de parámetros (`CampsParams`), importar/exportar. Se cambian la navegación, la organización de las pantallas y los textos.

## 4. Reto B: servidor MCP

### 4.1 Opinión
Tiene sentido y encaja bien. La mayor parte del contenido de este proyecto ya se ha creado con un agente (transcribir apuntes, redactar preguntas, configurar niveles), pero a través del código y de scripts sueltos. Con MCP, un agente podría hacer lo mismo **sin tocar el repositorio**, desde cualquier sitio, con las mismas validaciones que la consola. Hay que vigilar dos cosas:
- **Desarrollo y producción comparten la BD**: lo que escriba el agente lo ven los alumnos al momento. Por eso lo nuevo entra como **borrador** o **pendiente de revisar**, y nada se borra de verdad (§4.3).
- **El agente solo puede usar los tipos de ejercicio que ya existen**. Un tipo nuevo (como el mapa del mundo) sigue necesitando programarse (§4.4).

### 4.2 Herramientas propuestas
| Grupo | Herramientas | Fase |
|---|---|---|
| Consultar | `llista_cursos`, `llista_temes` (curso/asignatura), `veure_tema` (niveles, apartados, descripción, estado), `llista_preguntes` (filtro por apartado/texto), `cataleg_tipus` (tipos con descripción, formato, parámetros y un ejemplo), `historial` | M1 |
| Preguntas | `crea_preguntes` (varias de una vez), `edita_pregunta`, `desactiva_pregunta`, `importa_csv` | M2 |
| Temas | `crea_tema` (siempre en borrador), `edita_tema` (nombre, descripción, apartados), `configura_nivells`, `marca_revisat`? | M2 |
| Publicar | `publica`: solo cuando el profesor lo pide (confirmado 2026-12-07, §7.4) | M2 |
| Ayudas | Recursos: guía de estilo de preguntas (5 opciones, catalán, nivel de 6è…), formato del CSV, cómo están montados los niveles. Prompts: "crea un tema a partir d'uns apunts" | M3 |

Todas pasan por la capa de temas (§5, fase C1): mismas validaciones que la consola, y cada cambio va al registro `canvis` con quién lo hizo (`agent:<nombre del token>`).

### 4.3 Seguridad
- **Dónde corre**: dentro del mismo backend Express, en `/mcp` (Streamable HTTP; una sola cosa que desplegar) (§7.2).
- **Autenticación**: tokens revocables guardados en la BD (confirmado 2026-12-07: se usará desde Claude Code; §7.3). OAuth (para claude.ai web/móvil) queda para M3, si algún día hace falta.
- **Límites**: sin herramientas de borrar (solo desactivar); sin acceso a los alumnos (àlies, PIN, récords); límite de peticiones; tamaño máximo por llamada (p. ej. 200 preguntas).
- **Deshacer**: con el registro de cambios, cualquier cambio de un agente se puede revisar y revertir desde la consola.

### 4.4 Lo que el MCP no cubre
Tipos de ejercicio nuevos, cambios de diseño o de generadores: sigue siendo trabajo de desarrollo (como hasta ahora). Como mucho, una herramienta `proposa_tipus` que deje la idea apuntada para el desarrollador.

## 5. Fases (cada una desplegable por separado)
| Fase | Qué | Depende de |
|---|---|---|
| **C0** | Acordar los problemas (§1) y bocetos de pantallas (§3.1) | — |
| **C1** | Backend: capa de temas, `bancos.apartats`, registro `canvis`, **tokens de agente con asignaturas** (tabla y pantalla mínima en la consola actual). Detalle en §7 | — |
| **M1** | MCP de solo lectura (`/mcp`, token). Probarlo desde Claude Code | C1 |
| **M2** | MCP con escritura (asignaturas, temas, niveles, preguntas; todo nace en borrador y se publica cuando el profesor lo pide) | M1 |
| **C1b** | Arreglo rápido en la consola actual: árbol agrupado por asignatura y plegable (petición del usuario; independiente del resto) | — |
| **P** | (Aplazada sin fecha, decisión 13) Cuentas de profesor (§6.2) y tokens asociados a cada profesor | M2 |
| **C2** | Consola nueva: inicio por curso/asignatura y ficha de tema con pestañas (Resum, Preguntes, Historial); convive con la antigua | C1 |
| **C3** | Pestaña Nivells comparativa, tipos con ejemplo, apartados con nombre | C2 |
| **C4** | Asistente "Nou tema" y revisión de lo que hacen los agentes | C3, M2 |
| **C5** | Retirar la consola antigua; Alumnes en sección propia | C4 |
| **M3** | (Opcional) recursos y prompts del MCP; OAuth para claude.ai | M2 |

**Orden (2026-12-07)**: el MCP va primero, pero antes de escribir código se repasa la redistribución de la consola (C0, §3.1), para que la capa común (C1) sirva a las dos. Queda: ~~C0~~ → ~~C1~~ → ~~M1~~ → ~~M2~~ → ~~C1b~~ → ~~C2~~ → ~~C3~~ → ~~C4~~ → ~~C5~~. **P** aplazada sin fecha (2026-12-08, decisión 13). M3, opcional, cuando haga falta.

## 6. Decisiones
### Confirmadas (2026-12-07)
1. **Lo que cuesta de la consola**: árbol sin agrupar y el cuadro de "Tipus d'exercici"/"Dificultat" que no se entiende (§1, §3.2).
2. **La usarán otros profesores**: tiene que ser fácil de usar → cuentas de profesor (fase P) y lo técnico escondido (§3.2).
3. **MCP desde Claude Code con token**. Hace falta poder generar tokens (§7.3).
4. ~~Permiso "pot publicar" por token~~ → sustituida por la 9.
5. **Se empieza por el MCP.**
6. **"Apartats"** para los subtemas de las preguntas; "tema" para la unidad.

7. **Un token por persona**, con **a qué asignaturas tiene acceso**. Dos clases: **administrador** (todo; el del usuario) y **profesor** (solo sus asignaturas; un profesor puede llevar varias) (§7.3).
8. **Agentes: temas y asignaturas sí, cursos no.** Crear asignaturas, solo con token de administrador (un profesor solo trabaja dentro de las suyas).
9. **Todos los tokens pueden publicar, pero solo cuando el profesor lo pide explícitamente**: lo que crea un agente nace en borrador y solo pasa a los alumnos con `publica` (§7.4). Desaparecen "pot publicar", "pendent de revisar" y la lista "Pendents d'aprovar".

10. **Redistribución de la consola (§3.1) aceptada** con las propuestas: selector de curso arriba; cada profesor gestiona los àlies de los cursos donde tiene alguna asignatura; "Opcions avançades" de los niveles plegadas para todos; la dificultad del curso pasa a Administració › Cursos; basta con el esquema, sin boceto clicable.
11. **Corregir lo ya publicado se aplica al momento** (confirmado 2026-12-07): una errata en una pregunta o un cambio de nivel en un tema publicado no pasa por borrador; queda en el historial y se puede deshacer (§7.4).
12. **Las cuentas de profesor (fase P) van al final** (2026-12-08), después de C5. Mientras tanto la consola sigue con la contraseña única (administrador) y los profesores trabajan con su token por MCP. Lo que C2–C5 hagan "por profesor" (ver solo sus asignaturas, sus àlies, sus tokens) se deja preparado pero no se activa hasta P.
13. **La fase P queda aplazada sin fecha** (2026-12-08): ni cuentas de profesor ni tokens por profesor de momento. Se retomará si algún día entra un profesor real; mientras, el administrador entra con la contraseña única y crea los tokens en Administració › Tokens. Apuntado en `docs/pendiente.md` §4.

### Pendientes ❓
1. ❓ (fase P, aplazada sin fecha) **Cómo entra cada profesor** (propuestas: correo + contraseña creada por el administrador, o enlace de invitación).
2. ~~❓ (C2–C4) "Receptes" (§3.2)~~ → no por ahora (2026-12-08, §9).

## 7. Detalle de C1, M1, M2 y C1b (lo primero que se hace)

### 7.1 C1: base común (hecha, 2026-12-07)
- **Migración 009** (`backend/src/db/migraciones/009_canvis_tokens_apartats.sql`):
  - `bancos.apartats JSONB NOT NULL DEFAULT '[]'` (`[{ "num": 3, "nom": "Ruta de la Seda i Marco Polo" }]`). Validación en `validarApartats` (`backend/src/validacion/modos.js`): números 1–99 sin repetir, nombre de hasta 60 caracteres. Entran en la copia del contenido (exportar/sembrar). Expedient 1492 ya tiene los 8 nombres (bloques A–H de §3 del plan de Expedient).
  - Tabla `canvis`: `quan, autor` (`consola` o `token:<nom>`)`, entitat` (`curso` / `asignatura` / `modo` / `banco` / `pregunta`)`, entitat_id, banco_id` (para ver el historial de un tema con sus preguntas)`, accio` (`crea` / `edita` / `borra` / `importa`)`, abans, despres`.
  - Tablas `tokens_agent` (`nom, rol` admin/professor`, hash, creat_en, ultim_us, revocat_en`) y `tokens_assignatures`.
- **Historial**: `backend/src/db/canvis.js` (`registrarCanvi`, `llistarCanvis`). Todas las escrituras de contenido (`db/preguntas.js`, `importar.js`, `modos.js`, `estructura.js`) aceptan `{ autor }` (por defecto `consola`) y apuntan el cambio. Mover (orden) no se apunta. API: `GET /api/admin/canvis?entitat=&entitatId=&bancoId=&limit=`.
- **Tokens**: `backend/src/db/tokens.js` (`crearToken` devuelve el token en claro una sola vez, `llistarTokens`, `revocarToken`, `comprovarToken`) y `backend/src/validacion/tokens.js`. API: `GET/POST /api/admin/tokens`, `POST /api/admin/tokens/:id/revoca`. Formato `pa_` + 43 caracteres; en la BD, SHA-256.
- **Consola actual**: pantalla "🔑 Tokens d'agent" (`frontend/src/pages/profesorat/TokensAgent.jsx`): crear (nombre, administrador o profesor con sus asignaturas por curso), el token y la orden `claude mcp add …` solo al crearlo, último uso, revocar. En la ficha del banco, "Apartats" (`EditorApartats.jsx`) y la etiqueta de cada pregunta con el nombre ("3 · Ruta de la Seda i Marco Polo"). En la consola, "Tema" de las preguntas pasa a "Apartat".
- Tests: `backend/test/canvis-tokens.test.js`, `e2e/tokens-apartats.spec.js`.
- **Desplegada el 2026-12-07** (commit f7e03bd): `make migrate` → push → nombres de los apartados de Expedient 1492 puestos en la BD (autor `script`) → `make export-contenido` → `make test-e2e-prod` en verde.
- **Movido a fases posteriores**: la capa de operaciones de tema (`backend/src/temes/`) se hace en M1, que es quien la usa; "desfés" va con la pestaña Historial (C2).

### 7.2 M1: MCP de solo lectura (hecha, 2026-12-07)
- Dentro del mismo Express, en `/mcp` (Streamable HTTP, sin estado: un servidor por petición, respuestas JSON), con el SDK oficial `@modelcontextprotocol/sdk` (1.32) y `zod`. Una sola cosa que desplegar. Ruta: `backend/src/routes/mcp.js`; herramientas: `backend/src/mcp/servidor.js`. En local, Vite también redirige `/mcp` al backend.
- Autenticación: cabecera `Authorization: Bearer <token>` comprobada con `comprovarToken` (apunta el último uso); sin token válido o revocado, 401. Límite: 120 peticiones por minuto y token (en memoria). Solo POST (GET/DELETE → 405).
- **Capa de temas** (`backend/src/temes/consulta.js`): un "tema" es un modo con su banco. Todo se filtra por el alcance del token (administrador: todo; profesor: sus asignaturas). Lo que no existe y lo que no se puede ver responden igual ("no existeix o no hi tens accés").
- Herramientas (en catalán, todas marcadas de solo lectura; respuesta en JSON compacto):
  - `llista_cursos`: cursos con sus asignaturas (y cuántos temas tienen).
  - `llista_temes` (curso y/o asignatura): id, nombre, activo, ruta en la web, tipos, cuántos niveles, banco con cuántas preguntas.
  - `veure_tema`: niveles (tipos con nombre, parámetros, descripción, abierto), tamaño del bloque, banco (formato, apartados con nombre y cuántas preguntas, otros temas que lo comparten).
  - `llista_preguntes`: filtros por apartado, texto y estado; paginación (máximo 200).
  - `cataleg_tipus`: los 119 tipos por grupos, formato de banco y parámetros; búsqueda por texto. Los nombres y grupos están copiados en `backend/src/catalogo/nomsTipus.js` (un test del frontend comprueba que coinciden).
  - `historial`: cambios de un tema (modo, banco y preguntas); sin tema, todo (solo administrador).
- El servidor da al agente unas instrucciones con la estructura (curso → asignatura → tema, niveles, bancos y apartados).
- Alta en Claude Code: `claude mcp add --transport http practica https://practica-jungfrau.up.railway.app/mcp --header "Authorization: Bearer <token>"` (la pantalla de tokens ya da la orden hecha).
- Tests: `backend/test/mcp.test.js` (cliente MCP del SDK contra el esquema `test`: 401, alcance de profesor, filtros, catálogo, historial) y `e2e/mcp.spec.js` (sin token, 401; también en producción).
- **Desplegada el 2026-12-07** (commit b45248b, sin migraciones): prueba real contra producción con un token de administrador temporal (las 6 herramientas; Expedient 1492 con sus 8 apartados y 105 preguntas; token revocado después) y `make test-e2e-prod` en verde (35).

### 7.3 Tokens (confirmado 2026-12-07)
- **Uno por persona**, creado desde la consola (hoy, quien entra con la contraseña es el administrador). Se enseña una sola vez; en la BD solo queda su hash. Si se pierde, se revoca y se crea otro.
- **Administrador**: todo (todos los cursos y asignaturas, crear asignaturas). Es el del usuario.
- **Profesor**: una lista de asignaturas (cada asignatura es de un curso: "Medi 6è" no es "Medi 1r"); puede llevar varias. Ve y cambia solo los temas y preguntas de esas asignaturas. Un banco compartido entre asignaturas solo lo puede tocar si todas son suyas.
- El historial (`canvis`) guarda el nombre del token: se sabe qué persona hizo cada cambio.
- Con las cuentas de profesor (fase P), cada profesor gestionará sus propios tokens.

### 7.4 M2: escritura (hecha, 2026-12-07)
Diseño (lo acordado):
- Herramientas: `crea_assignatura` (solo administrador), `crea_tema`, `edita_tema` (nombre, descripción, apartados), `configura_nivells`, `crea_preguntes`, `edita_pregunta`, `desactiva_pregunta`, `importa_csv`, `publica`.
- **Publicar solo cuando el profesor lo pide** (decisión 9):
  - Lo que crea un agente nace **en borrador** (desactivado): un tema nuevo, una asignatura nueva y las preguntas nuevas, también las que se añaden a un tema ya publicado.
  - `publica` (un tema entero o unas preguntas) es la única herramienta que lo enseña a los alumnos. Su descripción dice al agente que solo la use si el profesor lo ha pedido expresamente en la conversación, y la respuesta de las demás herramientas recuerda "queda en esborrany; per publicar-ho, demana-ho". Además, Claude Code pide permiso al usuario antes de cada llamada de una herramienta (salvo que se haya autorizado de antemano).
  - Corregir una pregunta o un nivel de un tema **ya publicado** se aplica al momento (propuesta: si no, una errata no se podría arreglar sin una "versión borrador" de cada pregunta, que complica mucho). Queda en el historial y se puede deshacer.
- Sin borrar (solo desactivar) y sin acceso a alumnos. Máximo 200 preguntas por llamada.
- Consola actual: en la ficha del banco, las preguntas desactivadas se distinguen (ya pasa hoy) y se pueden activar.
- Fuera del MCP: tipos de ejercicio nuevos (§4.4).

Cómo quedó:
- **Migración 010**: `preguntas.esborrany` (borrador de un agente, inactiva). `publica` activa solo los borradores, así no reactiva lo que alguien desactivó a propósito. Activar un borrador desde la consola también lo publica (`actualizarPregunta`). En la consola sale la etiqueta «esborrany» y el botón «Publica». En la copia del contenido, `esborrany` solo aparece si es `true`.
- **Capa de escritura** `backend/src/temes/escriptura.js`, sobre las funciones de `db/` (mismas validaciones que la consola; autor `token:<nom>` en el historial):
  - `crea_assignatura` (solo administrador; inactiva).
  - `crea_tema`: inactivo, con el color de la asignatura. Si sus tipos usan banco: uno nuevo (`<asignatura>-<tema>-<curso>`, con apartados opcionales) o uno existente (`banc_id`, del mismo formato). Primero se valida el tema; si falla al guardarlo, el banco nuevo se borra.
  - `edita_tema` (nombre, descripción del nivel 1, preguntas por bloque, apartados) y `configura_nivells` (nivel 1 y lista entera de los niveles 2 y 3): al momento.
  - `crea_preguntes` (hasta 200, todas o ninguna, en borrador; avisa de apartados sin nombre), `edita_pregunta` (al momento), `desactiva_preguntes`, `importa_csv` (vista previa o importación en borrador; hasta 200 líneas).
  - `publica`: un tema (el tema y sus borradores), unas preguntas, o una asignatura. Avisa si algo más impide que los alumnos lo vean (asignatura sin publicar, curso inactivo). Su descripción y las instrucciones del servidor dicen al agente que solo la use si el profesor lo pide.
- **Permisos**: un profesor solo cambia un banco si todos los temas que lo usan son de sus asignaturas; el nombre y los niveles de su tema sí los cambia aunque el banco sea compartido.
- Tests: `backend/test/mcp-escriptura.test.js` (borrador → publica, no reactiva lo desactivado, correcciones al momento con historial, CSV, banco compartido, asignaturas).
- **Desplegada el 2026-12-07** (commit 4d527eb): `make migrate` (010) → push → comprobado en producción con un token temporal (15 herramientas; revocado después; sin escribir contenido) → `make test-e2e-prod` en verde (35) → la copia del contenido no cambia.

### 7.5 C1b: árbol de la consola plegable (hecha, 2026-12-07)
- Arreglo rápido en la consola actual (la redistribución completa sigue en C2). En el árbol de la izquierda, cada curso y cada asignatura llevan un botón ▸/▾. Por defecto: cursos activos abiertos, inactivos plegados, y **todas las asignaturas plegadas**, con el número de modos al lado.
- Lo que se está viendo (un modo, una asignatura, un curso) se despliega solo, también al entrar por un enlace. Lo que el profesor abre o cierra se recuerda en el navegador (`localStorage`, clave `consola-arbre`). Arriba, "Desplega-ho tot" / "Plega-ho tot".
- Código: `frontend/src/pages/profesorat/ArbreConsola.jsx` y la lógica en `frontend/src/logic/arbreConsola.js` (con test). Los bancos siguen abajo, sin plegar (desaparecen como sección en C2).
- Tests: `arbreConsola.test.js` y un e2e nuevo en `e2e/profesorat.spec.js` ("árbol plegable"); los e2e que entraban en un modo desde el árbol ahora despliegan antes su asignatura.
- **Desplegada el 2026-12-07** (commit a837581; solo frontend): `make test-e2e-prod` en verde.

## 8. Reparto de C2 (propuesta, 2026-12-08)

C2 es la primera parte de la consola nueva (§3.1): navegación por curso y la **ficha del tema** con Resum, Preguntes e Historial. Las pestañas Nivells (C3) y el asistente "Nou tema" (C4) vienen después. Se reparte en **tres entregas**, cada una desplegable y útil por sí misma.

**Principio común**: la consola nueva lee y escribe a través de la **capa de temas** (`backend/src/temes/`), la misma del MCP. Hoy esa capa trabaja con un token (alcance y autor); se generaliza a `{ abast, autor }` para que la use también la consola (`abast` = todo y `autor` = `consola` hasta la fase P). Así lo que vea el profesor y lo que vea un agente coincide, y las reglas (borradores, publicar, bancos compartidos) son las mismas.

**Convivencia**: la consola nueva vive en `/profesorat/c/…` y la antigua sigue en `/profesorat/consola/…` sin cambios (sus e2e no se tocan). Cada una enlaza a la otra. Lo que la nueva aún no tiene (niveles, cursos, bancos, àlies, tokens) se abre en la antigua con un enlace directo.

### C2a: esqueleto y "Contingut"
- **Cabecera**: secciones `Contingut · Alumnes · Administració` y selector de curso (se recuerda en el navegador). En C2, Alumnes y Administració son enlaces a las pantallas antiguas (àlies del curso; cursos, bancos, tokens, copia).
- **Contingut del curso**: cada asignatura plegable (la lógica de C1b: `logic/arbreConsola.js`) con su lista de temas. Cada tema en una línea:
  - el estado: *publicat*, *esborrany* (inactivo) o *amb N esborranys*;
  - qué es: *generat* o *N preguntes*;
  - los niveles: *nivells 1·2 (3 tancat)*.
- Asignaturas inactivas, marcadas. Botón "+ Nou tema" → de momento, al formulario de la consola antigua (el asistente es C4).
- **Móvil**: la lista ocupa la pantalla; el tema se abre en otra (sin la columna doble de hoy).
- **Backend**: `GET /api/admin/temes?curs=<id>` sobre `llistarTemes` (con estado de los niveles y número de borradores).
- Entrada: botón "Prova la consola nova" en la antigua.

**Cómo quedó C2a (hecha, 2026-12-08)**:
- Ruta `/profesorat/c` → último curso elegido (o el primero activo con asignaturas) → `/profesorat/c/curs/<id>`. Pantallas en `frontend/src/pages/profesorat/nova/` (`ConsolaNova.jsx`: cabecera, secciones y selector de curso; `Contingut.jsx`: asignaturas plegables con sus temas). Lógica en `frontend/src/logic/consolaNova.js` (con test).
- El estado plegado de cada asignatura se comparte con el árbol de la consola antigua (`consola-arbre`); el curso elegido, en `consola-curs`.
- Estado de un tema: *publicat* / *no publicat* (se dice así y no "esborrany", porque un tema inactivo puede ser uno que alguien retiró), más *N esborranys* si tiene preguntas en borrador de un agente.
- De momento, el tema, "+ Nou tema", Alumnes y Administració se abren en la consola antigua (↗). En la antigua, botón "Prova la consola nova".
- Backend: `GET /api/admin/temes/cursos` (`llistarCursos`, que ahora incluye los cursos vacíos para el administrador) y `GET /api/admin/temes?curs=<id>` (`temesDelCurs`). `llistarTemes` devuelve también `nivellsTancats` y `banc.esborranys` (sirve igual al MCP).
- Tests: `backend/test/consola-temes.test.js`, `frontend/src/logic/consolaNova.test.js`, `e2e/consola-nova.spec.js`. El e2e destapó una carrera (cambiar de curso antes de que llegue el anterior) que se corrigió descartando respuestas viejas.

### C2b: ficha del tema (Resum y Preguntes)
- **Cabecera de la ficha**: `Assignatura › Tema`, estado, `[Prova'l]` (vista previa actual) y `[Publica]` / `[Despublica]`. Publicar hace lo mismo que `publica` del MCP: el tema y sus borradores.
- **Resum**:
  - nombre y descripción para los alumnos, editables ahí mismo;
  - enlace para los alumnos;
  - *N preguntes en M apartats* y *K blocs jugats* (solo el número total de bloques; nada de los alumnos);
  - último cambio (cuándo y quién);
  - si el banco es compartido: *"Aquestes preguntes també les fa servir: …"*.
- **Preguntes** (si el tema tiene banco), agrupadas por apartado y plegables:
  - Cabecera de cada apartado: nombre y número de preguntas. Los nombres se editan en el mismo sitio (lo de `EditorApartats`).
  - Filtros: texto, apartado, estado (totes / actives / inactives / esborranys).
  - Acciones: `+ Pregunta`, `Importa`, `Descarrega CSV`, y en cada pregunta editar, activar o desactivar, o borrar. Se reutilizan `FormPregunta` y `PanelImportar`.
  - Los borradores de los agentes salen resaltados, con `Publica els esborranys` (todos o los marcados).
- **Nivells** y **Avançat**: en C2b solo un resumen (qué niveles hay, abiertos o cerrados) y el enlace "Edita a la consola antiga". Se rehacen en C3.
- **Backend**:
  - `GET /api/admin/temes/:id` (sobre `veureTema` + bloques jugados + último cambio);
  - `POST /api/admin/temes/:id/publica` y `/despublica`;
  - preguntas paginadas por la capa de temas (`llistarPreguntes`). Editar y crear siguen con las rutas actuales, que ya validan y anotan en el historial.

**Cómo quedó C2b (hecha, 2026-12-08)**:
- Ruta `/profesorat/c/curs/<curso>/tema/<id>` (pestañas: la raíz es Resum, `/preguntes`, `/nivells`). Pantallas en `frontend/src/pages/profesorat/nova/`: `FitxaTema.jsx` (cabecera, pestañas, resumen de niveles), `ResumTema.jsx`, `PreguntesTema.jsx`. Desde Contingut, cada tema abre ya su ficha aquí.
- Cabecera: curso › asignatura, estado, `Prova'l` (vista previa de siempre) y `Publica` / `Despublica` con confirmación. La confirmación dice cuántos borradores se publican con el tema. Si la asignatura no está publicada, se avisa.
- Resum: nombre y descripción del nivel 1, editables. Además: enlace para los alumnos (o la dirección que tendrá), "N preguntes actives de M en K apartats", borradores por publicar (con enlace a Preguntes), bloques jugados, último cambio y con quién se comparte el banco.
- Preguntes: agrupadas por apartado, plegables (con un filtro activo se abre todo lo que queda). Además:
  - filtros por texto (sin acentos), apartado y estado;
  - `+ Afegeix pregunta`, `+ Pregunta en aquest apartat`, `Importa`, `Descarrega CSV`;
  - en cada pregunta: editar, activar o desactivar (o `Publica` si es borrador) y borrar;
  - aviso amarillo con los borradores (`Mostra-les`, `Publica els N esborranys`);
  - editor de nombres de los apartados al final;
  - aviso si el banco es compartido.

  Se reutilizan `FormPregunta`, `PanelImportar` y `EditorApartats`. Agrupar y filtrar está en `logic/consolaNova.js` (`agruparPreguntes`, `estatPregunta`), con test.
- Nivells: resumen (abiertos, descripción y tipos de cada nivel) y "Edita els nivells a la consola antiga ↗" hasta C3.
- Backend:
  - `GET /api/admin/temes/:id` (`fitxaTema`: `veureTema` + `blocsJugats` + `ultimCanvi`; `veureTema` da ahora también si la asignatura y el curso están activos).
  - `POST /api/admin/temes/:id/publica` (la función `publica` del MCP con `ACTOR_CONSOLA`, autor `consola`) y `/despublica`.
  - Las preguntas, los apartados y el nombre siguen con las rutas de siempre.
- Tests:
  - `backend/test/consola-temes.test.js` (ficha, publicar y despublicar).
  - `frontend/src/logic/consolaNova.test.js` (agrupar y filtrar).
  - `e2e/consola-nova.spec.js` ("fitxa del tema"): un tema propio del test, con un borrador creado por MCP como lo haría un agente, y comprobación con la API pública.
- **C2a y C2b desplegadas juntas el 2026-12-08** (commit 5d8322d; sin migraciones). El despliegue de C2a (74eda57) se quedó atascado en Railway en «INITIALIZING» sin llegar a construir; la subida siguiente lo desatascó. `make test-e2e-prod` en verde (35).

### C2c: Historial con "Desfés", y la nueva pasa a ser la de entrada
- **Pestaña Historial** del tema, legible en catalán. No se enseña JSON. Ejemplos:
  - *"Avui 11:02 · token: Ismael · ha afegit 12 preguntes (esborrany)"*
  - *"ahir · consola · ha canviat l'enunciat de «Quants ossos…»"*, desplegable para ver antes y después.
- **Desfés** (`POST /api/admin/canvis/:id/desfes`):
  - Solo si es el **último cambio de esa pregunta, tema o banco**. Si después se ha vuelto a cambiar, se avisa y no se deshace, para no pisar lo nuevo.
  - Qué hace según el cambio:
    - *edita*: vuelve a dejar los valores de antes;
    - *borra*: recrea la pregunta;
    - *crea* e *importa*: ver ❓1.
  - El propio "desfés" queda en el historial: migración 011, acción `desfa` en `canvis`.
- **Entrada**: al acabar C2c, `/profesorat` lleva a la consola nueva (❓2). La antigua sigue accesible con el enlace "Consola antiga" hasta C5.

**Cómo quedó C2c (hecha, 2026-12-08)**:
- **Migración 011**: `canvis.accio` admite `desfa`; nueva columna `canvis.desfa` (el cambio que se deshace, único). `llistarCanvis` devuelve `desfa` y `desfetPer`.
- **Desfés** (`backend/src/temes/desfer.js`, `POST /api/admin/canvis/:id/desfes`), en una transacción:
  - pregunta editada → como estaba, también el borrador (deshacer "publicar" la devuelve a borrador);
  - pregunta creada → desactivada;
  - pregunta borrada → recreada (con otro id);
  - importación → desactiva las importadas;
  - banco editado (nombre, apartados) → como estaba;
  - tema editado (nombre, descripción, niveles, publicar o despublicar…) → como estaba.
  - No se deshace: crear o borrar temas y bancos, cursos y asignaturas, ni un "desfés".
- **Solo el último cambio "vivo"** de cada cosa: los posteriores ya deshechos (y los propios desfés) no cuentan, así se puede ir deshaciendo de más nuevo a más viejo. Para la importación, cuentan los cambios posteriores en cualquiera de las preguntas importadas.
- **Historial del tema**: `GET /api/admin/temes/:id/historial` (los 50 últimos, con `potDesfer` calculado en el servidor). Pestaña Historial (`frontend/src/pages/profesorat/nova/HistorialTema.jsx`) con:
  - fecha, autor (`consola` o `agent (<nom>)`) y una frase en catalán (`frontend/src/logic/historial.js`, con test), por ejemplo «ha canviat l'enunciat de la pregunta «…»», «ha publicat el tema», «ha desfet: …»;
  - "Què ha canviat" (antes → después);
  - "Desfés" con confirmación; lo deshecho queda marcado «desfet».
- **Consola de entrada**: el login lleva a `/profesorat/c` (la nueva), que enseña también "Sessió iniciada fins al…". En la antigua, el botón pasa a "Consola nova". Los e2e de la consola antigua, después de entrar, van a `/profesorat/consola`.
- Tests: `backend/test/desfer.test.js` (cada caso, cambios posteriores, dos veces, deshacer en cadena), `frontend/src/logic/historial.test.js`, e2e "Historial" en `e2e/consola-nova.spec.js` y el login en `e2e/profesorat.spec.js`.
- **Desplegada el 2026-12-08** (commit 4705097): `make migrate` (011) → push → `make test-e2e-prod` en verde (35).

### Tests
- Backend: rutas nuevas, generalización de la capa de temas (los tests del MCP deben seguir pasando igual), "desfés" en cada caso y el rechazo si hay cambios posteriores.
- e2e propios de la consola nueva, uno por entrega:
  - C2a: navegar por curso y plegar;
  - C2b: publicar un tema en borrador, editar una pregunta y el nombre de un apartado;
  - C2c: deshacer un cambio.
- Los e2e de la consola antigua no se tocan.

### Decisiones de C2 (confirmadas 2026-12-08)
1. **Reparto en C2a / C2b / C2c** aceptado.
2. **Deshacer "crea" e "importa" desactiva** las preguntas (no las borra).
3. **La consola nueva pasa a ser la de entrada al acabar C2c**; la antigua, con un enlace, hasta C5.

## 9. C3: pestaña Nivells y Avançat (propuesta, 2026-12-08)

Objetivo: que un profesor entienda y cambie los niveles de un tema **sin ver el catálogo de tipos** en el uso normal (§3.2), y que la ficha del tema ya no necesite la consola antigua para nada. Dos entregas.

### C3a: Nivells, en lenguaje de alumno
Una tabla con un nivel por columna (en el móvil, una tarjeta por nivel). Filas:

| Fila | Qué es | Se cambia aquí |
|---|---|---|
| **Què inclou** | La descripción que lee el alumno | Sí, texto (máx. 200) |
| **Obert** | Si el alumno puede entrar (el 1, siempre) | Sí, interruptor |
| **Apartats** | Solo en temas con banco: qué apartados entran en el nivel, por su nombre ("1 Etapes", "2 Invents"…) o "tots". Por debajo es el parámetro `temes` de los tipos que lo aceptan | Sí, casillas |
| **Exercicis** | Los tipos del nivel con su nombre legible ("Fraccions: sumes", "Medi, mapa (quina ruta)") | No: en "Opcions avançades" (C3b) |
| **Exemple** | Un ejercicio de ese nivel de verdad: `enunciado → respuesta`, generado en el navegador con sus parámetros (`generarEjercicio`), o una pregunta del banco de los apartados del nivel. Botón 🔄 para otro | — |
| **Prova el nivell** | La vista previa de siempre, en ese nivel (`/profesorat/prova/<id>?nivell=N`) | — |

- `+ Nivell` crea el siguiente (hasta 3) copiando el último y cerrado, para prepararlo sin que lo vean los alumnos. `Treu el nivell` quita el último.
- **Guardar**: un solo `Desa` para toda la pestaña, con `Descarta` (❓2). Mientras no se guarda, se avisa: "Hi ha canvis sense desar".
- Backend: nada nuevo; se guarda con `PATCH /api/admin/modes/:id` (operaciones, params, descripcio, nivells), que ya valida y apunta en el historial (y se puede deshacer).

**Cómo quedó C3a (hecha, 2026-12-08)**:
- Pestaña Nivells (`frontend/src/pages/profesorat/nova/NivellsTema.jsx`): una tarjeta por nivel, una al lado de otra en pantalla ancha y apiladas en el móvil. Cada tarjeta tiene:
  - "Què inclou (ho llegeix l'alumne)";
  - "Obert als alumnes" (el 1, siempre abierto);
  - "Apartats", con el nombre de cada uno; si no se marca ninguno, entran todos. Solo sale si el tema tiene banco con apartados y algún tipo del nivel acepta `temes`;
  - "Exercicis", con los nombres legibles;
  - "Mostra'n un exemple" / "🔄 Un altre", con el enunciado → la respuesta;
  - "Prova el nivell".
- Debajo, "+ Afegeix el nivell N" (copia del último, cerrado y sin descripción) y "Treu el nivell N" (el último).
- Barra fija "Hi ha canvis sense desar" con `Desa` / `Descarta`. Se guarda con el `PATCH /api/admin/modes/:id` de siempre (validación, historial, «Desfés»). Tras guardar, la pestaña se vuelve a montar con lo guardado.
- Lógica pura en `frontend/src/logic/nivellsTema.js`, con test:
  - borrador ↔ cambio del modo;
  - apartados de un nivel: se ponen o se quitan en todos sus tipos a la vez;
  - añadir o quitar niveles;
  - ejemplo: los tipos generados, con `generarEjercicio` y la dificultad del curso (`veureTema` da ahora `curs.nivell`); los de banco, con una pregunta activa de esos apartados.
- Los tipos y la dificultad siguen, hasta C3b, en la consola antigua (enlace al pie).
- Tests: `nivellsTema.test.js` y e2e "Nivells" en `e2e/consola-nova.spec.js` (ejemplo, Descarta, nivel nuevo cerrado con un apartado, Desa, la API y el historial).
- Nota: `e2e/percentatges.spec.js` falló una vez por azar (no salió ninguna pregunta con respuesta en fracción en las vueltas del test); pasa solo y no tiene que ver con C3a.
- **Desplegada el 2026-12-08** (commit 2615aaf; sin migraciones): `make test-e2e-prod` en verde (35).

### C3b: Opcions avançades y pestaña Avançat
- **Opcions avançades** (plegado, debajo de la tabla), por nivel:
  - **Tipus**: el selector de tipos con buscador y un ejemplo de cada tipo al lado (el mismo generador). Por defecto solo enseña los marcados y "Afegeix un tipus…" abre la lista por grupos. Sale de `FormModo` como componente reutilizable (`SelectorTipus`).
  - **Dificultat**: los parámetros de cada tipo marcado (`CampsParams`, el mismo de hoy).
- **Pestaña Avançat**:
  - dirección web (solo lectura), color y preguntas por bloque;
  - banco de preguntas (cuál es, si es compartido y con quién);
  - `Esborra el tema`, solo si no tiene bloques jugados; si no, se ofrece despublicar.
- Con esto la ficha del tema deja de enlazar a la consola antigua para editar niveles.

**Cómo quedó C3b (hecha, 2026-12-08)**:
- **Opcions avançades** (plegado al pie de la pestaña Nivells; los cambios van con el mismo `Desa`). Una caja por nivel (`frontend/src/pages/profesorat/nova/TipusNivell.jsx`) con:
  - **los tipos marcados**: cada uno con `Exemple` y `✕` (no deja un nivel sin tipos; quitar un tipo quita su dificultad);
  - **`+ Afegeix un tipus`**: el catálogo por grupos con buscador sin acentos, ejemplo y `+`. Solo ofrece los tipos que caben en el tema: los generados, y los de banco solo si son del formato del banco del tema (`tipusPermes`). Al añadir un tipo que acepta apartados, recibe los que ya tiene el nivel (`ambTipus`);
  - **Dificultat**: el `CampsParams` de siempre, sin el parámetro `temes` (ya lo llevan las casillas de Apartats, así no se desincroniza). Al guardar se convierte con `paramsPerDesar`, como en la consola antigua.
- **Pestaña Avançat** (`AvancatTema.jsx`):
  - dirección web (no cambia) y banco (nombre, formato y con quién se comparte);
  - color y preguntas por bloque, con `Desa`;
  - **Esborra el tema** solo si `blocsJugats` es 0. Si no, explica que se perderían las puntuaciones y que se puede despublicar. El banco no se borra.
- Backend: `veureTema` da también `color` y `curs.bloc`.
- La ficha del tema ya no enlaza a la consola antigua para nada (solo la cabecera "Consola antiga").
- Tests: `nivellsTema.test.js` (`ambTipus`, `tipusPermes`); e2e "Opcions avançades" (no ofrece tipos de otro banco, añadir con ejemplo y dificultad, quitar, la API) y "Avançat" (preguntas por bloque, borrar) en `e2e/consola-nova.spec.js`.
- **Desplegada el 2026-12-08** (commit 55ea90f; sin migraciones). `make test-e2e-prod`: la primera vuelta tuvo un fallo (justo en el cambio de versión); la segunda, en verde (35).

### Decisiones de C3 (confirmadas 2026-12-08)
1. **Receptes: no por ahora**; se vuelven a mirar después de C4 si se echan de menos (la ❓2 de §6 queda cerrada así).
2. **Niveles: un solo `Desa` por pestaña**, con `Descarta` y aviso de cambios sin guardar.

## 10. C4: asistente "Nou tema" y lo pendiente de revisar (propuesta, 2026-12-08)

Objetivo: que un profesor cree un tema nuevo sin conocer bancos, formatos ni tipos, y que vea de un vistazo lo que han dejado los agentes por revisar. Hoy "+ Nou tema" abre el formulario largo de la consola antigua.

### Idea: asistente corto + "següents passos" en la ficha
El asistente pide **solo lo necesario para crear el tema en borrador**. El resto (preguntas, niveles, probar, publicar) se hace en la ficha del tema, que ya lo tiene todo (C2–C3). La ficha lo guía con una lista de pasos mientras el tema no esté publicado. Así no se duplican pantallas (❓1).

**Asistente** (`/profesorat/c/curs/<curso>/nou-tema?assignatura=<id>`, desde el botón de cada asignatura en Contingut):
1. **Nom** del tema. La dirección web se propone sola y se puede cambiar en "Més opcions", junto con el color, que por defecto es el de la asignatura.
2. **Què es practica?** Cinco tarjetas con un ejemplo cada una:

   | Opción | Qué crea por debajo |
   |---|---|
   | **Preguntes tipus test** (enunciat + opcions) | banco de opción múltiple + tipo `medi-test`; se le pueden poner apartados con nombre en el mismo paso |
   | **Vocabulari** (paraula ↔ traducció) | banco de traducción; nivel 1 "triar" (`vocabulario`), nivel 2 "escriure" (`vocabulario-escrito`) |
   | **Problemes amb resposta numèrica** | banco numérico + `problema` |
   | **Exercicis que es generen sols** (sumes, fraccions, accents…) | sin banco; se eligen los tipos con el catálogo de C3b (buscador y ejemplos) |
   | **Copiar un tema que ja existeix** | los mismos niveles, tipos y dificultad; las preguntas, ver ❓2 |
3. **Crea l'esborrany** → se abre la ficha del tema nuevo (sin publicar).

**"Següents passos"** en la ficha, solo mientras el tema no está publicado. Una lista que se va marcando sola:
- ☐ **Afegeix preguntes** (si tiene banco). Enlaces a "Escriu-ne", "Importa'n" y **"Que ho faci un agent"**: este último enseña una orden ya preparada para Claude Code con el id del tema (p. ej. «Al tema 123 (Medi 6è, «El cos humà») crea 30 preguntes tipus test a partir d'aquests apunts: …») y recuerda que quedarán en borrador.
- ☐ **Revisa els nivells** (pestaña Nivells).
- ☐ **Prova'l**.
- ☐ **Publica'l**.

### "Pendent de revisar" en Contingut
Arriba de la lista del curso, si hay algo, un recuadro **"Pendent de revisar"** con:
- los temas sin publicar;
- los temas con preguntas en borrador de un agente ("Expedient 1492 · 12 esborranys de agent (Ismael)").

Cada línea enlaza a su ficha (pestaña Preguntes, filtrada por borradores). Sustituye a la lista "Pendents d'aprovar" que se descartó en la decisión 9: es la misma idea, pero sin un estado nuevo.

### Backend
- `POST /api/admin/temes`: crea el tema (y su banco) con la función `creaTema` del MCP y `ACTOR_CONSOLA`. Así las reglas son las mismas: borrador, banco con nombre automático y validación.
- `POST /api/admin/temes/:id/copia` (opción e).
- `GET /api/admin/temes?curs=` ya da todo lo de "Pendent de revisar". El autor de los borradores sale del historial: un campo más, `esborranysDe`.

**Cómo quedó C4 (hecha, 2026-12-08)**:
- **Asistente** (`frontend/src/pages/profesorat/nova/NouTema.jsx`, ruta `/profesorat/c/curs/<curso>/nou-tema?assignatura=<id>`):
  - asignatura y nombre; "Més opcions": la dirección (propuesta sola) y el color;
  - las cinco tarjetas de "Què es practica?", con un ejemplo cada una. "Preguntes tipus test" pide los apartados, uno por línea. "Exercicis que es generen sols" usa el catálogo de C3b (`TipusNivell`). "Copiar" elige un tema del curso;
  - `Crea l'esborrany` abre la ficha;
  - los errores salen bajo cada campo: el servidor devuelve `camps` con los nombres del agente (`nom`, `slug`…).
- Qué crea cada opción: `frontend/src/logic/nouTema.js` (`OPCIONS_TEMA`, `dadesNouTema`), con test.
- **Següents passos** (`SeguentsPassos.jsx`), en la ficha mientras no está publicado:
  - preguntas (marcado si hay alguna);
  - "Què inclou" del nivel 1 (marcado si tiene descripción);
  - probarlo (se marca al pulsar `Prova'l` y se recuerda en el navegador);
  - publicarlo.

  "Que ho faci un agent" enseña la orden para Claude Code (`ordreAgent`: id del tema, asignatura, curso, qué preguntas según el formato del banco, apartados, en borrador) con `Copia l'ordre`.
- **Pendent de revisar** (arriba de Contingut): temas sin publicar o con borradores, con quién los dejó. Enlaza a la ficha, a Preguntes filtrada por borradores (`?estat=esborranys`) si los hay. `llistarTemes` da `banc.esborranysDe` (autores, del historial).
- **Backend**:
  - `POST /api/admin/temes`: `creaTema` del MCP con `ACTOR_CONSOLA`; acepta `color` y `apartats`.
  - `POST /api/admin/temes/:id/copia`: `copiaTema`. Banco nuevo con los apartados, `INSERT … SELECT` de las preguntas (también su estado) y un cambio `importa` con `copiaDe`. Si el tema no se puede crear, se deshace lo creado.
  - `ErrorValidacio` lleva `camps`.
  - `temesDelCurs` da el `nivell` del curso.
- "+ Nou tema" de Contingut ya abre el asistente (no la consola antigua).
- Tests:
  - `backend/test/consola-temes.test.js`: crear, errores por campo, copiar e independencia de la copia, `esborranysDe`.
  - `frontend/src/logic/nouTema.test.js`.
  - e2e "nou tema" en `e2e/consola-nova.spec.js`: test con apartados y pasos; Pendent de revisar; generados con dirección repetida; copiar. Al final borra sus temas.
- **Desplegada el 2026-12-08** (commit c0ee453; sin migraciones). `make test-e2e-prod` falló al principio por el `afterAll` del e2e nuevo, que entraba (con la contraseña de e2e) aunque contra producción los tests se saltan. Corregido: no hace nada si no ha creado temas. Después, en verde (35).

### Decisiones de C4 (confirmadas 2026-12-08)
1. **Asistente corto** (nombre + qué se practica) y "següents passos" en la ficha.
2. **Copiar un tema copia las preguntas a un banco nuevo** (con los nombres de los apartados): el tema nuevo es independiente.

## 11. C5: Alumnes, Administració y retirar la consola antigua (hecha, 2026-12-08)

Objetivo: que la consola nueva haga **todo** lo que hace la antigua y quitar la antigua. Hoy la nueva enlaza a la antigua para Alumnes, Administració y crear asignaturas.

### Qué falta en la nueva (inventario)
| Hoy, en la antigua | En la nueva (§3.1) |
|---|---|
| Asignaturas: crear, editar (nombre, icono, color, activa), ordenar, borrar si está vacía | **Contingut**: "+ Assignatura" y, en la cabecera de cada asignatura, "Edita" (con ↑↓ y borrar si no tiene temas) |
| Ordenar los modos de una asignatura | **Contingut**: "Ordena" en cada asignatura (↑↓ en cada tema). Hoy la nueva no lo permite |
| Cursos: crear, editar (nombre, icono, color, dificultad, preguntas por bloque, mayúsculas, celebración, récords del curso, activo), ordenar, borrar si está vacío | **Administració › Cursos** |
| Àlies de los alumnos de un curso (renombrar, PIN nuevo, borrar) | **Alumnes** (del curso elegido arriba) |
| Bancos: lista, crear, borrar si está vacío y sin uso | **Administració › Bancs**: los compartidos (con quién) y los que no usa ningún tema (ver ❓2). Los bancos se crean solos con el tema (C4) |
| Tokens de agente | **Administració › Tokens** (la misma pantalla) |
| — | **Administració › Historial**: todos los cambios (con enlace a cada tema y "Desfés") |
| Copia completa (JSON) | **Administració › Còpia** |

Se reutilizan `FormEstructura` (cursos y asignaturas), `LlistaAlies`, `TokensAgent`, la lógica del historial (`historial.js`, `historialAmbDesfer`) y la API de siempre (`/api/admin/cursos`, `/assignatures`, `/modes/:id/mou`, `/alumnes`, `/tokens`, `/export`). Backend nuevo: casi nada (ver ❓2 y el historial global con `potDesfer`).

### Tres entregas
- **C5a · Contingut completo y Alumnes**:
  - en Contingut, crear, editar, ordenar y borrar asignaturas, y ordenar los temas;
  - sección Alumnes con los àlies del curso elegido.
- **C5b · Administració**: Cursos, Bancs, Tokens, Historial y Còpia, con un menú lateral propio.
- **C5c · Retirar la consola antigua**:
  - se borran sus pantallas (`ArbreConsola`, `FitxaCurs`, `FitxaAssignatura`, `FitxaMode`, `FormModo`, `FitxaBanc`, `NouBanc`, `Consola.jsx`) y lo que solo usaban ellas;
  - las direcciones viejas (`/profesorat/consola/...`) llevan a su sitio en la nueva (❓3);
  - la vista previa vuelve a la nueva;
  - los e2e: los que solo entraban por la antigua pasan a entrar por la nueva, y lo que probaba `profesorat.spec.js` de la antigua que no esté ya cubierto se reescribe sobre la nueva.

### Decisiones de C5 (confirmadas 2026-12-08)
1. **Asignaturas y orden de los temas, en Contingut**: "+ Assignatura"; en cada asignatura, "Edita" (formulario, ↑↓ de la asignatura y borrar si no tiene temas) y "Ordena" (↑↓ en cada tema).
2. **Bancos sin ningún tema**: en Administració › Bancs, "Esborra el banc i les seves N preguntes" con confirmación, solo si ningún tema lo usa.
3. **Direcciones viejas**: cada una a su equivalente (modo → ficha del tema, curso → su Contingut, banco → Administració › Bancs, el resto → portada de la consola).

### Cómo quedó C5a (hecha, 2026-12-08)
- **Solo frontend**: la API de estructura y de àlies ya existía (`/api/admin/cursos/:id/assignatures`, `/assignatures/:id`, `/modes/:id/mou`, `/alumnes`).
- **Contingut** (`nova/Contingut.jsx`):
  - debajo de las asignaturas, "+ Nova assignatura" con el `FormEstructura` de siempre; la nueva se abre sola;
  - en cada asignatura abierta, una fila con "+ Nou tema", "Ordena" (si tiene dos temas o más) y "Edita l’assignatura"; "Ordena" y "Edita" se excluyen;
  - "Ordena": ↑↓ delante de cada tema (con el nombre en la etiqueta, para lectores de pantalla); "Fet" lo cierra;
  - "Edita": la dirección (fija), el formulario (nombre, icono, color, activa) y las acciones de siempre (`AccionsElement`): ↑↓ de la asignatura y borrarla solo si no tiene temas;
  - después de cada cambio la lista se recarga en silencio (sin "Carregant…"), así no se pierde lo abierto ni el "Desat.".
- **Alumnes** (`nova/AlumnesCurs.jsx`, ruta `curs/:cursId/alumnes`): la `LlistaAlies` de siempre, del curso elegido arriba. Al cambiar de curso se queda en Alumnes; "Contingut" se marca en todo lo demás (también en las fichas de los temas). Administració sigue llevando a la antigua hasta C5b.
- **e2e**: el de àlies (`alies.spec.js`) entra ya por la nueva; nuevos en `consola-nova.spec.js`: Alumnes como sección, y crear, editar, mover, ordenar sus temas y borrar una asignatura.
- **Desplegada** el 2026-12-08 (commit `9adbde5`): e2e contra producción en verde (35).

### Cómo quedó C5b (hecha, 2026-12-08)
- **Administració** (`nova/Administracio.jsx`, rutas `/profesorat/c/admin/...`): menú a la izquierda (Cursos, Bancs de preguntes, Tokens d'agent, Historial, Còpia de seguretat; en móvil, encima) y la pantalla a la derecha. Carga una vez el contenido entero (`/api/admin/contingut`), que usan Cursos, Tokens y Còpia. En Administració no sale el selector de curso; "Contingut" y "Alumnes" llevan al último curso elegido.
- **Cursos** (`AdminCursos.jsx`): la lista con el número de asignaturas, enlace a su Contingut y "Edita", que abre el `FormEstructura` de siempre con ↑↓ y borrar (solo sin asignaturas). "+ Nou curs" al final. Cada cambio actualiza también el selector de curso de la consola, sin recargar.
- **Bancs** (`AdminBancs.jsx`), decisión 2: dos listas, "Sense cap tema" (con "Esborra el banc i les seves N preguntes" y confirmación) y "Compartits entre diversos temes" (con enlace a cada tema). Los de un solo tema no salen: se cuentan en la ayuda.
  - Backend: `GET /api/admin/bancs` (`llistarBancs` en `temes/consulta.js`) y `DELETE /api/admin/bancs/:id?ambPreguntes=1`: `borrarBanco` en una transacción; solo si ningún tema lo usa; las preguntas borradas quedan copiadas en el `abans` del cambio (no se pueden desfer, pero no se pierden). Sin `ambPreguntes`, lo de siempre (solo vacío).
- **Historial** (`AdminHistorial.jsx`): todos los cambios, 50 por página ("Més antics"), con "Desfés" y, debajo de cada uno, a qué se refiere: los temas que toca (enlace a su pestaña Historial), el curso (enlace a su Contingut) o, si ya no existe, el nombre.
  - Backend: `GET /api/admin/historial?limit=&abans=` (`historialGlobal`: añade `temes` y `cursId` a cada cambio; `llistarCanvis` acepta `abans`).
  - La lista de cambios se comparte con la pestaña del tema (`nova/LlistaCanvis.jsx`). `historial.js` describe también cursos y asignaturas, y el banco borrado con sus preguntas; `llocDelCanvi` da el enlace.
- **Tokens**: la pantalla de siempre (`TokensAgent`). **Còpia**: el resumen (cursos, modos, bancos, preguntas) y la descarga del JSON.
- **e2e** (`consola-nova.spec.js`, "Administració"): menú, cursos (crear, editar, mover, borrar y el selector), historial con enlace al tema, y el banco de un tema borrado que se borra desde Bancs. Como otros tests escriben a la vez en el historial, se busca cada cambio por su texto, no por su posición.

- **Desplegada** el 2026-12-08 (commit `8c811b8`): e2e contra producción en verde (35); `/api/admin/historial` sin sesión da 401.

### Cómo quedó C5c (hecha, 2026-12-08)
- **Borrado**: `Consola.jsx`, `ArbreConsola.jsx`, `FitxaCurs.jsx`, `FitxaAssignatura.jsx`, `FitxaMode.jsx`, `FormModo.jsx`, `FitxaBanc.jsx`, `NouBanc.jsx` y `logic/arbreConsola.js` (con su test). Lo que solo usaban ellas también: `crearModo` y `crearBanco` del cliente, `formatosRequeridos`, 48 textos y las reglas CSS del árbol y de las fichas. Se quedan las piezas que usa la nueva (`FormPregunta`, `FormEstructura`, `AccionsElement`, `PanelImportar`, `EditorApartats`, `CampsParams`, `LlistaAlies`, `TokensAgent`, `VistaPrevia`). El backend no cambia: la API de la consola antigua sigue (la usan la nueva, los e2e y los scripts).
- **Lo que guardaba qué asignaturas están abiertas** pasa a `consolaNova.js` (`llegirEstat`/`desarEstat`), con la misma clave del navegador (`consola-arbre`): no se pierde lo que cada uno tenía abierto.
- **Direcciones viejas** (decisión 3): `/profesorat/consola/*` → `nova/RedireccioAntiga.jsx`, que pide el contenido y usa `rutaNovaDe` (con test): un modo → la ficha de su tema; un curso o una asignatura → el Contingut del curso; un banco (o "banc/nou") → Administració › Bancs; "tokens" → Administració › Tokens; "curs/nou" → Administració › Cursos; lo demás (o lo que ya no existe) → la portada. Sin sesión, al login.
- **Vista previa**: la miga y "Tria un altre exercici" vuelven a la ficha del tema en la nueva. Ya no hay enlace "Consola antiga".
- **e2e**:
  - los que solo entraban por la antigua para esperar al login (accents, arrels, castella, combinades, decimals, diacritics, direccions, divisibilitat, expedient-1492, fraccions, mesura, percentatges…) ya no la visitan;
  - `nivells.spec.js` y `params.spec.js` trabajan en la pestaña Nivells del tema (tarjetas y Opcions avançades); `records.spec.js`, en Administració › Cursos; `tokens-apartats.spec.js`, en Administració › Tokens y en la pestaña Preguntes;
  - `profesorat.spec.js` reescrito sobre la nueva: entrar y salir, direcciones viejas, editar e importar preguntas (cada banco E2E en un tema de un curso de prueba), lo que ven los alumnos al crear cursos y asignaturas, montar un tema con el asistente y jugarlo, y la vista previa. Lo del árbol antiguo desaparece; mover y borrar cursos, asignaturas y temas ya lo prueba `consola-nova.spec.js`.

- **Desplegada** el 2026-12-08 (commit `2457c93`): e2e contra producción en verde (35); el bundle ya no tiene la consola antigua.
