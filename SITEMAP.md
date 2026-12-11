# Mapa de pantallas de cordialito.la

El recorrido partió de [cordialito.la](https://cordialito.la/). Se siguieron enlaces internos de la cabecera, el pie y las pestañas de políticas. Se inspeccionaron vistas a 1440 × 900 y 390 × 844 CSS px.

| Vista | Ruta o estado observado | Estructura y estados principales |
| --- | --- | --- |
| Inicio | `/` | Cabecera, titular con dos piezas verticales de 280 × 450, banner de soporte 1100 × 400, bloque promocional, siete acordeones y pie de página. |
| Promoción emergente | Capa sobre la vista pública | Pieza de campaña variable con fondo oscurecido y cierre. En móvil mantiene el formato vertical. |
| Menú móvil | Capa de cabecera | Menú desplegable con acciones de acceso y registro. |
| Inicio de sesión | Modal | Usuario, contraseña, verificación humana, validación y enlace de recuperación. Cloudflare impidió verificar el acceso automatizado. |
| Registro | `/Registrarse` | Póster lateral y formulario con documento, moneda, teléfono, correo, contraseña, código opcional y consentimientos. |
| Recuperación | `/Recuperar-contraseña` | Tres formularios independientes por documento, usuario y correo. El último incluye moneda. |
| Bonos y condiciones | `/Promociones` | Cuatro pestañas. Reembolso, primera recarga, Instagram sin promoción disponible y Pragmatic. |
| Políticas | `/Reglas` → `/Reglas/General` | Cinco pestañas superiores e índice lateral. Siete temas generales y acordeones en la primera sección. |
| Reglas de deporte | `/Reglas/Deporte` | Índice de 31 temas y lectura por deporte. |
| Reglas de casino | `/Reglas/Casino` | Índice de seis variantes y explicación por juego. |
| Reglas en vivo | `/Reglas/Apuestas-en-vivo` | Seis deportes y acordeones por tipo de regla. |
| Reglas de lotería | `/Reglas/Loteria` | Índice de 15 sorteos; visor de documento embebido. |
| Contáctanos | `/Contactenos` | Oficina principal, departamentos y directorio de sedes con mapas. |
| Apuestas deportivas | `/apuestas-deportivas` | Cinco bloques alternados con imagen 390 × 550. Portada, directas, parley, props y en vivo. |
| Parley | `/parley` | Portada, grilla de ocho ligas o disciplinas y guía de uso. |
| Lotería | `/loteria` | Portada, grillas de Animalitos y Triples/Terminales, llamada a registro y guía. |
| Apuestas hípicas | `/apuestas-hipicas` | Cinco bloques. Portada, 5y6, Polla Hípica, Entre Tercios y otros productos. |
| Videos tutoriales | `/VideoTutorial` | Once títulos en tres columnas de escritorio con reproductores de 300 × 150. |
| Calculadora Parley | `/Calculadora` | Tarjeta centrada de 600 px, diez precios, monto, ganancia, total y reinicio. |
| Chat y soporte externo | Widget o banner | Se observó un widget flotante y un banner de soporte. Los destinos externos quedan fuera del recorrido. |
| Cuenta y productos autenticados | `/SportBooksApp/frame` | El recorrido autenticado posterior permitió identificar el menú, el ticket, los reportes y las vistas de cuenta. Véase el [mapa de la plataforma interna](PLATFORM-SITEMAP.md). |

## Sistema de diseño observado

| Familia | Valores observados |
| --- | --- |
| Superficies | Cabecera `#0e0e0e`, pie `#181818`, promoción `#1a1a1a`, calculadora `#1d1d1d`, registro `#333333` |
| Texto y contraste | Blanco `#ffffff`, acento `#ffd700`, línea de cabecera amarilla con opacidad de 46 %, fondo modal negro con opacidad de 76 % |
| Tipografía | Montserrat Bold y ExtraBold. Inicio 48 px / peso 700 en escritorio y 20 px en móvil. Titulares secundarios de inicio 28 / 22 px. Landings de producto hasta 80 px. Títulos de utilidad y políticas 32 px. Cuerpo base 16 px. |
| Tamaños y ritmo | Cabecera 100 px, margen horizontal de cabecera 20 px. Ancho de 998 px para landings y políticas, 1100 px para contenido de inicio. Brecha de 12 px entre acciones del hero; las secciones públicas usan separaciones de 32–80 px. |
| Bordes y elevación | Botones 10 px, promoción 5 px y calculadora 8 px. Cabecera y controles principales sin sombra en reposo. |
| Estados | Acento relleno en la acción principal y contorno de acento en la secundaria; selección visible en pestañas y en el índice; campo inválido del acceso con borde y mensaje rojos. Los valores exactos de hover del sitio quedaron sin verificar. |

La versión local incorpora la cabecera, el pie, las vistas y los estilos públicos observados. Las pestañas de condiciones y políticas incluyen los textos visibles de referencia. El logotipo y las piezas de campaña usan las URL públicas de los recursos originales identificados. Los mapas, videos y servicios externos mantienen marcadores locales.
