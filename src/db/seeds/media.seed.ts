import type { MediaContent } from '../schema';
import { deepFreeze } from './freeze';

export const media: readonly MediaContent[] = deepFreeze([
  {
    id: 'med_humanities',
    title: 'How Culture Shapes Everyday Economics',
    description:
      'Anthropologist Nafula Wekesa explains how kinship, ritual and language decide who gets to build wealth in a community.',
    thumbnailUrl: '/media/humanities.svg',
    videoUrl: 'https://www.youtube.com/watch?v=3P2m6Fk8Y1c',
    category: 'humanities',
    durationSeconds: 742,
  },
  {
    id: 'med_finance',
    title: 'How Community Finance Works',
    description:
      'A plain-language walkthrough of rotating savings groups, cooperative lending and how they scale into regulated banks.',
    thumbnailUrl: '/media/finance.svg',
    videoUrl: 'https://www.youtube.com/watch?v=5dq3s2D8dYc',
    category: 'finance',
    durationSeconds: 615,
  },
  {
    id: 'med_impact',
    title: 'Global Impact: The GGP Story',
    description:
      'From five founding members to sixty thousand households: the first decade of the Global Group Of The People.',
    thumbnailUrl: '/media/impact.svg',
    videoUrl: 'https://vimeo.com/76979871',
    category: 'impact',
    durationSeconds: 488,
  },
]);
