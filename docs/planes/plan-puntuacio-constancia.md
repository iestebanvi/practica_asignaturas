# Plan: puntuación que premia también la constancia

> **Estado: vigente — hecho** (2026-12-03). Cambia la decisión del §11 del plan general (`plan-contenido-dinamico-cursos.md`): el ranking del curso deja de ser "el mejor bloque" y pasa a ser "la suma de los 3 mejores bloques".

## 1. Problema

Hasta ahora el récord personal y el ranking del curso usaban solo el **mejor bloque** de cada àlies en cada modo y nivel. Un niño que hacía 3 bloques de 240 quedaba igual que otro que hacía un único bloque de 240: no se reconocía el esfuerzo.

## 2. Decisiones (confirmadas el 2026-12-03)

- **A + C**:
  - **A**: se muestra cuántos **blocs fets** lleva el niño en cada modo (en la tarjeta del modo, en el panel del juego y en la tabla del curso).
  - **C**: el **ranking del curso** ordena por la **suma de los 3 mejores bloques**. Con 1 bloque se suma 1; con 2, 2. Jugar sin fin no da más ventaja, porque solo cuentan 3.
- **Bloque válido = al menos la mitad de aciertos** (`aciertos * 2 >= preguntas`). Solo los bloques válidos suman para el ranking y cuentan como "blocs fets". Así, responder al azar no sirve para subir.
- **Para siempre**: no hay reinicios semanales ni trimestrales.
- Como todos los bloques ya estaban guardados (tabla `blocs`), la nueva puntuación se calcula también con lo jugado antes. **No hace falta migración**.

### Decididas al implementar
- El **récord personal** ("El teu rècord", "Nou rècord!") sigue siendo el mejor bloque, sea válido o no. Es la marca que el niño intenta superar.
- **Desempate** en el ranking: más suma → mejor bloque → más aciertos en esos 3 bloques → quien llegó antes a esa suma.
- Si un bloque no llega a la mitad de aciertos, el aviso al completarlo lo dice ("no compta: cal encertar-ne almenys la meitat").
- Tabla del curso: `# · Àlies · Punts (suma dels 3 millors) · Millor bloc (punts · encerts) · Blocs`.

## 3. Cambios

| Capa | Fichero | Cambio |
|---|---|---|
| BD (lectura) | `backend/src/db/records.js` | `recordsAlumne` añade `blocs` y `suma`; `recordsCurs` ordena por la suma de los 3 mejores bloques válidos y devuelve `puntos` (suma), `millor`, `aciertos`/`preguntas` (del mejor bloque) y `blocs` |
| BD (escritura) | `backend/src/db/alumnes.js` (`guardarBloc`) | Devuelve también `compta` y `millor.blocs` |
| Frontend | `textos.js`, `Asignatura.jsx`, `Practica.jsx`, `RecordsCurs.jsx` | Muestra los blocs fets, el aviso de bloque que no cuenta y las nuevas columnas |
| Tests | `backend/test/alumnes.test.js`, `e2e/records.spec.js` | Nuevas expectativas: suma, bloques inválidos fuera, contador |
