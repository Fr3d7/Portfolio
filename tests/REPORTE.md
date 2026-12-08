# Reporte de pruebas

Fecha: 7 de diciembre de 2026. Navegador: Chrome. Las pruebas de caja negra corren sobre todo **sin WebGL**; las que dicen `webgl` repiten el caso con WebGL. Sin acceso a internet: three.js y las letras de Google Fonts (Archivo variable e Inter) se sirven desde los archivos locales, así que las pruebas miden con las mismas letras que ve el visitante.

| Suite | Pruebas | Pasaron | Fallaron |
|---|---:|---:|---:|
| Caja blanca (node:test sobre js/core.js y los repos de GitHub) | 39 | 39 | 0 |
| Caja negra (Playwright: escritorio, tableta, teléfono, 850, 1287, 1350 y 1440 px) | 61 | 61 | 0 |
| Regresión visual (12 capturas contra su línea base) | 12 | 12 | 0 |

## Cambios de esta versión y cómo se probaron

- **Cursor normal:** se quitó el círculo que seguía al cursor y sus etiquetas («Arrastra», «Ver», «Ampliar»). Ahora se usa el cursor normal del sistema, también sobre los anillos. Los demás efectos al pasar el cursor se mantienen. Prueba: `test_efectos_al_pasar_el_cursor`.
- **Palabras del anillo encimadas, como «GIT» sobre «GitHub Actions»:** la causa era el punto desde el que se giraba cada palabra, que era su centro y no su ancla. Por eso las palabras largas se salían del círculo a los lados y atrás y tapaban a sus vecinas. Ahora cada palabra gira desde su ancla y todas quedan sobre el círculo en cualquier ángulo. Prueba nueva: `test_palabras_del_anillo_no_se_enciman_entre_si`. Usa las letras reales y revisa a las vecinas de frente y de espaldas en seis momentos del giro. Antes de la corrección esa prueba fallaba con «DbUp / Playwright», así que detecta el error.
- **Pruebas con las letras reales:** antes corrían con letras de respaldo y no veían lo mismo que tú. Ahora Archivo e Inter se sirven desde `tests/fixtures/fonts`, con su licencia OFL, y las capturas de referencia se regeneraron con ellas.
- **Se mantienen de versiones anteriores:** colores del contacto en movimiento automático, animaciones activas aunque Windows pida menos movimiento, nombre que respira, tarjeta universitaria sin encimarse, terminal verde con entrada de la cámara, barra que se pliega y estructura de 5 secciones sin repeticiones.

## Caja blanca

