// Lists everything you still have to write:  npm run writing
import { EXHIBITS, SURFACES, CONDITION_CASES, OPENING, PAGES, SOURCES } from '../src/content/exhibits.ts';
import { ARTWORKS } from '../src/content/artworks.ts';
import { remaining } from '../src/content/placeholders.ts';
const groups = remaining({ EXHIBITS, SURFACES, CONDITION_CASES, OPENING, PAGES, SOURCES, ARTWORKS });
console.log('CONTENT STILL NEEDED  (edit src/content/exhibits.ts)\n');
for (const g of groups) console.log(`${g.where}\n${g.items.map((i) => `  - ${i}`).join('\n')}\n`);
