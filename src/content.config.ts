import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const salas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/salas' }),
  schema: z.object({ numero: z.number(), slug: z.string(), titulo: z.string(), calendario: z.string(), resumen: z.string(), estado: z.enum(['activa', 'preparacion']), acento: z.enum(['amarillo', 'rojo', 'verde', 'cielo', 'dorado']) })
});
export const collections = { salas };
