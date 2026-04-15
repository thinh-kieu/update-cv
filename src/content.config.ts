import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// CV content collection
// - `glob()` loader: each YAML file under src/content/cv/ becomes an entry
// - filename (without .yaml) is the entry id (e.g. sample.yaml → id "sample")
// - multi-profile ready: drop another YAML in the same dir, no code change
// - real CVs contain personal data and are gitignored; only sample.yaml is committed
const cv = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/cv' }),
  schema: z.object({
    // Identity
    name: z.string(),
    function: z.string(),
    email: z.string().email().optional(),
    date_of_birth: z.string().optional(),
    nationality: z.string().optional(),
    languages: z.array(z.string()).default([]),
    experience_since: z.number().optional(),
    highest_education: z.string().optional(),
    hobbies: z.array(z.string()).default([]),

    // Summary is markdown — parsed via `marked` at render time
    summary: z.string().default(''),

    // Skills: 3-tier level (1=Theoretical, 2=Relevant, 3=Broad)
    skills: z
      .array(
        z.object({
          name: z.string(),
          level: z.number().int().min(1).max(3),
        })
      )
      .default([]),

    // Recent Work Experience (one block per project, detailed)
    recent_projects: z
      .array(
        z.object({
          period: z.string(),
          customer: z.string(),
          function: z.string(),
          description: z.string().optional(),
          activities: z.array(z.string()).default([]),
          technologies: z.array(z.string()).default([]),
        })
      )
      .default([]),

    // Additional Work Experience (compact table rows)
    additional_projects: z
      .array(
        z.object({
          period: z.string(),
          customer: z.string(),
          function: z.string(),
          description: z.string().optional(),
          technologies: z.array(z.string()).default([]),
        })
      )
      .default([]),

    // Further Education / Courses / Seminars
    courses: z
      .array(
        z.object({
          year: z.union([z.string(), z.number()]),
          name: z.string(),
        })
      )
      .default([]),
  }),
});

export const collections = { cv };
