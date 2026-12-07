/**
 * THE COURSE READING LIST — transcribed from the syllabus (CULANTH/SOCIOL/ICS 151CNS, Sports and Society, Fall 2026).
 * Titles only, shown on the Sources page as a reading list. Nothing in the city quotes or summarises them.
 */

export interface Reading {
  id: string;
  /** author(s) and year, as the syllabus lists them */
  who: string;
  year: number | null;
  title: string;
  kind: 'article' | 'chapter' | 'podcast' | 'video' | 'film' | 'report' | 'poem' | 'visit';
  url?: string;
  optional?: boolean;
}

export interface Unit {
  id: string;
  date: string;
  title: string;
  readings: Reading[];
}

const R = (id: string, who: string, year: number | null, title: string, kind: Reading['kind'], url?: string, optional = false): Reading => ({ id, who, year, title, kind, url, optional });

export const SYLLABUS: Unit[] = [
  {
    id: 'intro',
    date: 'Aug 25',
    title: 'Introduction',
    readings: [
      R('brewer2026', 'Jerry Brewer', 2026, 'Welcome to America, the problematic host of the World Cup', 'article', 'https://www.nytimes.com/athletic/7349964/2026/06/12/world-cup-state-of-america-column/'),
      R('boykoff2026climate', 'Jules Boykoff', 2026, '“Green card for the planet”? Fifa’s World Cup is on pace to be a climate catastrophe', 'article', 'https://www.theguardian.com/football/2026/may/17/world-cup-climate-change'),
      R('tinsley2026', 'Justin Tinsley', 2026, 'America wants the World Cup but not the world', 'article', 'https://andscape.com/features/usa-world-cup-2026-immigration-donald-trump-politics-ice/'),
    ],
  },
  {
    id: 'why',
    date: 'Aug 27',
    title: 'Why Study Sports?',
    readings: [
      R('early1996', 'Gerald Early', 1996, 'Baseball, Boxing, and the Charisma of Sport and Race', 'chapter'),
      R('luther-davidson2020', 'Burn It All Down', 2020, 'Jessica Luther and Kavitha Davidson on their book, Loving Sports When They Don’t Love You Back', 'podcast'),
      R('serhan2024', 'Yasmeen Serhan', 2024, 'The IOC wants the Olympics to be apolitical. That’s impossible', 'article', 'https://time.com/7000067/olympics-2024-paris-gaza-israel-ukraine/'),
    ],
  },
  {
    id: 'anthro',
    date: 'Sep 1',
    title: 'An Anthropology of Sport',
    readings: [
      R('guttmann1978', 'Allen Guttmann', 1978, 'From Ritual to Record', 'chapter'),
      R('starn2011', 'Orin Starn', 2011, 'Prologue, The Passion of Tiger Woods', 'chapter'),
      R('dimeo2008', 'Nate Dimeo', 2008, 'Olympic-Sized Racism', 'article', 'https://slate.com/culture/2008/08/remembering-the-anthropology-days-at-the-1904-olympics.html'),
    ],
  },
  {
    id: 'zirin',
    date: 'Sep 8',
    title: 'Visit from Dave Zirin (Sports Editor at The Nation)',
    readings: [R('zirin-visit', 'Dave Zirin', 2026, 'Class visit (Zoom)', 'visit')],
  },
  {
    id: 'labor',
    date: 'Sep 15',
    title: 'Sports, Labor, and Capitalism',
    readings: [
      R('canada2020', 'Tracie Canada', 2020, 'Tackling Care and Capitalism in College Football', 'article', 'https://www.sapiens.org/culture/college-football-racial-capitalism/'),
      R('kirshner2021', 'Alex Kirshner', 2021, 'How some very busy college athletes have profited in the NIL era’s first season', 'article', 'https://slate.com/culture/2021/12/college-athletes-name-image-likeness-nil-pay-first-season.html'),
      R('chen2022', 'Chen Chen', 2022, 'Naming the Ghost of Capitalism in Sport Management', 'article'),
      R('jenkins-swarbrick2023', 'John Jenkins and Jack Swarbrick', 2023, 'College Sports are a Treasure. Don’t Turn Them into the Minor Leagues', 'article'),
      R('weight2023', 'Erianne Weight', 2023, 'UNC Insider: How the ACC Can Save Itself from Conference Realignment Madness', 'article'),
    ],
  },
  {
    id: 'gender',
    date: 'Sep 17',
    title: 'Sports and Gender (In)equity',
    readings: [
      R('ocobock2019', 'Cara Ocobock', 2019, 'Sweating through a gym’s gender barriers', 'article', 'https://www.sapiens.org/culture/women-powerlifters/'),
      R('darvin2021', 'Lindsey Darvin, Anita M. Moorman, Ann Pegoraro', 2021, 'Unequal treatment for college women’s basketball players has deep historical roots', 'article', 'https://theconversation.com/unequal-treatment-for-college-womens-basketball-players-has-deep-historical-roots-157555'),
      R('cramer2022', 'Maria Cramer', 2022, 'How Women’s Sports Teams Got Their Start', 'article', 'https://www.nytimes.com/2022/04/28/sports/title-ix-anniversary-womens-sports.html'),
      R('buhler2024', 'Ashlee Buhler', 2024, 'Paris 2024 sets milestone as first Olympics to achieve full gender parity', 'article', 'https://www.nbcolympics.com/news/paris-2024-sets-milestone-first-olympics-achieve-full-gender-parity'),
    ],
  },
  {
    id: 'binary',
    date: 'Sep 22',
    title: 'Sports and the Gender Binary',
    readings: [
      R('luther2021', 'Jessica Luther', 2021, 'The Playing Field', 'article', 'https://www.vox.com/the-highlight/22423132/anti-transgender-bills-women-sports-fairness'),
      R('delacretaz2021', 'Frankie de la Cretaz', 2021, 'Living Nonbinary in a Binary Sports World', 'article', 'https://www.si.com/wnba/2021/04/16/nonbinary-athletes-transgender-layshia-clarendon-quinn-rach-mcbride-daily-cover'),
      R('hartemann2021', 'Gabby Omoni Hartemann', 2021, 'Stop Erasing Transgender Stories from History', 'article', 'https://www.sapiens.org/archaeology/transgender-people-exist-in-history/'),
      R('thorpe-storr2024', 'Holly Thorpe and Ryan Storr', 2024, 'Misinformation, abuse and injustice: breaking down the Olympic boxing firestorm', 'article', 'https://theconversation.com/misinformation-abuse-and-injustice-breaking-down-the-olympic-boxing-firestorm-236061'),
      R('pauly2026', 'Madison Pauly', 2026, 'The Heritage Foundation Only Wanted to Protect Women’s Sports When it was about Trans Athletes', 'article'),
    ],
  },
  {
    id: 'review',
    date: 'Sep 29',
    title: 'Review Day',
    readings: [
      R('changing-the-game', 'Changing the Game', null, 'Changing the Game (documentary, Hulu)', 'film'),
      R('transformer', 'Transformer', null, 'Transformer (documentary, Netflix / Duke Libraries)', 'film'),
    ],
  },
  {
    id: 'body',
    date: 'Oct 1',
    title: 'Performance and the Body',
    readings: [
      R('gonzalez2013', 'Olatz González Abrisketa', 2013, 'Bodies out of Place, in Playing Fields', 'chapter'),
      R('heffernan2018', 'Conor Heffernan', 2018, 'The Fascinating Story of the First Bodybuilding Show', 'article', 'https://barbend.com/first-bodybuilding-show-eugen-sandow/'),
      R('ahmed2021', 'Shireen Ahmed', 2021, 'Forcing women out of clothing is just as violent as forcing them into it', 'article'),
      R('ahmed2024', 'Shireen Ahmed', 2024, 'French hijab ban in sports called a “shameful moment” as it prepares to host Olympics', 'article', 'https://www.cbc.ca/sports/olympics/shireen-ahmed-olympics-hijab-ban-1.7265997'),
    ],
  },
  {
    id: 'nation',
    date: 'Oct 6',
    title: 'Sporting Bodies and the Nation',
    readings: [
      R('bryant2020', 'Howard Bryant', 2020, 'Police, Protest, Pandemic, & the end of the 9/11 era', 'article', 'https://www.espn.com/espn/story/_/id/29979519/police-protest-pandemic-end-9-11-era'),
      R('vang2021', 'Angela Vang', 2021, 'Sunisa Lee is representing America in the Tokyo Olympics', 'article', 'https://time.com/6085002/sunisa-lee-hmong-american-tokyo-olympics/'),
    ],
  },
  {
    id: 'activism',
    date: 'Oct 8',
    title: 'Athlete Activism',
    readings: [
      R('cox2022', 'Courtney M. Cox', 2022, 'The Limits of Smooth Legacies: 1968, Feminist History, and the Tradition of Athlete Activism: An Interview With Amira Rose Davis', 'article'),
      R('oneal2025', 'Lonnae O’Neal', 2025, '“Revolt of the Black Athlete” author Dr. Harry Edwards says the new equality movement is coming to sports and the nation', 'article', 'https://andscape.com/features/revolt-of-the-black-athlete-author-dr-harry-edwards-says-a-new-equality-movement-is-coming-to-sports-and-the-nation/'),
      R('boykoff2026olympics', 'Jules Boykoff', 2026, 'At the Olympics, politics has always come before sports', 'article'),
      R('usc2026', 'USC Race and Equity Center', 2026, 'Let Us Speak: Pro Athletes’ Views on Social Justice and Activism', 'report', 'https://race.usc.edu/2026/02/18/center-research-report-94-of-pro-athletes-support-the-right-to-engage-in-activism/'),
    ],
  },
  {
    id: 'tech',
    date: 'Oct 15',
    title: 'Technology',
    readings: [
      R('esmonde2019', 'Katelyn Esmonde', 2019, '“There’s only so much data you can handle in your life”: Accommodating and Resisting Self-Surveillance in Women’s Running and Fitness Tracking Practices', 'article'),
      R('nbc2022', 'NBC News', 2022, 'Online gambling makes sports betting easier than ever, alarming addiction experts', 'video'),
      R('zirin-boykoff2024', 'Dave Zirin and Jules Boykoff', 2024, 'The Olympics Have Turned Paris into a Panopticon', 'article', 'https://www.thenation.com/article/society/olympics-paris-surveillance-police/'),
      R('boykoff2026betting', 'Jules Boykoff', 2026, 'The World Cup Meets Casino Capitalism', 'article', 'https://www.thenation.com/article/society/world-cup-betting-markets-gambling-casino-capitalism/'),
    ],
  },
  {
    id: 'celebrity',
    date: 'Oct 20',
    title: 'Sports Celebrity',
    readings: [
      R('sheppard2019', 'Samantha Sheppard', 2019, 'Boobie Miles: Failure and Friday Night Lights', 'chapter'),
      R('tinsley2022', 'Justin Tinsley', 2022, 'For Allen Iverson, it was never just about “practice”', 'article', 'https://andscape.com/features/for-allen-iverson-it-was-never-just-about-practice/'),
      R('lawrence2026', 'Andrew Lawrence', 2026, 'The eternal whirring of the Caitlin Clark conspiracy machine has shifted into a new gear', 'article', 'https://www.theguardian.com/sport/2026/jul/01/caitlin-clark-wnba-treatment-alyssa-thomas'),
      R('laettner', 'I Hate Christian Laettner', null, 'I Hate Christian Laettner (ESPN 30 for 30)', 'film', undefined, true),
    ],
  },
  {
    id: 'race',
    date: 'Oct 22',
    title: 'Race and/or Class',
    readings: [
      R('carrington-whiteness', 'We Need to Talk about Whiteness', null, 'Whiteness and sport (with Prof. Ben Carrington)', 'podcast'),
      R('stephens-davidowitz2013', 'Seth Stephens-Davidowitz', 2013, 'In the NBA, Zip Code Matters', 'article', 'https://www.nytimes.com/2013/11/03/opinion/sunday/in-the-nba-zip-code-matters.html'),
      R('football-island', '60 Minutes', null, 'Football Island', 'video'),
    ],
  },
  {
    id: 'asian',
    date: 'Oct 29',
    title: 'Asian-American Athletes',
    readings: [
      R('arnaldo2016', 'Constancio Arnaldo', 2016, 'Manny “Pac-Man” Pacquiao, the Transnational Fist, and the Southern California Ringside Community', 'chapter'),
      R('beeline', 'Beeline', null, 'Beeline: What Spelling Bees Reveal about Generation Z’s New Path to Success', 'video'),
      R('38-garden', '38 at the Garden', null, '38 at the Garden (HBO)', 'film', undefined, true),
    ],
  },
  {
    id: 'film-black-ice',
    date: 'Nov 3',
    title: 'Film Day',
    readings: [R('black-ice', 'Black Ice', null, 'Black Ice (documentary)', 'film')],
  },
  {
    id: 'biology',
    date: 'Nov 10',
    title: 'The Biologization of the Sporting Black Body',
    readings: [
      R('cobb1936', 'W. Montague Cobb', 1936, 'Race and Runners', 'article'),
      R('hoberman1997', 'John Hoberman', 1997, 'Theories of Racial Athletic Aptitude, in Darwin’s Athletes', 'chapter'),
      R('canada-carter2021', 'Tracie Canada and Chelsey R. Carter', 2021, 'The NFL’s Racist “Race Norming” is an Afterlife of Slavery', 'article', 'https://www.scientificamerican.com/article/the-nfls-racist-race-norming-is-an-afterlife-of-slavery/'),
    ],
  },
  {
    id: 'normal',
    date: 'Nov 12',
    title: '“Normal” Sporting Bodies',
    readings: [
      R('contois2018', 'Emily Contois', 2018, 'Not a Day for Salads', 'article', 'https://nursingclio.org/2018/02/01/not-a-day-for-salads-the-football-food-rules-of-the-super-bowl/'),
      R('lemond2021', 'Angela Lemond', 2021, 'How BMI Came to Define Obesity, and Why This Measure is Flawed', 'article', 'https://www.everydayhealth.com/diet-nutrition/bmi/bmi-flaws-history-other-ways-measure-body-weight/'),
      R('carlan2021', 'Hannah Carlan', 2021, 'The Racial Language of Fat Phobia', 'article', 'https://www.anthropology-news.org/articles/the-racial-language-of-fatphobia/'),
      R('sperry2022', 'Eileen Sperry', 2022, 'Anti-Blackness as Anti-Fatness: An Interview with Da’Shaun L. Harrison', 'article', 'https://nursingclio.org/2022/04/21/anti-blackness-as-anti-fatness-an-interview-with-dashaun-l-harrison/'),
    ],
  },
  {
    id: 'histories',
    date: 'Nov 17',
    title: 'Varying Sport Histories',
    readings: [
      R('carson2015', 'A.D. Carson', 2015, 'See the Stripes [Clemson University]: A Poem', 'poem'),
      R('nwfl2021', 'The Nation Podcast', 2021, 'The Hidden History of the National Women’s Football League', 'podcast'),
      R('prodigies2022', 'American Prodigies', 2022, 'We’re Inevitable', 'podcast'),
    ],
  },
  {
    id: 'film-weight-of-gold',
    date: 'Nov 24',
    title: 'Film Day',
    readings: [R('weight-of-gold', 'The Weight of Gold', null, 'The Weight of Gold (documentary)', 'film')],
  },
  {
    id: 'health',
    date: 'Dec 1',
    title: 'Health Considerations',
    readings: [
      R('brown2021', 'Letisha Engracia Cardoso Brown', 2021, 'Simone Biles & Black Sportswomen are amazing but not unbreakable', 'article', 'https://firstandpen.com/simone-biles-and-black-sportswomen-are-amazing-but-not-unbreakable/'),
      R('murfree-brison2022', 'Jessica Murfree and Natasha Brison', 2022, 'Heat risk and young athletes — rising temperatures lead to lawsuits and environmental injustice', 'article', 'https://theconversation.com/heat-risk-and-young-athletes-rising-temperatures-lead-to-lawsuits-and-environmental-injustice-185189'),
      R('pbs2023', 'PBS NewsHour', 2023, 'Why ACL injuries are more common in female athletes than male counterparts', 'video', 'https://www.pbs.org/newshour/show/why-acl-injuries-are-more-common-in-female-athletes-than-male-counterparts'),
      R('bachynski2024', 'Kathleen Bachynski and Asher Clissold', 2024, 'SpongeBob, Slime, and Brain Injuries: A Dangerous Combination for Kids', 'article', 'https://www.thehastingscenter.org/spongebob-slime-and-brain-injuries-a-dangerous-combination-for-kids/'),
    ],
  },
];

