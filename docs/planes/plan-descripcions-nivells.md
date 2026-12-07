# Plan: descripción de los niveles en todas las asignaturas

> **Estado: hecho** · 2026-12-07. Textos aplicados a los 20 modos con niveles de 6è (en producción).
> Origen: `docs/pendiente.md` §4 ("Explicar qué significa cada nivel"). El campo ya existe desde Reptes (`docs/planes/plan-medi-expedient-1492.md` §8): el nivel 1 en `modos.descripcio` y los niveles 2 y 3 en `modos.nivells[].descripcio`. **No hace falta programar nada**: solo escribir los textos.

## 1. Criterios
- Una frase corta (≤ 200 caracteres, mejor ≤ 120), dirigida al alumno, en el idioma de la interfaz (catalán).
- Cada nivel dice **qué añade** respecto al anterior ("A més: …") para que se vea la progresión.
- Datos concretos cuando ayudan a elegir (p. ej. "fins a 99.999"). Riesgo: si el profesor cambia la dificultad en la consola, hay que retocar el texto; se avisa en la ayuda del campo.
- También el **nivel 3 cerrado**: queda escrito para cuando se abra (los alumnos solo ven los niveles abiertos).
- Fuente: los tipos y parámetros de cada nivel en `backend/datos/contenido.json` (exportado el 2026-12-07).

## 2. Propuesta de textos (6è)

### Matemàtiques
| Modo | Nivell 1 | Nivell 2 | Nivell 3 (cerrado) |
|---|---|---|---|
| Aritmètica | Sumes i restes fins a 9.999, multiplicacions per 1 xifra i divisions entre 1 xifra. | Nombres més grans: sumes i restes fins a 99.999, multiplicacions per 2 xifres i divisions entre 2 xifres. | Sumes i restes fins a 999.999, multiplicacions de 3 per 3 xifres i divisions amb quocient de 3 xifres. |
| Sumes i restes | Nombres fins a 9.999. | Nombres fins a 99.999. | Nombres fins a 999.999. |
| Multiplicacions i divisions | Multiplicacions de 2 xifres per 1 i divisions entre 1 xifra. | Multiplicacions de 3 xifres per 2 i divisions entre 2 xifres. | Multiplicacions de 3 xifres per 3 i divisions entre 2 xifres amb quocient de 3 xifres. |
| Successions | Salts petits (de 2 a 10), començant per nombres fins a 100. | Salts de 5 a 50, començant fins a 200. | Salts grans (de 25 a 250), començant fins a 2.000. |
| Estimacions | Arrodonir nombres de 2 xifres a les desenes. | Nombres de 3 xifres, a les centenes. | Nombres de 4 xifres, als milers. |
| Perímetres i àrees | Calcular el perímetre o l'àrea d'una figura. | A més: triar si et demanen perímetre o àrea, i trobar el costat d'un quadrat. | — |
| Potències | Calcular potències, escriure-les, potències de 10 i llegir-les en un dibuix. | A més: operacions combinades, comparar, sèries, consecutives i descomposició amb potències de 10. | — |
| Arrels quadrades | Arrels exactes, relació amb les potències, quadrats perfectes i el costat d'una quadrícula. | A més: entre quins dos nombres està una arrel i el costat d'un quadrat a partir de l'àrea. | — |
| Decimals | Fins a les centèsimes amb 1 xifra entera: valor de cada xifra, comparar, ordenar, arrodonir, sumes i restes. | Fins a les mil·lèsimes i 2 xifres enteres. A més: × i ÷ per 10, 100, 1.000 i decimal × natural. | Com el 2, amb nombres de fins a 3 xifres enteres. |
| Fraccions | Denominadors fins a 8: llegir un dibuix, equivalents, comparar i fracció d'una quantitat. | Denominadors fins a 12. A més: simplificar, sumes, restes i passar a decimal. | Com el 2, amb denominadors fins a 20. |
| Operacions combinades | Dues operacions, sense parèntesis. | A més: operacions amb parèntesis. | Tres operacions, amb i sense parèntesis, i nombres fins a 50. |
| Percentatges i proporcions | El 10 %, el 25 % i el 50 % d'una quantitat, fracció–decimal–%, taules de proporcionalitat i reducció a la unitat. | A més: quin percentatge és i descomptes, amb més percentatges. | Percentatges variats (del 5 % al 80 %) i quantitats fins a 500. |
| Divisibilitat | Nombres fins a 50: múltiples, divisors i criteris del 2, 3, 5, 9 i 10. | A més: nombres primers. | Com el 2, amb nombres fins a 200. |
| Mesura | Longitud, massa i capacitat, amb nombres enters. | A més: superfície, temps i comparar mesures, amb decimals. | A més: volum i escales de mapes i plànols; salts d'unitat més grans. |

