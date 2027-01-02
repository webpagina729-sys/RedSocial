# Red social Revende Ways

Plataforma aparte, conectada a los vendedores, precios, stock, combos, sociedades y pedidos de Revende Ways. No modifica ningún archivo existente.

**El repositorio tiene que ser PRIVADO**: `src/catalogo.json` va a tener precios mayoristas.

## Qué hay

| Archivo | Para qué |
| --- | --- |
| `publico/redsocial.html` | Todo en un solo archivo: inicio, buscador, perfiles, tiendas, compra, pedidos, sociedades, mi perfil y, con `?pagina=registro`, crear cuenta, ingresar, recuperar contraseña y datos de envío. Trae adentro sus estilos, funciones y la demostración. Se edita directamente |
| `publico/registro.html` | Solo redirige a `redsocial.html?pagina=registro`, para que sigan andando los enlaces viejos |
| `publico/moderacion.html` | Revisar publicaciones denunciadas, con clave |
| `publico/publicador.js` | Caja "Publicar en Wayshop" dentro de `perfil.html` (entre "Meta Mensual" y las pestañas), con una línea. El Worker la sirve en `/api/publicador.js` (y también en `/publicador.js`) desde `src/publicador_embebido.js`. perfil.html tiene que cargar `/api/publicador.js`: esa dirección no existe en la carpeta `publico`, así que con solo pegar el Worker ya llega la última versión |
| `src/publicador_embebido.js` | Copia de `publicador.js` dentro del Worker, para que pegar el Worker en Cloudflare también actualice el publicador. Se genera con `npm run unico`; no editar a mano |
| `publico/wayshop.png` | Ícono de la pestaña (favicon) de las 5 páginas. Tiene que estar en la carpeta `publico` |
| `publico/perfil-ejemplo.html` | Solo demostración: cómo se ve `publicador.js` dentro de `perfil.html`. Se puede borrar |
| `publico/config.js` | Modo demostración o real, y datos públicos de Firebase |
| `publico/comun.js`, `publico/estilos.css` | Funciones y diseño de `moderacion.html` y `perfil-ejemplo.html` (`redsocial.html` tiene su propia copia adentro) |
| `publico/demo.js` | Modo demostración. Se genera con `npm run demo`; no editar a mano |
| `src/index.js`, `src/redsocial_worker.js` | Servidor (Cloudflare Worker) |
| `src/catalogo.json` | Catálogo de respaldo. El servidor lee el catálogo de `tienda.html` solo, cada 30 minutos; este archivo se usa únicamente si nunca pudo leerlo |
| `src/catalogo_tienda.js` | Lee los productos de `tienda.html` sin ejecutarlo y sin copiar el costo. Lo usan el servidor y el importador |
| `src/demo.js`, `src/demo_datos.js` | Datos inventados de la demostración y de las pruebas |
| `herramientas/importar-catalogo.html` | Arma `catalogo.json` a partir de `tienda.html` |
| `pruebas/servidor.test.js` | 59 pruebas del servidor: `npm test` |
| `herramientas/unificar.mjs` | Renueva la demostración que va dentro de `redsocial.html`. Se corre con `npm run unico` cada vez que cambia algo en `src/` |
| `unico/redsocialworker.js` | El Worker en un solo archivo, por si se pega a mano en Cloudflare. Se genera con `npm run unico` |
| `PARA_EL_DESARROLLADOR.txt` | **Lo pendiente hoy** del lado de Revende Ways (etapa 10): Contacto en perfil.html, límite de pedidos de workerwebcliente, nota de seguridad y cómo comprobar el publicador nuevo |
| `PROMPT_DESARROLLADOR.md` | Pedido original para conectar `perfil.html` (17/12). Parte ya está aplicada en Revende Ways: revisar contra la versión actual antes de usarlo |
| `PLAN_INTEGRACION.md` | Plan original por etapas (17/12). Parte ya está aplicada en Revende Ways: revisar contra la versión actual antes de usarlo |

## Ver la demostración

`publico/config.js` viene en modo real (`demo: false`). Para ver la demostración, abrí `redsocial.html` sin `config.js` al lado, o poné `demo: true` en `config.js`: funciona sin Firebase ni servidor, con personas y pedidos inventados.

```
npm install
npm run dev
```

