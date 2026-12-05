'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSiteLanguage } from '@/components/site-language';
import { birthDateMax, birthDateMin } from '@/lib/astro/birth-input';
import { arrangeLiuYao } from '@/lib/astro/liu-yao';
import { meiHuaByDate, meiHuaByNumbers } from '@/lib/astro/mei-hua';
import { hexagramFor, tossSixLines, type Line } from '@/lib/astro/iching';
import { yarrowCast } from '@/lib/astro/yarrow';
import { useAstroBrowserReady } from './birth-fields';

const read = (form: FormData, field: string) => String(form.get(field) ?? '');
const chineseDigits = ['初','二','三','四','五','上'];
const coinNames = { 6:'老阴 → 阳', 7:'少阳', 8:'少阴', 9:'老阳 → 阴' };
const meiRelations = {
  same:['体用比和','Mismo elemento'], bodyGenerates:['体生用','El cuerpo genera la aplicación'], useGenerates:['用生体','La aplicación genera el cuerpo'],
  bodyControls:['体克用','El cuerpo controla la aplicación'], useControls:['用克体','La aplicación controla el cuerpo'],
};
type Hexagram = ReturnType<typeof hexagramFor>;
type Chart = ReturnType<typeof arrangeLiuYao>;
type MeiChart = ReturnType<typeof meiHuaByNumbers> & {lunar?: ReturnType<typeof meiHuaByDate>['lunar']};
type Method = 'coins' | 'yarrow' | 'manual';

function useCopy() {
  const zh = useSiteLanguage() === 'zh';
  return { zh, t:(chinese: string, spanish: string) => zh ? chinese : spanish };
}

function CalendarFields({ t }: { t: ReturnType<typeof useCopy>['t'] }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  return <div className="astroFields oracleCalendarFields">
    <label>{t('排盘日期（UTC+08:00）','Fecha de consulta (UTC+08:00)')}
      <input name="date" type="date" min={birthDateMin} max={birthDateMax} value={date} required onChange={e => setDate(e.target.value)}/></label>
    <label>{t('排盘时间（UTC+08:00）','Hora de consulta (UTC+08:00)')}
      <input name="time" type="time" value={time} required onChange={e => setTime(e.target.value)}/></label>
    <button type="button" className="ghostButton" onClick={() => {
      const now = new Date(Date.now() + 8 * 3_600_000).toISOString();
      setDate(now.slice(0,10)); setTime(now.slice(11,16));
    }}>
      {t('用当前时间','Usar la hora actual')}
    </button>
  </div>;
}

function HexCard({ item, label, moving, zh }: { item: Hexagram; label: string; moving?: number[]; zh: boolean }) {
  return <article className="astroReadingCard oracleHexCard">
    <h3>{label}</h3>
    <div aria-hidden="true" className="oracleHexLines">{Array.from(item.pattern).map((bit, i) => (
      <div className="oracleHexLine" data-yang={bit === '1'} data-moving={moving?.includes(i + 1)} key={i}><span/><span/></div>
    )).reverse()}</div>
    <p><strong>{item.number}. <span lang="zh-Hant">{item.chinese}</span></strong>{!zh && ` · ${item.name}`}</p>
    <small>{zh ? '上卦' : 'Superior'} {item.upper.symbol} <span lang="zh-Hant">{item.upper.zh}</span> · {zh ? '下卦' : 'Inferior'} {item.lower.symbol} <span lang="zh-Hant">{item.lower.zh}</span></small>
  </article>;
}

