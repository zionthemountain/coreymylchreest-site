export interface ClubCircle {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  eyebrow: string;
  accent: 'gold' | 'crimson' | 'forest';
  readOnlyForMembers: boolean;
}

export interface MemberDispatch {
  id: string;
  date: string;
  category: string;
  title: string;
  excerpt: string;
  href: string;
  ctaLabel: string;
}

const siteUrl = (
  import.meta.env.PUBLIC_SITE_URL || 'https://www.coreymylchreestofficial.com'
).replace(/\/$/, '');

export const SITE = {
  name: 'Corey Mylchreest Archive',
  shortName: 'CM Archive',
  monogram: 'CM',
  url: siteUrl,
  tagline: 'Independent editorial monograph documenting the stage and screen work of British actor Corey Mylchreest.',
  disclaimer:
    'An independent fan archive and community. Not officially affiliated with Corey Mylchreest or his representatives.',
  email: {
    management: 'management@coreymylchreestofficial.com',
    community: 'community@coreymylchreestofficial.com',
  },
  person: {
    name: 'Corey Mylchreest',
    alternateName: 'Corey Robert Mylchreest',
    birthDate: '1998-05-08',
    birthPlace: 'Leytonstone, London, England',
    almaMater: 'Royal Academy of Dramatic Art (BA Acting, 2020)',
    secondarySchool: 'Forest School, Walthamstow',
    youthTheatre: 'National Youth Theatre of Great Britain',
    disciplines: ['West End Theatre', 'Television Drama', 'Feature Film'],
  },
  representation: [
    {
      region: 'London, UK',
      agency: 'Independent Talent Group',
      url: 'https://www.independenttalent.com/actors/corey-mylchreest/',
    },
    {
      region: 'United States',
      agency: 'WME',
      url: 'https://www.wmeagency.com/',
    },
  ],
  socials: [
    { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Corey_Mylchreest' },
    { label: 'IMDb', href: 'https://www.imdb.com/name/nm12107527/' },
    { label: 'Instagram', href: 'https://www.instagram.com/coreymylchreest/' },
  ],
  pulseMetrics: [
    { value: 'RADA ’20', label: 'BA Acting · Bloomsbury' },
    { value: 'West End', label: 'Wyndham’s Theatre Debut' },
    { value: 'Netflix', label: 'Lead Series & Feature' },
    { value: 'London', label: 'Born East London, 1998' },
  ],
  club: {
    name: 'The Members’ Club',
    minAge: 18,
    cardPrefix: 'CM',
    circles: [
      {
        id: 'announcements',
        label: 'Announcements',
        shortLabel: 'Announcements',
        eyebrow: 'Official Dispatches',
        description: 'Archive updates, screening watch-alongs, and pinned club notices.',
        accent: 'gold',
        readOnlyForMembers: true,
      },
      {
        id: 'salon',
        label: 'The Salon',
        shortLabel: 'Salon',
        eyebrow: 'General Circle',
        description: 'Open conversation with approved members across the archive community.',
        accent: 'crimson',
        readOnlyForMembers: false,
      },
      {
        id: 'stage-screen',
        label: 'Stage & Screen',
        shortLabel: 'Stage & Screen',
        eyebrow: 'Performance Circle',
        description: 'Deep dives into Queen Charlotte, King Lear, My Oxford Year, Hostage, and Seven Dials.',
        accent: 'forest',
        readOnlyForMembers: false,
      },
    ] satisfies ClubCircle[],
    houseRules: [
      {
        title: 'Approval by hand',
        detail:
          'Confirming your email submits an application. Access to the Members’ Room and Chat opens only after administrator review.',
      },
      {
        title: 'Adults only in The Chat',
        detail:
          'Live chat circles are restricted to approved members who confirm they are 18 or older and accept these house rules.',
      },
      {
        title: 'Privacy & no personal details',
        detail:
          'Never post phone numbers, private addresses, or emails in group rooms. An automated filter flags risky messages for review.',
      },
      {
        title: 'Discretion & watermarked rooms',
        detail:
          'Each member’s chat view carries a faint watermark of their membership number (CM XXXXXX). Do not screenshot or repost private threads.',
      },
      {
        title: 'Respect the craft and one another',
        detail:
          'Thoughtful critique and warm fandom are welcome. Harassment, impersonation, and spam result in immediate removal.',
      },
    ],
    dispatches: [
      {
        id: 'dispatch-01',
        date: 'Archive Feature',
        category: 'Stage & Screen',
        title: 'From Kew Gardens to Wyndham’s Theatre',
        excerpt:
          'Comparing the vocal stillness of Young King George III in Queen Charlotte with Edmund’s brisk soliloquies in Kenneth Branagh’s King Lear.',
        href: '/work/king-lear/',
        ctaLabel: 'Read King Lear dossier',
      },
      {
        id: 'dispatch-02',
        date: 'Screening Note',
        category: 'Feature Film',
        title: 'My Oxford Year — Location Study',
        excerpt:
          'Shot across Oxfordshire’s historic limestone quadrangles and cloisters, pairing contemporary romantic drama with literary verse.',
        href: '/work/my-oxford-year/',
        ctaLabel: 'View My Oxford Year',
      },
      {
        id: 'dispatch-03',
        date: 'Ensemble Note',
        category: 'Limited Series',
        title: 'Agatha Christie’s Seven Dials (2026)',
        excerpt:
          'Chris Chibnall’s interwar country-house adaptation brings Gerry Wade into a crisp British ensemble mystery.',
        href: '/work/seven-dials/',
        ctaLabel: 'Open production record',
      },
    ] satisfies MemberDispatch[],
  },
} as const;
