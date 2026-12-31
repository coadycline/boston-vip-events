// The master template and eight campaigns. Events were on the seatstosuites.com calendar on December 31, 2026.
// Confirm every date and what you can source before sending.
import { BRAND } from './brand.mjs';
import { newSection } from './engine.mjs';

const S = BRAND.site, REQ = `${S}/request`, CAL = `${S}/events`, NIGHT = `${S}/nightlife`;
const cat = (c) => `${CAL}?cat=${encodeURIComponent(c)}`;
const ev = (name, date, time, venue, image, url, note = '', cta = 'Request access') => ({ name, date, time, when: '', venue, note, image, cta, url });
const TD = 'TD Garden', GS = 'Gillette Stadium', FP = 'Fenway Park';
const sec = (type, over) => ({ ...newSection(type), ...over });
const pairs = (...a) => a.map(([subject, preheader]) => ({ subject, preheader }));

const E = {
  knicks: ev('Boston Celtics vs. New York Knicks', '2027-01-13', '7:00 PM', TD, 'celtics', cat('Celtics')),
  rockets: ev('Boston Celtics vs. Houston Rockets', '2027-01-11', '7:30 PM', TD, 'celtics', cat('Celtics')),
  suns: ev('Boston Celtics vs. Phoenix Suns', '2027-01-29', '7:30 PM', TD, 'celtics', cat('Celtics')),
  canes: ev('Boston Bruins vs. Carolina Hurricanes', '2027-01-12', '7:00 PM', TD, 'bruins', cat('Bruins')),
  leafs: ev('Boston Bruins vs. Toronto Maple Leafs', '2027-01-30', '7:00 PM', TD, 'bruins', cat('Bruins')),
  lightning: ev('Boston Bruins vs. Tampa Bay Lightning', '2027-01-18', '1:30 PM', TD, 'bruins', cat('Bruins')),
  opener: { ...ev('Red Sox Home Opener vs. Cincinnati Reds', '2027-04-01', 'Time TBA', FP, 'redsox', cat('Red Sox')) },
  abrams: ev('Gracie Abrams', '2027-03-01', '8:00 PM', TD, 'show', cat('Concert')),
  pauly: ev('DJ Pauly D', '2027-01-16', '10:00 PM', 'Mémoire', 'concert', NIGHT, '', 'Request a table'),
  snake: ev('Snakehips', '2027-01-15', '10:00 PM', 'The Grand Boston', 'concert', NIGHT, '', 'Request a table'),
};
const corp = { name: 'Corporate hospitality', date: '', time: '', when: 'On your schedule', venue: 'TD Garden, Fenway Park and Gillette Stadium', note: 'Suites and group seating for client nights and team outings.', image: 'suite', cta: 'Plan a group night', url: `${S}/#corporate` };
const pats = { ...ev('New England Patriots vs. Miami Dolphins', '2027-01-10', 'Time TBD', GS, 'patriots', cat('Patriots')), date: '', time: '', when: 'January, date and time TBD' };