- ✔ clamp limita a ambos extremos y deja pasar valores internos
- ✔ lerp devuelve los extremos en t=0 y t=1
- ✔ sm (smoothstep) vale 0 antes de a, 1 después de b y es monótona
- ✔ ease es monótona, empieza en 0 y termina en 1, incluso fuera de rango
- ✔ wrapPi deja cualquier ángulo en [-π, π)
- ✔ pinProgress: 0 al entrar, 1 al final del recorrido fijo y nunca fuera de [0,1]
- ✔ pinProgress no divide entre cero si la sección mide igual que la pantalla
- ✔ passProgress crece a medida que la sección sube
- ✔ heroPose arranca exactamente en el primer fotograma clave
- ✔ heroPose es continua en cada fotograma clave (sin saltos de cámara)
- ✔ heroPose entra a la pantalla en el último tramo y no antes
- ✔ los fotogramas clave están ordenados y cubren de 0 a 0.8
- ✔ textos de la escena: nunca hay dos visibles a la vez y cada uno tiene su momento
- ✔ heroScreen recorre las 4 pantallas en orden
- ✔ screenIndex cubre todas las pantallas, en orden y sin salirse del rango
- ✔ cada proyecto tiene un pie de foto por pantalla y pantallas válidas
- ✔ fitCover: recorte válido para imágenes más anchas, más altas e iguales
- ✔ uniRadius: el círculo empieza en R0, crece sin retroceder y cubre toda la pantalla
- ✔ galería: 12 elementos, claves únicas y tipos válidos
- ✔ cada imagen referida existe en img/ y su versión pequeña en img/sm/
- ✔ ringRadius: las tarjetas caben en el anillo sin encimarse
- ✔ ringFront encuentra la tarjeta que queda de frente para cualquier giro
- ✔ ringFacing vale 1 de frente y −1 de espaldas
- ✔ heroCssPose: arranca en el primer fotograma, es continua y termina entrando a la pantalla
- ✔ 17 certificaciones en 4 áreas y 6 plataformas, como dice el CV
- ✔ certVisible muestra todo con "all" y solo la categoría elegida con un id
- ✔ ninguna certificación es inventada: cada una aparece en el CV 2025 o en la hoja de vida
- ✔ API: 35 endpoints en 8 controladores, rutas con el prefijo real
- ✔ datos de la escena de stack: 5 capas sin herramientas repetidas
- ✔ anillo de tecnologías: cada herramienta una sola vez y en su capa
- ✔ ringLayout: mismo hueco entre vecinos, vuelta completa y radio coherente
- ✔ ringToFront deja el grupo elegido de frente
- ✔ las pruebas del Traductor suman 478
- ✔ los endpoints coinciden con los atributos [Http*] de los controladores
- ✔ el código mostrado es idéntico a ProductController.cs, línea por línea
- ✔ la estructura de carpetas mostrada existe en el repositorio
- ✔ los componentes de React mostrados existen y son 23
- ✔ las pruebas por herramienta coinciden con el README del perfil de GitHub
- ✔ las capturas del gestor vienen del repositorio Proyecto_Ing_Sfotware_2025

## Caja negra y regresión

