export type CityEntry = { slug: string; name: string; phase: 1 | 2; districts: string[] };

export const CITIES: CityEntry[] = [
  {
    slug: 'lima',
    name: 'Lima Metropolitana',
    phase: 1,
    districts: [
      'Miraflores','San Isidro','Barranco','Santiago de Surco','San Borja','Lince','Jesús María','La Molina','Magdalena del Mar','Pueblo Libre','San Miguel','Surquillo','Los Olivos','Comas','Ate','Chorrillos','San Juan de Miraflores','Villa El Salvador','Villa María del Triunfo','San Juan de Lurigancho','Lima Cercado','Rímac','Breña','La Victoria',
    ],
  },
  {
    slug: 'callao',
    name: 'Callao',
    phase: 1,
    districts: ['Callao Cercado','La Punta','Bellavista','La Perla','Carmen de la Legua','Ventanilla','Mi Perú'],
  },
  { slug: 'arequipa', name: 'Arequipa', phase: 2, districts: ['Arequipa Cercado','Cayma','Yanahuara','Cerro Colorado','Paucarpata','Miraflores (Arequipa)','José Luis Bustamante y Rivero','Socabaya'] },
  { slug: 'cusco', name: 'Cusco', phase: 2, districts: ['Cusco Cercado','San Sebastián','San Jerónimo','Wanchaq','Santiago'] },
  { slug: 'trujillo', name: 'Trujillo', phase: 2, districts: ['Trujillo Cercado','Víctor Larco Herrera','La Esperanza','El Porvenir','Florencia de Mora','Moche','Huanchaco'] },
  { slug: 'chiclayo', name: 'Chiclayo', phase: 2, districts: ['Chiclayo Cercado','La Victoria (Chiclayo)','José Leonardo Ortiz'] },
  { slug: 'piura', name: 'Piura', phase: 2, districts: ['Piura Cercado','Castilla','Veintiséis de Octubre'] },
  { slug: 'ica', name: 'Ica', phase: 2, districts: ['Ica Cercado','Parcona','La Tinguiña','Subtanjalla'] },
  { slug: 'huancayo', name: 'Huancayo', phase: 2, districts: ['Huancayo Cercado','El Tambo','Chilca'] },
  { slug: 'tacna', name: 'Tacna', phase: 2, districts: ['Tacna Cercado','Alto de la Alianza','Ciudad Nueva','Pocollay'] },
  { slug: 'cajamarca', name: 'Cajamarca', phase: 2, districts: ['Cajamarca Cercado','Baños del Inca'] },
  { slug: 'puno', name: 'Puno', phase: 2, districts: ['Puno Cercado','Juliaca'] },
  { slug: 'huaraz', name: 'Huaraz', phase: 2, districts: ['Huaraz Cercado','Independencia (Huaraz)'] },
  { slug: 'chimbote', name: 'Chimbote', phase: 2, districts: ['Chimbote','Nuevo Chimbote'] },
  { slug: 'iquitos', name: 'Iquitos', phase: 2, districts: ['Iquitos Cercado','Punchana','Belén'] },
  { slug: 'tarapoto', name: 'Tarapoto', phase: 2, districts: ['Tarapoto','La Banda de Shilcayo','Morales'] },
  { slug: 'pucallpa', name: 'Pucallpa', phase: 2, districts: ['Callería','Yarinacocha','Manantay'] },
  { slug: 'moquegua', name: 'Moquegua', phase: 2, districts: ['Moquegua Cercado','Samegua'] },
  { slug: 'puerto-maldonado', name: 'Puerto Maldonado', phase: 2, districts: ['Tambopata'] },
  { slug: 'tumbes', name: 'Tumbes', phase: 2, districts: ['Tumbes Cercado','Corrales'] },
];

export function cityBySlug(slug: string): CityEntry | undefined {
  return CITIES.find((city) => city.slug === slug);
}

export function districtSlug(name: string): string {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
