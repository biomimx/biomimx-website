import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

export const newsCategories = ['press', 'publication', 'event', 'regulatory', 'company'] as const;
export const modelIds = ['uheart', 'uknee', 'ugut', 'uscar', 'livheart'] as const;
export const posterModels = ['uknee', 'uheart', 'ugut', 'ulung', 'uheart-liver'] as const;
export const teamGroups = ['team', 'advisors', 'collaborators', 'alumni', 'interns'] as const;
export const partnerGroups = ['scientific', 'commercial', 'clients', 'affiliations'] as const;

// The editing panel (Pages CMS, see .pages.yml) saves an optional field that an editor emptied as "" or null.
// Both mean "not set": they are dropped before validation, so an emptied field can never fail a build.
const dropEmpty = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(dropEmpty).filter((item) => item !== undefined);
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, item]) => [key, dropEmpty(item)])
        .filter(([, item]) => item !== undefined),
    );
  }
  return value === '' || value === null ? undefined : value;
};
const entry = <T extends z.ZodType>(schema: T) => z.preprocess(dropEmpty, schema);

const news = defineCollection({
  loader: glob({
    base: './src/content/news',
    pattern: '**/*.md',
    // File names start with the date so the folder sorts chronologically; the URL uses only the rest.
    generateId: ({ entry }) => entry.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, ''),
  }),
  schema: ({ image }) =>
    entry(z.object({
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
    })),
});

const publications = defineCollection({
  loader: file('src/data/publications.yaml'),
  schema: entry(z.object({
    title: z.string(),
    authors: z.string(),
    journal: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}$/),
    doi: z.string(),
    type: z.enum(['article', 'review']).default('article'),
    models: z.array(z.enum(modelIds)).default([]),
    featured: z.boolean().default(false),
  })),
});

// The text fields of models and applications accept Markdown (bold, italics, lists, links); internal links start with "/".
const models = defineCollection({
  loader: glob({ base: './src/content/models', pattern: '*.md' }),
  schema: ({ image }) =>
    entry(z.object({
      name: z.string(),
      organ: z.string(),
      platform: z.string(),
      summary: z.string(),
      proof: z.string().optional(),
      cover: image(),
      coverAlt: z.string(),
      symbol: image(),
      order: z.number(),
      overview: z.string().optional(),
      sections: z
        .array(
          z.object({
            title: z.string(),
            text: z.string().optional(),
            items: z
              .array(z.object({
                  title: z.string().optional(),
                  text: z.string().optional(),
                  figure: image().optional(),
                  figureAlt: z.string().optional(),
                  caption: z.string().optional(),
                }))
              .default([]),
          }),
        )
        .default([]),
      advantages: z.array(z.string()).default([]),
    })),
});

const applications = defineCollection({
  loader: glob({ base: './src/content/applications', pattern: '*.md' }),
  schema: ({ image }) =>
    entry(z.object({
      title: z.string(),
      order: z.number(),
      summary: z.string(),
      tagline: z.string(),
      icon: image(),
      challenge: z.object({ lead: z.string(), text: z.string() }),
      solution: z.object({ lead: z.string(), text: z.string() }),
      cases: z.array(
        z.object({
          title: z.string(),
          lead: z.string().optional(),
          text: z.string(),
          image: image().optional(),
          imageAlt: z.string().optional(),
          video: z.string().optional(),
        }),
      ),
      advantages: z.array(z.string()).default([]),
    })),
});

const team = defineCollection({
  loader: glob({ base: './src/content/team', pattern: '*.md' }),
  schema: ({ image }) =>
    entry(z.object({
      name: z.string(),
      role: z.string().optional(),
      group: z.enum(teamGroups),
      order: z.number(),
      photo: image(),
      linkedin: z.url().optional(),
      blurb: z.string().optional(),
    })),
});

const partners = defineCollection({
  loader: glob({ base: './src/content/partners', pattern: '*.yaml' }),
  schema: ({ image }) =>
    entry(z.object({
      name: z.string(),
      group: z.enum(partnerGroups),
      order: z.number(),
      logo: image(),
      url: z.url().optional(),
    })),
});

const funding = defineCollection({
  loader: glob({ base: './src/content/funding', pattern: '*.md' }),
  schema: ({ image }) =>
    entry(z.object({
      title: z.string(),
      subtitle: z.string().optional(),
      status: z.enum(['active', 'past']),
      order: z.number(),
      agency: z.string().optional(),
      scheme: z.string().optional(),
      url: z.url().optional(),
      logos: z.array(image()).default([]),
    })),
});

const awards = defineCollection({
  loader: glob({ base: './src/content/awards', pattern: '*.md' }),
  schema: ({ image }) =>
    entry(z.object({
      title: z.string(),
      date: z.coerce.date(),
      // The date as written on the site (some awards only have a month).
      dateLabel: z.string(),
      image: image().optional(),
    })),
});

const posters = defineCollection({
  loader: glob({ base: './src/content/posters', pattern: '*.yaml' }),
  schema: ({ image }) =>
    entry(z.object({
      code: z.string(),
      title: z.string(),
      model: z.enum(posterModels),
      pdf: z.string(),
      thumbnail: image(),
      event: z.string().optional(),
      year: z.number().optional(),
    })),
});

const pipeline = defineCollection({
  loader: file('src/data/pipeline.yaml'),
  schema: entry(z.object({
    name: z.string(),
    group: z.enum(['organ', 'cartilage', 'cardiac']),
    // Progress along Ideation → Proof of concept → Experimental validation → Ready, from 0 to 100.
    progress: z.number().min(0).max(100),
    symbol: z.string().optional(),
    page: z.string().optional(),
  })),
});

const legal = defineCollection({
  loader: glob({ base: './src/content/legal', pattern: '*.md' }),
  schema: entry(z.object({ title: z.string(), description: z.string(), notice: z.string().optional() })),
});

export const collections = { news, publications, models, applications, team, partners, funding, awards, posters, pipeline, legal };