function saveExample(kind: 'liu-yao' | 'mei-hua', record: object) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify({version:1,kind,...record},null,2)], {type:'application/json;charset=utf-8'}));
  link.href = url;
  link.download = `citafuego-${kind}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url),1000);
}

function LineData({ data }: { data: Chart['rows'][number]['changed'] }) {
  return data ? <span lang="zh-Hant">{data.relation} {data.stem}{data.branch}{data.element}</span> : '—';
}

export function LiuYaoTool() {
  const { zh, t } = useCopy();
  const ready = useAstroBrowserReady();
  const [method, setMethod] = useState<Method>('coins');
  const [values, setValues] = useState<Line[]>([7,7,7,7,7,7]);
  const [result, setResult] = useState<{chart:Chart; input:Line[]; method:Method; date:string; time:string; trace?:ReturnType<typeof yarrowCast>['details']}>();
  const [error, setError] = useState(false);
  const moving = result?.chart.rows.filter(row => row.changed).map(row => row.position);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(false);
    const form = new FormData(event.currentTarget);
    const date = read(form,'date'); const time = read(form,'time');
    try {
      const yarrow = method === 'yarrow' ? yarrowCast() : undefined;
      const input = method === 'manual' ? values.slice() : (yarrow?.toss ?? tossSixLines()).lines;
      setResult({chart:arrangeLiuYao(input,date,time), input, method, date, time, trace:yarrow?.details});
    } catch { setResult(undefined); setError(true); }
  }

  return <div lang={zh ? 'zh-Hans' : 'es'}>
    <form className="astroForm" inert={!ready} onSubmit={calculate}>
      <CalendarFields t={t}/>
      <label className="astroField oracleMethod">{t('起卦方式','Método de consulta')}
        <select value={method} onChange={e => setMethod(e.target.value as Method)}>
          <option value="coins">{t('三枚铜钱','Tres monedas')}</option>
          <option value="yarrow">{t('蓍草三变法','Tallos de milenrama')}</option>
          <option value="manual">{t('手工录入六爻','Introducir las seis líneas')}</option>
        </select></label>
      {method === 'manual' && <fieldset><legend>{t('从下往上填写','Introduce las líneas de abajo arriba')}</legend><div className="astroFields">
        {values.map((value,i) => <label key={i}>{t(`${chineseDigits[i]}爻`,`Línea ${i + 1}`)}
          <select value={value} onChange={e => {const next = Number(e.target.value) as Line; setValues(values.map((old, j) => j === i ? next : old));}}>
            {([6,7,8,9] as const).map(v => <option value={v} key={v}>{v} {zh && coinNames[v]}</option>)}
          </select></label>)}
      </div></fieldset>}
      <button type="submit" className="ctaButton">{t('生成六爻卦盘','Generar carta Liu Yao')}</button>
    </form>
    {error && <p role="alert" className="astroError">{t('请检查日期、时间和爻值。','Comprueba la fecha, la hora y los valores de las líneas.')}</p>}
    {result && <section className="astroResult" aria-labelledby="liu-yao-output">
      <h2 id="liu-yao-output">{t('六爻排盘结果','Resultado de Liu Yao')}</h2>
      <p>{result.date} {result.time} UTC+08:00 · <span lang="zh-Hant">{result.chart.year}年 {result.chart.month}月 {result.chart.day}日</span> · {t('旬空','Vacío xun')} <span lang="zh-Hant">{result.chart.empty}</span></p>
      <p>{t('本卦卦宫','Palacio del hexagrama principal')} <span lang="zh-Hant">{result.chart.palace.native.lower.zh}{result.chart.palaceElement} · {result.chart.palace.stage}</span> · {t('爻值自下而上','Líneas de abajo arriba')} {result.input.join(' · ')}</p>
      <div className="oracleHexGrid">
        <HexCard item={result.chart.main} label={t('本卦','Principal')} moving={moving} zh={zh}/>
        <HexCard item={result.chart.changed} label={t('变卦','Resultante')} zh={zh}/>
      </div>
      <div className="oracleTableWrap" tabIndex={0} role="region" aria-label={t('六爻排盘表','Tabla del hexagrama')}>
        <table className="astroTable oracleTable">
          <thead><tr>{[t('爻位','Línea'),t('六神','Seis espíritus'),t('本卦纳甲 / 世应','Principal / posición'),t('动爻所变','Línea transformada'),t('伏神','Oculto'),t('空 / 冲','Vacío / oposición')].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{[...result.chart.rows].reverse().map(row => <tr key={row.position}>
            <th scope="row">{zh ? `${chineseDigits[row.position - 1]}爻` : row.position} · {row.value}</th>
            <td lang="zh-Hant">{row.spirit}</td><td><LineData data={row}/> <span lang="zh-Hant">{row.seat}</span></td>
            <td><LineData data={row.changed}/></td><td><LineData data={row.hidden}/></td>
            <td>{[row.empty && t('空','Vacío'),row.monthBreak && t('月破','Oposición al mes'),row.dayOpposition && t('日冲','Oposición al día')].filter(Boolean).join(' · ') || '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {result.trace && <details className="astroAspects"><summary>{t('展开蓍草十八变记录','Ver las 18 operaciones de milenrama')}</summary>
        <ol>{result.trace.map((line, i) => <li key={i}><strong>{t(`第 ${i + 1} 爻`,`Línea ${i + 1}`)} · {line.value}</strong>
          <ul>{line.changes.map((row,j) => <li key={j}>{row.stalks} → {row.left} + {row.right} → {t('挂一，两堆余数','Retirar uno; restos')} {row.leftRemainder} + {row.rightRemainder} → {row.remaining}</li>)}</ul>
        </li>)}</ol>
      </details>}
      <details className="astroAspects"><summary>{t('读盘术语','Glosario de la carta')}</summary>
        <dl><dt>{t('世 / 应','世 / 應 · Posiciones')}</dt><dd>{t('由本卦在八宫中的次序确定，两者相隔三爻。','Su lugar depende del orden en el palacio. Hay tres líneas de distancia entre ellos.')}</dd>
          <dt>{t('六亲与伏神','Seis relaciones y líneas ocultas')}</dt><dd>{t('六亲反映各爻五行与本宫的生克关系。本卦缺少的六亲取自本宫纯卦同一爻位。','Las relaciones se derivan del elemento del palacio. Si falta alguna, se toma la línea correspondiente del hexagrama puro del palacio.')}</dd>
          <dt>{t('旬空 / 月破 / 日冲','Vacío xun y oposiciones')}</dt><dd>{t('旬空从日柱所属旬求得。月破、日冲分别标记与月支、日支相冲的爻支。','El vacío se deduce del ciclo del día. Las oposiciones se miden frente a la rama del mes y del día.')}</dd></dl>
      </details>
      <button type="button" className="ghostButton" onClick={() => saveExample('liu-yao', result)}>{t('保存卦例记录（JSON）','Guardar consulta (JSON)')}</button>
    </section>}
    <p className="astroNote">{t('按京房八宫排盘，立春换年、节气换月、民用午夜换日。变爻六亲沿用本宫五行。','Ocho palacios de Jing Fang. El año cambia en Lichun, el mes por término solar y el día a medianoche. Las líneas transformadas conservan el elemento del palacio original.')} <Link href="/astro/tradicion-fuentes">{t('规则与出处','Método y fuentes')}</Link></p>
  </div>;
}

export function MeiHuaTool() {
  const { zh, t } = useCopy();
  const ready = useAstroBrowserReady();
  const [mode,setMode] = useState<'date'|'numbers'>('date');
  const [result,setResult] = useState<{chart:MeiChart; input:object}>();
  const [error,setError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(false);
    const data = new FormData(event.currentTarget);
    try {
      if (mode === 'date') {
        const date = read(data,'date'); const time = read(data,'time');
        setResult({chart:meiHuaByDate(date,time),input:{mode,date,time}});
      } else {
        const first = Number(read(data,'first')); const second = Number(read(data,'second'));
        setResult({chart:meiHuaByNumbers(first,second),input:{mode,first,second}});
      }
    } catch {setResult(undefined);setError(true);}
  }

  function classic() {
    // 2024 was a Dragon year. The classical case uses the 17th of lunar month 12 at Shen hour.
    setError(false);
    setResult({chart:meiHuaByDate('2025-01-16','16:00'),input:{mode:'classic',date:'2025-01-16',time:'16:00'}});
  }

  return <div lang={zh ? 'zh-Hans' : 'es'}>
    <form className="astroForm" inert={!ready} onSubmit={submit}>
      <label className="astroField">{t('起卦方式','Método de consulta')}<select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
        <option value="date">{t('农历年月日时','Fecha lunar y hora')}</option><option value="numbers">{t('两数起卦','Dos números')}</option>
      </select></label>
      {mode === 'date' ? <CalendarFields t={t}/> : <div className="astroFields">
        <label>{t('第一个数','Primer número')}<input name="first" type="number" min={1} max={999999} step={1} required/></label>
        <label>{t('第二个数','Segundo número')}<input name="second" type="number" min={1} max={999999} step={1} required/></label>
      </div>}
      <div className="oracleActions"><button type="submit" className="ctaButton">{t('生成梅花卦','Generar carta Mei Hua')}</button>
        <button type="button" className="ghostButton" onClick={classic}>{t('复现古例 · 观梅占','Recrear el caso clásico del ciruelo')}</button></div>
    </form>
    {error && <p className="astroError" role="alert">{t('请检查日期、时间或输入的正整数。','Comprueba la fecha, la hora o los números enteros.')}</p>}
    {result && <section className="astroResult" aria-labelledby="mei-hua-output">
      <h2 id="mei-hua-output">{t('梅花易数排盘','Resultado de Mei Hua')}</h2>
      {result.chart.lunar && <p><span lang="zh-Hant">{result.chart.lunar.year}</span> · {t('年支数','Rama anual')} {result.chart.lunar.yearBranch} · {t('农历月/日','Mes/día lunar')} {result.chart.lunar.month}/{result.chart.lunar.day} · {t('时支数','Rama horaria')} {result.chart.lunar.hourBranch}{result.chart.lunar.leap ? ` · ${t('闰月按同月数','Mes intercalar con el mismo número')}` : ''}</p>}
      <p>{t('上卦','Superior')} {result.chart.upperSum} ÷ 8 → {result.chart.upper} · {t('下卦','Inferior')} {result.chart.lowerSum} ÷ 8 → {result.chart.lower} · {t('动爻','Línea móvil')} {result.chart.lineSum} ÷ 6 → {result.chart.moving}</p>
      <div className="oracleHexGrid">
        <HexCard item={result.chart.main} label={t('本卦','Principal')} zh={zh} moving={[result.chart.moving]}/>
        <HexCard item={result.chart.nuclear} label={t('互卦','Nuclear')} zh={zh}/>
        <HexCard item={result.chart.changed} label={t('变卦','Resultante')} zh={zh}/>
      </div>
      <p>{t('体卦','Cuerpo')} <span lang="zh-Hant">{result.chart.body.zh}</span> · {t('用卦','Aplicación')} <span lang="zh-Hant">{result.chart.use.zh}</span> · {meiRelations[result.chart.relationship][zh ? 0 : 1]}</p>
      <button type="button" className="ghostButton" onClick={() => saveExample('mei-hua', result)}>{t('保存卦例记录（JSON）','Guardar consulta (JSON)')}</button>
    </section>}
    <p className="astroNote">{t('整除时取八或六。历法使用 UTC+08:00，两数法为单独标注的现代简法。','Si no queda resto se usa ocho o seis. Calendario en UTC+08:00. El método de dos números es una variante moderna indicada por separado.')} <Link href="/astro/tradicion-fuentes">{t('规则与出处','Método y fuentes')}</Link></p>
  </div>;
}
