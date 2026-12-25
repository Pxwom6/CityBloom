import { gather } from '../../src/inside/gather';
import { strangers } from './strangers';

strangers(
  'town',
  gather(
    import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/town/*.ts', { eager: true }),
  ),
);
