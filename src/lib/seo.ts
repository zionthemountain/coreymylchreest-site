import { SITE } from '../data/site';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface WorkSummary {
  id: string;
  title: string;
  year: number;
  medium: string;
  role: string;
  synopsis: string;
  directorOrCreator: string;
  networkOrVenue: string;
  externalImdb?: string;
}

export function normalizeUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/$/, '');
  if (!path || path === '/') return `${base}/`;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return clean.endsWith('/') ? `${base}${clean}` : `${base}${clean}/`;
}

export function buildHomeGraphJsonLd(siteUrl: string, imageUrl: string) {
  const base = siteUrl.replace(/\/$/, '');
  const personId = `${base}/#person`;
  const websiteId = `${base}/#website`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: SITE.name,
        alternateName: ['Corey Mylchreest Archive', 'CM Archive'],
        url: `${base}/`,
        description: SITE.tagline,
        inLanguage: 'en-GB',
        about: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: SITE.person.name,
        alternateName: SITE.person.alternateName,
        description:
          'British stage and screen actor trained at the Royal Academy of Dramatic Art (RADA), best known for Young King George III in Queen Charlotte: A Bridgerton Story, Edmund in Kenneth Branagh’s King Lear, Jamie Davenport in My Oxford Year, Hostage, and Agatha Christie’s Seven Dials.',
        birthDate: SITE.person.birthDate,
        birthPlace: {
          '@type': 'Place',
          name: SITE.person.birthPlace,
        },
        nationality: {
          '@type': 'Country',
          name: 'United Kingdom',
        },
        alumniOf: [
          {
            '@type': 'CollegeOrUniversity',
            name: 'Royal Academy of Dramatic Art',
            sameAs: 'https://www.rada.ac.uk/',
          },
          {
            '@type': 'EducationalOrganization',
            name: 'National Youth Theatre of Great Britain',
          },
        ],
        jobTitle: 'Actor',
        knowsAbout: [
          'Acting',
          'Classical Theatre',
          'West End Theatre',
          'Television Drama',
          'Feature Film',
        ],
        image: imageUrl,
        url: `${base}/`,
        mainEntityOfPage: `${base}/`,
        sameAs: SITE.socials.map((s) => s.href),
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(siteUrl: string, items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: normalizeUrl(siteUrl, item.path),
    })),
  };
}

export function buildProfilePageJsonLd(siteUrl: string, imageUrl: string) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: 'About Corey Mylchreest — Biography, RADA Training & Career',
    url: `${base}/about/`,
    inLanguage: 'en-GB',
    mainEntity: {
      '@type': 'Person',
      name: SITE.person.name,
      alternateName: SITE.person.alternateName,
      birthDate: SITE.person.birthDate,
      birthPlace: { '@type': 'Place', name: SITE.person.birthPlace },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Royal Academy of Dramatic Art' },
      jobTitle: 'Actor',
      image: imageUrl,
      sameAs: SITE.socials.map((s) => s.href),
    },
  };
}

export function buildWorkCollectionJsonLd(siteUrl: string, works: WorkSummary[]) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Corey Mylchreest Filmography — TV, Film & West End Stage',
    description:
      'Complete filmography, television roles, and West End stage credits for British actor Corey Mylchreest.',
    url: `${base}/work/`,
    inLanguage: 'en-GB',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: works.length,
      itemListElement: works.map((w, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${base}/work/${w.id}/`,
        name: `${w.title} (${w.year}) — ${w.role}`,
      })),
    },
  };
}

export function buildWorkDetailJsonLd(
  siteUrl: string,
  work: WorkSummary,
  imageUrl: string
) {
  const base = siteUrl.replace(/\/$/, '');
  const pageUrl = `${base}/work/${work.id}/`;
  const actorObj = {
    '@type': 'Person',
    name: SITE.person.name,
    url: `${base}/`,
    sameAs: SITE.socials.map((s) => s.href),
  };

  const directorName = work.directorOrCreator
    .split('·')[0]
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
  const titleImdbUrl =
    work.externalImdb && work.externalImdb.includes('/title/')
      ? work.externalImdb
      : undefined;

  if (work.medium === 'Stage') {
    return {
      '@context': 'https://schema.org',
      '@type': 'TheaterEvent',
      name: `${work.title} (${work.year})`,
      description: work.synopsis,
      url: pageUrl,
      image: imageUrl,
      location: {
        '@type': 'PerformingArtsTheater',
        name: work.networkOrVenue,
      },
      director: { '@type': 'Person', name: directorName },
      actor: actorObj,
      startDate: `${work.year}`,
    };
  }

  if (work.medium === 'Film' || work.medium === 'Short Film') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Movie',
      name: work.title,
      description: work.synopsis,
      datePublished: `${work.year}`,
      url: pageUrl,
      image: imageUrl,
      director: { '@type': 'Person', name: directorName },
      actor: actorObj,
      sameAs: titleImdbUrl ? [titleImdbUrl] : undefined,
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: work.title,
    description: work.synopsis,
    startDate: `${work.year}`,
    url: pageUrl,
    image: imageUrl,
    actor: actorObj,
    sameAs: titleImdbUrl ? [titleImdbUrl] : undefined,
  };
}

export function buildGalleryJsonLd(
  siteUrl: string,
  images: Array<{ url: string; caption: string }>
) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: 'Corey Mylchreest Photo Gallery — Portraits & Stills',
    description:
      'Editorial portraits, monochrome studio sittings, press arrivals, and production stills featuring British actor Corey Mylchreest.',
    url: `${base}/gallery/`,
    inLanguage: 'en-GB',
    associatedMedia: images.map((img) => ({
      '@type': 'ImageObject',
      contentUrl: img.url,
      caption: img.caption,
      representativeOfPage: false,
    })),
  };
}

export function buildContactPageJsonLd(siteUrl: string) {
  const base = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Corey Mylchreest Archive — UK & US Representation',
    description:
      'Agency directory linking to Independent Talent Group (UK) and WME (US), plus editorial archive correspondence.',
    url: `${base}/contact/`,
    inLanguage: 'en-GB',
  };
}
