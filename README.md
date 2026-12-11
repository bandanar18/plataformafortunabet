<img src="assets/icon.svg" width="64" height="64" alt="">

# Fortuna.Bet

Reproducción local de las vistas públicas y de las vistas internas de Cordialito.la que se pudieron recorrer. Conserva la composición adaptable y la paleta negra y dorada de la referencia. El servidor de Node.js permite abrir las rutas directamente.

## Ejecutar

Requiere Node.js 20 o posterior. En Windows, estos comandos inician el servidor en segundo plano y lo detienen desde PowerShell o CMD.

```powershell
.\iniciar.cmd
.\detener.cmd
```

Con el servidor iniciado, abrir [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Los scripts guardan los registros de arranque en `.run`.

Para ejecutarlo en primer plano desde PowerShell, usa `npm.cmd start` y detenlo con `Ctrl+C`. PowerShell puede bloquear `npm start` cuando resuelve el comando a `npm.ps1`.

## Alcance

### Máquinas y marcadores deportivos

[Máquinas](http://127.0.0.1:4173/SportBooksApp/listgames?vista=maquinas) consulta el catálogo público reciente de Pragmatic Play y enlaza a las fichas oficiales. El catálogo se guarda cinco minutos para compartir la consulta entre visitantes. Para usar una API de máquinas de otro proveedor, define `CORDIALITO_SLOTS_API_URL` (HTTPS) y, si el proveedor requiere autenticación Bearer, `CORDIALITO_SLOTS_API_TOKEN` en el entorno del servidor. La URL debe responder a GET con `{ "games": [{ "name": "...", "provider": "...", "image": "https://...", "demoUrl": "https://..." }] }`. Las dos URL por juego son opcionales.

[Parlay](http://127.0.0.1:4173/SportBooksApp/frame) y [En Vivo](http://127.0.0.1:4173/SportBooksApp/frame?vista=livebetting) consultan ESPN cada 30 segundos mientras la pestaña está visible. Parlay permite filtrar por fecha, deporte o «Solo partidos con cuotas». En Vivo muestra marcadores.

Cada jugador puede crear una cuenta local con correo y contraseña. La cuenta recibe Bs.S 1.000,00 de prueba y vincula el saldo y el historial al jugador, incluso al iniciar sesión desde otro navegador conectado al mismo servidor. El servidor vuelve a validar la cuota y el inicio de cada partido, guarda el ticket con las cuotas aceptadas y descuenta el monto del saldo de prueba. Una misma solicitud se registra una sola vez. La cuenta, la sesión y las jugadas se guardan en `.run/tickets-demo.json` con escrituras serializadas para una sola instancia del servidor. El acceso a la demo por navegador sigue disponible. Los tickets previos registrados en el servidor como invitado pasan a la cuenta nueva al registrarse desde ese navegador.

Al abrir Parlay o consultar el historial, el servidor liquida las selecciones de ganador con marcadores finales compatibles: fútbol en tiempo reglamentario, baloncesto, fútbol americano y hockey. Empates en mercados de dos opciones, cancelaciones, partidos interrumpidos y resultados ambiguos quedan pendientes. También quedan pendientes los deportes sin una regla de liquidación implementada. El máximo de diez selecciones y el saldo inicial son parámetros locales. La plataforma de producción requiere las reglas vigentes de límites, anulaciones, cashout, bonos y liquidación, además de las integraciones de cuenta, billetera, apuestas en vivo, loterías y máquinas.

### Resultados de lotería

En las vistas de Animalitos y Triples y terminales, la consulta de hoy se actualiza cada 30 segundos mientras la pestaña está visible. Las fechas pasadas se consultan manualmente. Lotterly aporta los resultados publicados de Guácharo Activo, El Guacharito Millonario, Selva Plus y Loto Chaima mediante su API JSON pública. El buscador por número o animal usa la API JSON pública de SorteoListo, con cobertura de hasta 14 días. La pizarra diaria conserva las otras fuentes públicas, cuya actualización depende de cada publicación.

Para conectar un proveedor JSON con cobertura diaria, configura `CORDIALITO_RESULTS_API_URL` en el entorno del servidor antes de iniciarlo. Si requiere autenticación Bearer, configura `CORDIALITO_RESULTS_API_TOKEN` en el mismo entorno. El servidor envía una solicitud GET con `category` (`animalitos` o `triples-terminales`) y `date` (YYYY-MM-DD). El adaptador acepta el siguiente formato. `sourceUrl` es opcional y debe enlazar a una publicación pública.

```json
{
  "category": "animalitos",
  "date": "2026-12-10",
  "games": [
    {
      "name": "Nombre del sorteo",
      "draws": [{ "hour": "13:00", "result": "05 León" }]
    }
  ]
}
```

El [mapa de pantallas](SITEMAP.md) documenta las rutas, los subestados, las medidas observadas y el acceso restringido. El logotipo y las piezas de producto y campaña se cargan desde las URL públicas de los recursos originales. Los mapas y videos externos tienen marcadores.

Crea una cuenta en [Registrarse](http://127.0.0.1:4173/Registrarse), o abre el [formulario de acceso](http://127.0.0.1:4173/?acceso=1) para iniciar sesión o entrar como invitado. El [mapa de la plataforma interna](PLATFORM-SITEMAP.md) describe las vistas observadas y el alcance local de cada módulo. La calculadora acepta cuotas decimales, como `1,50`, o americanas con signo, como `+150` o `-200`.

| Archivo | Contenido |
| --- | --- |
| [views](views) | HTML público, cabecera, pie y estados de promociones y políticas. |
| [reference.css](reference.css) | Estilos públicos observados, incluidas las reglas adaptables. |
| [styles.css](styles.css) | Estilos de integración y marcadores locales. |
| [app.js](app.js) | Interacciones locales de menú, modales, formularios, pestañas y calculadora. |
| [platform](platform) | Menú, estilos, rutas, pantallas y flujos de demostración de la plataforma. |
| [assets](assets) | Recursos vectoriales de respaldo. |
