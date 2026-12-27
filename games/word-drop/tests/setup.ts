import { beforeAll } from 'vitest';
import { loadDictionary } from '../src/logic/dictionary';

beforeAll(async () => {
  await loadDictionary();
});