Abrí la dirección que muestra la consola. En `redsocial.html?pagina=registro` hay un botón para ver qué pasa si entra una vendedora; `perfil-ejemplo.html` muestra cómo publica desde su perfil.

## Pasar a modo real

1. **Catálogo.** Es automático: el servidor lee `https://revendeways.shop/tienda.html` cada 30 minutos y guarda una copia en R2 (`sistema/catalogo-base.json`, que no se puede descargar). Si se cae, sigue con la última copia. `herramientas/importar-catalogo.html` queda solo para armar `src/catalogo.json` a mano, como respaldo.
2. **Firebase.** Ya está: `publico/config.js` tiene el `firebaseConfig` de `perfil.html` con `demo: false`, y `wrangler.toml` tiene `FIREBASE_PROJECT_ID = "revende-weys"`.
3. **Dominio autorizado.** En Firebase, Authentication, Configuración, Dominios autorizados: agregá el dominio de la red. Verificá que estén activos los ingresos con Google y con correo y contraseña.
4. **Fotos.** `npx wrangler r2 bucket create red-social-fotos`
5. **Secretos.** Nunca van en archivos:
   ```
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_KEY
   npx wrangler secret put PANEL_ADMIN_KEY
   npx wrangler secret put CLAVE_RED_SOCIAL
   ```
   `FIREBASE_SERVICE_ACCOUNT_KEY` es el JSON completo de la cuenta de servicio. Las otras dos son claves largas que inventás vos.
   La forma fácil: `.\claves.ps1` (PowerShell, desde la carpeta del repositorio). Te pide el archivo .json de Firebase, carga `FIREBASE_SERVICE_ACCOUNT_KEY`, genera `CLAVE_RED_SOCIAL`, la carga igual en `redsocialworker` y en `workerwebcliente`, y abre `/api/salud` para comprobarlo.
   Para los avisos en el celular (contrataciones, me gusta, comentarios y compartidos) hacen falta `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_CONTACTO` en `redsocialworker`: las carga `avisos.ps1` (una sola vez: `powershell -ExecutionPolicy Bypass -File .\avisos.ps1`). Si se vuelven a crear, cada persona tiene que tocar de nuevo "Activá las notificaciones". `/api/salud` muestra `"avisosCelular": true` cuando están. Sin ellas, los avisos simplemente no salen (nada falla). Al celular llega como mucho un aviso cada 10 minutos por la misma cosa, y uno nuevo reemplaza al anterior en vez de apilarse.
6. **Publicar.** `npm run deploy`. Corre las pruebas antes; si una falla, no publica.
7. **Dirección.** El Worker se llama `redsocialworker` (`https://redsocialworker.tuweb.workers.dev`) y también responde en `https://wayshop.revendeways.shop`. Los enlaces para compartir siempre usan `wayshop.revendeways.shop`: `/p/<publicación>` y `/t/<vendedor>/<tienda>`. Por eso `wrangler.toml` incluye `/p/*` y `/t/*` en `run_worker_first`.
8. **Control.** `/api/salud` dice qué falta configurar, sin mostrar claves.

No abras la red al público hasta terminar las etapas 1 a 3 de `PLAN_INTEGRACION.md`.

## Qué lee y qué escribe

- **Solo lee:** `usuarios`, sus combos, sociedades, stock, variantes y tiendas inhabilitadas, más el catálogo y los precios en vivo.
- **Escribe en colecciones nuevas:** `usuarioswayshop` (clientes; antes `clientesRed`, que se sigue leyendo para no perder cuentas viejas), `vinculosRed`, `perfilesPublicos`, `publicaciones`, `pedidosRed`, `clavesRed`, `calificaciones`, `interesesCliente`, `denuncias`, `limitesRed`, `indicesRed`, `interaccionesRed`, `meGustaRed`, `comentariosRed`, `denunciasComentario`, `guardadosRed`, `consultasRed`, `notificacionesRed`, `avisosRed`, `afinidadRed`, `meGustaObjRed`, `contadoresRed`, `meGustaComRed`, `favoritosRed`, `comentariosPerfilRed` (calificaciones con estrellas y sus respuestas), `meGustaComPRed`, `denunciasPerfil`, `pushRed` (celulares que activaron los avisos: dirección del servicio de avisos del navegador y la cuenta), `horariosRed` (disponibilidad horaria de cada vendedor: días, horarios de mañana y tarde, sábados distintos, vacaciones y abrir o cerrar a mano por el día). En `consultasRed` guarda el estado del pedido por WhatsApp (pendiente o aprobado). En `perfilesPublicos` suma `estetica` (nombre y colores del catálogo) y `tiendasOcultas`.
- **Los pedidos** los guarda `workerwebcliente`, igual que los de `tienda.html`.
- **El navegador nunca recibe** precio mayorista, margen, código de vendedor, correo, CUIT ni dirección de otra persona. El WhatsApp del vendedor aparece recién al confirmar una compra.

