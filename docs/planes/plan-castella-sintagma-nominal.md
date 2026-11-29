# Plan: Castellà 6è — Nombres, determinantes, adjetivos y sintagma nominal (C1)

> **Estado: vigente (hecho, 2026-11-29).** Pedido para el examen del tema de Lengua castellana de 6.º. Casos dudosos y cómo se resolvieron: `docs/castella/temari-sintagma-nominal-6e.md`.

## 1. Fuentes

- **Dossier de clase** "Nombres, determinantes, adjetivos y sintagma nominal" (13 fichas, fotos del 2026-11-29):
  1. Sustantivo y adjetivo: teoría (clases, género, número; posición, concordancia y grados del adjetivo) y "Clasifica las palabras": nombre / verbo / adjetivo de una misma familia (orden, ordenar, ordenado).
  2. Características del sustantivo: tabla género / número / común-propio / individual-colectivo / concreto-abstracto (pianista, heridas, Antonio, ejército, esperanza, Zaragoza…).
  3. Taller de adjetivos: formar adjetivos con -ble, -oso, -al, gentilicios (León → leonés), otros sufijos (ruido → ruidoso, primavera → primaveral).
  4. Prefijos y sufijos intensivos: super-, archi-, hiper-, ultra-; -ísimo, -érrimo (celebérrimo).
  5. Más adjetivos y grupos nominales: subrayar sustantivos y rodear adjetivos en oraciones; adjetivos en -ivo/-iva desde verbos (crear → creativo).
  6–7. Determinantes: artículos, demostrativos (cercanía / distancia media / lejanía), posesivos (persona, uno o varios poseedores), numerales (cardinales / ordinales), indefinidos; relacionar, clasificar, completar con un tipo, completar las tablas.
  8–9. Sintagma nominal: determinante + núcleo + complementos; analizar ("nuestras amigas del colegio"); formar sintagmas; el núcleo puede ser nombre común, propio o pronombre personal.
  10–11. Complementos del nombre: **adjetivo** (café colombiano), **complemento del nombre** (café de Colombia) y **frase adjetiva** (café que proviene de Colombia); cambiar uno por otro; clasificar en un texto y decir a qué nombre se refieren.
  12–13. Repaso: buscar los sintagmas y su núcleo; cambiar el complemento por un adjetivo (una ciudad de Alemania → alemana; un pueblo que no está habitado → deshabitado); analizar sintagmas en una tabla.
- **Dónde se lía Nil en las fichas** (para insistir ahí):
  - tipos de determinante: "muchas" y "ningún" como posesivos, "ningún error" como demostrativo, completar "(demostrativo)" con "el" o "(posesivo)" con "unas";
  - en el sintagma, la preposición "de" como determinante ("los, de") y el complemento sin ella ("colegio" en vez de "del colegio");
  - adjetivo / complemento del nombre / frase adjetiva: "en el horizonte" como frase adjetiva, "muy divertido" como frase adjetiva.
- **Cómo lo hacen otras webs** (búsqueda del 2026-11-29): Wordwall, Educaplay, Wayground (antes Quizizz) y las fichas de Orientación Andújar. Usan clasificar en columnas, relacionar tipo con descripción, test de opción múltiple ("¿cuál es el núcleo de…?"), completar huecos y sopas de letras. El análisis del sintagma lo hacen preguntando por una parte cada vez. Algún test publicado tiene respuestas discutibles (p. ej. "gran" como núcleo de "mi gran casa"), así que nuestras listas se comprueban por test.

## 2. Qué se propone

Asignatura nueva **"Castellà"** en 6è, con **3 modos** (uno por bloque del examen), todo **generado** desde listas preparadas a mano en `frontend/src/logic/castella*.js`, como en Català. Las preguntas y respuestas van en castellano y la interfaz, en catalán.

### Modo 1 — "El nombre y el adjetivo"

| Tipo | Ejemplo | Respuesta |
|---|---|---|
| `cas-categoria` | ¿"ordenado" es nombre, verbo o adjetivo? (familias: orden/ordenar/ordenado, sueño/soñar…) | 3 opciones |
| `cas-nombre-clase` | "ejército": ¿individual o colectivo? · "esperanza": ¿concreto o abstracto? · "Zaragoza": ¿común o propio? | 2 opciones |
| `cas-genero-numero` | ¿Cómo forma el femenino "conde"? (cambia -o por -a / añade -a / terminación especial / cambia el artículo / palabra diferente) · ¿"el jueves" cambia en plural? | opciones |
| `cas-grado` | "más alto que": positivo / comparativo (superioridad, igualdad, inferioridad) / superlativo | opciones |
| `cas-forma-adjetivo` | navegar → (navegable / navegoso / navegativo) · invierno → invernal · Málaga → malagueño · crear → creativo | 3 opciones; escrita en el nivel 3 |
| `cas-intensivo` | ¿Cuál es el prefijo intensivo de "archiconocido"? · célebre → celebérrimo · mucho → muchísimo | opciones; escrita en el nivel 3 |
| `cas-subraya` | "Las olas de la playa alcanzaban una gran altura." ¿Cuál es un adjetivo? / ¿Cuántos sustantivos hay? | opciones con palabras de la frase |

### Modo 2 — "Los determinantes"

