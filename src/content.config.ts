import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      year: z.number().int(),
      medium: z.enum(['Television', 'Film', 'Stage', 'Short Film']),
      role: z.string(),
      directorOrCreator: z.string(),
      networkOrVenue: z.string(),
      status: z.string(),
      featured: z.boolean().default(false),
      order: z.number().int(),
      synopsis: z.string(),
      productionNote: z.string(),
      image: image(),
      imageAlt: z.string(),
      imageCaption: z.string(),
      stills: z
        .array(
          z.object({
            src: image(),
            alt: z.string(),
            caption: z.string(),
          })
        )
        .optional(),
      externalImdb: z.string().url().optional(),
    }),
});

export const collections = { work };
