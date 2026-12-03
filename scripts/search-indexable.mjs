const privateRoots = [
  '/admin', '/api', '/chat', '/chat-privado', '/chats', '/messages', '/account', '/cuenta',
  '/configuracion', '/settings', '/verification', '/verificacion', '/private-album', '/album-privado',
  '/perfil', '/matches', '/likes', '/para-ti', '/descubrir', '/guardados', '/albumes', '/premium',
  '/onboarding', '/registro/completar', '/iniciar-sesion', '/recuperar', '/verificar-email',
  '/bloqueados', '/reportes', '/usuario', '/citas', '/me', '/invitar', '/stories', '/blog',
  '/gifts/s', '/gifts/amigo-secreto/e', '/gifts/ai-music', '/gifts/ai-video', '/gifts/temas',
];

export function isIndexablePath(pathname) {
  const path = decodeURIComponent(pathname).toLowerCase();
  return !privateRoots.some((root) => path === root || path.startsWith(root + '/'));
}
