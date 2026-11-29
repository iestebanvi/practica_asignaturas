# Plan: Català en 6è — accents (C1)

> **Estado: vigente (hecho, 2026-11-24).** Asignatura nueva "Català" en 6è con dos modos: "Accents" (generado) y "Diacrítics" (generado + banco). Revisado tema a tema con el dossier el 2026-11-29 (dígrafs, diftongs i hiats, agudes/planes/esdrúixoles, diacrítics). Pedido porque Nil está dando los acentos en clase.

## 1. Fuentes

- **Dossier de clase** "Accents. Tema 2: separació sil·làbica, normes i diacrítics" (28 páginas), transcrito sin las respuestas del alumno en `docs/catala/temari-accents-6e.md`. Orden: sílabas (y dígrafos que se separan: rr, ss, sc, l·l, tx, tg, tj, tz, tl, tm, tn, mm, nn; y que no: ny, ll, gu, qu, ig) → tónica/átonas → accent obert/tancat → diptongos (crecientes/decrecientes) e hiatos → agudes, planes, esdrúixoles → diacríticos (las 15 parejas).
- **Currículum** (Decret 175/2022, Llengua catalana i literatura): no detalla la acentuación; en el ciclo superior pide "aplicació de les normes ortogràfiques bàsiques" y "l'automatització de les normes ortogràfiques d'aparició freqüent". El detalle lo pone cada escuela (el dossier).
- **Norma**: *Ortografia catalana* del IEC (2016), §3.1–3.2: agudes con acento si acaban en vocal, vocal + s, -en, -in (no si la i/u final es de diptongo decreciente: avui, remei); planes si no acaban así; esdrúixoles siempre (también família, gràcia); à siempre abierta, í/ú cerradas, e/o según el catalán central; **15 diacríticos** (bé, déu, és, mà, més, món, pèl, què, sé, sí, sòl, són, té, ús, vós; desde 2016 ya no llevan acento dona, fora, mora, net, venen, os); dièresi para marcar hiato o la u que suena, pero no en infinitivo, gerundio, futuro y condicional en -ir, ni -isme/-ista, ni tras prefijo, ni -um/-us.

## 2. Qué hay en la web

Asignatura **Català** (6è), con:

### Modo "Accents" (generado, `frontend/src/logic/accents.js`)

| Tipo | Ejemplo | Opciones |
|---|---|---|
| `cat-tonica` | Quina és la síl·laba tònica de «camió»? | las sílabas |
| `cat-classifica` | «llàstima» és… · Quina d'aquestes paraules és aguda? (intruso) | aguda / plana / esdrúixola · examen / genoll / lògic |
| `cat-sillabes` | Com se separa en síl·labes «carretera»? | car-re-te-ra / ca-rre-te-ra (a la castellana) / otra |
| `cat-diftong-hiat` (ampliado 2026-11-29) | A «cuina», les vocals «ui» formen… · Com se separa «poeta»? Fixa't en les vocals «oe». · Dues vocals fortes (a, e, o) juntes formen… · Quina d'aquestes paraules té un hiat? | un diftong / un hiat / res: la u no sona · po-e-ta / poe-ta · (la regla) · (el intruso) |
| `cat-diftong-tipus` | El diftong «io» de «iogurt» és… | creixent / decreixent |
| `cat-escriptura` | Quina paraula està ben escrita? | cançó / canço / cànço |
| `cat-obert-tancat` | Quin accent porta? caf_ · Completa amb la vocal tònica: m_gic (2026-11-29) | è / é · à / a (e: è / é / e; o: ò / ó / o; i: í / i; u: ú / u) |
| `cat-per-que` | Per què porta accent «país»? · Per què no porta accent «examen»? | las razones de la norma |
| `cat-dieresi` | Quina paraula està ben escrita? | veïna / veina · agrair / agraïr |
| `cat-porta-accent` (2026-11-29) | «vindran» és aguda. Porta accent? · Les paraules agudes porten accent si acaben en… · Quina d'aquestes paraules agudes porta accent? | Sí / No · (la regla) · camio / carrer / parent (sin acento escrito, como en el dossier) |
| `cat-digrafs` (2026-11-29) | El dígraf «tx»… · Com se separa «cotxe»? Fixa't en el dígraf «tx». · Quin d'aquests dígrafs es separa? | es separa / no es separa · cot-xe / co-txe · tg / ny / qu |

