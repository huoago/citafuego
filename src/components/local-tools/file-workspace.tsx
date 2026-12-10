'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { downloadBlob, sizeLabel, type LocalOutput, type LocalProgress } from '@/lib/local-tools/shared';
import styles from './tools.module.css';

const nextFrame = () => new Promise<void>(resolve => window.setTimeout(resolve, 0));
const mib = 1024 ** 2;

export type FileJob = {
  minimum?: number;
  together?: boolean;
  cancelable?: boolean;
  run: (files: File[], report: LocalProgress, signal: AbortSignal) => Promise<LocalOutput[]>;
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo completar la operación.';
}

export function FileWorkspace({ accept, fileHint, job, children, text, maxSize = 100 }: {
  accept: string;
  fileHint: string;
  job: FileJob;
  children: ReactNode;
  text?: { value: string; update: (value: string) => void };
  maxSize?: number;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<LocalOutput[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ fraction: number; stage: string; remaining?: number }>();
  const [packing, setPacking] = useState(false);
  const [started, setStarted] = useState(false);
  const [zipError, setZipError] = useState('');
  const busy = !!progress || packing;
  const minimum = job.minimum ?? 1;
  const hasInput = files.length >= minimum || (!!text?.value.trim() && files.length === 0);

  useEffect(() => () => active.current?.abort(), []);

  function addFiles(incoming: File[]) {
    if (!incoming.length || busy) return;
    const accepted = accept.toLowerCase().split(',');
    const next = [...files];
    let bytes = next.reduce((sum, file) => sum + file.size, 0);
    const rejected: string[] = [];
    for (const file of incoming) {
      const name = file.name.toLowerCase();
      const mime = file.type.toLowerCase();
      const supported = accepted.some(type => type.startsWith('.') ? name.endsWith(type) : mime === type);
      if (!supported || file.size === 0 || file.size > maxSize * mib) {
        rejected.push(`${file.name}: formato incompatible, archivo vacío o mayor de ${maxSize} MB.`);
        continue;
      }
      if (next.length >= 50 || bytes + file.size > 250 * mib) {
        rejected.push(`${file.name}: el lote admite hasta 50 archivos y 250 MB en total.`);
        continue;
      }
      next.push(file);
      bytes += file.size;
    }
    setFiles(next);
    setUploadErrors(rejected);
    if (next.length !== files.length) {
      setResults([]);
      setErrors([]);
      setStarted(false);
      setZipError('');
    }
  }

  useEffect(() => {
    function paste(event: ClipboardEvent) {
      if (busy) return;
      const pasted = Array.from(event.clipboardData?.files ?? []);
      if (pasted.length) {
        event.preventDefault();
        addFiles(pasted);
      }
    }
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  });

  function updateQueue(queue: File[]) {
    setFiles(queue);
    setResults([]);
    setErrors([]);
    setStarted(false);
    setZipError('');
  }

  function move(index: number, by: number) {
    const reordered = [...files];
    [reordered[index], reordered[index + by]] = [reordered[index + by], reordered[index]];
    updateQueue(reordered);
  }

  async function run() {
    if (!hasInput || busy || active.current) return;
    setResults([]);
    setErrors([]);
    setZipError('');
    setStarted(true);
    const outputs: LocalOutput[] = [];
    const failures: string[] = [];
    const start = performance.now();
    const selected = files.length ? files : [new File([text?.value ?? ''], 'texto.txt', { type: 'text/plain' })];
    if (selected.some(file => file.size > maxSize * mib)) {
      setErrors([`El texto supera el límite de ${maxSize} MB.`]);
      return;
    }
    const groups = job.together ? [selected] : selected.map(file => [file]);
    const total = groups.reduce((sum, group) => sum + group.reduce((weight, file) => weight + Math.max(1, file.size), 0), 0);
    const controller = new AbortController();
    active.current = controller;
    let completed = 0;
    setProgress({ fraction: 0, stage: 'Preparando los archivos' });
    try {
      for (const group of groups) {
        if (controller.signal.aborted) break;
        const weight = group.reduce((sum, file) => sum + Math.max(1, file.size), 0);
        function report(relative: number, stage: string) {
          const fraction = Math.min((completed + relative * weight) / total, 1);
          const elapsed = (performance.now() - start) / 1000;
          const remaining = fraction >= 0.03 && elapsed > 0.6 ? Math.ceil(elapsed * (1 - fraction) / fraction) : undefined;
          setProgress({ fraction, stage, remaining });
        }
        report(0, group.length === 1 ? group[0].name : 'Procesando el lote');
        await nextFrame();
        try {
          outputs.push(...await job.run(group, report, controller.signal));
        } catch (error) {
          if (controller.signal.aborted) break;
          const prefix = group.length === 1 ? `${group[0].name}: ` : '';
          failures.push(prefix + errorMessage(error));
        }
        completed += weight;
      }
      setResults(outputs);
      setErrors(failures);
      if (controller.signal.aborted && !outputs.length && !failures.length) setStarted(false);
    } finally {
      active.current = null;
      setProgress(undefined);
    }
  }

  async function zip() {
    if (!results.length || busy) return;
    setPacking(true);
    setZipError('');
    try {
      const { default: JSZip } = await import('jszip');
      const archive = new JSZip();
      const taken = new Set<string>();
      for (const output of results) {
        const safeName = output.name.replace(/[/\\\u0000-\u001f]/g, '_');
        const dot = safeName.lastIndexOf('.');
        const base = dot > 0 ? safeName.slice(0, dot) : safeName;
        const extension = dot > 0 ? safeName.slice(dot) : '';
        let name = safeName;
        let version = 2;
        while (taken.has(name.toLowerCase())) name = `${base}-${version++}${extension}`;
        taken.add(name.toLowerCase());
        archive.file(name, output.blob);
      }
      const blob = await archive.generateAsync({ type: 'blob', compression: 'STORE' }, info => {
        setProgress({ fraction: info.percent / 100, stage: 'Creando el ZIP' });
      });
      downloadBlob({ name: 'citafuego-archivos.zip', blob });
    } catch (error) {
      setZipError(errorMessage(error));
    } finally {
      setPacking(false);
      setProgress(undefined);
    }
  }

  return <section className={styles.workspace} aria-label="Área de conversión">
    <fieldset className={styles.options} disabled={busy}>{children}</fieldset>
    {text && <label className={styles.textEntry}>Pega o escribe texto
      <textarea value={text.value} disabled={busy || files.length > 0} rows={7}
        placeholder={files.length ? 'Quita los archivos para escribir aquí.' : 'Pega o escribe el contenido aquí…'}
        onChange={event => { text.update(event.target.value); updateQueue([]); }}/>
    </label>}
    <div className={styles.dropzone} data-dragging={dragging} data-busy={busy}
      onDragOver={event => {
        event.preventDefault();
        if (!busy && event.dataTransfer.types.includes('Files')) setDragging(true);
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        addFiles(Array.from(event.dataTransfer.files));
      }}>
      <span className={styles.dropIcon}><InterfaceIcon name="file"/></span>
      <strong>Arrastra tus archivos aquí</strong>
      <span id={id}>{fileHint} · Hasta {maxSize} MB por archivo</span>
      <button type="button" className={styles.action} disabled={busy} aria-describedby={id} onClick={() => input.current?.click()}>Elegir archivos</button>
      <span>También puedes pegar archivos con Ctrl+V o ⌘+V.</span>
      <input ref={input} type="file" accept={accept} multiple hidden onChange={event => {
        addFiles(Array.from(event.target.files ?? []));
        event.target.value = '';
      }}/>
    </div>
    {uploadErrors.length > 0 && <ul className={styles.errors} role="alert">{uploadErrors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
    {files.length > 0 && <ul className={styles.queue} aria-label="Archivos seleccionados">
      {files.map((file, index) => <li key={index}>
        <div><strong>{file.name}</strong><small>{sizeLabel(file.size)}</small></div>
        <div className={styles.rowActions}>
          {job.together && <>
            <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Subir ${file.name}`}>↑</button>
            <button type="button" disabled={busy || index === files.length - 1} onClick={() => move(index, 1)} aria-label={`Bajar ${file.name}`}>↓</button>
          </>}
          <button type="button" disabled={busy} onClick={() => updateQueue(files.filter((_, i) => index !== i))} aria-label={`Quitar ${file.name}`}>Quitar</button>
        </div>
      </li>)}
    </ul>}
    <div className={styles.controls}>
      <button type="button" className={styles.action} disabled={!hasInput || busy} onClick={run}>Procesar en mi dispositivo</button>
      {job.cancelable && progress && !packing && <button type="button" className={styles.secondary} onClick={() => active.current?.abort()}>Cancelar conversión</button>}
      {files.length > 0 && <button type="button" className={styles.secondary} disabled={busy} onClick={() => { updateQueue([]); setUploadErrors([]); }}>Vaciar lista</button>}
      {minimum > 1 && !hasInput && <small>Selecciona al menos {minimum} archivos.</small>}
    </div>
    {progress && <div className={styles.progress} role="status">
      <label htmlFor={id + '-progress'}>{progress.stage} · {Math.round(progress.fraction * 100)} %</label>
      <progress id={id + '-progress'} max={1} value={progress.fraction}/>
      {!packing && progress.fraction < 1 && <small>{progress.remaining === undefined ? 'Calculando el tiempo restante…' : `Tiempo restante aproximado: ${progress.remaining} s`}</small>}
    </div>}
    {errors.length > 0 && <ul className={styles.errors} role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
    {zipError && <p className={styles.errors} role="alert">{zipError}</p>}
    {started && !busy && results.length > 0 && <section className={styles.results} aria-label="Archivos listos">
      <div className={styles.controls}>
        <strong role="status">Archivos listos ({results.length})</strong>
        <button type="button" className={styles.secondary} onClick={zip}>Descargar ZIP</button>
      </div>
      <ul className={styles.queue}>{results.map((result, index) => <li key={index}>
        <div><strong>{result.name}</strong><small>{sizeLabel(result.blob.size)}{result.note && ` · ${result.note}`}</small></div>
        <button type="button" className={styles.secondary} onClick={() => downloadBlob(result)}>Descargar</button>
      </li>)}</ul>
    </section>}
  </section>;
}
