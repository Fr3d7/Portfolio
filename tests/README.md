# Pruebas del portafolio

Dos suites, más una de regresión visual dentro de la de caja negra.

## Caja blanca (`tests/whitebox`, node:test)

Prueban las funciones y los datos de `js/core.js` conociendo su lógica interna:

- Matemáticas de animación (`clamp`, `lerp`, `sm`, `ease`, `wrapPi`) y progreso de scroll.
- Recorrido de la cámara de la escena principal: arranque exacto, continuidad en cada fotograma clave y entrada a la pantalla.
- Ventanas de los textos: nunca hay dos visibles a la vez.
- Recorte tipo `cover` de las texturas, círculo de los proyectos universitarios, anillo de la galería y anillo de tecnologías (cada herramienta una sola vez, mismo espacio entre palabras, la capa elegida gira al frente).
- Fidelidad del contenido: las 17 certificaciones se buscan en el CV 2025 y en la hoja de vida; las imágenes existen en `img/`.
- Con `REPOS_DIR` apuntando a los repos clonados de GitHub: los 35 endpoints se comparan con los atributos `[Http*]` de los controladores, el código mostrado se compara línea por línea con `ProductController.cs`, y se verifican carpetas, entidades, componentes de React y el conteo de pruebas del README.

```bash
node --test tests/whitebox/core.test.js
REPOS_DIR=/ruta/a/repos node --test tests/whitebox/core.test.js
```

## Caja negra y regresión (`tests/blackbox`, pytest + Playwright)

Solo usan lo que ve una persona: clics, teclado, scroll, texto en pantalla y píxeles. Corren **sin WebGL** por defecto (así lo muestra el visor de Claude), en escritorio (1440×900), tableta (820×1180), teléfono (390×844) y 1287×620:

- Estructura pedida, en orden: Sobre mí, Proyectos seleccionados, Habilidades y herramientas, Logros y Datos de contacto. El menú tiene esas 5 entradas.
- Sin repeticiones: una sola foto, el nombre una vez y ningún párrafo, elemento de lista o título repetido.
- Carga sin errores, con las escenas en CSS 3D sin WebGL y con la escena WebGL cuando está disponible.
- Animaciones activas aunque el sistema pida menos movimiento; el botón «Animación» las apaga y queda guardado.
- Sin espacios vacíos: cada pantalla debe tener contenido en la mitad izquierda y en la derecha, con y sin animaciones.
- Sin desbordamiento horizontal en todo el recorrido.
- Menú a pantalla completa: abre, recibe el foco, bloquea el resto, cierra con Escape y lleva a cada sección.
- Rueda del ratón con desplazamiento suave y elementos que aparecen al entrar en pantalla.
- Efectos al pasar el cursor con el cursor normal del sistema: luz que sigue al puntero, tarjetas que se inclinan, imágenes que se acercan y letras del nombre.
- Laptop del inicio con una terminal animada en verde (también con WebGL, donde antes quedaba en negro) y una transición en la que la cámara entra a la terminal y el scroll escribe `cd sobre-mi`.
- Barra que se pliega al bajar y vuelve al subir, palabras del anillo que no tapan los botones (850, 1350 y 1440 px) ni se enciman entre sí mientras gira y contacto con difuminado en dos colores.
- Nombre que respira (una ola de ancho y peso recorre las letras) y reacciona al cursor; tarjeta universitaria que aparece cuando el círculo ya se abrió, abajo y sin tapar el anillo de texto; colores del contacto que se mueven solos y siguen al cursor.
- Laptop 3D de cada proyecto con capturas reales, pantallas que cambian solas cada 2 segundos (se detienen con el cursor encima o sin animaciones), botones para elegir pantalla y ampliación a tamaño completo.
- Galería en anillo y anillo de tecnologías: giran solos, se pausan, se arrastran; la galería abre la imagen del frente con clic o teclado.
- Filtro de certificaciones, logros, enlaces internos y externos, datos de contacto y botón de copiar correo.
- Regresión visual: compara secciones contra capturas de referencia en `tests/blackbox/baseline/`.

```bash
pip install pytest playwright numpy pillow && playwright install chromium
pytest tests/blackbox -q
UPDATE_BASELINE=1 pytest tests/blackbox -q -k regresion   # regenerar referencias tras un cambio intencional
```

Variables útiles: `THREE_JS` (ruta local a three.min.js r128 para correr sin internet), `OFFLINE=1` (bloquea peticiones externas), `CHROME` (ruta a un navegador).

Las letras de Google Fonts (Archivo variable e Inter, licencia OFL) están en `tests/fixtures/fonts` y las pruebas las sirven en lugar de Google, así que miden y capturan con las mismas letras que ve el visitante, aun sin internet.
