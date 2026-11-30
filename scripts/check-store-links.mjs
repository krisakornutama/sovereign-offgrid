#!/usr/bin/env node
/* check-store-links — ตรวจว่าลิงก์ทั้งหมดที่เว็บนี้ชี้ไปร้าน (sovereignoriginshop.dpdns.org) ยังตอบ 200
   ใช้: npm run check:links   (หรือ node scripts/check-store-links.mjs)
   ทำไม: ลิงก์ตาย = คนที่พร้อมซื้อกดแล้วเจอ 404 = เสียยอดขายเงียบ ๆ (เคยเจอ /api/track ตอบ 405)
   หมายเหตุ: ต้องมีเน็ต — ไม่ผูกเข้า CI เพื่อไม่ให้ network flake ทำให้ deploy ล้ม */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'sovereignoriginshop.dpdns.org';

const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const urls = new Set();
for (const f of files) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of s.matchAll(new RegExp(`https://${HOST.replace(/\./g, '\\.')}[^"'\\s<>)]*`, 'g'))) urls.add(m[0]);
}

const list = [...urls].sort();
console.log(`check-store-links: ${list.length} unique links to ${HOST}`);

let bad = 0;
for (const u of list) {
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20_000) });
    await r.text().catch(() => '');
    if (!r.ok) bad++;
    console.log(`${r.ok ? 'OK  ' : 'BAD '} ${r.status} ${u}`);
  } catch (e) {
    bad++;
    console.log(`ERR      ${u} :: ${e?.message ?? e}`);
  }
}

console.log(bad ? `✗ ${bad} link(s) broken` : '✓ all store links OK');
process.exitCode = bad ? 1 : 0;