import { gather } from '../../src/inside/gather';
import { strangers } from './strangers';

strangers(
  'forces',
  gather(
    import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/forces/*.ts', { eager: true }),
  ),
);
