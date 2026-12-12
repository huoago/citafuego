import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTikTokLink } from '../src/lib/tiktok-download.ts';

test('TikTok post and sharing links are normalized and tracking parameters are discarded',()=>{
  const id='6718335390845095173';
  assert.deepEqual(parseTikTokLink(`Mira este video https://tiktok.com/@scout2015/video/${id}?utm_source=copy`),
    {url:`https://www.tiktok.com/@scout2015/video/${id}`,id});
  assert.deepEqual(parseTikTokLink('https://vm.tiktok.com/ZMexample/?_r=1'),{url:'https://vm.tiktok.com/ZMexample/',id:null});
  assert.deepEqual(parseTikTokLink(`https://www.tiktok.com/@profile/photo/${id}`),{url:`https://www.tiktok.com/@profile/photo/${id}`,id});
  assert.deepEqual(parseTikTokLink(`https://m.tiktok.com/v/${id}.html`),{url:`https://m.tiktok.com/v/${id}.html`,id});
});

test('unsupported hosts, credentialed links, arbitrary paths and profiles are rejected',()=>{
  for(const link of [
    'https://www.tiktok.com.attacker.test/@u/video/6718335390845095173',
    'https://www.tiktok.com@attacker.test/@u/video/6718335390845095173',
    'https://user:pass@www.tiktok.com/@u/video/6718335390845095173',
    'https://127.0.0.1/@u/video/6718335390845095173',
    'https://vm.tiktok.com/redirect/extra',
    'https://www.tiktok.com:1337/@u/video/6718335390845095173',
    'https://www.tiktok.com/@profile',
  ]) assert.equal(parseTikTokLink(link),null);
});
