import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENGINE = resolve(fileURLToPath(import.meta.url), '../..');
