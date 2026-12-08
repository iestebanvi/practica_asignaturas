# Guion para NotebookLM: una historia con el contenido de "Expedient 1492"

> **Estado: borrador** · 2026-12-08. Prompts para que NotebookLM cuente el temario de Medi 6è "Expedient 1492" como una historia para alumnos de 11–12 años, en catalán. No cambia la web; es material de apoyo.

## 1. Qué fuentes subir al cuaderno de NotebookLM

1. `docs/medi/temari-expedient-1492.md`: el temario transcrito del cuaderno de clase (las 10 misiones). Es la fuente principal.
2. `docs/medi/preguntes-expedient-1492.csv`: las 105 preguntas de la web. Sirve para que la historia incluya todo lo que se pregunta.
3. (Opcional) Las fotos del cuaderno *Expedient 1492*, si se tienen a mano.

No hace falta subir más. Si se añaden fuentes de internet, la historia puede salirse del temario.

## 2. Idea de la historia

- **Marco**: el nombre "Expedient" invita a una investigación. Dos alumnos de 6è encuentran en la biblioteca de la escuela una carpeta vieja, el "Expedient 1492", que les lleva a viajar en el tiempo.
- **Un capítulo por misión** (10 capítulos), en el mateix ordre que el cuaderno. Así la historia sirve para estudiar tema a tema.
- **Con todos los datos que salen en las preguntas**: fechas, nombres, lugares, inventos, causas y consecuencias.
- **Al final, una "fitxa de l'investigador"** con fechas y nombres clave para repasar.
- **Tono**: aventura, con humor suave. La conquista y sus consecuencias se cuentan con honestidad (malalties, guerres, esclavitud), sin escenas violentas detalladas.

## 3. Prompt principal: la historia escrita (en el chat)

NotebookLM corta las respuestas largas. El prompt pide los capítulos de tres en tres, pero en la primera prueba (2026-12-08) NotebookLM escribió del 1 al 7 de golpe y se paró. Se sigue con un segundo mensaje:

```text
Continua la història des d'on t'has quedat: si el capítol 7 ha quedat tallat, acaba'l primer. Després escriu els capítols 8, 9 i 10 i, al final, la "Fitxa de l'investigador" (línia del temps amb 1254, 1271, 1295, 1492, 12 d'octubre de 1492, 1519, 1521 i 1789, i la llista de personatges amb una frase cadascun). Mantén els mateixos protagonistes, el mateix to i les dades exactes de les fonts.
```

Si se para en otro capítulo, se cambia el número en ese mensaje.

Para pegar en el chat:

