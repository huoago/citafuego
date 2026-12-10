import {
  FLAC, MP3, MP4, OGG, QTFF, WAVE, WEBM, BlobSource, BufferTarget, CanvasSink, Conversion, Input,
  Mp3OutputFormat, OggOutputFormat, Output, Quality, WavOutputFormat, canEncodeAudio,
} from 'mediabunny';
import { canvas2d, stem, type LocalOutput, type LocalProgress } from './shared';

export type AudioFormat = 'mp3' | 'wav' | 'ogg';
type GifOptions = { format: 'gif'; start: number; seconds: number; width: number; fps: number };
export type MediaOptions = { format: AudioFormat } | GifOptions;
const audioTypes = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' } as const;
const localFormats = [MP4, WEBM, QTFF, MP3, WAVE, OGG, FLAC];

async function toAudio(input: Input, format: AudioFormat, report: LocalProgress, signal: AbortSignal) {
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error('El archivo no tiene una pista de audio.');
  const duration = await track.computeDuration() - await track.getFirstTimestamp();
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('No se pudo determinar la duración del audio.');
  if (duration > 600) throw new Error('La pista de audio supera el máximo de 10 minutos.');
  if (!await track.canDecode()) throw new Error('Este navegador no puede leer el códec de audio del archivo.');

  if (format === 'mp3' && !await canEncodeAudio('mp3')) {
    Object.defineProperty(globalThis, Symbol.for('@mediabunny/mp3-encoder:workerUrl'), {
      value: '/media-runtime/mediabunny-mp3-encoder.worker.js', configurable: true,
    });
    const { registerMp3Encoder } = await import('@mediabunny/mp3-encoder');
    // Check again because another component may already have loaded the encoder.
    if (!await canEncodeAudio('mp3')) registerMp3Encoder();
  }
  if (format === 'ogg' && !await canEncodeAudio('opus')) {
    throw new Error('Este navegador no puede generar OGG (Opus). Prueba en un navegador compatible con WebCodecs o elige WAV.');
  }

  const target = new BufferTarget();
  const container = format === 'mp3' ? new Mp3OutputFormat() : format === 'ogg' ? new OggOutputFormat() : new WavOutputFormat();
  const codec = format === 'wav' ? 'pcm-s16' : format === 'ogg' ? 'opus' : 'mp3';
  const output = new Output({ format: container, target });
  const conversion = await Conversion.init({
    input, output, tracks: 'primary', video: { discard: true },
    audio: { codec, quality: new Quality('high'), numberOfChannels: Math.min(2, await track.getNumberOfChannels()) },
    tags: {}, showWarnings: false,
  });
  if (!conversion.isValid) throw new Error('No se pudo preparar el audio. Prueba con otro formato o navegador.');
  signal.throwIfAborted();
  const abort = () => { void conversion.cancel().catch(() => {}); };
  signal.addEventListener('abort', abort, { once: true });
  try {
    conversion.onProgress = fraction => report(.08 + fraction * .91, 'Convirtiendo audio');
    await conversion.execute();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw new Error('El conversor no generó datos de audio.');
    return new Blob([target.buffer], { type: audioTypes[format] });
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

async function toGif(input: Input, options: GifOptions, report: LocalProgress, signal: AbortSignal) {
  const { start, seconds, width, fps } = options;
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(seconds) || seconds < .5 || seconds > 10) {
    throw new Error('Elige un inicio válido y una duración de 0,5 a 10 segundos.');
  }
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error('El archivo no tiene una pista de video.');
  if (!await track.canDecode()) throw new Error('El navegador no puede leer este códec de video. Prueba con MP4 (H.264) o WebM.');
  const first = await track.getFirstTimestamp();
  const segmentStart = first + start;
  const duration = Math.min(seconds, await track.computeDuration() - segmentStart);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('El inicio del clip está fuera del video.');

  const sourceWidth = await track.getDisplayWidth(), sourceHeight = await track.getDisplayHeight();
  const scale = Math.min(1, width / Math.max(sourceWidth, sourceHeight));
  const outWidth = Math.max(1, Math.round(sourceWidth * scale)), outHeight = Math.max(1, Math.round(sourceHeight * scale));
  const { canvas, context } = canvas2d(outWidth, outHeight, true);
  try {
    const { GIFEncoder, applyPalette, quantize } = await import('gifenc');
    const gif = GIFEncoder();
    const sink = new CanvasSink(track, { width: outWidth, height: outHeight, fit: 'contain' });
    const frames = Math.ceil(duration * fps);
    const timestamps = Array.from({ length: frames }, (_, index) => segmentStart + index / fps);
    let index = 0;
    for await (const frame of sink.canvasesAtTimestamps(timestamps)) {
      signal.throwIfAborted();
      if (!frame) throw new Error('No se pudo leer uno de los fotogramas del clip.');
      context.drawImage(frame.canvas, 0, 0);
      const data = context.getImageData(0, 0, outWidth, outHeight).data;
      const palette = quantize(data, 256);
      const startTime = Math.round(index * 100 / fps);
      const endTime = Math.round(Math.min(duration, (index + 1) / fps) * 100);
      gif.writeFrame(applyPalette(data, palette), outWidth, outHeight, { palette, delay: Math.max(1, endTime - startTime) * 10, repeat: 0 });
      report(.08 + (++index / frames) * .91, `Fotograma ${index} de ${frames}`);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    if (!index) throw new Error('El clip no contiene fotogramas.');
    gif.finish();
    return new Blob([gif.bytes()], { type: 'image/gif' });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function convertMedia(file: File, options: MediaOptions, report: LocalProgress, signal: AbortSignal): Promise<LocalOutput> {
  const input = new Input({ source: new BlobSource(file), formats: localFormats });
  try {
    report(.02, 'Leyendo el archivo');
    signal.throwIfAborted();
    const blob = await (options.format === 'gif' ? toGif(input, options, report, signal) : toAudio(input, options.format, report, signal));
    signal.throwIfAborted();
    return { name: `${stem(file.name)}.${options.format}`, blob };
  } finally {
    input.dispose();
  }
}