## Quién puede hacer qué

| | Sin sesión | Cliente registrado | Vendedor de Revende Ways |
| --- | --- | --- | --- |
| Ver el inicio, y una publicación o tienda que le compartieron | Sí | Sí | Sí |
| Buscar, ver perfiles, tiendas y sociedades | No | Sí | Sí |
| Comprar, consultar o vender productos propios, me gusta, comentar, guardar, calificar, denunciar | No (le pide registrarse) | Sí | Sí, si además crea su cuenta de cliente con la misma cuenta (nunca a sí mismo) |
| Publicar productos de su tienda de Revende Ways | No | No | Sí, desde `perfil.html` o desde la red |

Estas reglas se cumplen en el servidor, no solo en la pantalla.

## Cómo se compra

- **Productos de Revende Ways:** como `tienda.html`, sin carrito. Se elige la variante, se registra el pedido en Revende Ways (aparece en el panel y en las ganancias del vendedor) y se abre el WhatsApp del vendedor. Con "Seleccionar" se compran varios de la misma publicación en un solo pedido.
- **Productos propios** (de cualquier usuario de Wayshop): vista previa con fotos, características y variantes. "Comprar por WhatsApp" abre el chat de quien publicó con un mensaje armado: solo el nombre de quien compra, los productos, la variante, la cantidad, el total y el enlace. El número nunca se muestra en la página.
- **Solo en la misma ciudad:** se compra únicamente a vendedores de la ciudad que la persona tiene en su perfil (o en el domicilio de entrega). Vale para productos propios y de Revende Ways, y lo controla el servidor.
- **Tiempo o Cantidad:** al publicar se elige "Siempre disponible", una cantidad de días (1 a 90) o de unidades (1 a 10.000). La publicación muestra el contador (el de tiempo se actualiza cada 30 minutos), cada compra reserva sus unidades de forma atómica (la última unidad no se vende dos veces; si el pedido no sale, vuelven) y, al terminar, la publicación pasa a "Finalizada" en todos lados, también en Guardados.
- **Disponibilidad horaria:** cada vendedor la configura en el Panel de gestión, arriba de "Pedidos recibidos": "Siempre abierto" o días con horario de mañana y de tarde, "Horario distinto los sábados", "Cerrado por vacaciones" (desde y hasta) y "Hoy" (abrir todo el día o cerrar hoy; vale hasta las 24 h). Se usa la hora de Argentina. Quien publica algo a la venta y todavía no la configuró recibe la notificación "Configurá tu disponibilidad horaria", el puntito rojo en Perfil, el numerito en "Panel de gestión" y un aviso con "Ir a configurar" (al entrar al Perfil, una vez por visita, y 5 segundos después de su primera publicación); todo se va al guardar. Mientras no la configure, se lo toma como siempre abierto. Fuera de horario nadie puede comprarle ni contratarlo (el servidor también lo frena): se ve "{Nombre} está disponible {días y horarios}. Podés comprarle en cualquier momento dentro de esos horarios." con el botón "Vendedores similares disponibles" (mismo rubro, abiertos ahora, primero los de tu ciudad).
- **Contrataciones (servicios):** el prestador tiene «Confirmar», «Presupuesto» y «Descartar»; ya confirmada, «Agendar turno». El presupuesto (monto y detalle) lo acepta o lo rechaza el cliente; si lo acepta, pasa a ser el total. El turno se propone dentro de la disponibilidad horaria y el cliente lo acepta o pide otro horario. Con el turno aceptado, a los dos les llega un recordatorio el día anterior y otro 30 minutos antes (en Notificaciones y en el celular). «Trabajo terminado» lo confirma solo el cliente, y enseguida le aparece «¿Cómo fue el trabajo?» para calificar al prestador (estrellas obligatorias, comentario opcional). La primera vez, y otra a los 2 días, el prestador ve una guía en globos verdes sobre esos botones.
  - **Recordatorios:** los corre Cloudflare cada 5 minutos con un Cron en `redsocialworker` (Configuración → Activadores → Cron: `*/5 * * * *`). Sin el Cron igual salen cuando alguien usa la página, como mucho una vez por minuto.
