import type {Metadata} from 'next';
import {StoryEditor} from '@/components/gifts/story-editor';
import {publicMetadata} from '@/lib/seo';
export const metadata:Metadata=publicMetadata({title:'Nuestra historia · Crea un regalo de pareja',description:'Diseña un recuerdo digital con fotos, música, una carta, mapa y sorpresa personal.',path:'/gifts/historia'});
export default function StoryPage(){return <main><StoryEditor/></main>;}
