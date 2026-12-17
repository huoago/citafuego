# CitaFuego · Visor de muestras · 2026-12-17

Versión de revisión. No acredita derechos comerciales, pago, descarga del comprador ni reembolso. No modificar la lista de ventas. El visor carga únicamente al abrir la muestra. NEXT_PUBLIC_SHOP_3D=off lo oculta en una nueva compilación. El catálogo ordinario y la página de compra siguen disponibles.

## Alcance comprobado

Node 24, Chromium de Linux con SwiftShader. En la primera ronda local se abrió cada SKU desde /shop. Se probaron teclado, selección, giro, pausa, separación, giro de la hoja, transparencia, vista interior, zoom, reinicio y cierre. También se simuló rechazo de cámara y se pasó a 2D en la carta. Se ajustó la solapa de la carta tras la inspección visual. Ejecutar E2E_BASE_URL=http://localhost:3000 node e2e/showroom.mjs con Playwright 1.65.2. PREVIEW_SHOTS acepta un directorio existente. Son anchos de ventana, no dispositivos físicos.

| SKU | Plantilla | Ancho probado |
|---|---|---|
| LOVE_LETTER_PREMIUM | letter | 1440 |
| LOVE_STORY_BOOK | book | 390 |
| FAMILY_YEAR_BOOK | book | 768 |
| FRIENDSHIP_BOOK | book | 360 |
| EVENT_WEDDING_INVITATION | invitation | 1440 |
| EVENT_BIRTHDAY_INVITATION | invitation | 390 |
| EVENT_FAREWELL_BOOK | book | 768 |
| DESIGN_CUSTOM_CALENDAR | calendar | 360 |
| DESIGN_DIGITAL_PLANNER | planner | 1440 |
| ASTRO_YEAR_REPORT | orbit | 390 |
| ASTRO_COUPLE_REPORT | orbit | 768 |
| ASTRO_BAZI_REPORT | scroll | 360 |

Los objetos representan una muestra pública, no un envío físico. Una sola hoja autorizada por SKU. No se incluyen fotografías privadas ni archivos de la edición final. No se inventan páginas, cantidades o datos de precio. La ficha de venta conserva la cotización, las condiciones y los controles de compra. Los accesos secundarios dirigen a esa ficha cuando no hay acceso libre.

## Procedencia

Modelos, luces y animación generados por código de este proyecto el 17 de diciembre de 2026. Los archivos siguientes se aplican a las doce filas. Se utiliza Three.js bajo MIT y los WebP registrados en ASSET_PROVENANCE_REGISTER.json. Sin modelos externos. Titularidad y redistribución comercial pendientes de revisión. Uso actual de evaluación. Huellas SHA-256 de la implementación.

c5753f790844b8cec51caf7b5f46be4bb03b16f27ef8a4ba5c4f0622de42a000  src/components/showroom/models.ts
c5cbb2b45bd983241204d75d11f2efa861f01b84d3f9227da5e36d9995cdf97c  src/components/showroom/motion.ts
c10e9ac1ee43e7867396c14a90792873f90859c832bb391b00475e576689620d  src/components/showroom/preview.tsx
d790cf75b07affb3bf3251efd89e11f18bc5ce3367f2f128afb8c4bb78dc0051  src/components/showroom/scene.ts
84e339db3d87dd2f229db63ec2963d65d88f319cca6110302454c24f61c0b155  src/components/showroom/viewer.module.css
ff76edd0d2890a539d4af6da2315bcc791da4f65978d1a1984f548756bc5dfa6  src/components/showroom/viewer.tsx

## Pendientes

La cámara opcional sólo estima movimiento local y amplitud. No identifica dedos ni reconoce gestos de forma fiable. Faltan seguimiento de manos, versiones completas de otras familias de plantillas, animaciones de contenido adicional autorizado, marcadores de piezas, parámetros editables persistentes por producto, analítica de vistas y conversión, validación de rendimiento en dispositivos físicos y revisión visual y de accesibilidad en cuatro idiomas. El panel administrativo muestra la configuración y permite abrir las muestras. No modifica los permisos. La disponibilidad de producción sigue pendiente.
