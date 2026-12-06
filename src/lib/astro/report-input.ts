import type { BirthInput } from './birth-input.ts';

export const workbookGoals = ['Definir prioridades', 'Conservar un hábito', 'Mejorar una conversación', 'Cerrar una etapa'] as const;
export const reportCities = [
  {name:'Lima',latitude:-12.0464,longitude:-77.0428,offset:-300,zone:'America/Lima'},
  {name:'Bogotá',latitude:4.711,longitude:-74.0721,offset:-300,zone:'America/Bogota'},
  {name:'Ciudad de México',latitude:19.4326,longitude:-99.1332,offset:-360,zone:'America/Mexico_City'},
  {name:'São Paulo',latitude:-23.5505,longitude:-46.6333,offset:-180,zone:'America/Sao_Paulo'},
  {name:'Madrid',latitude:40.4168,longitude:-3.7038,offset:60,zone:'Europe/Madrid'},
  {name:'Pekín',latitude:39.9042,longitude:116.4074,offset:480,zone:'Asia/Shanghai'},
] as const;

export type ReportFields = Record<string, string>;

export function birthReportFields(prefix: string, birth: BirthInput): ReportFields {
  return { [prefix+'-date']:birth.date, [prefix+'-time']:birth.time ?? '', [prefix+'-offset']:String(birth.offset) };
}
