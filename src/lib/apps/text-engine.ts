// Social/text app engines: art text (Unicode mapping), nicknames, baby/pet names.
// All browser-local, no paid AI.
export const ART_FONTS: readonly { name: string; map: (s: string) => string }[] = [
  { name: 'Negrita', map: (s) => s.replace(/[a-zA-Z0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 120237)) },
  { name: 'Cursiva', map: (s) => s.replace(/[a-zA-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 119899)) },
  { name: 'Circulada', map: (s) => s.replace(/[a-zA-Z0-9]/g, (c) => { const n = c.charCodeAt(0); return n >= 97 ? String.fromCharCode(n - 97 + 0x24d0) : n >= 65 ? String.fromCharCode(n - 65 + 0x24b6) : String.fromCharCode(n - 48 + 0x2460); }) },
  { name: 'Cuadrada', map: (s) => s.replace(/[a-zA-Z0-9]/g, (c) => { const n = c.charCodeAt(0); return n >= 97 ? String.fromCharCode(n - 97 + 0x1f150) : n >= 65 ? String.fromCharCode(n - 65 + 0x1f130) : String.fromCharCode(n - 48 + 0x1f100); }) },
  { name: 'Invertida', map: (s) => s.split('').reverse().join('') },
  { name: 'Subrayada', map: (s) => s.replace(/[a-zA-Z0-9]/g, (c) => c + '\u0332') },
  { name: 'Tachada', map: (s) => s.replace(/[a-zA-Z0-9]/g, (c) => c + '\u0336') },
];

export const SPECIAL_SYMBOLS: readonly { cat: string; chars: string }[] = [
  { cat: 'Corazones', chars: '❤️ 💖 💕 💘 💝 💗 💓 💔' },
  { cat: 'Flechas', chars: '➡️ ⬅️ ⬆️ ⬇️ ↖️ ↗️ ↘️ ↙️' },
  { cat: 'Estrellas', chars: '⭐ 🌟 ✨ 💫 ⚡ 🌠' },
  { cat: 'Caritas', chars: '😀 😂 😊 😍 🤩 😎 🥳 😴' },
  { cat: 'Símbolos', chars: '☀️ 🌙 ⭐ ⚡ ☁️ ❄️ 🔥 💧' },
  { cat: 'Comillas', chars: '« » “ ” ‘ ’ „ ‟' },
  { cat: 'Matemática', chars: '∞ ∑ π √ ≠ ≈ ≤ ≥ ± × ÷' },
  { cat: 'Música', chars: '♪ ♫ ♬ ♩ ♭ ♯' },
];

const NICK_ADJ = ['feliz','dulce','veloz','astuto','valiente','dorado','cósmico','loco','genial','sabio','mágico','tierno','épico','raro','zen','turbo','neón','lunar','salvaje','chic'] as const;
const NICK_NOUN = ['panda','tigre','zorro','koala','búho','fénix','cometa','cactus','dragón','lobo','gato','luna','estrella','rayo','mango','pulpo','ninja','pirata','unicornio','robot'] as const;
export function randomNickname(): string {
  const pick = <T,>(a: readonly T[]): T => { const b = new Uint32Array(1); crypto.getRandomValues(b); return a[b[0] % a.length]; };
  return `${pick(NICK_ADJ)}_${pick(NICK_NOUN)}${b0()}`;
}
function b0(): string { const b = new Uint32Array(1); crypto.getRandomValues(b); return String(b[0] % 100); }

export const BABY_NAMES: readonly { name: string; origin: string; meaning: string; lang: string }[] = [
  { name: 'Sofía', origin: 'Griego', meaning: 'Sabiduría', lang: 'es' },
  { name: 'Mateo', origin: 'Hebreo', meaning: 'Regalo de Dios', lang: 'es' },
  { name: 'Valentina', origin: 'Latín', meaning: 'Valiente', lang: 'es' },
  { name: 'Santiago', origin: 'Hebreo', meaning: 'El que sigue a Dios', lang: 'es' },
  { name: 'Camila', origin: 'Latín', meaning: 'Joven ceremonial', lang: 'es' },
  { name: 'Sebastián', origin: 'Griego', meaning: 'Venerable', lang: 'es' },
  { name: 'Isabella', origin: 'Hebreo', meaning: 'Promesa de Dios', lang: 'es' },
  { name: 'Diego', origin: 'Español', meaning: 'El que enseña', lang: 'es' },
  { name: 'Emma', origin: 'Germánico', meaning: 'Universal', lang: 'es' },
  { name: 'Lucas', origin: 'Latín', meaning: 'Luminoso', lang: 'es' },
  { name: 'Mía', origin: 'Latín', meaning: 'Mía', lang: 'es' },
  { name: 'Nicolás', origin: 'Griego', meaning: 'Victoria del pueblo', lang: 'es' },
  { name: 'Li Wei', origin: 'Chino', meaning: 'Gran poder', lang: 'zh' },
  { name: 'Mei', origin: 'Chino', meaning: 'Hermosa', lang: 'zh' },
  { name: 'Hana', origin: 'Japonés', meaning: 'Flor', lang: 'ja' },
  { name: 'Pedro', origin: 'Griego', meaning: 'Piedra', lang: 'pt' },
  { name: 'Ana', origin: 'Hebreo', meaning: 'Gracia', lang: 'pt' },
  { name: 'Emily', origin: 'Latín', meaning: 'Rival', lang: 'en' },
  { name: 'Oliver', origin: 'Latín', meaning: 'Olivo', lang: 'en' },
  { name: 'Chloe', origin: 'Griego', meaning: 'Brote verde', lang: 'en' },
];

export const PET_NAMES: readonly { name: string; for: string; lang: string }[] = [
  { name: 'Luna', for: 'Gato', lang: 'es' },
  { name: 'Max', for: 'Perro', lang: 'es' },
  { name: 'Coco', for: 'Conejo', lang: 'es' },
  { name: 'Nala', for: 'Gato', lang: 'es' },
  { name: 'Rocky', for: 'Perro', lang: 'es' },
  { name: 'Milo', for: 'Hámster', lang: 'es' },
  { name: 'Polo', for: 'Pingüino', lang: 'es' },
  { name: 'Kiwi', for: 'Loro', lang: 'es' },
  { name: 'Simba', for: 'Perro', lang: 'es' },
  { name: 'Bella', for: 'Gato', lang: 'es' },
  { name: 'Toby', for: 'Perro', lang: 'es' },
  { name: 'Mango', for: 'Perico', lang: 'es' },
  { name: 'Oreo', for: 'Conejo', lang: 'es' },
  { name: 'Pelusa', for: 'Gato', lang: 'es' },
  { name: 'Rex', for: 'Perro', lang: 'es' },
];
