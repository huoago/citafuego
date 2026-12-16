export const profilesEnabled = process.env.NEXT_PUBLIC_PROFILES_ENABLED === 'true';

const profilePages = [
  '/explorar', '/registro', '/crear-perfil', '/perfiles-destacados', '/favoritos', '/ciudades',
  '/lima', '/callao', '/peru', '/arequipa', '/cusco', '/trujillo', '/boost', '/invite',
  '/descubrir', '/matches', '/chats', '/para-ti', '/historias', '/albumes', '/invitar', '/onboarding',
  '/blog', '/stories', '/citas', '/comunidad', '/azar', '/likes', '/guardados',
  '/blog-info', '/stories-info', '/premium-info', '/para-ti-info',
];

const profileApis = [
  '/api/profiles/public', '/api/profiles/favorite', '/api/discovery', '/api/auth/register',
  '/api/auth/account/register', '/api/auth/complete-registration',
];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some(prefix => path === prefix || path.startsWith(prefix + '/'));

export const isProfilePage = (path: string) => matches(path, profilePages);
export const isProfileApi = (path: string) => matches(path, profileApis);