### Anglès
| Modo | Nivell 1 | Nivell 2 | Nivell 3 (cerrado) |
|---|---|---|---|
| Routes and directions | Vocabulari i on és cada lloc del mapa (next to, opposite, between…). | A més: seguir una ruta, triar-la, completar-la i construir-la o ordenar-la amb botons. | A més: completar les rutes escrivint la paraula. |

### Català
| Modo | Nivell 1 | Nivell 2 | Nivell 3 (cerrado) |
|---|---|---|---|
| Accents | Síl·laba tònica, agudes/planes/esdrúixoles, separar en síl·labes i dígrafs. | A més: com s'escriu, vocal oberta o tancada, diftongs i hiats, si porta accent i per què. | A més: la dièresi. |
| Diacrítics | Completar una frase amb la paraula correcta i saber què vol dir. | A més: dos forats de la mateixa parella, trobar la paraula que porta accent i les regles. | — |

### Castellà
Idioma: **en castellano**, como los ejercicios de la asignatura (confirmado 2026-12-07).

| Modo | Nivel 1 | Nivel 2 | Nivel 3 (cerrado) |
|---|---|---|---|
| El nombre y el adjetivo | Nombre, verbo o adjetivo; clases de nombres; sustantivos y adjetivos en una frase. | Además: femenino y plural, grados del adjetivo, formar adjetivos y prefijos y sufijos intensivos. | Además: formar adjetivos y superlativos escribiendo. |
| Los determinantes | Tipo de determinante y qué indica. | Además: completar con un determinante, tablas de demostrativos y posesivos y el intruso. | Además: completar las tablas escribiendo. |
| El sintagma nominal | El núcleo (y si es nombre común, propio o pronombre) y los complementos del nombre. | Además: partes del sintagma, a qué nombre se refiere el complemento y cambiarlo por un adjetivo. | Además: cambiar el complemento escribiendo. |

### Medi (Expedient 1492)
Ya tiene las tres descripciones (hechas con el modo, cuando estaba en Reptes).

## 3. Modos sin niveles (confirmado 2026-12-07: no se pone descripción)
Problemes, Problemes de repàs, Vocabulari, Vocabulari escrit, Gramàtica, There is/are, Canvis en el relleu (y los de 1r). Con una descripción, se enseña debajo del título del modo. Propuesta: **no ponerla de momento** (el nombre ya lo dice); si se quiere, solo en los que no se entienden solos, p. ej. "Problemes de repàs: problemes de cursos anteriors, en català".

## 4. Cómo aplicarlo (confirmado 2026-12-07: opción A)
- **Opción A (propuesta)**: un script único (`backend/scripts/`) que guarda los textos con `actualizarModo` (la misma validación que la consola), seguido de `make export-contenido` y commit. Rápido y revisable en el diff. Toca la BD compartida (= producción): los textos se ven al momento, sin desplegar.
- **Opción B**: escribirlos a mano en la consola (`/profesorat` → ficha de cada modo). Unos 20 modos × 2–3 campos.

## 5. Hecho (2026-12-07)
- Script `backend/scripts/descripcions-nivells.js` (sin argumentos enseña lo que cambiaría; con `--aplica` guarda; no toca un modo si sus niveles no son los esperados). Aplicado a 20 modos, 0 saltados; `make export-contenido` y commit.
- Si se cambia la dificultad de un nivel en la consola, hay que retocar su texto a mano (campo "Què inclou el nivell N").
