'use client';

import { useState } from 'react';
import type { AudioFormat } from '@/lib/local-tools/media';
import { FileWorkspace } from './file-workspace';
import styles from './tools.module.css';

type Format = AudioFormat | 'gif';
const videoAccept = '.mp4,.webm,.mov,video/mp4,video/webm,video/quicktime';
const audioAccept = '.wav,.mp3,.ogg,.opus,.m4a,.flac,audio/wav,audio/mpeg,audio/ogg,audio/flac,audio/mp4';

export function MediaConverter() {
  const [format, setFormat] = useState<Format>('mp3');
  const [start, setStart] = useState('0');
  const [seconds, setSeconds] = useState('5');
  const [width, setWidth] = useState(480);
  const [fps, setFps] = useState(12);
  const isGif = format === 'gif';

  return <FileWorkspace key={isGif ? 'video' : 'audio'} accept={isGif ? videoAccept : videoAccept + ',' + audioAccept}
    fileHint={isGif ? 'MP4, WebM o MOV' : 'WAV, MP3, OGG, M4A, FLAC o video'} maxSize={80} job={{
      cancelable: true,
      run: async ([file], report, signal) => {
        report(.01, 'Cargando el conversor');
        const { convertMedia } = await import('@/lib/local-tools/media');
        return [await convertMedia(file, format === 'gif' ? {
          format, start: Number(start), seconds: seconds.trim() ? Number(seconds) : NaN, width, fps,
        } : { format }, report, signal)];
      },
    }}>
    <label>Formato de salida<select value={format} onChange={event => setFormat(event.target.value as Format)}>
      <option value="mp3">MP3 · audio comprimido</option>
      <option value="wav">WAV · audio PCM</option>
      <option value="ogg">OGG · audio Opus</option>
      <option value="gif">GIF animado · video</option>
    </select></label>
    {isGif ? <>
      <label>Inicio (s)<input type="number" min="0" step=".1" value={start} onChange={event => setStart(event.target.value)}/></label>
      <label>Duración (s)<input type="number" min=".5" max="10" step=".1" value={seconds} onChange={event => setSeconds(event.target.value)}/></label>
      <label>Lado máximo<select value={width} onChange={event => setWidth(Number(event.target.value))}>
        {[320, 480, 640].map(value => <option key={value} value={value}>{value} px</option>)}
      </select></label>
      <label>Fotogramas por segundo<select value={fps} onChange={event => setFps(Number(event.target.value))}>
        {[8, 12, 16].map(value => <option key={value} value={value}>{value} fps</option>)}
      </select></label>
      <p className={styles.optionHint}>El GIF se repite en bucle y conserva la proporción del video. Duración máxima de 10 segundos.</p>
    </> : <p className={styles.optionHint}>Convierte un archivo de audio o extrae la pista principal de un video. Máximo 10 minutos. OGG requiere un navegador que pueda codificar Opus.</p>}
  </FileWorkspace>;
}
