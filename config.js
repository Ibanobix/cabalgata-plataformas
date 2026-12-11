/*
 * Ajustes del juego. Cambia aquí los textos sin tocar el resto del código.
 */
window.CABALGATA_CONFIG = {
  // Nombre que aparece en la portada, las pancartas, la meta y la felicitación
  empresa: 'Teseo',

  // Color corporativo (pancartas, saco del niño, meta y felicitación)
  colorMarca: '#1b2a6b',

  // Texto pequeño bajo el nombre en las pancartas de la calle y en la meta
  lemaPancarta: 'os desea ¡Felices Reyes!',

  // Felicitación de la pantalla final
  felicitacionTitulo: '¡Felices Reyes!',
  felicitacionTexto: 'Teseo te desea un año lleno de caramelos blandos, regalos y ninguna abuela al acecho.',

  // Logotipo opcional (por ejemplo 'img/logo.png'). Si se pone, sustituye al nombre
  // en la portada y la felicitación.
  logo: '',

  // Dirección pública del juego para compartir. Vacía = la dirección actual de la página.
  urlCompartir: '',

  // Segundos para llegar a la meta
  tiempo: 300,

  // Puntos necesarios para cada título de broma
  titulos: [
    { desde: 0,    texto: 'Aprendiz de pisacharcos' },
    { desde: 4000, texto: 'Cazacaramelos de primera fila' },
    { desde: 8000, texto: 'Leyenda del 5 de enero' }
  ]
};
