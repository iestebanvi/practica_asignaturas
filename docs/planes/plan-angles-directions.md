# Plan: Anglès 6è — Routes and directions (E1)

> **Estado: vigente (fases A y B hechas, 2026-11-29).** Pedido para el examen de la "Unit 3: routes and directions" (la semana del 2026-11-30).

## 1. Fuentes

- **Dossier de clase** "Unit 3: routes and directions" (8 páginas):
  - Vocabulario: go straight on / go ahead, turn left/right (at…), go along, go across, go through, go past; street, avenue, road, square (carrer, avinguda, carretera, plaça).
  - Lugares: town hall, takeaway, swimming pool, bowling alley, ice rink, art gallery, sports centre, internet café, football stadium, restaurant, chemist, post office, library, bus stop, police station, museum…
  - Ejercicios: leer unas indicaciones y dibujar la ruta en un mapa; **escribir la ruta** desde START hasta un sitio ("Describe the route to the takeaway"); elegir (turn left/right, it's next to / across from); juego por parejas (uno describe la ruta y el otro la dibuja).
- **Cómo lo hacen otras webs** (búsqueda del 2026-11-29): ninguna corrige texto libre; convierten la escritura en algo con una sola respuesta. Patrones: seguir la ruta y decir adónde llegas (Agendaweb, British Council Kids), ver la ruta dibujada y elegir la descripción o completar un hueco (British Council Teens), preposiciones sobre el mapa y ordenar (Wordwall). Las rutas escritas de verdad solo están en fichas imprimibles, corregidas por el profesor.

## 2. Qué hay en la web (fase A)

Modo **"Routes and directions"** en Anglès de 6è, con el banco **"Routes and directions (6è)"** (vocabulario, formato traducción; `docs/ingles/routes-and-directions-vocabulari.csv`).

**Mapa nuevo** (`frontend/src/logic/direccions.js` + `components/MapaCiutat.jsx`): cuadrícula de 4 × 3 cruces, calles con nombre (Station Road, Palm Street, Lane Street; Park Avenue, Queen Avenue, Apple Street, Hill Road), 27 lugares a los lados de los tramos, dos semáforos, una rotonda y START. Las rutas se **generan** sobre el mapa (las más cortas, sin repetir cruces, como mucho 3 giros) y se escriben en inglés: "Go straight on along Queen Avenue. Turn left at the traffic lights. Take the second turning on the right. Go past the bank. The museum is on your right. It's between the library and the bank."

**El intérprete** (`seguirIndicacions`) sigue esas frases sobre el mapa. Los tests lo usan para comprobar que cada ruta generada lleva al sitio, que en "Which route?" solo la opción buena lleva al destino y que en "Complete" solo la palabra buena lleva al destino. (Así salió un fallo: "the second turning" se contaba desde un sitio distinto en el generador y en el intérprete.)

| Tipo | Ejemplo | Respuesta |
|---|---|---|
| `dir-on-ets` | You are at START. Go straight on… It's on your left. Where are you? | el lugar (3 opciones, con los del mismo tramo) |
| `dir-quina-ruta` | (la ruta dibujada en el mapa) Which directions take you from START to the library? | 3 descripciones: la buena y dos con un left/right cambiado |
| `dir-completa` | Go ___ the internet café and turn right. (con la ruta dibujada) | left/right · past/along/across |
| `dir-completa-escrit` | lo mismo, escribiendo la palabra | texto |
| `dir-on-es` | The museum is ___ the library and the bank. · What is opposite the museum? | next to / opposite / between / on the corner of · el lugar |

Más los tipos de vocabulario que ya existían, con el banco nuevo: `vocabulario` (elegir la traducción) y `vocabulario-escrito` (escribir la palabra).

**Niveles**: 1 (abierto) vocabulario, vocabulario escrito y "where is it?"; 2 (abierto, por defecto) + where are you?, which route? y complete; 3 (cerrado; se abre desde la consola) + complete escribiendo la palabra.

**Pantalla**: el mapa arriba, a todo el ancho; el texto y las opciones debajo (las descripciones largas, en columnas).

## 3. Fase B (hecha, 2026-11-29)

La idea: que Nil **construya** la ruta, frase a frase, sin tener que teclear; la web escribe cada frase en inglés correcto y el intérprete comprueba que llega.

### 3.1 Tipo `dir-construeix` — "Describe the route from START to the swimming pool"

- **Pantalla**: el mapa con el destino resaltado (sin ruta) y debajo:
  - la ruta escrita hasta ahora (una frase por línea), que crece con cada botón;
  - en el mapa, la línea azul **se va dibujando** a medida que se añaden frases;
  - botones de lo que se puede hacer **en el cruce donde estás** (los que te sacarían del mapa no salen):
    - `Go across <calle>` / `Go straight on at the traffic lights` (o roundabout) cuando toca;
    - `Turn left into <calle>` / `Turn right into <calle>` (y `at the traffic lights` si hay semáforo);
    - `The swimming pool is on your left` / `…on your right` (termina la ruta);
  - `Esborra l'última` (deshacer) y `Comprova`.
- **Comprobación**: el texto completo pasa por `seguirIndicacions`; es correcta si llega al destino. **Vale cualquier ruta** que llegue (no solo la más corta), como en clase.
- **Al fallar**: se dice adónde has llegado ("You are at the bank") y se enseña una ruta buena, escrita y dibujada.
- **Al acertar**: se enseña la ruta entera escrita (para copiarla en el examen, si quiere), con la frase final que lo sitúa ("It's next to the library").
- Puntos: como las rutas (15).

### 3.2 Tipo `dir-ordena` — "Put the directions in order"

- La ruta dibujada en el mapa y sus frases **desordenadas** como botones; se pulsan en orden y van pasando a la lista (con deshacer).
- Correcta si el orden elegido, por el intérprete, hace el mismo recorrido y llega al mismo sitio (así, si dos frases se pueden intercambiar, valen las dos).
- Usa la misma pantalla que 3.1 (lista que crece + botones + deshacer), así que salen juntos.

### 3.3 Cómo encaja

- Componente nuevo `components/ConstruirRuta.jsx`; `Practica.jsx` lo muestra para estos dos tipos y le pasa el texto final a `comprobarRespuesta` (que para ellos usa el intérprete).
- Lógica pura en `direccions.js`: `passosPossibles(estat)` (qué botones salen en cada cruce) y `estatDe(frases)`; tests: desde cada cruce, cada botón deja una ruta que el intérprete acepta, y desde START se puede llegar a todos los lugares.
- `MapaCiutat` ya dibuja un recorrido: se le pasa el parcial.
- **Niveles**: los dos en el **nivel 2** (el de por defecto, ya abierto) y en el 3.
- Tests: unitarios de la lógica, e2e que construye una ruta con los botones y que ordena una; prueba en producción.

### 3.4 Cómo quedó (diferencias con la propuesta)

- La ruta empieza ya con "Go straight on along Queen Avenue." (no se puede borrar). Como mucho 12 frases; luego solo salen los botones de acabar.
- Los botones de acabar ("The X is on your left / right") salen siempre que vas por una calle, también los del lado equivocado: elegir el lado es parte del ejercicio.
- Estos dos tipos no pasan solos al siguiente: con el resultado se ve la ruta (la del alumno con la frase que sitúa el lugar, o una buena si ha fallado) y el botón **Següent**. No van a "Per repassar".
- El intérprete se ha hecho más estricto para que el orden importe: "Go past X" solo vale si X está en el tramo por el que vas, y "It's next to / between / on the corner of" solo después de la frase final.
- "Put in order" se baraja hasta que el orden de salida no sea ya uno bueno (algunas frases se pueden intercambiar y siguen valiendo).
- El mapa lleva `data-recorregut` (lo usa el e2e para ordenar).

### 3.5 Ideas para después

- "go through" (parque o túnel) y "go across the square" en el mapa; un segundo mapa.
