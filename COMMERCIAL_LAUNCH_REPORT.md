# CitaFuego V2 · 16 de diciembre de 2026

**Decisión de cobro público: NO APROBADO.** [PR 267](https://github.com/huoago/citafuego/pull/267) sigue en revisión. El dominio [citafuego.com](https://citafuego.com) seguía en fd8dac8 y el estado de compra indicaba acceso gratis. Esta revisión no movió main, no activó canales ni cambió datos de clientes.

## Cambios comprobados

- 3245e60 limita ofertas en vivo por canal, SKU, importe y moneda. Los comprobantes y las autorizaciones requieren revisión humana.
- 6966270 recupera las protecciones de perfiles, uso autorizado de TikTok y Whole Sign. Sustituye el recorrido por una portada de regalos y reduce el mapa público. La rama inicial 4e5ca95 fallaba en tres flujos. En 6966270 pasaron [CI](https://github.com/huoago/citafuego/actions/runs/49904791975), [navegador](https://github.com/huoago/citafuego/actions/runs/49904792072) y [SEO](https://github.com/huoago/citafuego/actions/runs/49904791961). [Preview de ese corte](https://citafuego-prod-nne18482o-huoago-7712s-projects.vercel.app).
- e041cb7 incorpora las muestras de 12 generadores, portadas personalizables, respuestas en dos libros y confirmación de uso de fotos en editores locales.
- eb75c31 muestra permisos e informes emitidos en el panel de órdenes, añade comprobación de Yape de solo lectura y separa soporte de reclamaciones.
- 9a26cfe añade inventario y control de integridad. 77d6b3a registra la prueba local de venta sin proveedores.

## Evidencia local

Node 24.22.3, Linux, Next 16.3.1, Chromium. npm ci instaló 591 paquetes con caché local y sin consulta de auditoría. Pasaron npm run lint, npm run typecheck, npm test (87 archivos), npm run build y scripts/check-no-secrets.mjs. El último script de prueba se revisó también con ESLint. Se ensayaron las versiones gratuita y de venta sin credenciales. La segunda utilizó un destino local sin base conectada. La primera generó los archivos de prueba y pasó Playwright y SEO. Ver PRODUCT_ACCEPTANCE_REPORT.md y PAYMENT_ACCEPTANCE_REPORT.md.

Los registros privados de pedidos y las muestras personales no se adjuntan. Las revisiones legales, de seguridad y de derechos son parciales. Ver BLOCKERS.md antes de decidir cualquier publicación.
