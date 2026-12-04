// Complete 78-card tarot dataset (entertainment/cultural use).
// 22 Major Arcana fully described (es). 56 Minor Arcana: 4 suits × 14 ranks
// with their own cultural interpretations in both orientations.

export type TarotCard = { id: string; num: number; name: string; en: string; up: string; rev: string };

const MAJORS: readonly [string, string, string, string][] = [
  ['El Loco', 'The Fool', 'Nuevos comienzos, espontaneidad, libertad', 'Impulsividad, descuido, miedo a lo nuevo'],
  ['El Mago', 'The Magician', 'Habilidad, iniciativa, recursos', 'Manipulación, talento sin usar'],
  ['La Sacerdotisa', 'The High Priestess', 'Intuición, misterio, sabiduría interior', 'Secretos, desconexión de la intuición'],
  ['La Emperatriz', 'The Empress', 'Abundancia, cuidado, creatividad', 'Dependencia, bloqueo creativo'],
  ['El Emperador', 'The Emperor', 'Estructura, autoridad, estabilidad', 'Rigidez, control excesivo'],
  ['El Hierofante', 'The Hierophant', 'Tradición, aprendizaje, guía', 'Rebeldía, dogmatismo'],
  ['Los Enamorados', 'The Lovers', 'Unión, elección, armonía', 'Desequilibrio, decisiones difíciles'],
  ['El Carro', 'The Chariot', 'Voluntad, dirección, victoria', 'Falta de rumbo, obstáculos'],
  ['La Fuerza', 'Strength', 'Valor, paciencia, compasión', 'Inseguridad, agotamiento'],
  ['El Ermitaño', 'The Hermit', 'Reflexión, soledad, búsqueda', 'Aislamiento, exceso de retiro'],
  ['La Rueda de la Fortuna', 'Wheel of Fortune', 'Cambio, ciclos, destino', 'Resistencia al cambio, mala racha pasajera'],
  ['La Justicia', 'Justice', 'Equidad, verdad, consecuencia', 'Injusticia, evasión de responsabilidad'],
  ['El Colgado', 'The Hanged Man', 'Pausa, perspectiva, entrega', 'Estancamiento, indecisión'],
  ['La Muerte', 'Death', 'Transformación, cierre, renacimiento', 'Miedo al cambio, apego'],
  ['La Templanza', 'Temperance', 'Equilibrio, moderación, paciencia', 'Exceso, impaciencia'],
  ['El Diablo', 'The Devil', 'Ataduras, tentación, sombra', 'Liberación, romper cadenas'],
  ['La Torre', 'The Tower', 'Sacudida, revelación, cambio abrupto', 'Evitar la verdad, crisis evitada'],
  ['La Estrella', 'The Star', 'Esperanza, inspiración, sanación', 'Desaliento, falta de fe'],
  ['La Luna', 'The Moon', 'Intuición, ilusión, sueños', 'Confusión, miedo a lo oculto'],
  ['El Sol', 'The Sun', 'Alegría, éxito, vitalidad', 'Tristeza pasajera, optimismo forzado'],
  ['El Juicio', 'Judgement', 'Despertar, renovación, llamado', 'Autocrítica, duda'],
  ['El Mundo', 'The World', 'Plenitud, logro, integración', 'Cierre incompleto, demora'],
] as const;

const SUITS: readonly [string, string][] = [['Bastos', 'Wands'], ['Copas', 'Cups'], ['Espadas', 'Swords'], ['Oros', 'Pentacles']] as const;
const RANKS: readonly [string, string][] = [['As', 'Ace'], ['Dos', 'Two'], ['Tres', 'Three'], ['Cuatro', 'Four'], ['Cinco', 'Five'], ['Seis', 'Six'], ['Siete', 'Seven'], ['Ocho', 'Eight'], ['Nueve', 'Nine'], ['Diez', 'Ten'], ['Sota', 'Page'], ['Caballero', 'Knight'], ['Reina', 'Queen'], ['Rey', 'King']] as const;

