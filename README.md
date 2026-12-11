# ¡Corre por la Cabalgata! · Felices Reyes

Minijuego web de plataformas para el 5 de enero, felicitación de Teseo. Un nivel de scroll lateral por una calle en plena cabalgata: el niño corre y salta, recoge caramelos (también golpeando las cajas doradas desde abajo), salta encima de las abuelas que roban caramelos y esquiva los caramelos duros que lanzan los pajes. En el recorrido pasan las carrozas de Melchor, Gaspar y Baltasar, y cada una guarda un regalo (el de Baltasar, bien alto). Al llegar al arco de meta, el tiempo que sobra y los caramelos del saco suman puntos.

## Controles

- Móvil: botones en pantalla (izquierda/derecha y saltar). Mejor en horizontal, aunque también funciona en vertical.
- Ordenador: flechas o A/D para correr; espacio, W o flecha arriba para saltar (cuanto más tiempo pulsado, más alto). P o Esc para pausar.

## Reglas

- Caramelo: 10 puntos. Abuela pisada: 100. Paje pisado: 200 (encadenando saltos se dobla).
- Si una abuela te toca, te roba hasta 10 caramelos; písala para recuperarlos. Si no llevas caramelos, pierdes una vida.
- Caramelo duro o caer a un hueco: pierdes una vida. Si caes después de pasar junto a un Rey Mago, vuelves a su carroza y sigues desde allí. El roscón da una vida más.
- Regalo de un Rey: 1000 puntos; los tres, 2000 más al llegar a la meta.

## Cambiar textos

Todo lo personalizable está en `config.js`: nombre de la empresa, color corporativo, lema de las pancartas, felicitación final, logotipo opcional, dirección para compartir, tiempo del nivel y los puntos de cada título.

## Publicar

Son archivos estáticos (no necesita PHP ni base de datos). Basta con subir a la carpeta pública del dominio:

```
index.html  config.js  sprites.js  juego.js  estilos.css  og.png  .nojekyll
```

Para que la vista previa al compartir por WhatsApp salga con imagen, cambia en `index.html` la etiqueta `og:image` por la dirección completa de `og.png`.
