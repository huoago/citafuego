# Productos · 2026-12-16 · exportación gratuita comprobada

Se generaron 14 archivos de 12 SKU con e2e/product-samples.mjs en Chromium a 390 px. Se usaron identificadores ficticios, una ilustración del proyecto y fechas de prueba. Se leyeron 11 PDF con pdf-lib y se decodificaron tres PNG. Se verificaron además las cajas de palabras extraíbles con PyMuPDF sin desbordamiento ni caracteres de sustitución detectados. Las dos páginas PDF de imagen no permiten esta comprobación textual. No se certifican todos los textos, idiomas, fotos ni longitudes posibles.

Los precios se leyeron con get_digital_prices y gift_products.price_minor_usd en CitaFuego. No se alteraron. La columna de actividad describe la base, no habilita cobros.

| SKU | PEN | USD | Activo en BD | Muestra |
|---|---:|---:|---|---|
| LOVE_LETTER_PREMIUM | 5.00 | 2.99 | Sí | PNG 2160×2700 y PDF 1 pág. |
| LOVE_STORY_BOOK | 6.99 | 6.99 | No | PDF 2 págs. |
| FAMILY_YEAR_BOOK | 9.99 | 9.99 | No | PDF 2 págs. |
| FRIENDSHIP_BOOK | 6.99 | 6.99 | Sí | PDF 2 págs. con respuesta |
| EVENT_BIRTHDAY_INVITATION | 5.00 | 3.99 | Sí | PNG 1080×1350 |
| EVENT_WEDDING_INVITATION | 6.99 | 6.99 | Sí | PNG 1080×1350 y PDF 1 pág. |
| EVENT_FAREWELL_BOOK | 6.99 | 6.99 | Sí | PDF 2 págs. con respuesta |
| DESIGN_DIGITAL_PLANNER | 6.99 | 6.99 | Sí | PDF 14 págs. |
| DESIGN_CUSTOM_CALENDAR | 5.00 | 4.99 | Sí | PDF 13 págs. |
| ASTRO_YEAR_REPORT | 6.99 | 6.99 | Sí | PDF 2 págs. |
| ASTRO_COUPLE_REPORT | 5.00 | 4.99 | Sí | PDF 2 págs. |
| ASTRO_BAZI_REPORT | 9.99 | 9.99 | Sí | PDF 2 págs. |

La entrega de los nueve primeros se ejercitó desde el editor y la de los informes por la API local. Las muestras reducidas están en public/samples. Los libros de amistad y despedida admiten respuestas y conservan el modo de impresión sin respuestas. La tipografía de esos PDF limita los textos personales a caracteres latinos. Pendientes la revisión visual completa, la traducción de editores, la separación segura de generadores compartidos con herramientas gratuitas, la revisión de licencias y la prueba pagada de cada SKU. Cero SKU aprobados para cobro.

## Actualización del informe anual · 17 de diciembre de 2026

El SKU ASTRO_YEAR_REPORT conserva el importe de referencia de S/ 6,99 en la base. No se habilitaron ofertas. El PDF nuevo sustituye al de dos páginas para las generaciones futuras. Una hoja anual y cuatro trimestrales incluyen temas por signo, preguntas, espacio para escribir, las cuatro fases lunares con fechas y horas de Lima y UTC y, con datos de nacimiento, el retorno solar. Las ediciones numeradas añaden la portada de verificación existente. Las copias previas permanecen intactas y se verifica su SHA-256 antes de volver a servirlas.

Se generaron 14 documentos de prueba sin pedido (12 signos y dos casos de nacimiento con y sin hora). PyMuPDF comprobó 70 páginas sin palabras fuera del área de la hoja ni caracteres de sustitución. Se inspeccionaron la portada y la primera hoja trimestral. tests/paid-astro-reports.test.ts comprueba también el número de páginas y el identificador en una edición sintética. El archivo público sigue limitado a la muestra marcada. La ilustración de órbitas y la composición son trazados del proyecto en src/lib/astro/annual-pages.ts. La comprobación técnica no acredita la autorización comercial. No se contabilizan ventas.

También pasaron e2e/shop-closed.mjs y e2e/annual-delivery.mjs en un build de ventas aislado, con Supabase local simulado en 127.0.0.1:39999, sin credenciales de proveedores. Se verificó el rechazo a otro comprador, una sola emisión de seis páginas, la misma descarga byte a byte, la denegación por corrupción del archivo y el bloqueo tras revocación. Este ensayo parte de permisos simulados en memoria y no constituye una compra, prueba de proveedor, devolución ni liquidación real.
