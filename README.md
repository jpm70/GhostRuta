# GhostRuta

Juego de carreras original de **[Un Fantasma en el Sistema](https://unfantasmaenelsistema.com)**. El fantasma de la casa corre contra el malware: Gusano, Virus, Troyano, Spyware y Ransomware. Hay 12 circuitos repartidos en 3 copas.

**Jugar:** https://jpm70.github.io/GhostRuta/

Está hecho para jugarse directamente en la tele con un mando USB, desde [GhostJuegos](https://jpm70.github.io/GhostJuegos/). No usa 3D real: la carretera se dibuja en falsa perspectiva sobre un lienzo pequeño, así que pide muy pocos recursos. También funciona en el PC con teclado o mando.

## Modos de juego

| Modo | Qué es |
|---|---|
| **Campeonato** | Una copa de 4 carreras con puntos (10, 6, 4, 3, 2 y 1). Si acabas en el podio de la copa, se abre la siguiente. |
| **Carrera rápida** | Una carrera suelta en cualquier circuito de una copa abierta. |
| **Contrarreloj** | Corres solo contra el reloj. Tu mejor vuelta se guarda y corre contigo como un coche fantasma translúcido, y arriba ves si vas por delante (verde) o por detrás (rojo). |
| **Opciones** | Dificultad (Fácil, Normal, Difícil), calidad de imagen (Automática, Alta, Baja) y sonido. |

## Controles

| Acción | Mando | Teclado | Mando de la tele |
|---|---|---|---|
| Girar | Stick (proporcional) o cruceta | Flechas izquierda / derecha o A / D | Flechas |
| Acelerar | A o RT | Flecha arriba, W, Espacio o Z | Flecha arriba |
| Frenar | B o LT | Flecha abajo, S o X | Flecha abajo |
| Turbo | X, Y o RB | Mayús o C | OK o botón rojo |
| Pausa | START | P o Esc | Atrás |
| Salir a GhostJuegos | SELECT | Retroceso | — |

## Reglas

- Carreras de 3 vueltas contra 5 rivales.
- Empiezas con 3 turbos y recuperas uno en cada vuelta, hasta un máximo de 3.
- Si vas pegado detrás de un rival, aprovechas su **rebufo** y corres un poco más.
- Fuera del asfalto se pierde velocidad, y en la arena y la nieve se pierde más. Si chocas con el decorado, el coche casi se para. En los puentes y en los túneles no te puedes salir, pero si rozas la barandilla pierdes velocidad.
- En el Bosque y el Distrito neón llueve y el coche agarra menos. En el Glaciar hay hielo y resbala mucho más: frena antes de las curvas.
- En las curvas cerradas hay que soltar el acelerador o frenar un poco. Las señales amarillas avisan de la curva y de su sentido.
- Se guardan en el navegador las copas abiertas, el mejor puesto en cada copa y en cada circuito, el mejor tiempo de carrera y la mejor vuelta. Los récords de la versión anterior se conservan.

## Las tres copas

| Copa | Circuitos |
|---|---|
| **Antivirus** | **Costa**: paseo junto al mar con curvas suaves. **Sierra**: puerto de montaña al atardecer. **Bosque en tormenta**: de noche y con lluvia, solo ves lo que alumbran los faros, con relámpagos y truenos. **Ciudad de noche**: curvas de noventa grados entre edificios. |
| **Cortafuegos** | **Desierto**: rectas muy largas, dunas, cactus y mesetas rojas. **Puerto**: puentes sobre el agua, grúas, contenedores y un túnel bajo los muelles. **Cañón de los túneles**: atardecer entre paredes de roca con tres túneles. **Autopista de datos**: muy rápida, con grandes saltos entre torres de neón. |
| **Núcleo** | **Glaciar**: hielo, nieve y un túnel de hielo. **Volcán**: lava a los lados y ceniza en el aire. **Distrito neón**: calles mojadas, letreros luminosos y un paso subterráneo. **Kernel**: el corazón del sistema, con chips, pilares de datos y túneles. |

Las vallas del borde de la carretera llevan consejos de seguridad de la casa.

## Técnica

- HTML y JavaScript ES5, sin dependencias ni ficheros externos. Los gráficos se dibujan en código (pixel art a 384×216) una sola vez al cargar; durante la carrera solo se copian. La música, el motor y los efectos se generan con Web Audio.
- Funciona en navegadores antiguos, como el de las teles LG con webOS 4.5.
- Con la calidad en **Automática**, el juego mide lo que tarda en dibujar. Si va lento, acorta la distancia de visión y quita efectos (nubes, lluvia, nieve, polvo). Para forzar la calidad baja desde el principio: `?calidad=baja` o Opciones → Calidad → Baja.
- Si está disponible, usa el traductor de mandos de GhostJuegos, para que cualquier mando USB configurado allí funcione igual.
- Los circuitos están en `js/pistas.js` y se escriben con funciones sencillas: `recta(n, alto)`, `curva(n, fuerza, alto)`, `tunel(true/false)`, `agua(true/false)`, `cierra()`.
- Para probar un circuito directamente: `?pista=1` … `?pista=12`. Añade `&modo=crono` para la contrarreloj y `?todo=1` para abrir todas las copas.

## Licencia

MIT © Un Fantasma en el Sistema
