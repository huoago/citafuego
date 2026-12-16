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
