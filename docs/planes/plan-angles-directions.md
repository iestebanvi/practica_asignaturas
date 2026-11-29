# Plan: Anglès 6è — Routes and directions (E1)

> **Estado: vigente (fase A hecha, 2026-11-29).** Pedido para el examen de la "Unit 3: routes and directions" (la semana del 2026-11-30). Fase B (construir la ruta paso a paso) pendiente.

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

## 3. Fase B (pendiente)

- ❓ **Build the route**: "Describe the route to the swimming pool" construyendo la ruta paso a paso con botones (Go straight on / Turn left / Turn right / It's on your left…); la web comprueba con el intérprete que llega y, al final, la muestra escrita entera. Necesita una pantalla nueva (varias respuestas por pregunta).
- Ideas: "go through" (parque o túnel) y "go across the square" en el mapa; un segundo mapa.