export const CAMPAIGNS = [
  { id: 'master', file: '00-master', name: 'Master template', goal: 'Every section in one email. Keep what you need, remove the rest.', slug: 'master',
    pairs: pairs(['Where do you want to be?', 'Tell us the event. We’ll handle the rest.'], ['Your next night out in Boston', 'Suites, premium seats and VIP tables, arranged for you.'], ['Exceptional events, personally arranged', 'One request, one person, one all-in total.'], ['What’s on around Boston', 'Games, concerts and nights out worth planning around.'], ['Tell us the occasion', 'We’ll come back with options made for your group.']),
    sections: [
      sec('hero', { image: 'suite-view' }),
      sec('featured', { ...E.knicks, image: 'celtics', kicker: 'Featured experience', body: 'A Wednesday night at the Garden against an old rival. Tell us how you’d like to see it.', options: 'Private suite\nClub seats\nFloor seats', cta: 'Request access', url: REQ }),
      sec('events', { body: 'If you don’t see what you’re looking for, simply ask.', items: [pats, E.pauly, { ...E.suns, image: 'arena' }, E.leafs, E.abrams, E.opener, corp] }),
      sec('services', {}), sec('insider', {}), sec('concierge', {}),
    ] },
  { id: 'weekly', file: '01-weekly-experience-guide', name: 'Weekly Experience Guide', goal: 'Explore the calendar and send a request.', slug: 'weekly-guide',
    pairs: pairs(['Your week in Boston: January 11–16', 'Celtics, Bruins and two big nights out.'], ['Five nights worth leaving the house for', 'The Knicks are in town Wednesday.'], ['Celtics, Bruins or a VIP table?', 'Pick a night this week. We’ll handle the rest.'], ['This week at the Garden', 'Three games in three days, then the weekend.'], ['Where to be this week', 'A short list from your concierge.']),
    sections: [
      sec('hero', { image: 'suite-view', kicker: 'The week of January 11', title: 'Your week in Boston', body: 'Three nights at the Garden, then two at the clubs. Pick one, tell us who’s coming, and we’ll handle the rest.', cta: 'Request your experience', url: REQ }),
      sec('events', { kicker: 'At the Garden', title: 'Games this week', items: [E.rockets, { ...E.canes, image: 'bruins' }, { ...E.knicks, image: 'arena' }] }),
      sec('events', { kicker: 'After dark', title: 'VIP nightlife', body: 'Tables and VIP access, with your host handling the details.', items: [{ ...E.snake, image: 'show' }, E.pauly] }),
      sec('text', { kicker: 'Looking further ahead?', title: 'See the full calendar', body: 'Every upcoming game, concert and night out at TD Garden, Fenway Park, Gillette Stadium and Boston’s best rooms.', cta: 'Explore upcoming events', url: CAL, quiet: true }),
    ] },
  { id: 'exclusive', file: '02-exclusive-experience-alert', name: 'Exclusive Experience Alert', goal: 'Get a request for one event.', slug: 'exclusive-alert',
    pairs: pairs(['Celtics vs. Lakers, February 2', 'Tell us how you want to see it.'], ['The Lakers are coming to Boston', 'One night at the Garden. Let’s plan yours.'], ['February 2 at TD Garden', 'Suites, club seats and floor seats, by request.'], ['Your view of Celtics–Lakers', 'Send your group size. We’ll send options.'], ['One for the calendar: Celtics–Lakers', 'Insider List members hear from us first.']),
    sections: [
      sec('hero', { image: 'suite-view', kicker: 'Insider alert', title: 'Celtics. Lakers. Your view.', body: 'Some games you watch. Some you host. The Lakers visit TD Garden on February 2, and we’d like to arrange your night.', cta: '', url: '' }),
      sec('featured', { image: '', name: 'Boston Celtics vs. Los Angeles Lakers', date: '2027-02-02', time: '8:00 PM', venue: TD, kicker: 'Tuesday night', body: 'Tell us how many are coming and how you’d like to watch. We’ll source what’s available and send you personalized options.', options: 'Private suite with food and drinks\nClub seats\nFloor seats', cta: 'Check availability', url: REQ }),
      sec('letter', { body: 'No payment is due until you approve a proposal. You’ll see what’s included and one all-in total, in writing, first.', sign: true }),
    ] },
  { id: 'lastminute', file: '03-last-minute-access', name: 'Last-Minute Access', goal: 'Get a fast request, text or call for an event in the next few days.', slug: 'last-minute',
    pairs: pairs(['Free Tuesday night?', 'Bruins vs. Sabres, 7:30 PM at the Garden.'], ['Bruins on Tuesday. Want in?', 'Send your group size and we’ll start looking.'], ['This Tuesday at TD Garden', 'It’s short notice. That’s what we’re here for.'], ['Short notice, good night', 'Tell us tonight. We’ll check what’s possible.'], ['Tuesday plans?', 'The Bruins are home against the Sabres.']),
    sections: [
      sec('hero', { image: 'bruins', kicker: 'This Tuesday', title: 'Free Tuesday night?', body: 'The Bruins host the Sabres at 7:30 PM. Tell us how many are coming, and we’ll check what’s open right now.', cta: 'Check availability', url: REQ }),
      sec('events', { kicker: '', title: '', body: '', items: [{ ...ev('Boston Bruins vs. Buffalo Sabres', '2027-01-05', '7:30 PM', TD, '', ''), note: 'Options change by the hour this close to puck drop.', cta: '' }] }),
      sec('concierge', { image: '', kicker: 'The fastest way', title: 'Text Coady', body: 'For events this week, a text is quickest. Send the event, your group size and a budget, and you’ll get a straight answer.', phone: true, cta: '', url: '' }),
    ] },
  { id: 'welcome', file: '04-insider-welcome', name: 'Insider Welcome', goal: 'Get a new subscriber’s first request.', slug: 'insider-welcome',
    pairs: pairs(['You’re on the Insider List', 'Here’s what happens next.'], ['Welcome to Seats To Suites', 'One request, one person, one all-in total.'], ['You’re in', 'You’ll hear about private experiences first.'], ['A quick hello from Coady', 'Tell me where you want to be.'], ['Welcome. Where to first?', 'Suites, premium seats and VIP tables around Boston.']),
    sections: [
      sec('hero', { image: 'suite-view', kicker: 'Welcome to the Insider List', title: 'You’re in', body: 'You’ll be first to hear about private experiences, suite nights and last-minute opportunities around Boston. Already have a date in mind?', cta: 'Request your experience', url: REQ }),
      sec('steps', {}),
      sec('services', { kicker: 'What we arrange', title: 'From seats to suites' }),
      sec('concierge', { title: 'Meet your concierge', cta: '', url: '' }),
    ] },
  { id: 'corporate', file: '05-corporate-hospitality', name: 'Corporate Hospitality', goal: 'Start a suite or group conversation with a business.', slug: 'corporate-hospitality',
    pairs: pairs(['Hosting clients this season?', 'Suites, group seating and VIP tables, handled for you.'], ['A better client dinner', 'It comes with a game and a private suite.'], ['Your next team outing, handled', 'One concierge from first call to final buzzer.'], ['Bring clients to the suite level', 'Tell us the date and the guest list. We’ll plan the rest.'], ['Plan your season of client nights', 'Celtics, Bruins, Patriots, Red Sox and concerts.']),
    sections: [
      sec('hero', { image: 'suite', kicker: 'Corporate & groups', title: 'Entertain clients like you own the building', body: 'Private suites, premium group seating and VIP tables for client nights, team outings and celebrations. One concierge handles it from start to finish.', cta: 'Request suite access', url: REQ }),
      sec('text', { kicker: 'What to expect', title: 'You host. We handle the details.', body: 'Suites can include catering, parking and a private entrance. What’s included depends on the venue, and we confirm it in writing before you book.\n\nGroups of any size are welcome, from four seats together to a full suite.' }),
      sec('photo', { image: 'patriots', body: 'In-suite dining, Gillette Stadium' }),
      sec('steps', { title: 'From first call to final buzzer', items: [{ name: 'Tell us who you’re hosting', note: 'Your date, guest count and a rough budget are enough to start.' }, { name: 'Review your options', note: 'Personalized proposals with what’s included and one all-in total.' }, { name: 'Enjoy the night', note: 'We coordinate the details, and there’s a person to text on the night.' }] }),
      sec('concierge', { title: 'Talk it through with Coady', body: 'Planning one client night or a full season? Coady Cline brings 20+ years of Boston hospitality to the conversation.', cta: '', url: '' }),
    ] },
  { id: 'major', file: '06-major-event-announcement', name: 'Major Event Announcement', goal: 'Capture early requests for a playoff run, big tour or special event.', slug: 'major-event',
    pairs: pairs(['Oasis at Gillette Stadium', 'Three nights in August. Plan yours early.'], ['Oasis, live in August', 'August 10, 13 and 14 at Gillette Stadium.'], ['Three nights of Oasis', 'Choose your night. We’ll arrange the rest.'], ['The summer’s big one', 'Oasis Live ’27 comes to Gillette Stadium.'], ['Which night are you going?', 'Oasis plays Gillette Stadium three times this August.']),
    sections: [
      sec('hero', { image: 'show', kicker: 'Save the dates', title: 'Oasis Live ’27', body: 'Three nights at Gillette Stadium this August. Choose your night, and we’ll shape the experience around your group.', cta: 'Customize your experience', url: REQ }),
      sec('events', { kicker: 'Gillette Stadium, Foxborough', title: 'Choose your night', style: 'agenda', items: ['2027-08-10', '2027-08-13', '2027-08-14'].map((d) => ({ ...ev('Oasis Live ’27', d, '7:00 PM', GS, '', cat('Concert')) })) }),
      sec('text', { kicker: 'Your night, your way', title: 'Start with how you want to feel', body: 'In the middle of the floor, in a club seat with room to breathe, or hosting friends in a private suite. Tell us which sounds right. We’ll source what’s available and confirm every detail before you pay.', cta: '', url: '' }),
    ] },
  { id: 'personal', file: '07-personal-concierge', name: 'Personal Concierge Email', goal: 'Start a one-to-one conversation with Coady.', slug: 'personal-note',
    pairs: pairs(['A quick note from Coady', 'What are you looking forward to this year?'], ['What’s next on your list?', 'Tell me the event. I’ll give you a straight answer.'], ['It’s Coady from Seats To Suites', 'I’d like to help plan your next night out.'], ['Anything coming up?', 'A birthday, a client night, a game you’ve been eyeing.'], ['Where do you want to be this year?', 'Send me a line and I’ll get to work.']),
    sections: [
      sec('letter', { body: 'Hi {first},\n\nIt’s Coady. I’ve spent more than 20 years in Boston hospitality, and the best nights still start the same way: someone tells me what they have in mind.\n\nSo, what’s coming up for you? It might be a birthday, a client you’d like to impress, or a game you’ve been eyeing since the schedule came out.\n\nSend me the event, how many are coming and a rough budget. I’ll look into it myself and give you a straight answer on how we can make it happen. You don’t pay anything until you approve a proposal.', sign: true }),
      sec('concierge', { kicker: 'Your concierge', title: 'Text me or send a request', body: 'I read every one. If it’s for this week, a text is fastest.', phone: true, cta: 'Contact your concierge', url: REQ }),
    ] },
  { id: 'monthly', file: '08-monthly-experience-preview', name: 'Monthly Experience Preview', goal: 'Plan ahead from a curated calendar.', slug: 'monthly-preview',
    pairs: pairs(['January in Boston', 'Ten dates worth planning around.'], ['Your January calendar', 'Celtics, Bruins, a Beanpot final and big nights out.'], ['Plan your January', 'Pick a date. We’ll take it from there.'], ['The month ahead, curated', 'The games and nights we’d circle.'], ['What we’re circling in January', 'Knicks, Lightning, Suns, Maple Leafs and more.']),
    sections: [
      sec('hero', { image: 'arena', kicker: 'The month ahead', title: 'January in Boston', body: 'The dates we’d circle, from matinee hockey to late nights at the clubs. Pick one and tell us who’s coming.', cta: '', url: '' }),
      sec('events', { kicker: 'Curated calendar', title: 'Ten dates to know', style: 'agenda', cta: 'Request your experience', url: REQ, items: [
        ev('Boston Bruins vs. Buffalo Sabres', '2027-01-05', '7:30 PM', TD, '', cat('Bruins')), { ...E.canes, image: '' }, { ...E.knicks, image: '' }, { ...E.snake, image: '' }, { ...E.pauly, image: '' }, { ...E.lightning, image: '' },
        ev('Dunkin’ Women’s Beanpot Championship', '2027-01-19', '4:30 PM', TD, '', CAL), ev('Boston Celtics vs. Philadelphia 76ers', '2027-01-21', '7:30 PM', TD, '', cat('Celtics')), { ...E.suns, image: '' }, { ...E.leafs, image: '' }] }),
      sec('photo', { image: 'suite-view', body: 'Before doors: your own room above the court' }),
      sec('text', { kicker: 'Not on the list?', title: 'Simply ask', body: 'We routinely source experiences that aren’t listed. Tell us the event or the occasion, and we’ll look into it.', cta: '', url: '' }),
    ] },
];
for (const c of CAMPAIGNS) { c.subject = c.pairs[0].subject; c.preheader = c.pairs[0].preheader; }
