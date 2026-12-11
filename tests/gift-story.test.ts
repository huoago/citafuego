import {test} from 'node:test';
import assert from 'node:assert/strict';
import {daysTogether,newStory,storySchema,encryptStory,decryptStory,storyEnvelope} from '../src/lib/gifts/story.ts';

const gift={...newStory(),sender:'Alex',recipient:'Sofía',since:'2023-03-06',letter:'Un recuerdo privado',voucher:'Una cena juntos',questions:[{prompt:'¿Quién dijo hola?',options:['Yo','Tú'] as [string,string],correct:0 as const}]};
test('private story round trip and independent random keys',async()=>{
 const a=await encryptStory(gift),b=await encryptStory(gift);
 assert.notEqual(a.key,b.key);assert.notEqual(a.envelope.iv,b.envelope.iv);
 assert.deepEqual(await decryptStory(a.envelope,a.key),gift);
 assert.equal(a.envelope.ciphertext.includes(gift.letter),false);
 await assert.rejects(()=>decryptStory(a.envelope,b.key));
 const tampered={...a.envelope,ciphertext:(a.envelope.ciphertext[0]==='A'?'B':'A')+a.envelope.ciphertext.slice(1)};
 await assert.rejects(()=>decryptStory(tampered,a.key));
});
test('valid dates and safe local-only media',()=>{
 assert.equal(daysTogether('2024-02-28',new Date(2024,2,1)),2);
 assert.equal(storySchema.safeParse({...gift,since:'2024-02-30'}).success,false);
 assert.equal(storySchema.safeParse({...gift,cover:'https://example.com/photo.jpg'}).success,false);
 assert.equal(storySchema.safeParse({...gift,cover:'data:image/svg+xml;base64,AAAA'}).success,false);
 assert.equal(storyEnvelope.safeParse({version:1,iv:'bad',ciphertext:'bad'}).success,false);
});