- **Plan Pago (pago):** sin plan, el catálogo se ve con la estética original de Wayshop (el negocio funciona igual). Con el plan se ve la Estética (nombre de marca, colores y portada). Estados: gratis, prueba (30 días; se habilitan cuando el cliente confirma «Recibí mi pedido» de la primera venta y el vendedor los activa, sin tarjeta), gracia (30 días para quien ya tenía Estética al empezar el plan), activo y vencido. Lo decide siempre el servidor (`planesRed/{uid}`).
- **Avisos del Plan Pago:** nunca en el catálogo (queda limpio: los visitantes ven el catálogo completo, con la estética original de Wayshop si no hay plan). El aviso con los beneficios sale en «Mi plan» y en «Configurar estética», cuando quiere usar la función paga.
- **Pagos que no se pueden falsear:** firma del aviso, consulta del estado real a Mercado Pago con el token propio, un pago nunca suma dos veces, moneda ARS y monto del plan, suscripción con el monto y la frecuencia correctos, devoluciones y contracargos restan los días, 2 días de cortesía del mensual una sola vez por cuenta. La prueba gratis solo se habilita con una venta a otra persona (otra cuenta de más de 3 días y otro WhatsApp) y una sola vez por número de WhatsApp.
- **Cobro con Mercado Pago (cuenta de Wayshop, no la de Revende Ways; workerpagos no se toca):** mensual $7.790 con débito automático (suscripción) o anual $71.880 en un pago ($5.990/mes). Mercado Pago avisa a `/api/pagos/mp`; el worker verifica la firma (`x-signature`) y le pregunta a Mercado Pago el estado real antes de activar. Claves: `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET`, con `pagos-wayshop.ps1`. `/api/salud` muestra `pagos: true`. Avisos al celular: plan activo, cobro fallido y 3 días antes de que termine la prueba, la gracia o el año (con el Cron).
- **Sin ventanitas nativas:** las listas (horas, provincia) y las fechas (vacaciones, turno) se muestran como una barrita propia; al tocarla sale pegada una tira de opciones que se desliza, o un calendario chico, con la estética de Revende Ways. El campo original queda escondido y guarda el valor. Denunciar muestra los motivos para tocar. Ningún `alert`, `confirm` ni `prompt`.
- **CORS:** el worker permite `GET, POST, PUT, PATCH, DELETE, OPTIONS` (el horario se guarda con `PUT`). Una prueba revisa que cada método que usa la página esté permitido.
- **Pantallas grandes:** en Inicio y en la búsqueda, una línea verde fina separa el cuadro central de «Vendedores cerca tuyo», justo en el medio del espacio, desde abajo del encabezado hasta el final.
- **Entrega de productos propios:** antes de abrir WhatsApp el cliente elige «Retirar» o «Recibir a domicilio». En domicilio se ve, chiquito y en verde arriba a la derecha, el precio del viaje que el vendedor le puso a su delivery (si no tiene, dice «A coordinar»), y el cliente elige si el envío lo paga junto con el total o al recibir. El precio lo pone el servidor, nunca el navegador. Para domicilio hace falta la dirección en Mis datos.
- **Pedidos con delivery:** a domicilio, el vendedor tiene «Preparando» (le avisa al cliente y le manda el pedido a su delivery) y «Enviado» (el delivery lo ve como «Envío aprobado» y el cliente «Envío en camino»). Si retira el cliente: «Preparando» y «Listo para retirar», sin avisar al delivery. Lo mismo en los pedidos de Revende Ways, una vez aprobados. La primera vez (y otra a los 2 días) una guía en globos verdes explica cada botón.
- **Delivery de mi negocio:** el botón Delivery del perfil abre «Buscar delivery para mi negocio»: carrusel con los deliverys disponibles de la ciudad (según la disponibilidad horaria), «Más información» (calificaciones, antigüedad, entregados, pendientes, los que nunca llegaron, tiempo promedio) y «Contratar» (le llega la solicitud en su panel de Delivery Ways y se abre su WhatsApp con el código para aceptarla). Hace falta `CLAVE_DELIVERY`, la misma en `redsocialworker` y en `delibery`: la carga `conectar-delivery.ps1` (una sola vez). `/api/salud` muestra `delivery: true` cuando está.
- **Calificar al vendedor:** en el catálogo, la pestaña pegada a la franja dice «Calificar al vendedor»; las estrellas son grises hasta elegir y se deja un comentario. Hace falta tener cuenta.
- **Vendedores disponibles ahora:** carrusel del Inicio, después de la publicación 10 (o al final si hay menos), visible para todos. Muestra a los vendedores abiertos en este momento, con el punto verde "En línea", ordenados por lo mejor de la semana (interacciones, compartidos y pedidos que recibieron, de lunes a domingo); se recalcula cada 30 minutos y, mientras la semana nueva junta datos, se completa con la semana anterior.
- **Publicaciones al día:** el precio, el stock, el nombre, la foto y las características de los productos de Revende Ways se leen en el momento; los cambios se ven en menos de 1 minuto.

