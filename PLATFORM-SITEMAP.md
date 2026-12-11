# Mapa de la plataforma interna

El acceso autorizado abrió la plataforma en `/SportBooksApp/frame`. La réplica conserva el encabezado con logotipo, saldo y menú de cuenta, la barra de productos y el menú de iconos en pantallas estrechas. El acceso y el registro públicos enlazan con la sesión de demostración.

| Menú original | Entradas | Vistas y estados reproducidos |
| --- | --- | --- |
| Wallet | Retiros y Recargas, Botón de Pago | El primer enlace abre `/panelUser/History`. La vista local incluye historial, filtros por fecha y formularios de prueba de recarga y retiro. Botón de Pago representa la entrada a una pasarela. |
| Casino | Casino VIG, Pragmatic Casino, Poker, Holi BET, Bingo Maya | Fichas de entrada de los proveedores. Sus vestíbulos o mesas quedaron fuera del recorrido interno. |
| Quinielas | Quiniela, Liga Kiniela | Ambas entradas abren el tablero de Liga Kiniela reconstruido a partir de la captura. Incluye la edición Champions VII, tickets de ejemplo y los dos partidos visibles para preparar una selección. |
| Sport | Parlay, LiveBetting, Props, Player-Pops, InPlay SGP | Parlay y En Vivo muestran marcadores de ESPN con filtros y actualización automática. Parlay también incluye pronósticos, cuotas, tickets e historial de demostración. Props, Player-Pops e InPlay SGP abrieron proveedores externos. |
| Hipismo | Mis Apuestas, Retrospectos, Reglas de Apuestas, Hipismo Internacional, Marcas y Puestos, Polla Hípica, Polla Hípica Especial, Remates | Ocho vistas locales con navegación propia. El programa, las cuotas y los tickets usan datos y saldo de prueba. |
| Lotería | Animalitos, Triple y Terminal | Catálogo de 27 juegos con seis destacados, filtros y búsqueda. Guácharo Activo, El Guacharito Millonario, Loto Chaima y Panda Plus muestran resultados y guardan tickets de prueba. Tripleta La Granjita abre un tablero de 38 fichas y registra tickets de prueba de tres animales. Las demás fichas enlazan a resultados o a Liga Kiniela. Triple y Terminal abre el catálogo filtrado. |
| Slots | Slot Grecia, Pragmatic Slot, Fazi, King Midas, Pragmatic Promos, InOutGame, Endorphina, Latin Games | El catálogo local de máquinas usa las fichas públicas de Pragmatic Play por defecto y ofrece un adaptador JSON para otro proveedor. Incluye búsqueda, filtros y carga de más resultados. |
| Virtual | Rancing Dogs, Rancing Horses | Entrada de catálogo para perros y ficha del proveedor para caballos. |
| Crash | Aviatrix, ElBet, King Midas | Entradas de proveedor o catálogo. Aviatrix abrió una integración externa. |
| Reports | Marcadores, Transacción Usuario, Ticket(s) Parlay | Rutas `/SportBooksApp/ticketsResultsReports`, `/SportBooksApp/userTransactionsReports` y `/SportBooksApp/ticketsParlayReports`. Se observaron formularios de búsqueda, selects y paginación. Los tickets demo generados por la réplica aparecen en el reporte de parlay. |
| Stream | Stream | Entrada a transmisiones. La réplica representa la vista sin reproducción de servicios externos. |

## Hipismo

Las rutas locales usan `/SportBooksApp/frame?vista=<vista>`. La captura recibida documenta la vista de Hipismo Internacional con Laurel Park y su primera carrera. Las demás pantallas locales se apoyan en los nombres del menú y usan contenido de prueba. La verificación visual de esas pantallas está pendiente porque el acceso al original requiere completar la comprobación humana de Cloudflare.

| Pantalla | Valor de `vista` | Contenido local |
| --- | --- | --- |
| Hipismo Internacional | `hipismo-internacional` | Ticket, selección de hipódromo, 15 pestañas para Laurel Park, ejemplares, documentos y próximas carreras. |
| Mis Apuestas | `hipismo-apuestas` | Tickets guardados con detalle, filtro de fecha y paginación. |
| Retrospectos | `hipismo-retrospectos` | Fichas de ejemplares por hipódromo y carrera. |
| Reglas de Apuestas | `hipismo-reglas` | Modalidades y reglas de selección del MVP. |
| Marcas y Puestos | `nacionales-5y6` | Programa de La Rinconada y Valencia con selección por puesto. |
| Polla Hípica | `polla-hipica` | Ticket con selección en seis carreras. |
| Polla Hípica Especial | `polla-especial` | Ticket de seis carreras con tarifa de prueba propia. |
| Remates | `hipismo-remates` | Calendario de prueba paginado. |

## Panel de cuenta

| Pantalla | Ruta observada | Contenido local |
| --- | --- | --- |
| Historial | `/panelUser/History` | Desde, Para, Buscar, Verificar, tamaño de página y estado sin movimientos. |
| Perfil | `/panelUser/Perfil` | Nombre, apellido, fecha de nacimiento, documento, teléfono, comunicaciones y depósito automático de bono. |
| Detalles de pago | `/panelUser/PaymentDetails` | Lista vacía y diálogo para agregar un alias de prueba. |
| Mensajes | `/panelUser/Message` | Lista y estado sin mensajes. |
| Seguridad | `/panelUser/Security` | Contraseña de prueba, confirmación y opción de doble factor representada. |
| Documentos | `/panelUser/Files` | Lista y estado sin documentos. |

El menú de cuenta incluye notificaciones, chat, panel usuario, configuración, perfil y salida. La configuración local conserva la preferencia de cuotas decimales y las selecciones de idioma y desplazamiento en la sesión. Los banners usan recursos públicos originales. La sesión local contiene únicamente datos de prueba. Las integraciones externas, la identidad de cuenta, los movimientos y las apuestas reales permanecen en el sitio original.