const minorMeanings = [
  [ // Bastos
    ['Una iniciativa despierta curiosidad.', 'Entusiasmo sin una dirección clara.'], ['Elegir el alcance antes de partir.', 'La indecisión limita el primer paso.'],
    ['Lo iniciado empieza a conectar con otras personas.', 'Un plan necesita revisión antes de crecer.'], ['Celebrar un acuerdo o un espacio compartido.', 'La celebración llega mientras aún falta un acuerdo.'],
    ['Varias voluntades compiten por el mismo espacio.', 'Evitar el roce puede aplazar una conversación.'], ['Un avance recibe reconocimiento visible.', 'Busca una medida de progreso que no dependa del aplauso.'],
    ['Defender una posición sin perder el contexto.', 'Distingue la defensa necesaria del desgaste.'], ['Los mensajes se suceden con rapidez.', 'Las prisas o interrupciones dificultan entender el mensaje.'],
    ['Poner un límite tras un periodo exigente.', 'La vigilancia sostenida pide una pausa.'], ['Repartir la carga es una decisión pendiente.', 'Soltar responsabilidades que no te corresponden.'],
    ['Explorar una idea sin prometer más de lo posible.', 'El impulso necesita una prueba pequeña.'], ['Tomar la iniciativa con energía.', 'Actuar deprisa deja poco espacio para escuchar.'],
    ['Mostrar confianza y dar espacio a otros.', 'Comparar tu ritmo con el ajeno erosiona tu confianza.'], ['Guiar con una meta clara que otros entiendan.', 'Revisar el modo de liderar si no hay acuerdo.'],
  ],
  [ // Copas
    ['Reconocer una emoción que acaba de aparecer.', 'Dar nombre a lo que cuesta expresar.'], ['Reciprocidad y atención entre dos personas.', 'Una expectativa no se ha hecho explícita.'],
    ['Encontrar apoyo en amistades y comunidad.', 'Revisar si hay espacio para cada voz en el grupo.'], ['Hacer una pausa antes de aceptar otra propuesta.', 'Volver a considerar una opción que habías pasado por alto.'],
    ['Dar lugar a una pérdida sin olvidar los apoyos presentes.', 'Reconocer una forma concreta de continuar.'], ['Un recuerdo permite retomar un vínculo.', 'Separar la nostalgia de lo que hoy necesitas.'],
    ['Distinguir deseos de opciones practicables.', 'Dar forma a una elección después de descartar posibilidades.'], ['Apartarse de una situación que ya no tiene sentido.', 'Nombrar qué te hace permanecer.'],
    ['Valorar el disfrute que ya está a tu alcance.', 'Reconocer si una meta cumplida dejó otra necesidad abierta.'], ['El cuidado mutuo sostiene un momento compartido.', 'Revisar la imagen de armonía frente a lo que ocurre.'],
    ['Recibir o expresar una emoción con curiosidad.', 'Escuchar el sentimiento antes de reaccionar.'], ['Acercarse con una propuesta afectiva clara.', 'Distinguir lo que imaginas de lo que puedes ofrecer.'],
    ['Escuchar con empatía y cuidar tus propios límites.', 'Separar tus necesidades de las emociones de otros.'], ['Dar espacio a una emoción sin que dirija todo el diálogo.', 'Nombrar lo que has intentado contener.'],
  ],
  [ // Espadas
    ['Nombrar con precisión un tema que parecía confuso.', 'Comprobar que la claridad no sea precipitación.'], ['Dos opciones requieren un criterio para decidir.', 'Reconocer qué información falta para elegir.'],
    ['Reconocer una conversación o noticia dolorosa.', 'Dar tiempo para procesar una decepción.'], ['Recuperar perspectiva mediante descanso y silencio.', 'La pausa se alarga o se interrumpe antes de ayudar.'],
    ['Preguntar qué cuesta ganar una discusión.', 'Reparar el daño después del conflicto.'], ['Moverse hacia un contexto con menos fricción.', 'Descubrir qué asunto se arrastra a la siguiente etapa.'],
    ['Revisar qué información se guarda y por qué.', 'Recuperar confianza mediante transparencia.'], ['Buscar una opción dentro de límites concretos.', 'Distinguir un límite real de una suposición.'],
    ['Identificar un pensamiento que vuelve una y otra vez.', 'Compartir con alguien lo que parecía difícil decir.'], ['Aceptar el cierre de una estrategia agotada.', 'Revisar qué queda abierto tras una ruptura.'],
    ['Hacer preguntas antes de divulgar una conclusión.', 'Comprobar información que todavía no puedes confirmar.'], ['Abordar un tema directo con un propósito claro.', 'Dejar margen para escuchar antes de precipitar la respuesta.'],
    ['Expresar un límite con palabras precisas.', 'Diferenciar franqueza de distancia innecesaria.'], ['Decidir con un criterio que puedas explicar.', 'Revisar cómo se ejerce la autoridad en el diálogo.'],
  ],
  [ // Oros
    ['Reconocer un recurso que puede cultivarse.', 'Probar si la oportunidad tiene condiciones realistas.'], ['Equilibrar dos tareas con tiempo y recursos limitados.', 'Rehacer prioridades si mantener todo ya no funciona.'],
    ['Valorar el trabajo compartido y el oficio de cada persona.', 'Aclarar quién aporta qué al trabajo común.'], ['Proteger un recurso y observar qué te cuesta compartir.', 'Distinguir la seguridad de la rigidez.'],
    ['Reconocer una necesidad práctica y buscar apoyo.', 'Revisar un recurso que empiezas a recuperar.'], ['Conversar sobre el equilibrio entre dar y recibir.', 'Poner por escrito una condición poco clara de intercambio.'],
    ['Evaluar los resultados de una práctica sostenida.', 'Ajustar el esfuerzo si el avance no se puede observar.'], ['Mejorar una habilidad con atención a los detalles.', 'Cambiar la práctica si la repetición ya no enseña.'],
    ['Reconocer la autonomía que produce un esfuerzo constante.', 'Revisar qué apoyo hace posible esa autonomía.'], ['Observar cómo se sostienen los recursos de un grupo.', 'Hablar de prioridades cuando hay intereses distintos.'],
    ['Convertir curiosidad en una prueba concreta.', 'Dividir un proyecto para poder empezarlo.'], ['Mantener un compromiso mediante un ritmo realista.', 'Revisar una rutina que se volvió inflexible.'],
    ['Cuidar lo cotidiano y reconocer tus límites materiales.', 'Repartir tareas de cuidado que se concentraron en una persona.'], ['Administrar recursos con acuerdos previsibles.', 'Revisar si el control de recursos reduce la reciprocidad.'],
  ],
] as const;

export const TAROT_DECK: readonly TarotCard[] = [
  ...MAJORS.map(([name, en, up, rev], i) => ({ id: `m${i}`, num: i, name, en, up, rev })),
  ...SUITS.flatMap(([suitEs, suitEn], si) => RANKS.map(([rankEs, rankEn], ri) => {
    const [up, rev] = minorMeanings[si][ri];
    return { id: `s${si}r${ri}`, num: 22 + si * 14 + ri, name: `${rankEs} de ${suitEs}`, en: `${rankEn} of ${suitEn}`, up, rev };
  })),
];
