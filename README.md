# GhostRuta

Juego de carreras original de **[Un Fantasma en el Sistema](https://unfantasmaenelsistema.com)**: el fantasma de la casa corre contra el malware (Gusano, Virus, Troyano, Spyware y Ransomware) en cuatro circuitos.

**Jugar:** https://jpm70.github.io/GhostRuta/

Está hecho para jugarse directamente en la tele con un mando USB, desde [GhostJuegos](https://jpm70.github.io/GhostJuegos/). No usa 3D real: la carretera se dibuja en falsa perspectiva sobre un lienzo pequeño, así que pide muy pocos recursos. También funciona en el PC con teclado o mando.

## Controles

| Acción | Mando | Teclado | Mando de la tele |
|---|---|---|---|
| Girar | Stick (proporcional) o cruceta | Flechas izquierda / derecha o A / D | Flechas |
| Acelerar | A o RT | Flecha arriba, W, Espacio o Z | Flecha arriba |
| Frenar | B o LT | Flecha abajo, S o X | Flecha abajo |
| Turbo (3 por carrera) | X, Y o RB | Mayús o C | OK o botón rojo |
| Pausa | START | P o Esc | Atrás |
| Salir a GhostJuegos | SELECT | Retroceso | — |

## Reglas

- Carreras de 3 vueltas contra 5 rivales.
- Fuera del asfalto se pierde velocidad. Si chocas con el decorado, el coche casi se para.
- En las curvas cerradas hay que soltar el acelerador o frenar un poco. Las señales amarillas avisan de la curva y de su sentido.
- Si quedas entre los 3 primeros se abre el circuito siguiente. Se guardan en el navegador el mejor puesto, el mejor tiempo de carrera y la mejor vuelta de cada circuito.

## Los cuatro circuitos

| Circuito | Cómo es |
|---|---|
| **1 · Costa** | Paseo junto al mar, con curvas suaves, palmeras y sombrillas. |
| **2 · Sierra** | Puerto de montaña al atardecer: cuestas, pinos y curvas cerradas. |
| **3 · Ciudad de noche** | Calles entre edificios con curvas de noventa grados. |
| **4 · Autopista de datos** | La más rápida: grandes subidas y bajadas entre torres de neón. |

Las vallas del borde de la carretera llevan consejos de seguridad de la casa.

## Técnica

- HTML y JavaScript, sin dependencias ni ficheros externos. Los gráficos se dibujan en código (pixel art a 384×216). La música, el motor y los efectos se generan con Web Audio.
- Funciona en navegadores antiguos, como el de las teles LG con webOS 4.5.
- Si el dibujo va lento, el juego acorta solo la distancia de visión. Para forzarlo desde el principio: `?calidad=baja`.
- Si está disponible, usa el traductor de mandos de GhostJuegos, para que cualquier mando USB configurado allí funcione igual.
- Los circuitos están en `js/pistas.js` y se escriben con funciones sencillas: `recta(n, alto)`, `curva(n, fuerza, alto)`, `cierra()`.
- Para probar un circuito directamente: `?pista=1` … `?pista=4`.

## Licencia

MIT © Un Fantasma en el Sistema
