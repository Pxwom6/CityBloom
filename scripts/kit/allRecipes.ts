// Every building recipe, as Vite loads them for the build (scripts/vite-models.ts).
export default import.meta.glob('../../src/models/recipes/*.ts', { eager: true, import: 'default' });
