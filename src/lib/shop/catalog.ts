import { DESIGN_EDITIONS, STUDIO_MUSIC, STUDIO_VIDEO } from './studio-products.ts';

// Prices: operator-approved fixed prices + suggested initial prices for new SKUs.
// Boost is a separate promotion service, not counted here.
export type DeliveryType = 'instant' | 'personalized' | 'interactive' | 'ai';
export type ShopProduct = {
  sku: string; slug: string; name: string; en: string; category: 'festivos'|'amor'|'eventos'|'diseno'|'astro'|'educacion';
  priceMinor: number; delivery: DeliveryType; formats: string; desc: string;
};

export const SHOP_PRODUCTS: readonly ShopProduct[] = [
  ...DESIGN_EDITIONS.map((edition): ShopProduct => ({
    ...edition, en: 'One-of-a-kind design', category: 'diseno', delivery: 'personalized',
    formats: 'SVG', desc: 'Diseño original con tu dedicatoria y composición gráfica propia para cada compra.',
  })),
  { sku: STUDIO_MUSIC, slug: 'cancion-suno', name: 'Canción personalizada con Suno', en: 'Personalized song',
    category: 'amor', priceMinor: 0, delivery: 'ai', formats: 'MP3', desc: 'Canción creada a partir de tu historia y revisada antes de la entrega.' },
  { sku: STUDIO_VIDEO, slug: 'video-seedance', name: 'Video personalizado con Seedance', en: 'Personalized video',
    category: 'diseno', priceMinor: 0, delivery: 'ai', formats: 'MP4', desc: 'Video vertical de cinco segundos creado a partir de tu descripción.' },
  // A. Festivos y regalos sorpresa
  { sku: 'GIFT_THEME_PREMIUM', slug: 'tema-premium-navidad', name: 'Tema premium de Navidad', en: 'Premium Christmas theme', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'Web', desc: 'Cinco paletas navideñas que se pueden aplicar al enlace del calendario.' },
  { sku: 'GIFT_CALENDAR_GOLD', slug: 'calendario-dorado', name: 'Calendario dorado', en: 'Golden calendar', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'PNG', desc: 'Póster dorado numerado en alta resolución con el enlace de tu calendario.' },
  { sku: 'GIFT_SECRET_SANTA_PREMIUM', slug: 'tema-premium-amigo-secreto', name: 'Tema premium de Amigo Secreto', en: 'Premium gift exchange theme', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'Web', desc: 'Vista previa de un tema para tu intercambio secreto.' },
  { sku: 'GIFT_BIRTHDAY_PREMIUM', slug: 'caja-sorpresa-cumpleanos', name: 'Caja sorpresa de cumpleaños premium', en: 'Premium birthday surprise box', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'Web + PNG', desc: 'Caja sorpresa con tema premium y póster conmemorativo.' },
  { sku: 'GIFT_NEW_YEAR_CAPSULE', slug: 'capsula-tiempo-ano-nuevo', name: 'Cápsula del tiempo de Año Nuevo', en: 'New Year time capsule', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'Web + PNG', desc: 'Cápsula del tiempo con tema premium y apertura programada.' },
  { sku: 'GIFT_VALENTINE_PREMIUM', slug: 'caja-sorpresa-san-valentin', name: 'Caja sorpresa de San Valentín', en: 'Valentine surprise box', category: 'festivos', priceMinor: 500, delivery: 'interactive', formats: 'Web + PNG', desc: 'Caja sorpresa romántica con póster conmemorativo.' },
  { sku: 'GIFT_MOTHERS_DAY', slug: 'regalo-dia-de-la-madre', name: 'Regalo digital del Día de la Madre', en: "Mother's Day gift", category: 'festivos', priceMinor: 500, delivery: 'personalized', formats: 'Web + PNG', desc: 'Muro de felicitaciones y tarjeta para mamá.' },
  { sku: 'GIFT_FATHERS_DAY', slug: 'regalo-dia-del-padre', name: 'Regalo digital del Día del Padre', en: "Father's Day gift", category: 'festivos', priceMinor: 500, delivery: 'personalized', formats: 'Web + PNG', desc: 'Muro de felicitaciones y tarjeta para papá.' },
  { sku: 'GIFT_GROUP_WALL_PREMIUM', slug: 'muro-felicitaciones-premium', name: 'Muro de felicitaciones premium', en: 'Premium group wish wall', category: 'festivos', priceMinor: 599, delivery: 'interactive', formats: 'Web + PNG', desc: 'Muro de felicitaciones con tema premium y póster HD.' },
  { sku: 'GIFT_TREASURE_HUNT', slug: 'busqueda-del-tesoro', name: 'Búsqueda del tesoro digital', en: 'Digital treasure hunt', category: 'festivos', priceMinor: 699, delivery: 'interactive', formats: 'Web', desc: 'Juego interactivo de pistas y sorpresas.' },
  // B. Amor, familia y amistad
  { sku: 'GIFT_MEMORY_BOOK_HD', slug: 'album-digital-recuerdos', name: 'Álbum conmemorativo HD', en: 'HD keepsake album', category: 'amor', priceMinor: 699, delivery: 'personalized', formats: 'PNG + PDF', desc: 'Álbum conmemorativo en alta resolución con tus mensajes desbloqueados.' },
  { sku: 'LOVE_LETTER_PREMIUM', slug: 'cartas-de-amor', name: 'Carta de amor premium', en: 'Premium love letter', category: 'amor', priceMinor: 500, delivery: 'personalized', formats: 'PNG + PDF', desc: 'Carta de amor con 6 fondos originales, PNG y PDF.' },
  { sku: 'LOVE_STORY_BOOK', slug: 'libro-historia-de-amor', name: 'Libro de historia de amor', en: 'Love story book', category: 'amor', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Libro multipágina con su historia en fotos y texto.' },
  { sku: 'LOVE_100_DAY_CHALLENGE', slug: 'reto-100-dias-pareja', name: 'Reto de 40 días en pareja', en: '40-day couple challenge', category: 'amor', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: '40 actividades guiadas para fortalecer la conexión en pareja.' },
  { sku: 'LOVE_WISH_BOOK', slug: 'manual-deseos-pareja', name: 'Manual de deseos en pareja', en: 'Couple wish book', category: 'amor', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Manual para escribir y compartir metas juntos.' },
  { sku: 'LOVE_DATE_CARDS', slug: 'cartas-citas-pareja', name: 'Cartas de citas creativas', en: 'Creative date cards', category: 'amor', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: '30 ideas de citas en tarjetas imprimibles.' },
  { sku: 'FAMILY_YEAR_BOOK', slug: 'libro-familiar-anual', name: 'Libro familiar anual', en: 'Family year book', category: 'amor', priceMinor: 999, delivery: 'personalized', formats: 'PDF', desc: 'Álbum familiar anual multipágina.' },
  { sku: 'FRIENDSHIP_BOOK', slug: 'libro-de-amistad', name: 'Libro de amistad', en: 'Friendship book', category: 'amor', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Recopilación de recuerdos de amistad.' },
  { sku: 'BABY_GROWTH_BOOK', slug: 'libro-crecimiento-bebe', name: 'Libro de crecimiento del bebé', en: 'Baby growth book', category: 'amor', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Registro de hitos del bebé con fotos.' },
  { sku: 'PET_MEMORY_BOOK', slug: 'libro-recuerdos-mascota', name: 'Libro de recuerdos de mascota', en: 'Pet memory book', category: 'amor', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Álbum conmemorativo de tu mascota.' },
  // C. Bodas, cumpleaños y eventos
  { sku: 'EVENT_WEDDING_INVITATION', slug: 'invitacion-boda', name: 'Invitación de boda premium', en: 'Premium wedding invitation', category: 'eventos', priceMinor: 699, delivery: 'personalized', formats: 'PNG + PDF', desc: 'Invitación de boda en PNG y PDF con enlace opcional para confirmar asistencia.' },
  { sku: 'EVENT_BIRTHDAY_INVITATION', slug: 'invitacion-cumpleanos', name: 'Invitación de cumpleaños premium', en: 'Premium birthday invitation', category: 'eventos', priceMinor: 500, delivery: 'personalized', formats: 'PNG', desc: 'Invitación de cumpleaños con nombre, fecha, hora, lugar y mensaje.' },
  { sku: 'EVENT_WEDDING_PLANNER', slug: 'planificador-boda', name: 'Planificador de boda', en: 'Wedding planner', category: 'eventos', priceMinor: 999, delivery: 'instant', formats: 'PDF', desc: 'Manual completo de planificación de boda.' },
  { sku: 'EVENT_TABLE_CARDS', slug: 'tarjetas-mesa-boda', name: 'Tarjetas de mesa de boda', en: 'Wedding table cards', category: 'eventos', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Juego de tarjetas de mesa para invitados.' },
  { sku: 'EVENT_BIRTHDAY_PRINT_PACK', slug: 'kit-fiesta-cumpleanos', name: 'Kit de fiesta de cumpleaños', en: 'Birthday party print pack', category: 'eventos', priceMinor: 599, delivery: 'instant', formats: 'PDF', desc: 'Banderines, etiquetas y juegos imprimibles.' },
  { sku: 'EVENT_WEDDING_MEMORY_BOOK', slug: 'album-recuerdos-boda', name: 'Álbum de recuerdos de boda', en: 'Wedding memory book', category: 'eventos', priceMinor: 999, delivery: 'personalized', formats: 'PDF', desc: 'Álbum de boda en PDF con portada, dedicatoria y hasta 30 fotos.' },
  { sku: 'EVENT_GRADUATION_BOOK', slug: 'album-graduacion', name: 'Álbum de graduación', en: 'Graduation book', category: 'eventos', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Álbum conmemorativo de graduación.' },
  { sku: 'EVENT_FAREWELL_BOOK', slug: 'album-despedida', name: 'Álbum de despedida', en: 'Farewell book', category: 'eventos', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Álbum de despedida para un compañero.' },
  { sku: 'EVENT_PARTY_GAME_PACK', slug: 'pack-juegos-fiesta', name: 'Pack de juegos para fiestas', en: 'Party game pack', category: 'eventos', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: '10 juegos imprimibles para fiestas.' },
  { sku: 'EVENT_TEAM_BUILDING_PACK', slug: 'kit-team-building', name: 'Kit de team building', en: 'Team building pack', category: 'eventos', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: 'Actividades de integración para equipos.' },
  // D. Diseño y vida
  { sku: 'DESIGN_WALLPAPER_PACK', slug: 'pack-fondos-pantalla', name: 'Pack de fondos de pantalla', en: 'Wallpaper pack', category: 'diseno', priceMinor: 500, delivery: 'personalized', formats: 'PNG', desc: 'Fondos personalizados con seis paletas y tres tamaños de alta resolución.' },
  { sku: 'DESIGN_CUSTOM_CALENDAR', slug: 'calendario-personalizado', name: 'Calendario anual personalizado', en: 'Custom annual calendar', category: 'diseno', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Calendario imprimible con 12 meses, título y portada con foto opcional.' },
  { sku: 'DESIGN_DIGITAL_PLANNER', slug: 'agenda-digital', name: 'Agenda digital', en: 'Digital planner', category: 'diseno', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: 'Agenda con los 12 meses y un planificador semanal reutilizable.' },
  { sku: 'DESIGN_HABIT_TRACKER', slug: 'seguimiento-habitos', name: 'Seguimiento de hábitos', en: 'Habit tracker', category: 'diseno', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: 'Plantillas de seguimiento de hábitos.' },
  { sku: 'DESIGN_BUDGET_TEMPLATE', slug: 'plantilla-presupuesto', name: 'Plantilla de presupuesto', en: 'Budget template', category: 'diseno', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: 'Plantilla de presupuesto personal.' },
  { sku: 'DESIGN_BUSINESS_CARD', slug: 'tarjeta-presentacion', name: 'Tarjeta de presentación digital', en: 'Digital business card', category: 'diseno', priceMinor: 500, delivery: 'personalized', formats: 'PNG + VCF', desc: 'Tarjeta de presentación con QR y vCard.' },
  { sku: 'DESIGN_SOCIAL_TEMPLATES', slug: 'plantillas-redes-sociales', name: 'Plantillas para redes sociales', en: 'Social media templates', category: 'diseno', priceMinor: 599, delivery: 'instant', formats: 'PNG', desc: 'Póster configurable con seis paletas, tres tamaños y código QR opcional.' },
  { sku: 'DESIGN_STICKER_PACK', slug: 'pack-stickers', name: 'Pack de stickers digitales', en: 'Sticker pack', category: 'diseno', priceMinor: 500, delivery: 'instant', formats: 'PNG', desc: 'Una lámina PNG con 50 iconos emoji.' },
  { sku: 'DESIGN_PHOTO_COLLAGE', slug: 'collage-fotos', name: 'Collage de fotos conmemorativo', en: 'Commemorative photo collage', category: 'diseno', priceMinor: 500, delivery: 'personalized', formats: 'PNG', desc: 'Collage personalizado de tus fotos.' },
  { sku: 'DESIGN_CERTIFICATE_PACK', slug: 'pack-certificados', name: 'Pack de certificados', en: 'Certificate pack', category: 'diseno', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: '10 estilos de certificado que puedes personalizar y exportar en PDF.' },
  // E. Astro y cultura
  { sku: 'ASTRO_YEAR_REPORT', slug: 'informe-astrologico-2027', name: 'Informe astrológico anual', en: 'Annual astrology report', category: 'astro', priceMinor: 699, delivery: 'personalized', formats: 'PDF', desc: 'Una guía anual y cuatro páginas trimestrales para imprimir. Incluye fases lunares en hora de Lima y UTC, preguntas mensuales y espacio para escribir. Solo para entretenimiento.' },
  { sku: 'ASTRO_BIRTH_CHART', slug: 'carta-astral', name: 'Carta astral personal', en: 'Birth chart report', category: 'astro', priceMinor: 999, delivery: 'personalized', formats: 'PDF', desc: 'Informe de carta astral calculado.' },
  { sku: 'ASTRO_COUPLE_REPORT', slug: 'informe-pareja-astrologico', name: 'Informe de compatibilidad de pareja', en: 'Couple compatibility report', category: 'astro', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Informe de compatibilidad zodiacal.' },
  { sku: 'ASTRO_TAROT_REPORT', slug: 'informe-tarot-amor', name: 'Informe de tarot del amor', en: 'Love tarot report', category: 'astro', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Informe conmemorativo de tu tirada de tarot.' },
  { sku: 'ASTRO_NUMEROLOGY_REPORT', slug: 'informe-numerologia', name: 'Informe de numerología', en: 'Numerology report', category: 'astro', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Informe de número de vida y nombre.' },
  { sku: 'ASTRO_CHINESE_ZODIAC', slug: 'informe-horoscopo-chino', name: 'Informe de horóscopo chino', en: 'Chinese zodiac report', category: 'astro', priceMinor: 500, delivery: 'personalized', formats: 'PDF', desc: 'Informe cultural del zodíaco chino.' },
  { sku: 'ASTRO_BAZI_REPORT', slug: 'informe-bazi', name: 'Informe de BaZi y cinco elementos', en: 'BaZi and five elements report', category: 'astro', priceMinor: 999, delivery: 'personalized', formats: 'PDF', desc: 'Informe cultural de BaZi y Wu Xing.' },
  { sku: 'ASTRO_FENG_SHUI_REPORT', slug: 'informe-feng-shui', name: 'Informe de Feng Shui del hogar', en: 'Home Feng Shui report', category: 'astro', priceMinor: 999, delivery: 'personalized', formats: 'PDF', desc: 'Informe cultural de orientación y Bagua.' },
  { sku: 'ASTRO_ICHING_BOOK', slug: 'manual-iching', name: 'Manual de los 64 hexagramas', en: 'I Ching handbook', category: 'astro', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: 'Manual cultural de los 64 hexagramas.' },
  { sku:'ASTRO_ZI_WEI_REPORT', slug:'informe-zi-wei', name:'Informe Zi Wei Dou Shu', en:'Zi Wei Dou Shu report', category:'astro', priceMinor:999, delivery:'personalized', formats:'PDF', desc:'Carta tradicional con doce palacios, estrellas y ciclos.' },
  { sku:'ASTRO_PALM_COMPARISON', slug:'informe-quiromancia', name:'Informe comparativo de manos', en:'Palm comparison report', category:'astro', priceMinor:500, delivery:'personalized', formats:'PDF', desc:'Compara dos fotografías propias con el atlas de los pliegues y conserva tus observaciones.' },
  { sku:'ASTRO_FACE_COMPARISON', slug:'informe-fisonomia', name:'Informe comparativo del rostro', en:'Portrait comparison report', category:'astro', priceMinor:500, delivery:'personalized', formats:'PDF', desc:'Mide a mano las tres secciones en dos retratos propios y compara los resultados con el atlas histórico.' },
  { sku: 'ASTRO_SELF_DISCOVERY', slug: 'manual-autoexploracion', name: 'Manual de autoexploración', en: 'Self-discovery handbook', category: 'astro', priceMinor: 1499, delivery: 'instant', formats: 'PDF', desc: 'Manual integral de autoconocimiento.' },
  // F. Educación, viajes y conocimiento
  { sku: 'EDU_ANIMAL_BOOK', slug: 'enciclopedia-animales', name: 'Enciclopedia de animales', en: 'Animal encyclopedia', category: 'educacion', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: '30 fichas de animales con hábitat y alimentación.' },
  { sku: 'EDU_PLANT_BOOK', slug: 'enciclopedia-plantas', name: 'Enciclopedia de plantas', en: 'Plant encyclopedia', category: 'educacion', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: '30 fichas de plantas con hábitat y datos botánicos.' },
  { sku: 'EDU_OCEAN_BOOK', slug: 'enciclopedia-oceanos', name: 'Enciclopedia de vida marina', en: 'Ocean life encyclopedia', category: 'educacion', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: '30 fichas de especies marinas con hábitat y alimentación.' },
  { sku: 'EDU_WORLD_TRAVEL_BOOK', slug: 'guia-viaje-mundo', name: 'Guía de viaje por el mundo', en: 'World travel guide', category: 'educacion', priceMinor: 999, delivery: 'instant', formats: 'PDF', desc: 'Guía cultural de países y destinos.' },
  { sku: 'EDU_FLAG_CAPITAL_CARDS', slug: 'tarjetas-banderas-capitales', name: 'Tarjetas de banderas y capitales', en: 'Flags and capitals cards', category: 'educacion', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: '50 países con capital, continente y tarjeta de estudio.' },
  { sku: 'EDU_TRAVEL_ENGLISH', slug: 'ingles-para-viajar', name: 'Inglés para viajar', en: 'Travel English', category: 'educacion', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: '31 expresiones en inglés con traducción al español.' },
  { sku: 'EDU_TRAVEL_SPANISH', slug: 'espanol-para-viajar', name: 'Español para viajar', en: 'Travel Spanish', category: 'educacion', priceMinor: 699, delivery: 'instant', formats: 'PDF', desc: '31 expresiones en español con traducción al inglés.' },
  { sku: 'EDU_FAMILY_GAME_PACK', slug: 'pack-juegos-familiares', name: 'Pack de juegos familiares', en: 'Family game pack', category: 'educacion', priceMinor: 599, delivery: 'instant', formats: 'PDF', desc: 'Juegos educativos imprimibles en familia.' },
  { sku: 'EDU_GREEN_30_DAYS', slug: '30-dias-vida-verde', name: '30 días de vida verde', en: '30-day green living', category: 'educacion', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: '30 tareas de vida sostenible.' },
  { sku: 'EDU_GARDEN_PLANNER', slug: 'planificador-huerto', name: 'Planificador de huerto urbano', en: 'Urban garden planner', category: 'educacion', priceMinor: 500, delivery: 'instant', formats: 'PDF', desc: 'Planificador de siembra y riego.' },
];

export const SHOP_CATEGORIES = [
  { id: 'festivos', label: 'Festivos y sorpresas', es: 'Festivos y regalos sorpresa' },
  { id: 'amor', label: 'Amor y familia', es: 'Amor, familia y amistad' },
  { id: 'eventos', label: 'Bodas y eventos', es: 'Bodas, cumpleaños y eventos' },
  { id: 'diseno', label: 'Diseño y vida', es: 'Diseño y vida digital' },
  { id: 'astro', label: 'Astro y cultura', es: 'Astrología y cultura' },
  { id: 'educacion', label: 'Educación', es: 'Educación, viajes y conocimiento' },
] as const;

export function formatPEN(minor: number) { return `S/ ${(minor / 100).toFixed(2)}`; }
export function shopProductBySlug(slug: string) { return SHOP_PRODUCTS.find((p) => p.slug === slug) ?? null; }