```text
Escriu una història d'aventures en català per a alumnes de 6è de primària (11-12 anys) que expliqui TOT el contingut de les fonts sobre "Expedient 1492" (l'Edat Moderna i les descobertes geogràfiques).

PERSONATGES I MARC
- Dos alumnes de 6è d'una escola de Catalunya troben a la biblioteca una carpeta antiga titulada "Expedient 1492". Cada pàgina és una "missió" i, quan la resolen, viatgen al lloc i al moment de la missió següent.
- Hi poden parlar amb personatges reals (Marco Polo, Kublai Khan, Cristòfor Colom, Vasco da Gama, Hernán Cortés, Moctezuma, Francisco Pizarro, Atahualpa), però el que diguin ha de coincidir amb les fonts. No t'inventis fets històrics, dates ni xifres.

ESTRUCTURA: un capítol per missió, en aquest ordre
1. Investigar per descobrir: les etapes de la història (Prehistòria, Edat Antiga, Mitjana, Moderna, Contemporània), els fets que les separen (escriptura, 476, 1492, 1789), els segles en números romans i com saber a quin segle pertany un any (1492 → segle XV; 1700 → segle XVII). També quant és una dècada, un segle i un mil·lenni.
2. Un món que canvia: la brúixola, l'astrolabi, la cartografia, la caravel·la i la impremta (què són i per a què serveixen).
3. La Ruta de la Seda i Marco Polo: productes, ciutats (Xi'an, Samarcanda, Istanbul, Venècia), per què els preus pujaven, la vida de Marco Polo (1254, 1271, Kublai Khan, Cambaluc, 1295) i el llibre Il Milione.
4. Calen noves rutes: Portugal vorejant l'Àfrica i Castella cap a l'oest; Vasco da Gama (Lisboa, Cap de Bona Esperança, Calicut).
5. El projecte de Colom: la proposta a la Corona de Castella, els riscos i les Capitulacions de Santa Fe (1492).
6. El primer viatge: Santa Maria, Pinta i Niña; Palos, les Canàries, l'Atlàntic, les Bahames el 12 d'octubre de 1492, Cuba i Santo Domingo. Colom creu que és a les Índies.
7. Per què va caure l'imperi asteca: conflictes interns, aliances (tlaxcalteques), superioritat militar, malalties i la captura de Moctezuma.
8. La conquesta de Mèxic: Cortés arriba el 1519, aliances, Tenochtitlan, i la caiguda el 1521.
9. La conquesta del Perú: Pizarro, Atahualpa, la guerra civil amb Huáscar, i què tenen en comú les conquestes de Mèxic i del Perú.
10. Què va canviar: les conseqüències per als pobles indígenes (malalties, pèrdua de fins al 80-90 % de la població en alguns territoris, guerres, explotació, esclavitud, imposició de la llengua i la religió) i els canvis a Europa (productes que van i vénen entre Amèrica, Europa i Àsia, riquesa, ciutats, mapes).

COM HA DE SER
- Cada capítol, d'unes 400-600 paraules, amb un títol i acabat amb un petit repte o pregunta que enllaça amb el següent.
- Les dades importants (dates, noms, llocs) han d'aparèixer de manera natural en els diàlegs o en la narració, i ser exactament les de les fonts. Fes servir les preguntes del fitxer CSV per comprovar que no en falta cap.
- Llenguatge clar, frases no gaire llargues, amb humor però sense burlar-se de ningú.
- Els temes durs (malalties, guerres, esclavitud) s'han d'explicar amb respecte i honestedat, mostrant també el punt de vista dels pobles indígenes, sense descripcions violentes.
- Al final, una "Fitxa de l'investigador" amb una línia del temps (1254, 1271, 1295, 1492, 12 d'octubre de 1492, 1519, 1521, 1789) i una llista de personatges amb una frase cadascun.

Comença amb el títol de la història, un índex dels 10 capítols i els capítols 1 a 3. Quan et digui "continua", escriu els 3 capítols següents.
```

## 4. Variante: resumen en audio (podcast)

En el *Studio* de NotebookLM: **Resumen en audio → Personalizar**. Antes, poner el idioma de salida en **català** (en la configuración de NotebookLM, o en el selector de idioma del propio resumen). El cuadro de personalizar admite poco texto; con esto basta:

```text
Fes-ho en català per a alumnes de 6è (11-12 anys) com una història d'aventures: dos alumnes troben a la biblioteca l'"Expedient 1492" i viatgen pel temps missió a missió, en l'ordre del quadern (de les etapes de la història i els segles fins a les conseqüències de la conquesta). Han de sortir totes les dates, noms i llocs de les fonts, exactes i sense inventar res. Llenguatge clar i amb humor; els temes durs (malalties, guerres, esclavitud), amb respecte i sense violència explícita. Acaba repassant les dates clau: 1271, 1492, 12 d'octubre de 1492, 1519, 1521, 1789.
```

Un audio de un solo episodio no cabe entero en 10 misiones con todo el detalle. Si queda corto, se pueden hacer dos o tres audios, cada uno con unas misiones: se añade al principio «Només les missions 1 a 3» (o 4–6, 7–10).

## 5. Antes de dárselo a los niños

- **Comprobar los datos** con el temario: NotebookLM a veces añade detalles que no están en las fuentes. Mirar sobre todo las fechas y los porcentajes.
- **Un aviso del temario**: en el eje del cuaderno, la Edat Antiga empieza el 5000 a.C., pero el texto pone ~3000 a.C. (aparición de la escritura). La web pregunta lo segundo. Si la historia da una fecha de inicio, debe ser la de la escritura.
- **Resultado (2026-12-08)**: la historia corregida está en `docs/medi/historia-expedient-1492.md`. NotebookLM juntó las misiones en 7 capítulos y los capítulos 8–10 repetían lo anterior. La próxima vez conviene pedir «un capítol per missió, sense ajuntar-ne cap».
