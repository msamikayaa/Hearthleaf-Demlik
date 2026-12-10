import { z } from 'zod';

import enJson from '../../../content/stories/en.json';
import trJson from '../../../content/stories/tr.json';
import type { GuestId } from '@/features/brew/orders';

/**
 * Guest stories: static content, one file per language (EN is the source,
 * TR the translation). Validated with zod on load and in tests.
 */
const pageSchema = z.object({ title: z.string().min(1), body: z.string().min(1) });
export const storyFileSchema = z.object({
  version: z.literal(1),
  guests: z.object({
    mira: z.array(pageSchema),
    tomas: z.array(pageSchema),
    ines: z.array(pageSchema),
  }),
});

export type StoryPage = z.infer<typeof pageSchema>;
export type StoryLang = 'en' | 'tr';

const FILES: Record<StoryLang, z.infer<typeof storyFileSchema>> = {
  en: storyFileSchema.parse(enJson),
  tr: storyFileSchema.parse(trJson),
};

function langOf(lang: string): StoryLang {
  return lang.startsWith('tr') ? 'tr' : 'en';
}

export function storyPages(lang: string, guest: GuestId): StoryPage[] {
  return FILES[langOf(lang)].guests[guest];
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