export const READINGS: Record<string, Reading & { unit: Unit }> = Object.fromEntries(SYLLABUS.flatMap((u) => u.readings.map((r) => [r.id, { ...r, unit: u }])));

/** Short in-text citation, e.g. "Ocobock 2019". */
export function cite(id: string) {
  const r = READINGS[id];
  if (!r) return id;
  if (r.kind === 'film') return r.title.replace(/ \(.*\)$/, '');
  const lead = r.who.split(/,| and /)[0].trim().split(' ').slice(-1)[0];
  const org = r.kind === 'podcast' || r.kind === 'video' || r.kind === 'report';
  const many = /,| and /.test(r.who) && !org;
  return `${many ? `${lead} et al.` : r.who.includes(' ') && !org ? lead : r.who} ${r.year ?? ''}`.trim();
}

/** The five subway lines on the city map, each a strand of the course. */
export const LINES = [
  { id: 'play', name: 'PLAY LINE', color: '#e0a92e', about: 'Courts, playground, parks' },
  { id: 'body', name: 'BODY LINE', color: '#c8423a', about: 'Gym, court, field' },
  { id: 'power', name: 'POWER LINE', color: '#2f5d8a', about: 'Stadiums and plazas' },
  { id: 'labor', name: 'LABOR LINE', color: '#2f6d4a', about: 'Workplaces' },
  { id: 'media', name: 'MEDIA LINE', color: '#6a3d7a', about: 'Screens and billboards' },
] as const;
export type LineId = (typeof LINES)[number]['id'];