| Tipo | Ejemplo | Respuesta |
|---|---|---|
| `cas-det-tipo` | "Le regalaron **varios** libros." ¿Qué tipo de determinante es "varios"? | artículo / demostrativo / posesivo / numeral / indefinido |
| `cas-det-significat` | ¿Qué indica "aquel" en "aquel chico"? | cercanía / distancia media / lejanía / quién es el propietario / cantidad concreta / cantidad no concreta |
| `cas-det-completa` | "Tengo ___ preguntas para ti. (numeral)" | 3 determinantes de tipos distintos |
| `cas-det-tabla` | Demostrativo, femenino plural, lejanía → aquellas · Posesivo, 1.ª persona, varias cosas → mis / nuestros | opciones; escrita en el nivel 3 |
| `cas-det-intrus` | ¿Cuál no es indefinido? algunos · varias · aquel · ningún | opciones |

Con cuidado con los casos dudosos: "un/una" solo como artículo (como en el dossier), y sin "su" ambiguo (de él / de ellos) en las preguntas de persona.

### Modo 3 — "El sintagma nominal"

Sintagmas marcados a mano: `[D:los] [N:libros] [C:de aventuras]` (D determinante, A adjetivo, N núcleo, C complemento del nombre, F frase adjetiva). Unos 80, sacados del dossier y nuevos.

| Tipo | Ejemplo | Respuesta |
|---|---|---|
| `cas-sn-nucleo` | ¿Cuál es el núcleo de "nuestras amigas del colegio"? | las palabras del sintagma |
| `cas-sn-part` | En "los libros **de aventuras**", ¿qué es lo destacado? | determinante / núcleo / adjetivo / complemento del nombre / frase adjetiva |
| `cas-sn-complement` | "café colombiano" / "café de Colombia" / "café que viene de Colombia": ¿adjetivo, complemento del nombre o frase adjetiva? | 3 opciones (el punto flojo) |
| `cas-sn-canvia` | "Una ciudad de Alemania" → una ciudad ___ · "Un pueblo que no está habitado" → un pueblo ___ | 3 opciones; escrita en el nivel 3 |
| `cas-sn-nucli-tipus` | "**Ellos** llegaron tarde." El núcleo es: nombre común / nombre propio / pronombre personal | 3 opciones |
| `cas-sn-refereix` | En "comimos un delicioso bizcocho de chocolate", ¿a qué nombre se refiere "de chocolate"? | los nombres de la frase |

### Niveles (los tres modos)

- **1** (abierto): reconocer: clases, tipos y partes con opciones.
- **2** (abierto, por defecto): + los más difíciles: completar, tablas, el destacado dentro de frases, "a qué nombre se refiere".
- **3** (cerrado, se abre desde la consola): las formaciones **escribiendo** la palabra (navegable, celebérrimo, aquellas, alemana…).

## 3. Cómo se comprueba

- Tests de las listas: los determinantes de los sintagmas están en la tabla de determinantes (lista cerrada y completa) y con el tipo bien; cada sintagma tiene un solo núcleo; las opciones falsas nunca son también correctas (p. ej. dos adjetivos válidos para "una mesa de madera"); las formaciones no repetidas.
- Repaso a mano de las listas (las dudosas, fuera): tabla en `docs/castella/temari-sintagma-nominal-6e.md`.
- e2e: un modo creado por la consola y un alumno que acierta cada tipo; después, prueba en producción.

## 4. Fases

1. Listas y generadores, tests (unitarios + e2e).
2. Asignatura "Castellà" y los 3 modos en producción (scripts contra la API de la consola), copia del contenido.

## 5. Cómo quedó (2026-11-29)

- Código: `frontend/src/logic/castellaNom.js` (modo 1), `castellaDeterminants.js` (modo 2; la tabla de determinantes la usa también el sintagma) y `castellaSintagma.js` (modo 3); tests en `castella.test.js`; e2e en `e2e/castella.spec.js` (resuelve cada tipo con las mismas listas).
- Además de lo propuesto: en "¿Cuál NO es un numeral?" nunca sale "un/una" de intruso; "mucho/poco/demasiado" en singular solo con nombres incontables; las respuestas escritas no miran los acentos.
- En producción: asignatura **Castellà** en 6è con los modos **El nombre y el adjetivo** (`nom-adjectiu`), **Los determinantes** (`determinants`) y **El sintagma nominal** (`sintagma-nominal`); niveles 1 y 2 abiertos (el 2 por defecto) y 3 cerrado.

| Modo | Nivel 1 | Nivel 2 (+) | Nivel 3 (+) |
|---|---|---|---|
| El nombre y el adjetivo | cas-categoria, cas-nombre-clase, cas-subraya | cas-genero-numero, cas-grado, cas-forma-adjetivo, cas-intensivo | cas-forma-adjetivo-escrit, cas-intensivo-escrit |
| Los determinantes | cas-det-tipo, cas-det-significat | cas-det-completa, cas-det-tabla, cas-det-intrus | cas-det-tabla-escrit |
| El sintagma nominal | cas-sn-nucleo, cas-sn-nucli-tipus, cas-sn-complement | cas-sn-part, cas-sn-refereix, cas-sn-canvia | cas-sn-canvia-escrit |