- **Lista de palabras** (`accentsParaules.js`, ~200, muchas del dossier): cada una separada en sílabas y con la tónica marcada. **Un test comprueba cada palabra contra la norma** (lleva acento si y solo si le toca; el acento está en la tónica; no hay á/ì/ù), así una errata hace fallar el test. Lo que no se puede comprobar con reglas es si la e/o es abierta o cerrada: sale de la ortografía del IEC (catalán central).
- **Diptongos e hiatos** (revisados 2026-11-29, mismo enfoque que los dígrafos: reglas y excepciones del dossier, pág. 12–15). `parellesVocals` clasifica cada pareja de vocales seguidas: diptongo decreciente (vocal + i/u: ai-re, cui-na, duu); diptongo creciente **solo en los 3 casos** del dossier: gu/qu + vocal (qua-tre, pin-güí), tres vocales con la i/u en medio (no-ies, mo-uen) y a principio de palabra (io-gurt, ia-ia) —antes los dos últimos fallaban (no-ies salía como hiato)—; hiato (pa-e-lla, ve-ï-na, Nú-ri-a); y "la u no sona" (gui-tar-ra, qui-lo). La i de ix no cuenta (cai-xa). 27 palabras nuevas del dossier y de esos casos. El tipo `cat-diftong-hiat` pasa a tener 4 variantes (las vocales señaladas con 3 opciones, separar fijándose en ellas, la regla, el intruso) y `cat-diftong-tipus` señala el diptongo y sube al nivel 2.
- **Dígrafs** (pedido del usuario: centrarse en las dos listas, los que se separan siempre —rr, ss, sc, l·l, tj, tg, tx, tl, tll, tm, tn, tz, mm, nn— y los que no se separan nunca —ny, ll, gu, qu, ig—): la regla a secas, la palabra con dos opciones que solo difieren en el dígrafo (cot-xe / co-txe, ca-nya / can-ya, col-le-gi / co-l·le-gi) y el intruso. 32 palabras nuevas con todos los dígrafos. `digrafsDe` los detecta en las sílabas (gu/qu solo delante de e/i: en *llengua* la u suena). Nivel 1 (y, por tanto, 2 y 3).
- **Agudes, planes i esdrúixoles** (revisadas 2026-11-29 con el dossier, pág. 16–23; mismo enfoque: reglas y trampas). 48 palabras de esos ejercicios (jardí, platener, vindran, origen, pomes, públic, núvol, semàfor, prèssec, últim, ànsia, experiència, còpia, sandàlies, brúixola, llàgrima…). `esTrampa` marca las trampas: agudas en -an, -ns o diptongo (vindran, camins, avui), planas en -en/-in/vocal+s (examen, origen, pomes) o con acento en -an/-on (telèfon), y esdrúixoles con i/u + vocal al final (història, còpia). "Porta accent?" pregunta la mitad de las veces por una trampa; tiene también la regla (agudes/planes/esdrúixoles, à siempre abierta, í/ú cerradas, e/o según suenan, monosílabos) y el intruso. "Completa la vocal tònica" (como el ejercicio 2 del dossier) cubre todas las vocales y también las palabras sin acento.
- **Separación**: los distractores son errores creíbles (dígrafo junto a la castellana, ny partido, una consonante que pasa a la sílaba siguiente), nunca sílabas que empiezan por vocal detrás de consonante ni qu/gu partidos.
- **Niveles**: 1 (abierto) tónica, aguda/plana/esdrúixola, separar y dígrafs; 2 (abierto, por defecto) + cómo se escribe, completa la vocal tònica, diftongs i hiats, creixent/decreixent, porta accent? y per què (bajado del 3 el 2026-11-29: es lo que trabaja en clase); 3 (cerrado) + dièresi. (Respecto a la propuesta, el nivel 1 no lleva "com s'escriu", porque sus distractores mezclan è/é; va al 2.)

### Modo "Diacrítics" (generado + banco; revisado 2026-11-29 con el dossier, pág. 24–28)
Mismo enfoque que los acentos: el significado de cada palabra (el cuadro del dossier), las frases del dossier y las excepciones. `frontend/src/logic/diacritics.js`:
- **Datos**: las 15 parejas oficiales (IEC 2016) con lo que quiere decir cada palabra; los plurales que conservan el acento (béns, déus, pèls, sís, sòls); ~65 frases con las palabras diacríticas entre corchetes (las de los ejercicios 1, 3, 4, 5 y 6 del dossier y otras para que salgan todas las formas: ma, mon, vos…). **Un test comprueba que cada frase marca todas sus palabras diacríticas** (ninguna sin marcar fuera de los corchetes) y que salen las 30 formas.

| Tipo | Ejemplo | Opciones |
|---|---|---|
| `cat-diacritic-frase` | Tinc molta ___. | son / són |
| `cat-diacritic-significat` | «sòl», amb accent, vol dir… · Quina paraula vol dir «el planeta»? | el terra / l'astre del cel… · món / mon |
| `cat-diacritic-dos` | El ___ d'agost és quan fa ___ calor. | mes … més / més … mes / mes … mes |
| `cat-diacritic-troba` | Quina paraula ha de portar accent? «Te tot l'abric mullat.» · «A les deu sortirà el correu.» | te / cap · deu / cap |
| `cat-diacritic-regles` | El plural de «pèl» és… · Tot el dia camina, sembla un… · Des del 2016, «En Pau ___ un regal» s'escriu… | pèls / pels · rodamon / rodamón · dona / dóna |

- **El banco** "Diacrítics (6è)" (44 frases, `docs/catala/diacritics-6e.csv`, tipo `gramatica`) sigue en el modo y **editable desde la consola**.
- **Niveles**: 1 (abierto) banco + un forat + significat; 2 (abierto, por defecto) + dos forats, troba la paraula y regles i excepcions.

## 3. Pendiente / ideas
- ❓ Escribir la palabra con su acento (respuesta escrita, no opción) cuando lo domine.
- ❓ Más palabras (las de las páginas sin hacer del dossier: planes, esdrúixoles).
- Ortografía siguiente que den en clase (b/v, s/z/ç…) con el mismo esquema.
