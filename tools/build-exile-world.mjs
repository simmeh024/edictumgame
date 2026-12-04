// Package the exact trusted game model for the server clock. No browser or network is needed at runtime.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {exileSource} from './exile-source.mjs';
const html=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
writeFileSync(new URL('../functions/exile-world-source.gz',import.meta.url),gzipSync(exileSource(html),{level:9}));
console.log('Packaged the trusted server world model.');
