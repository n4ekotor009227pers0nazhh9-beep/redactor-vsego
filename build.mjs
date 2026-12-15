import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const files = JSON.parse(fs.readFileSync(path.join(here, 'manifest.json'), 'utf8'));
const output = path.join(here, 'Запуск редактора 5_2.html');
const bundle = Buffer.concat(files.map(file => fs.readFileSync(path.join(here, file))));
fs.writeFileSync(output, bundle);
console.log(`Built ${path.basename(output)} (${bundle.length} bytes)`);
