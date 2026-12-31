// Brand data for every email. Source of truth: seatstosuites.com and its repo (lib/site.js, app/stage.css).
// Change a contact detail, colour or image here, then run: npm run build
export const BRAND = {
  name: 'Seats To Suites', wordmark: 'SEATS TO SUITES', site: 'https://seatstosuites.com',
  legal: 'STS Hospitality Group LLC',
  person: 'Coady Cline', role: 'Founder & Lead Concierge',
  phone: '617-467-8925', tel: '+16174678925', email: 'admin@seatstosuites.com',
  instagram: [['@seatstosuites', 'https://www.instagram.com/seatstosuites/'], ['@theviphost', 'https://www.instagram.com/theviphost/']],
  disclosure: 'Seats To Suites is a premium event hospitality and concierge service provider. Event experiences are sourced through a network of hospitality partners and third-party providers. Availability, pricing, and access are subject to provider confirmation and event-specific conditions.',
  independence: 'Seats To Suites and TheVIPHost are trade names of STS Hospitality Group LLC. Not affiliated with, endorsed by, or sponsored by any team, league, artist or venue named in this email. All trademarks belong to their respective owners.',
};
export const COLOR = {
  bg: '#050403', card: '#0f0d0a', raised: '#17130e', line: '#2b251c', lineGold: '#8a6f2c',
  white: '#ffffff', text: '#c9c2b6', muted: '#b3aca0', gold: '#d6af37', ink: '#0a0805',
};
// Pages checked on the live site. The builder offers these as one-tap destinations.
export const LINKS = [
  ['Request form', 'https://seatstosuites.com/request'], ['Event calendar', 'https://seatstosuites.com/events'],
  ['Celtics calendar', 'https://seatstosuites.com/events?cat=Celtics'], ['Bruins calendar', 'https://seatstosuites.com/events?cat=Bruins'],
  ['Patriots calendar', 'https://seatstosuites.com/events?cat=Patriots'], ['Red Sox calendar', 'https://seatstosuites.com/events?cat=Red%20Sox'],
  ['Concert calendar', 'https://seatstosuites.com/events?cat=Concert'], ['Nightlife', 'https://seatstosuites.com/nightlife'],
  ['Corporate & groups', 'https://seatstosuites.com/#corporate'], ['Insider List', 'https://seatstosuites.com/#insider'],
  ['Your concierge', 'https://seatstosuites.com/#concierge'], ['Home page', 'https://seatstosuites.com/'],
];
// Every image already loads from the live site. Some are WebP there, which Outlook for Windows can't show,
// so "mso" names the JPG that Outlook gets instead. When an image host is set, <host>/<key>.jpg is used for everyone.
export const IMAGES = {
  arena: { url: '/email/arena.jpg', w: 1120, h: 560, label: 'TD Garden arena', alt: 'Inside TD Garden on game night, with the scoreboard lit above the crowd' },
  celtics: { url: '/email/celtics.jpg', w: 1120, h: 560, label: 'Celtics night', alt: 'The scoreboard and crowd at TD Garden on a Celtics night' },
  bruins: { url: '/email/bruins.jpg', w: 1120, h: 560, label: 'Bruins night', alt: 'View over the ice at TD Garden during a Bruins game' },
  patriots: { url: '/email/patriots.jpg', w: 1120, h: 560, label: 'Gillette suite dining', alt: 'A catered spread inside a hospitality space at Gillette Stadium' },
  redsox: { url: '/email/redsox.jpg', w: 1120, h: 560, label: 'Fenway Park', alt: 'The Green Monster at Fenway Park at night' },
  concert: { url: '/email/concert.jpg', w: 1120, h: 560, label: 'Concert lights', alt: 'Stage lights over a concert crowd' },
  suite: { url: '/email/suite.jpg', w: 1120, h: 560, label: 'Private suite, wide', alt: 'A private suite overlooking the arena, with seating and food service' },
  'suite-view': { url: '/moments/suite.webp', mso: 'suite', w: 1100, h: 825, label: 'Private suite view', alt: 'The view from a private suite, set for guests, looking down to the court' },
  show: { url: '/art/show.webp', mso: 'concert', w: 1280, h: 896, label: 'Arena show, red', alt: 'An arena concert washed in red light, seen from above the crowd' },
  stage: { url: '/art/stage.webp', mso: 'concert', w: 1000, h: 733, label: 'Major concert, green', alt: 'A large concert stage and crowd under green light' },
  dinner: { url: '/moments/dinner.webp', mso: 'suite', w: 900, h: 990, label: 'Dinner with a view', alt: 'A plated dinner served at a concert' },
  shrimp: { url: '/moments/shrimp.webp', mso: 'suite', w: 900, h: 960, label: 'Shrimp cocktail, main stage', alt: 'Shrimp cocktail held up in front of a concert stage' },
  coady: { url: '/concierge@2x.webp', mso: null, w: 800, h: 1000, label: 'Coady at the arena', alt: 'Coady Cline, founder of Seats To Suites, courtside at the arena' },
  'coady-portrait': { url: '/concierge-cutout.webp', mso: null, w: 800, h: 1105, label: 'Coady portrait', alt: 'Coady Cline, founder and lead concierge of Seats To Suites' },
};
// Merge tags per platform. A null means the platform has no such link, so the email leaves it out.
export const PLATFORMS = {
  generic: { label: 'Generic (fill in your own tags)', first: '{{first_name}}', subjectFirst: '{{first_name}}', unsubscribe: '{{unsubscribe_url}}', preferences: '{{preferences_url}}', browser: '{{browser_url}}', address: '{{mailing_address}}' },
  mailchimp: { label: 'Mailchimp', first: '*|IF:FNAME|**|FNAME|**|ELSE:|*there*|END:IF|*', subjectFirst: '*|FNAME|*', unsubscribe: '*|UNSUB|*', preferences: '*|UPDATE_PROFILE|*', browser: '*|ARCHIVE|*', address: '*|LIST:ADDRESSLINE|*' },
  brevo: { label: 'Brevo', first: '{{ contact.FIRSTNAME | default : "there" }}', subjectFirst: '{{ contact.FIRSTNAME | default : "there" }}', unsubscribe: '{{ unsubscribe }}', preferences: '{{ update_profile }}', browser: '{{ mirror }}', address: null },
  hubspot: { label: 'HubSpot', first: "{{ personalization_token('contact.firstname', 'there') }}", subjectFirst: "{{ personalization_token('contact.firstname', 'there') }}", unsubscribe: '{{ unsubscribe_link_all }}', preferences: '{{ unsubscribe_link }}', browser: '{{ view_as_page_url }}', address: '{{ site_settings.company_name }}, {{ site_settings.company_street_address_1 }}, {{ site_settings.company_city }}, {{ site_settings.company_state }} {{ site_settings.company_zip }}', head: '<!--\n  templateType: email\n  isAvailableForNewContent: true\n-->\n' },
  klaviyo: { label: 'Klaviyo', first: "{{ first_name|default:'there' }}", subjectFirst: "{{ first_name|default:'there' }}", unsubscribe: '{% unsubscribe_link %}', preferences: '{% manage_preferences_link %}', browser: '{% web_view_link %}', address: '{{ organization.full_address }}' },
  resend: { label: 'Resend Broadcasts', first: '{{{contact.first_name|there}}}', subjectFirst: '{{{contact.first_name|there}}}', unsubscribe: '{{{RESEND_UNSUBSCRIBE_URL}}}', preferences: null, browser: null, address: null },
};
export const ADDRESS_BLANK = '[ADD YOUR BUSINESS MAILING ADDRESS]';