## Cómo busca

- **Productos:** solo los que un emprendedor tiene en una tienda con márgenes, o publicó en la red, y que tengan stock. Una tienda recién configurada tarda hasta 30 minutos en aparecer; si el emprendedor publica en la red, aparece enseguida. El precio, el margen y el stock se leen al momento.
- **Mientras se escribe:** una ventana con Personas (vendedores y clientes), Productos (nombre, título o precio: "15000" encuentra precios cercanos) y Servicios (muy pronto). Enter abre la página completa de resultados.
- **Sociedades:** por nombre, por integrante, por quien la creó o por celular. El celular se busca desde 8 números y nunca se muestra.

## Cómo ordena el inicio y el Feed

La cinta de navegación (Inicio, Perfil, Feed y Notificaciones) queda siempre visible debajo del encabezado.

- **Inicio (para vos):** primero las publicaciones de quienes la persona sigue con me gusta, guardados, compartidos, comentarios o consultas; sin olvidar lo nuevo. Arriba, "Vendedores para vos" con fotos de su catálogo, según sus intereses y su zona.
- **¿Cómo vas a usar Wayshop hoy?** (arriba del Inicio): Cliente muestra lo que se vende, Vendedor muestra las consultas de clientes y Todo muestra todo. Se guarda en la cuenta (`POST /cuenta/uso`).
- **Feed de emprendedores:** en Mi ciudad, lo más nuevo; al ampliar la distancia (hasta Todo el país), primero lo de más interacción con sus clientes. Lo de la ciudad de la persona siempre entra. Arriba, el ranking "Mejores emprendedores" del rango (`GET /ranking`) y "Contá tu experiencia" (publicación tipo `experiencia`, con foto, me gusta y comentarios). El rango se recuerda en ese navegador.
- **Notificaciones:** me gusta (a publicaciones, tienda y foto), comentarios, compartidos y consultas por WhatsApp, con foto, nombre y apellido de quien lo hizo. Un me gusta o un compartido avisa una sola vez por persona.
- **Panel de gestión → estadísticas (`GET /panel/estadisticas?dias=7|30|90`, solo el dueño):** primero las ventas por WhatsApp de productos propios (`consultasRed`), después las interacciones día por día (`notificacionesRed`) y, solo para vendedores de Revende Ways con tienda configurada, pedidos por aprobar, clientes y productos más vendidos (lectura de `usuarios/{uid}/pedidos`, `usuarios/{uid}/clientes` y `estadisticas`). Nunca devuelve ganancias, márgenes ni datos de contacto. Se guarda 5 minutos.
- **Sexo (Hombre / Mujer):** en Mis datos; se guarda solo en `usuarioswayshop`. Si no hay, se lee el de Revende Ways (`usuarios.sexo`) sin escribir nada allá. Define "Tienda de la vendedora / del vendedor".
- **Fotos de perfil al día:** lo que se edita en Wayshop (datos, foto, sexo) cambia solo Wayshop. Si alguien usa la foto de Revende Ways y la cambia allá, la copia de Wayshop se actualiza al recargar o, como máximo, en 1 hora (`GET /perfiles/fotos`).
- **Seguir:** solo texto; azul "Seguir +", y verde "Seguido".
- **Etiqueta Cliente / Vendedor:** solo en publicaciones (Cliente en consultas, Vendedor en ventas, Experiencia en el feed).
- **Perfiles:** menú "…" en globo. De otra persona: Compartir perfil, Marcar como favorito (se ve en Guardados), Dejar un comentario (pestaña Comentarios, avisa en la campana), Ver catálogo, Copiar enlace, Denunciar y Bloquear. En el propio: Compartir, Copiar enlace, Cambiar foto, Panel de gestión, Ver mi catálogo y Cerrar sesión. "Mis publicaciones": todo el historial en grilla de 6 en 6, por más recientes o más antiguas.
- **Estética:** se configura en Perfil > Catálogo (cortina "Configurar estética") y se aplica al catálogo y a las publicaciones de esa persona.
- **Catálogo del vendedor (`#/catalogo/ID`, para compartir `/c/ID`):** todos sus productos publicados, con su marca y sus colores ("Configurar estética" en Perfil > Catálogo y en el Panel de gestión). Si no elige colores, usa los de Wayshop.
- **Panel de gestión (`#/panel`):** números de sus publicaciones y accesos rápidos; a quien vende con Revende Ways le suma el acceso a su panel de Revende Ways.
- **Consultas:** al publicar una consulta, se avisa a vendedores cuyos productos coinciden (hasta 15 por consulta, primero los más cercanos, y hasta 30 avisos por vendedor por día).
- **Comentarios:** hasta 300 caracteres; la caja crece con el texto y, publicado, se ve en 2 renglones con "ver más". Tienen me gusta y "Responder", que etiqueta a quien escribió; las dos cosas notifican.
- **Tiendas de Revende Ways:** cada vendedor puede ocultarlas o mostrarlas en su perfil.
- **Seguir:** botón al lado del nombre en publicaciones, perfiles, tiendas y catálogos. Cuenta seguidores y seguidos, avisa y ordena primero el inicio de quien sigue (`seguidoresRed`).
- **Me gusta del perfil y del catálogo:** comparten el mismo contador; la foto de perfil tiene el suyo (compartido con la tienda).
- **"Ver catálogo completo del vendedor":** solo en publicaciones. Ofrece el catálogo de productos propios y las tiendas de Revende Ways de esa persona (`/perfil/:id/catalogos`).
- **Pedidos:** llegan a `workerwebcliente /pedido` con los mismos datos que `tienda.html`. `workerwebcliente` ya reconoce `X-RedSocial-Key`: si coincide con su secreto `CLAVE_RED_SOCIAL` (el mismo valor que en este Worker), el pedido no cuenta para su límite de 15 cada 10 minutos por IP. El límite por persona lo pone Wayshop (20 compras por cuenta). Para comprobar que la clave está cargada aquí: `/api/salud` → `claveRedSocial: true`.
- **Hasta 4 fotos por producto.** En la publicación se ven en grilla: 1 cuadrada, 2 lado a lado, 3 con la última a lo ancho y 4 en cuadrícula.
- **Mi ciudad (ruta vieja `zona=ciudad`):** una vez ordena por interacción y la siguiente, al azar. Cada persona suma una vez por publicación: 1 punto por abrir un producto o combo y 5 por comprar.
- **Vendedor más cercano (ruta vieja `zona=cercanos`):** publicaciones de vendedores, de la más cerca a la más lejos. Usa la ubicación del teléfono si la persona la permite (no se guarda) o su domicilio. Del vendedor usa el `direccion` de su perfil o, si lo elige al publicar, la de su teléfono. Las coordenadas se guardan redondeadas a 1 km y nunca se muestran.

## Problemas comunes

| Qué pasa | Qué revisar |
| --- | --- |
| "Falta configurar la conexión con Firebase" | `FIREBASE_PROJECT_ID` y el secreto de la cuenta de servicio |
| Google da error al ingresar | El dominio no está en Dominios autorizados |
| No aparecen productos | `src/catalogo.json` sigue vacío, o ningún emprendedor tiene esa tienda con márgenes |
| Error 1042 en los registros | Falta `global_fetch_strictly_public`, o usá los `[[services]]` de `wrangler.toml` |
| Pedidos rechazados por demasiados intentos | Falta la etapa 2 del plan (`X-RedSocial-Key`) |
