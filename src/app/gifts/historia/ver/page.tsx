import type {Metadata} from 'next';
import {StoryReceiver} from '@/components/gifts/story-receiver';
export const metadata:Metadata={title:'Un regalo para ti',description:'Un recuerdo hecho con cariño.',robots:{index:false,follow:false,nocache:true},referrer:'no-referrer'};
export default function ReceiveStoryPage(){return <StoryReceiver/>;}
