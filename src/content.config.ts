import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const salas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/salas' }),
  schema: z.object({ numero: z.number(), slug: z.string(), titulo: z.string(), calendario: z.string(), resumen: z.string(), estado: z.enum(['activa', 'preparacion']), acento: z.enum(['amarillo', 'rojo', 'verde', 'cielo', 'dorado']),
    // Indicaciones de J.L. Santos (paquete del 28-11-2026): bienvenida breve, acción de la imagen de
    // entrada, recorrido externo (solo con aprobación de Dirección) y edición de la revista.
    bienvenida: z.string().optional(), accionEntrada: z.string().optional(),
    recorridoExterno: z.string().url().optional(), edicion: z.string().url().optional() })
});
export const collections = { salas };
