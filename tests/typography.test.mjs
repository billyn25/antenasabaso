import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {GUIDE_CSS} from '../scripts/service-guides.mjs';
const styles=fs.readFileSync('styles.css','utf8');
const reception=fs.readFileSync('assets/local-reception.css','utf8');
test('every explicit text size uses the shared typographic scale',()=>{
 const allowed=new Set([...styles.matchAll(/--type-([a-z-]+):/g)].map(x=>x[1]));
 assert.equal(allowed.size,10);
 for(const css of [styles,reception,GUIDE_CSS])for(const match of css.matchAll(/font-size:\s*([^;}]+)/g)){
  const v=match[1].trim();
  if(['.76em','.72em','1em','inherit'].includes(v))continue;
  assert.match(v,/^var\(--type-[a-z-]+\)$/);
  assert(allowed.has(v.slice(11,-1)),v);
 }
});
test('header, main copy and forms keep a consistent responsive scale',()=>{
 assert.match(styles,/--type-page:clamp\(2\.125rem,4\.6vw,3rem\)/);
 assert.match(styles,/--type-body:1rem/);
 assert.match(styles,/body\{margin:0;font-size:var\(--type-body\);font-family:Inter/);
 assert.match(styles,/\.budget-form input,\.budget-form select,\.budget-form textarea\{font-size:var\(--type-body\)/);
 assert.match(reception,/\.tdt-table\{font-size:var\(--type-meta\)/);
 assert.match(GUIDE_CSS,/\.abaso-guide-hero h1\{[^}]*font-size:var\(--type-page\)/);
});
