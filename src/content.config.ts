import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

export const newsCategories = ['press', 'publication', 'event', 'regulatory', 'company'] as const;
export const modelIds = ['uheart', 'uknee', 'ugut', 'uscar', 'livheart'] as const;

const news = defineCollection({
  loader: glob({
    base: './src/content/news',
    pattern: '**/*.md',
    // File names start with the date so the folder sorts chronologically; the URL uses only the rest.
    generateId: ({ entry }) => entry.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      endDate: z.coerce.date().optional(),
      // Shown instead of the date when the exact day is not known (for example "2024").
      dateLabel: z.string().optional(),
      category: z.enum(newsCategories),
      summary: z.string().max(220),
      cover: image().optional(),
      gallery: z.array(image()).default([]),
      links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
      source: z.string().optional(),
    }),
});

const publications = defineCollection({
  loader: file('src/data/publications.yaml'),
  schema: z.object({
    title: z.string(),
    authors: z.string(),
    journal: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}$/),
    doi: z.string(),
    type: z.enum(['article', 'review']).default('article'),
    models: z.array(z.enum(modelIds)).default([]),
    featured: z.boolean().default(false),
  }),
});

export const collections = { news, publications };
