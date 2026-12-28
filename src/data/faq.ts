export interface FaqItem {
  question: string;
  answer: string;
}

export const aboutFaq: FaqItem[] = [
  {
    question: 'How old is Corey Mylchreest and where is he from?',
    answer:
      'Corey Robert Mylchreest was born on 8 May 1998 in Leytonstone, East London, England. He grew up in East London and attended Forest School in Walthamstow.',
  },
  {
    question: 'Where did Corey Mylchreest train as an actor?',
    answer:
      'Corey Mylchreest graduated from the Royal Academy of Dramatic Art (RADA) in London in 2020 with a Bachelor of Arts in Acting. Before RADA, he attended Forest School in Walthamstow and trained with the National Youth Theatre of Great Britain.',
  },
  {
    question: 'What is Corey Mylchreest best known for?',
    answer:
      'He earned international recognition starring as Young King George III in Netflix’s Queen Charlotte: A Bridgerton Story (2023), followed by his West End stage debut as Edmund in Kenneth Branagh’s King Lear at Wyndham’s Theatre, Netflix feature film My Oxford Year (2025), political thriller Hostage (2025), and Agatha Christie’s Seven Dials (2026).',
  },
  {
    question: 'What recent and upcoming projects has Corey Mylchreest starred in?',
    answer:
      'His recent screen credits include Jamie Davenport in Netflix’s My Oxford Year (2025), Matheo Lewis in Isabelle Sieb’s political thriller Hostage (2025), and Gerry Wade in Chris Chibnall’s limited series adaptation of Agatha Christie’s Seven Dials (2026).',
  },
  {
    question: 'What was his first major television appearance?',
    answer:
      'His major television debut was as Adonis in "Sleep of the Just", the premiere episode of Netflix’s adaptation of Neil Gaiman’s The Sandman (2022).',
  },
  {
    question: 'Who represents Corey Mylchreest?',
    answer:
      'Public listings note Independent Talent Group in the United Kingdom and WME in the United States. Direct booking and press enquiries should be routed to those agencies via the links on the Contact page.',
  },
];

export const clubFaq: FaqItem[] = [
  {
    question: 'Is this an official fan club run by Corey Mylchreest?',
    answer:
      'No. This is an independent editorial archive and fan community. Membership grants access to the archive’s Members’ Room, numbered digital card, and moderated community chat rooms, and does not imply personal access to Corey Mylchreest or his management.',
  },
  {
    question: 'How does membership approval work?',
    answer:
      'Applicants enter a display name and email address to receive a passwordless sign-in link. Submitting an application reserves a random six-digit membership number (format CM XXXXXX) and places the profile in review. An administrator approves or declines each request by hand before access unlocks.',
  },
  {
    question: 'Why are membership card numbers randomized?',
    answer:
      'Each member receives a random unused number from 000001 to 999999 prefixed with CM. Numbers are never assigned sequentially, protecting community privacy while keeping your card number uniquely yours.',
  },
  {
    question: 'What rooms are inside The Chat?',
    answer:
      'Approved members aged 18 or over who accept the house rules can read Announcements, join open conversation in The Salon and Stage & Screen, and use their private Direct Line with the archive moderation team.',
  },
];

export function buildFaqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
