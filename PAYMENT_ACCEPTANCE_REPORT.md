# Pagos y entrega · NO APROBADO · 2026-12-16

## Evidencia observada

El flujo real de la tienda usa gift_orders y shop_order_items. Una consulta agregada de solo lectura en CitaFuego encontró 2 pedidos Yape de tienda en created, 0 capturados y 0 con permisos activos. Otros 2 reembolsos no tenían artículos de tienda. shop_payment_observations y shop_issued_reports estaban vacías. El recuento de payment_orders por sí solo sería incorrecto.

En Vercel se inspeccionaron nombres y destinos sin descifrar valores. Yape y PayPal tienen variables de producción, sin evidencia de validez o de certificación. No se observaron las variables de Checkout Pro, mínimos y listas de venta requeridos ni credenciales de pruebas para Preview. GET /api/shop/checkout/config en producción devolvió free=true, configured=false, saleSkus vacío. No se efectuó ningún pago, devolución ni alta de comercio.

## Pruebas técnicas

- Con acceso gratuito, las tres API de creación rechazaron la compra con 409 en e2e/browser-smoke.mjs.
- Con NEXT_PUBLIC_CITAFUEGO_SHOP_SALES=true, sin credenciales y con Supabase aislado, e2e/shop-closed.mjs verificó 12 descargas sin sesión propietaria, tres denegaciones de PDF, un extracto sin compra y la denegación de solicitudes vacías a los tres canales. No se ejecutó un checkout de proveedor en sandbox.
- scripts/verify-yape-delivery.mjs sin configuración salió con código 1 en la comprobación inicial. No valida una transacción real hasta que se suministren pruebas. Es de solo lectura y no concede permisos.
- El panel /admin/payments/shop cuenta permisos activos y PDF emitidos sin cargar el contenido. Una emisión no demuestra una descarga.
- La lista de src/lib/shop/release.ts está vacía. Solo permite considerar informes con entrega verificable en servidor. Una huella identifica evidencia bajo revisión manual, no certifica su contenido. Los nueve generadores con lógica en navegador no están autorizados para cobrar.

## Condiciones para la firma

1. Verificar la identidad fiscal y el comercio, las autorizaciones de cada canal, el libro electrónico y los activos. Configurar sandbox aislado. Ensayar firma válida e inválida, pedido ajeno, rechazo, pendiente, cancelación, repetición, captura, importe o moneda incorrectos, reembolso y revocación. Revalidar compras antiguas con una cuenta de prueba autorizada.
2. Solicitar autorización expresa con SKU, canal, importe máximo, moneda y permiso de devolución. Preparar un piloto restringido a un comprador autorizado, sin apertura pública. Esta rama no habilita tal piloto.
3. Contrastar el comprobante real del proveedor, comercio, moneda, importe, referencia y liquidación contra la orden. Confirmar que sólo el comprador recibe el archivo adecuado, que abre con el contenido esperado, aparece en Mis pedidos y se puede volver a descargar. Conservar la huella y la constancia del comprador en almacenamiento restringido.
4. Para una orden Yape de un solo informe, ejecutar node scripts/verify-yape-delivery.mjs en un entorno privado con SUPABASE_SECRET_KEY o SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, las variables de Yape y CF_VERIFY_ORDER, CF_VERIFY_SKU, CF_VERIFY_AMOUNT_MINOR y CF_VERIFY_DOWNLOAD (ruta del PDF descargado). Se exige coincidencia con el proveedor en vivo, contabilidad liberada, captura, permiso, hash y edición. PayPal y Checkout Pro requieren su propia comprobación.
5. Con permiso de devolución, confirmar abono, revocación y denegación de nueva descarga, incluso ante un webhook repetido. Guardar las pruebas antes y después, sin datos privados en Git. Firmar cada combinación de canal, producto, moneda y precio sólo tras revisión. Ningún retorno del navegador, despliegue, archivo gratuito ni simulación sustituye la prueba real.

## Revisión operativa del 17 de diciembre de 2026

El dominio público seguía en modo gratuito sin SKU de cobro. La consulta agregada de SHOP_CART devolvió dos órdenes, ninguna capturada, cero permisos activos, cero observaciones y cero informes emitidos. ASTRO_YEAR_REPORT está activo en la base con precio de referencia de S/ 6,99. No se modificaron el precio, los permisos, las credenciales ni los registros de clientes.

El perfil publicado incluye identificación, domicilio y correo de soporte. La longitud y el dígito de control del RUC son válidos. Esto no verifica la condición del contribuyente ni su habilitación para emitir comprobantes. No se encontraron correos específicos de privacidad y reclamaciones en el perfil ni URL del libro configurada en Vercel. Los nombres de las variables de producción no prueban que la cuenta esté habilitada. No se encontraron credenciales de prueba de estos canales en Preview. No se descifraron secretos.

La sección de finanzas de /admin/payments/operations permite verificar estos requisitos técnicos del informe anual sin exponer los valores privados. Sólo se muestra a finanzas y superadministración. El listado comercial no cambia automáticamente como resultado de esta consulta.

Para un único informe Yape, guardar en privado el PDF que descargó el comprador. Usar las variables del paso 4 de este informe y ejecutar en un entorno restringido con Node 24.

1. Antes de devolver fondos, ejecutar `CF_VERIFY_PHASE=delivery node scripts/verify-yape-delivery.mjs`. Tanto el proveedor como la observación de la tienda deben indicar liquidación liberada. Conservar la constancia independiente del comprador.
2. Después de una devolución total autorizada y confirmada por el proveedor, ejecutar `CF_VERIFY_PHASE=refund node scripts/verify-yape-delivery.mjs` con los mismos parámetros y el mismo PDF. Se contrasta la reversión completa, el estado de la orden, la revocación del permiso y la huella de la edición original.
3. Comprobar por separado el abono al comprador y la denegación de una nueva descarga con la sesión original. Conservar la evidencia en un sistema restringido. El script sólo lee datos. No inicia devoluciones ni habilita ofertas.

Las comprobaciones sin configuración terminaron bloqueadas en ambos modos. Las pruebas de tests/yape-evidence.test.ts usan objetos en memoria, sin consultar al proveedor ni escribir registros. No se ha verificado una operación real. La autorización de cobro público sigue denegada.
