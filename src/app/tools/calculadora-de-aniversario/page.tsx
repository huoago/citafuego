import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { AnniversaryCalculator } from '@/components/tools/life-calculators';

export const metadata: Metadata = publicMetadata({ title: 'Calculadora de aniversario | CitaFuego Tools', description: 'Calcula cuántos días llevan juntos y cuándo es su próximo aniversario. Gratis, sin registro y local.', path: '/tools/calculadora-de-aniversario' });

export default function Page(){return <main className="legalPage"><p className="eyebrow">💞 CitaFuego Tools · Gratis. Sin registro.</p><h1>Calculadora de aniversario</h1><p>Calcula cuántos días llevan juntos y cuántos faltan para su próximo aniversario.</p><AnniversaryCalculator/></main>;}
