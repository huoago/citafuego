#!/usr/bin/env node
/**
 * Alibaba Cloud DNS record management (alidns.aliyuncs.com).
 *
 * Used by .github/workflows/dns-manage.yml with the repo's ALIYUN_ACCESS_KEY_ID
 * / ALIYUN_ACCESS_KEY_SECRET secrets to add or delete DNS records for
 * citafuego.com. Only add/delete of explicit TXT/CNAME/MX records; never
 * touches NS/SOA or the apex A record without an explicit instruction.
 *
 * Env:
 *   ALIYUN_ACCESS_KEY_ID, ALIYUN_ACCESS_KEY_SECRET (required)
 *   DNS_DOMAIN (default citafuego.com)
 *   DNS_ACTION (add | delete)
 *   DNS_RECORDS (JSON array: [{rr, type, value, ttl?, priority?}])
 */
import { createHmac, randomUUID } from 'node:crypto';

const accessKeyId = (process.env.ALIYUN_ACCESS_KEY_ID ?? '').trim();
const accessKeySecret = (process.env.ALIYUN_ACCESS_KEY_SECRET ?? '').trim();
const domain = (process.env.DNS_DOMAIN ?? 'citafuego.com').trim();
const action = (process.env.DNS_ACTION ?? 'add').trim();
const records = JSON.parse(process.env.DNS_RECORDS ?? '[]');

if (!accessKeyId || !accessKeySecret) {
  console.error('Missing ALIYUN_ACCESS_KEY_ID / ALIYUN_ACCESS_KEY_SECRET');
  process.exit(1);
}
if (!Array.isArray(records) || !records.length) {
  console.error('DNS_RECORDS must be a non-empty JSON array of {rr,type,value,ttl?}');
  process.exit(1);
}
for (const r of records) {
  if (!r.rr || !r.type || !r.value) {
    console.error('Each record needs rr, type and value:', JSON.stringify(r));
    process.exit(1);
  }
}
if (!['add', 'delete'].includes(action)) {
  console.error('DNS_ACTION must be add or delete');
  process.exit(1);
}

function aliyunRequest(apiAction, params) {
  const common = {
    Format: 'JSON',
    Version: '2015-01-09',
    AccessKeyId: accessKeyId,
    SignatureMethod: 'HMAC-SHA1',
    SignatureVersion: '1.0',
    SignatureNonce: randomUUID(),
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Action: apiAction,
    ...params,
  };
  const canonical = Object.keys(common)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(common[k]))}`)
    .join('&');
  const stringToSign = `GET&${encodeURIComponent('/')}&${encodeURIComponent(canonical)}`;
  const signature = createHmac('sha1', `${accessKeySecret}&`).update(stringToSign).digest('base64');
  return `https://alidns.aliyuncs.com/?${canonical}&Signature=${encodeURIComponent(signature)}`;
}

async function api(apiAction, params) {
  const url = aliyunRequest(apiAction, params);
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 400) }; }
  if (!res.ok || body.Code) {
    throw new Error(`Aliyun ${apiAction} failed: HTTP ${res.status} ${JSON.stringify(body).slice(0, 500)}`);
  }
  return body;
}

const knownTypes = new Set(['TXT', 'CNAME', 'MX', 'A', 'AAAA']);
for (const r of records) {
  if (!knownTypes.has(String(r.type).toUpperCase())) {
    console.error(`Unsupported record type ${r.type}`);
    process.exit(1);
  }
  if (action === 'add' && String(r.type).toUpperCase() === 'MX'
      && (!Number.isInteger(r.priority ?? 10) || (r.priority ?? 10) < 1 || (r.priority ?? 10) > 50)) {
    console.error('MX priority must be an integer from 1 to 50');
    process.exit(1);
  }
}

if (action === 'add') {
  for (const r of records) {
    const body = await api('AddDomainRecord', {
      DomainName: domain,
      RR: String(r.rr),
      Type: String(r.type).toUpperCase(),
      Value: String(r.value),
      ...(r.ttl ? { TTL: String(r.ttl) } : {}),
      ...(String(r.type).toUpperCase() === 'MX' ? { Priority: String(r.priority ?? 10) } : {}),
    });
    console.log(`ADDED ${r.type} ${r.rr}.${domain} -> ${r.value.slice(0, 60)} (RecordId ${body.RecordId})`);
  }
} else {
  for (const r of records) {
    const list = await api('DescribeDomainRecords', {
      DomainName: domain,
      RRKeyWord: String(r.rr),
      TypeKeyWord: String(r.type).toUpperCase(),
      PageSize: '20',
    });
    const rows = Array.isArray(list.DomainRecords?.Record) ? list.DomainRecords.Record : list.DomainRecords?.Record ? [list.DomainRecords.Record] : [];
    const targets = rows.filter((row) => String(row.RR) === String(r.rr) && String(row.Type) === String(r.type).toUpperCase());
    if (!targets.length) {
      console.log(`SKIP ${r.type} ${r.rr}.${domain}: not present`);
      continue;
    }
    for (const row of targets) {
      await api('DeleteDomainRecord', { RecordId: String(row.RecordId) });
      console.log(`DELETED ${r.type} ${r.rr}.${domain} (RecordId ${row.RecordId})`);
    }
  }
}
console.log('DNS_DONE');
