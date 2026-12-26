import { gather } from '../../src/inside/gather';
import { strangers } from './strangers';

strangers(
  'shops',
  gather(
    import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/shops/*.ts', { eager: true }),
  ),
);
