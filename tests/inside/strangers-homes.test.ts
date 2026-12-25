import { gather } from '../../src/inside/gather';
import { strangers } from './strangers';

strangers(
  'homes',
  gather(
    import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/homes/*.ts', { eager: true }),
  ),
);