- ✔ test_sin_webgl_carga_sin_errores_y_usa_3d_css[escritorio] (2.6 s)
- ✔ test_sin_webgl_carga_sin_errores_y_usa_3d_css[tableta] (2.1 s)
- ✔ test_sin_webgl_carga_sin_errores_y_usa_3d_css[telefono] (2.0 s)
- ✔ test_con_webgl_usa_la_escena_webgl (4.4 s)
- ✔ test_sin_desbordamiento_horizontal[escritorio] (4.3 s)
- ✔ test_sin_desbordamiento_horizontal[tableta] (4.0 s)
- ✔ test_sin_desbordamiento_horizontal[telefono] (3.6 s)
- ✔ test_no_hay_espacios_vacios[False-size0] (17.8 s)
- ✔ test_no_hay_espacios_vacios[False-size1] (15.8 s)
- ✔ test_no_hay_espacios_vacios[True-size0] (13.7 s)
- ✔ test_no_hay_espacios_vacios[True-size1] (11.0 s)
- ✔ test_precarga_desaparece_y_muestra_el_nombre (3.4 s)
- ✔ test_estructura_accesible (2.1 s)
- ✔ test_enlaces_internos_llevan_a_su_seccion (17.9 s)
- ✔ test_enlaces_externos_reales_y_seguros (2.1 s)
- ✔ test_todas_las_imagenes_cargan (2.2 s)
- ✔ test_textos_de_la_escena_siguen_al_scroll[False] (4.2 s)
- ✔ test_textos_de_la_escena_siguen_al_scroll[True] (7.4 s)
- ✔ test_la_laptop_del_inicio_se_ve_a_la_derecha[False] (4.4 s)
- ✔ test_la_laptop_del_inicio_se_ve_a_la_derecha[True] (8.2 s)
- ✔ test_terminal_animada_en_la_laptop_del_inicio (4.0 s)
- ✔ test_la_camara_entra_a_la_terminal_y_lleva_a_sobre_mi[False] (3.5 s)
- ✔ test_la_camara_entra_a_la_terminal_y_lleva_a_sobre_mi[True] (7.4 s)
- ✔ test_laptop_3d_de_cada_proyecto[tra-#p-tra] (3.5 s)
- ✔ test_laptop_3d_de_cada_proyecto[jira-#p-jira] (3.1 s)
- ✔ test_laptop_3d_de_cada_proyecto[shop-#p-shop] (3.3 s)
- ✔ test_pantallas_del_proyecto_cambian_con_el_scroll (4.2 s)
- ✔ test_botones_de_pantalla_del_proyecto (2.7 s)
- ✔ test_ecommerce_muestra_los_35_endpoints_reales (2.2 s)
- ✔ test_proyectos_universitarios_como_en_el_cv (2.1 s)
- ✔ test_recorrido_circular_se_abre_con_el_scroll (2.9 s)
- ✔ test_anillo_gira_solo (4.2 s)
- ✔ test_anillo_abre_la_imagen_del_frente_y_navega (3.0 s)
- ✔ test_anillo_se_arrastra (3.1 s)
- ✔ test_anillo_con_teclado (2.2 s)
- ✔ test_anillo_de_tecnologias_cada_herramienta_una_vez (2.1 s)
- ✔ test_anillo_de_tecnologias_gira_solo_y_se_pausa (6.5 s)
- ✔ test_capa_al_pasar_el_cursor_se_enciende_y_gira_al_frente (5.4 s)
- ✔ test_filtro_de_certificaciones (2.7 s)
- ✔ test_copiar_correo (2.6 s)
- ✔ test_datos_de_contacto_del_cv (2.2 s)
- ✔ test_no_hay_contenido_inventado (2.2 s)
- ✔ test_animaciones_activas_aunque_el_sistema_pida_menos (7.6 s)
- ✔ test_sin_animaciones_la_laptop_llena_el_lado_derecho (2.1 s)
- ✔ test_estructura_de_cinco_secciones_en_orden (2.2 s)
- ✔ test_nombre_y_foto_una_sola_vez (2.1 s)
- ✔ test_no_hay_informacion_repetida (2.2 s)
- ✔ test_el_nombre_respira_y_reacciona_al_cursor (5.4 s)
- ✔ test_tarjeta_universitaria_aparece_sin_encimarse (3.6 s)
- ✔ test_colores_del_contacto_en_movimiento (3.9 s)
- ✔ test_la_barra_se_pliega_al_bajar_y_vuelve_al_subir (7.1 s)
- ✔ test_palabras_del_anillo_no_tapan_los_botones[size0] (6.3 s)
- ✔ test_palabras_del_anillo_no_tapan_los_botones[size1] (6.3 s)
- ✔ test_palabras_del_anillo_no_tapan_los_botones[size2] (6.3 s)
- ✔ test_palabras_del_anillo_no_se_enciman_entre_si (10.0 s)
- ✔ test_contacto_con_difuminado_en_dos_colores (3.0 s)
- ✔ test_menu_a_pantalla_completa (3.4 s)
- ✔ test_rueda_del_raton_desplaza_suave (3.8 s)
- ✔ test_elementos_aparecen_al_bajar (3.4 s)
- ✔ test_efectos_al_pasar_el_cursor (11.0 s)
- ✔ test_la_captura_del_proyecto_se_amplia (5.0 s)
- ✔ test_regresion_visual[#top-inicio-escritorio] (2.6 s)
- ✔ test_regresion_visual[#top-inicio-telefono] (2.5 s)
- ✔ test_regresion_visual[#sobre-sobre-escritorio] (2.6 s)
- ✔ test_regresion_visual[#sobre-sobre-telefono] (2.4 s)
- ✔ test_regresion_visual[#proyectos-proyectos-escritorio] (2.5 s)
- ✔ test_regresion_visual[#proyectos-proyectos-telefono] (2.4 s)
- ✔ test_regresion_visual[#habilidades-habilidades-escritorio] (2.5 s)
- ✔ test_regresion_visual[#habilidades-habilidades-telefono] (2.4 s)
- ✔ test_regresion_visual[#logros-logros-escritorio] (2.5 s)
- ✔ test_regresion_visual[#logros-logros-telefono] (2.4 s)
- ✔ test_regresion_visual[#contacto-contacto-escritorio] (2.5 s)
- ✔ test_regresion_visual[#contacto-contacto-telefono] (2.9 s)
