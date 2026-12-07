/**
 * ============================================================================
 *  YOUR WRITING GOES HERE
 * ============================================================================
 *  Sports City has two kinds of places:
 *
 *  - EXHIBITS (this file): the four locations you have written about. Only these
 *    have text and sources, and only these are in Presentation Mode.
 *  - LANDMARKS (src/content/landmarks.ts): every other place in the city. They
 *    are part of the world (courts, murals, screens) and show no text at all.
 *    To turn a landmark into an exhibit later, add an entry here with its
 *    `place` and remove it from landmarks.ts.
 *
 *  How to write
 *  - Every word a visitor reads about an exhibit comes from this file, exactly
 *    as typed. Nothing in the site writes, completes or rewrites it.
 *  - Each exhibit is a short story told in `steps`, shown one at a time, the
 *    same way in Presentation Mode and when a visitor drives up and enters.
 *    `heading` is the step's name on screen; `text` is your writing for it.
 *    A step with no text is still shown: the camera and the city carry it.
 *  - `id` links a step to its camera and what happens in the city (the cage
 *    rising, the field changing...). Those live in src/content/presentation.ts.
 *    You can change a heading or text freely without touching them.
 *  - `draft`: the label shown for a blank step while you work (npm run dev, or
 *    ?drafts at the end of the address). Never shown on the published site.
 *  - `sources`: shown on the last step of the exhibit. Every field may stay ''.
 *    Nothing is shown that you did not type.
 *  - `enabled: false` hides an exhibit everywhere; `inPresentation: false`
 *    keeps it in the city but out of Presentation Mode.
 *  - Run `npm run writing` to list everything that is still blank.
 * ============================================================================
 */
import type { PlaceId } from '../state/model';

export interface Source {
  title: string;
  author: string;
  publisher: string;
  date: string;
  url: string;
  userNote: string;
}
/** shorthand for a source you have only a link for */
const link = (url: string): Source => ({ title: '', author: '', publisher: '', date: '', url, userNote: '' });

export interface ExhibitStep {
  /** links the step to its camera and city action in presentation.ts */
  id: string;
  /** the step's name on screen */
  heading: string;
  /** your writing for this step, exactly as it should read ('' for a step the city tells on its own) */
  text: string;
  /** shown only while drafting, when `text` is still blank */
  draft?: string;
}

export type ExhibitKey = 'soccer' | 'ufc' | 'football' | 'golf' | 'media';

export interface Exhibit {
  id: ExhibitKey;
  /** the location in Sports City that hosts it (see src/content/stops.ts) */
  place: PlaceId;
  enabled: boolean;
  inPresentation: boolean;
  /** the title visitors see */
  exhibitTitle: string;
  /** the building it lives in */
  venue: string;
  /** a shorter name for tight spots */
  shortLabel: string;
  /** optional, shown on the exhibit's title screen */
  centralQuestion: string;
  steps: ExhibitStep[];
  sources: Source[];
  /** shown only while drafting, when there are no sources yet */
  sourcesDraft?: string;
}

/** The project, as the opening screen, Presentation Mode and the final screen name it. */
export const PROJECT = {
  title: 'Sports and Society:',
  subtitle: 'The Oligarchy in Sports',
  author: 'Sayf Elkousy',
  /** Presentation Mode's opening line */
  tagline: 'A guided tour through ownership, wealth, power, and control in modern sport.',
  /** the final screen's question */
  question: 'Who controls the games we love?',
};

export const EXHIBITS: Exhibit[] = [
  /* ------------------------------------------------ 01 · Soccer stadium */
  {
    id: 'soccer',
    place: 'global-game',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'The Gulf States Buying Sports',
    venue: 'Soccer Stadium',
    shortLabel: 'The Gulf States Buying Sports',
    centralQuestion: '',
    steps: [
      { id: 'club', heading: 'The club', text: `` },
      {
        id: 'money',
        heading: 'The money',
        text: `In September 2026, Manchester City was found guilty of 115 charges violating the Premier League’s financial fair play rules over a nine-season period. Some of the charges they were found guilty of include using “sham contracts” to inflate the revenue of the club and reduce costs, a “significant breach” of the league’s spending limits, and an attempt to “conceal the true state of its finances.” The Premier League has taken over a decade to complete its investigation of Manchester City. During that period of investigation, the club has won 10 major trophies, including three Premier League titles.`,
      },
      {
        id: 'accountability',
        heading: 'Accountability',
        text: `Accountability has been an issue throughout the entire process. During the period of investigation, Manchester City’s valuation has grown from $2.1 billion in 2017 to $5.5 billion in 2026 with their revenue increasing from $583 million to $900 million. Part of the reason for the Premier League’s gradual review process of Manchester City has been the fact that the club has generated so much revenue for the league, a valuable component that would be lost if found guilty of their charges and relegated to the lower league.`,
      },
      {
        id: 'power',
        heading: 'Power beyond football',
        text: `Manchester City is owned by the Abu Dhabi United Group, an investment group headed by the Emirati royal Sheikh Mansour. Mansour, the current vice president and deputy prime minister of the United Arab Emirates, has invested over $1.3 billion into transfer spending for the club. However, fans and the league have neglected how and where the billionaire’s wealth has come from. One of his revenue streams is the UAE’s support of the RSF forces in the Sudan War, providing the Rapid Support Forces with weapons in exchange for access to the gold mines in the country.`,
      },
    ],
    sources: [
      link('https://www.forbes.com/teams/manchester-city/'),
      link('https://www.premierleague.com/en/news/4727779/premier-league-statement-manchester-city-fc'),
      link('https://www.si.com/soccer/man-city-charges-premier-league-multi-year-investigation-explained'),
    ],
  },

  /* ------------------------------------------------ 02 · Kroc Gym */
  {
    id: 'ufc',
    place: 'build-body',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'The UFC Monopoly',
    venue: 'Kroc Gym',
    shortLabel: 'The UFC Monopoly',
    centralQuestion: 'What happens when one promotion becomes powerful enough to define an entire sport?',
    steps: [
      // Your "UFC Pay" section (lightly edited for the presentation at your request), told in this order:
      // the growth of the sport, the thesis, the pay, then the monopoly that makes the pay possible.
      {
        id: 'fight',
        heading: 'The fight',
        text: `Mixed martial arts has seen its fan base grow significantly over the past decade. At the helm of this wave of popularity is the UFC, which tripled its valuation from $4 billion to $12 billion in seven years.`,
      },
      {
        id: 'cage',
        heading: 'The second cage',
        text: `The UFC knows it has a monopoly on combat sports, so it refuses to pay fighters what they are owed.`,
      },
      {
        id: 'labor',
        heading: 'Fighter labor',
        text: `But as the sport’s revenue has grown, the UFC’s compensation of fighters remains a major point of criticism from both fans and fighters. One study reported that the UFC paid just 18.6% of its total revenue to fighters, by far the lowest of any major sports league. To put that into perspective, players receive 54.2% of total revenue in the NBA, 46.9% in the NFL, and 33.1% in the English Premier League. And those findings don’t even factor in that fighters see roughly half of their paychecks go to expenses like taxes, managers, and training camps.`,
      },
      {
        id: 'market',
        heading: 'Market power',
        text: `The reason the UFC can get away with this is its dominance of mixed martial arts. A 2025 lawsuit alleged that the UFC controlled approximately 90% of the revenue from professional MMA bouts. And by acquiring competitors such as the World Fighting Alliance, Pride Fighting Championships, and Strikeforce, the UFC has left fighters with no choice but to sign its restrictive contracts.`,
      },
      { id: 'oligarchy', heading: 'Oligarchy', text: ``, draft: '[USER EXPLANATION]' },
    ],
    sources: [
      // { title: '', author: '', publisher: '', date: '', url: '', userNote: '' },
    ],
    sourcesDraft: '[USER SOURCES]',
  },

  /* ------------------------------------------------ 03 · Football stadium */
  {
    id: 'football',
    place: 'surface',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'The NFL Owners',
    venue: 'Football Stadium',
    shortLabel: 'The NFL Owners',
    centralQuestion: 'When a small group controls the stadium, whose interests does the stadium serve?',
    steps: [
      { id: 'field', heading: 'The field', text: `` },
      {
        id: 'surface',
        heading: 'Grass vs turf',
        text: `The United States hosted the 2026 World Cup this past summer, using its mega-sized NFL stadiums to hold matches throughout the tournament. As per Fifa regulations, NFL stadium owners were obligated to replace the turf surfaces with grass. Professional soccer players like Real Madrid star Jude Bellingham were very vocal about the fields being “not great at all” and “tough on the knees.” To enjoy a share of the over $15 billion in revenue from the World Cup, NFL owners were more than willing to transform their stadiums into the perfect grass soccer pitches. But when a poll released by the NFL Players Association shows that “92% of roughly 1,700 polled players say they want grass over turf.”`,
      },
      {
        id: 'business',
        heading: 'The stadium as business',
        text: `So what’s stopping the NFL stadiums from making the transition? The concerts, monster truck rallies and other events that NFL stadium owners profit from hosting. Those opportunities come at the cost of a significantly worse surface for the players.`,
      },
      {
        id: 'venue',
        heading: 'Control of the venue',
        text: `Additionally, another issue that has arisen from the oligarchy controlling NFL stadiums is their influence over what the public is exposed to at these stadium events. In September 2026, during Ed Sheeran’s tour that had him perform at New Jersey’s MetLife Stadium, one of his co-performers, Macklemore, made comments in support of Palestine. In response to this, New England Patriots owner Robert Kraft threatened to cancel Sheeran’s performance in Gillette Stadium, resulting in Macklemore’s removal from the tour.`,
      },
      {
        id: 'oligarchy',
        heading: 'Oligarchy',
        text: `Regardless of one’s views on the Israel-Palestine conflict, Macklemore invoked his First Amendment right to free speech with his comment and was punished for his views. Oligarchs like Robert Kraft use their control over sports to push their own political agendas. The Kraft family has donated hundreds of thousands of dollars to aiding Israeli soldiers and funded several missions to Israel. A sports stadium, an environment people believe to be an apolitical setting, was the center of a massive controversy on the ideological differences over a political conflict.`,
      },
    ],
    sources: [
      // Add your sources here, e.g.
      // { title: '', author: '', publisher: '', date: '', url: '', userNote: '' },
    ],
    sourcesDraft: '[USER SOURCES]',
  },

  /* ------------------------------------------------ 04 · The Clubhouse (golf) */
  {
    id: 'golf',
    place: 'clubhouse',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'Golf Romance: The Trump Family and the Saudi Royals',
    venue: 'The Clubhouse',
    shortLabel: 'Golf Romance',
    centralQuestion: '',
    steps: [
      { id: 'golf', heading: 'Golf and power', text: `` },
      {
        id: 'politics',
        heading: 'Politics',
        text: `President Trump has had his fair share of involvement in sport. From the Fifa Peace Prize awarded to him by Gianni Infantino after losing the Nobel Peace Prize to the comments he made on the WNBA, claiming that nobody should watch the league if they won’t stand for the anthem.`,
      },
      {
        id: 'network',
        heading: 'PGA / PIF network',
        text: `It isn’t a mystery that the president is a huge fan of golf. In fact the president has spent 156 days of his second term on the golf course. In February 2025, when the PGA Tour held negotiations on a deal with Saudi Arabia’s Public Investment Fund, Trump was asked to step in. Because of his relationship with both parties, the president was able to facilitate that deal between the two groups. Coincidentally, 6 months later, the PGA Tour announced a signature event that would return the PGA tour to Trump’s Doral golf course after withdrawing events from the venue in 2016.`,
      },
      {
        id: 'elite',
        heading: 'Elite networks',
        text: `Sports continue to take advantage of a relationship with politics, allowing politicians like Donald Trump to influence golf fans’ political image of the president while legitimizing leagues such as the PGA during lucrative deals.`,
      },
    ],
    sources: [
      link('https://sports.yahoo.com/articles/trump-dont-watch-wnba-players-005549260.html'),
      // more sources for the other claims:
      // { title: '', author: '', publisher: '', date: '', url: '', userNote: '' },
    ],
  },

  /* ------------------------------------------------ 05 · Sports Media District (the old Social Media Block) */
  // Written for you by Claude at your request (December 2026), from published reporting; check it against the
  // sources before you submit it, and revise anything you would say differently.
  {
    id: 'media',
    place: 'attention',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'The Sports Megaphone',
    venue: 'Sports Media District',
    shortLabel: 'The Sports Megaphone',
    centralQuestion: 'When the people who narrate sport become political voices, whose interests do they speak for?',
    steps: [
      {
        id: 'arena',
        heading: 'Sport talk as a public square',
        text: `Every weekday morning, millions of people gather around sports television the way earlier communities gathered around ritual. Émile Durkheim called the feeling these gatherings produce “collective effervescence”: the shared emotion that binds a group together and makes its symbols feel sacred. Clifford Geertz showed in his study of the Balinese cockfight that a game is never only a game; it is a story a society tells itself about status, money, and who matters. Sports media is where that story is narrated. The announcer, the pundit, and the podcaster are the interpreters of the ritual, the people who tell fans what a game, a contract, or a protest means.

That role carries authority far beyond sport. Fans trust a voice they have heard every day for years, and they often experience that trust as friendship, what media scholars Donald Horton and Richard Wohl called a “para-social” relationship. When that voice turns to politics, the authority built through sport travels with it. This exhibit asks what happens when the people who narrate sport become political voices, and whose interests those voices end up serving.`,
      },
      {
        id: 'stephen',
        heading: 'Stephen A. Smith',
        text: `No sports personality shows the shift more clearly than ESPN’s Stephen A. Smith. In March 2025 he signed a five-year contract with ESPN reported at around $100 million, about $20 million a year, the most the network had paid an on-air personality outside a licensing deal. Reporting on the deal noted that it cut back his NBA duties and gave him more room to talk politics. That fall he launched “Straight Shooter with Stephen A.,” a weekly political show on SiriusXM’s P.O.T.U.S. channel, alongside his sports radio show.

Smith presents himself as a blunt voice outside both parties. He called the Democrats’ handling of the 2024 race “pathetic,” told Sean Hannity he did not consider himself part of the Democratic Party, and praised Donald Trump on Bill Maher’s show while saying he had voted for Kamala Harris. For more than a year he entertained a 2028 presidential run on national television. Then, in March 2026, he ruled it out on Hannity’s podcast with a revealing explanation: “If I have to give up my money, it’s not happening.”`,
      },
      {
        id: 'booth',
        heading: 'A whole booth of political voices',
        text: `Smith is part of a wider pattern that crosses the political spectrum. Joe Rogan, the UFC’s longtime color commentator and the country’s most popular podcaster, hosted Donald Trump for a three-hour interview in October 2024 and endorsed him on the eve of the election. On election night, UFC CEO Dana White thanked “the mighty and powerful Joe Rogan” from Trump’s victory stage. Two weeks later, Trump walked into UFC 309 at Madison Square Garden beside White, embraced Rogan at the broadcast table, and sat cageside next to Elon Musk.

Clay Travis turned a sports website, OutKick, into a right-leaning political brand, sold it to Fox Corporation in 2021, and went on to co-host a syndicated political talk-radio show with Buck Sexton. NBC analyst Tony Dungy used his platform in January 2023 to spread a debunked claim that schools were putting litter boxes in bathrooms for students who “identify as cats,” then apologized. On the other side, TNT’s Charles Barkley rallied for Democrat Doug Jones in Alabama in 2017, telling voters “we got to stop looking like idiots to the nation.” The pattern is not one party. The sports booth has become a political stage.`,
      },
      {
        id: 'speech',
        heading: 'Who is allowed to speak',
        text: `Not every political voice is treated the same. In 2017, when ESPN’s Jemele Hill called Trump a white supremacist on Twitter, the White House press secretary called it “a fireable offense,” and ESPN later suspended her over a separate tweet. In 2018, Fox News host Laura Ingraham told LeBron James to “shut up and dribble” after he criticized the president. In 2019, ESPN’s Dan Le Batard called the “send her back” chant at a Trump rally un-American and called his network’s no-politics policy cowardly; ESPN’s president, Jimmy Pitaro, had already insisted, “We are not a political organization.” Six years later, the same network paid Stephen A. Smith a record salary in a deal reported to give him more room to talk politics.

The anthropologist Mary Douglas described dirt as “matter out of place”: what a culture labels impure is whatever breaks its categories. “Keep politics out of sports” works the same way. Politics is declared out of place when it comes from Black athletes or from critics of power, and it is welcomed as entertainment when it fits the business. Whoever owns the platform decides what counts as politics.`,
      },
      {
        id: 'wealth',
        heading: 'Rich men talking',
        text: `Pierre Bourdieu argued that people speak from positions in a social field, carrying different amounts of economic capital (money) and symbolic capital (prestige and trust). Sports media’s biggest political voices hold enormous amounts of both. Smith’s ESPN deal is worth about $20 million a year before his SiriusXM, podcast, and YouTube income. Rogan’s 2024 Spotify deal was reported at up to $250 million. Travis sold his company to a media conglomerate. Their employers, among them Disney, Fox, and Spotify, are themselves powerful players in the business of sport.

That position shapes what gets said. The political arguments on these shows tend to center on personalities, party theatrics, and culture-war flashpoints: who is “pathetic,” who should “shut up.” Much less of the conversation reaches the economic questions raised by the other exhibits in this city: how much of the revenue athletes receive, who pays for stadiums, who owns the leagues. Antonio Gramsci called this hegemony, the process by which the interests of the powerful come to feel like common sense. A commentator worth tens of millions does not need to defend the wealthy openly. By treating politics as another contest of personalities, he keeps the system that pays him out of view. Smith said as much himself when he explained why he would not run for president: he was not giving up his money.`,
      },
      {
        id: 'mic',
        heading: 'The hand on the microphone',
        text: `Together, these examples show how sports media completes the oligarchy traced through Sports City. Owners control the clubs, the leagues, the venues, and the contracts. Sovereign funds and politicians meet on the golf course. The commentators control the story told about all of it, and the biggest of them are now wealthy, politically connected figures in their own right. When Trump arrived at UFC 309, the promoter, the commentator, the billionaire, and the politician were all within a few feet of one another at cageside.

Sport’s cultural power comes from the sense that it belongs to everyone: the fans in the stands, the kids on the court, the people arguing about last night’s game at work. The question this exhibit leaves is who gets to hold the microphone in that conversation, and whether a handful of very rich voices, paid by the companies that profit from the games, can speak for the people who love them.`,
      },
    ],
    sources: [
      { title: 'Stephen A. Smith agrees to new ESPN contract worth $100 million, source says', author: '', publisher: 'NBC News', date: 'March 2025', url: 'https://www.nbcnews.com/sports/sports/stephen-smith-agrees-new-espn-contract-100-million-source-says-rcna195251', userNote: '' },
      { title: 'Stephen A. Smith Reportedly Agrees to New Nine-Figure Deal With ESPN', author: '', publisher: 'Sports Illustrated', date: 'March 2025', url: 'https://www.si.com/media/stephen-a-smith-agrees-new-nine-figure-deal-espn', userNote: '' },
      { title: 'Stephen A. Smith signs deal with SiriusXM for radio shows on sports, current events', author: '', publisher: 'Associated Press (via The Washington Times)', date: 'June 4, 2025', url: 'https://m.washingtontimes.com/news/2025/jun/4/stephen-smith-signs-deal-siriusxm-radio-shows-sports-current-events/', userNote: '' },
      { title: 'Stephen A. Smith critiques Democrats, praises Trump for promises in Bill Maher appearance', author: '', publisher: 'Fox Baltimore', date: '2025', url: 'https://foxbaltimore.com/news/nation-world/stephen-a-smith-critiques-democrats-praises-trump-for-promises-in-bill-maher-appearance-kamala-harris-american-people-real-time-white-house-captiol-hill-campaign-promises-espn-sports-commentator', userNote: '' },
      { title: 'Stephen A. Smith says Democrats are ‘lost,’ hints he is seriously considering presidential run', author: '', publisher: 'Fox News', date: '2025', url: 'https://www.foxnews.com/media/stephen-a-smith-says-democrats-lost-hints-seriously-considering-presidential-run', userNote: '' },
      { title: 'Stephen A. Smith Ends Speculation About Potential 2028 Presidential Run', author: '', publisher: 'Barrett Media', date: 'March 9, 2026', url: 'https://barrettmedia.com/2026/03/09/stephen-a-smith-ends-speculation-about-potential-2028-presidential-run/', userNote: '' },
      { title: 'Joe Rogan endorses Trump on eve of Election Day', author: '', publisher: 'Axios', date: 'November 4, 2024', url: 'https://www.axios.com/2024/11/05/joe-rogan-endorses-trump-on-eve-of-election-day', userNote: '' },
      { title: 'Dana White Hails Joe Rogan, Theo Von, NELK Boys And Adin Ross in Fiery Trump Victory Speech', author: '', publisher: 'Mediaite', date: 'November 2024', url: 'https://www.mediaite.com/trump/dana-white-hails-joe-rogan-theo-von-nelk-boys-and-adin-ross-in-fiery-trump-victory-speech', userNote: '' },
      { title: 'Trump attends UFC event at Madison Square Garden', author: '', publisher: 'CBS News', date: 'November 16, 2024', url: 'https://www.cbsnews.com/news/trump-madison-square-garden-ufc-event', userNote: '' },
      { title: 'Spotify renews deal with podcaster Joe Rogan', author: '', publisher: 'CNBC', date: 'February 2, 2024', url: 'https://www.cnbc.com/2024/02/02/spotify-renews-deal-with-podcaster-joe-rogan.html', userNote: '' },
      { title: 'Fox Buys Outkick, the Right-Leaning Sports Website Founded By Brash Radio Host Clay Travis', author: '', publisher: 'Mediaite', date: 'May 2021', url: 'https://www.mediaite.com/sports/fox-buys-outkick-the-right-leaning-sports-website-founded-by-brash-radio-host-clay-travis', userNote: '' },
      { title: 'Tony Dungy Issues Apology for Tweet Promoting Anti-Transgender Rhetoric', author: '', publisher: 'Sports Illustrated', date: 'January 21, 2023', url: 'https://www.si.com/media/2023/01/21/tony-dungy-issues-apology-anti-transgender-rhetoric-tweet-nbc', userNote: '' },
      { title: 'Charles Barkley to Alabama: ‘We got to stop looking like idiots’', author: '', publisher: 'Chicago Sun-Times', date: 'December 12, 2017', url: 'https://chicago.suntimes.com/2017/12/12/18388496/charles-barkley-to-alabama-we-got-to-stop-looking-like-idiots', userNote: '' },
      { title: 'White House suggests ESPN fire anchor who called Trump ‘white supremacist’', author: '', publisher: 'NBC News', date: 'September 13, 2017', url: 'https://www.nbcnews.com/politics/politics-news/white-house-suggests-espn-fire-anchor-who-called-trump-white-n801136', userNote: '' },
      { title: 'ESPN Suspends Host Jemele Hill Over Controversial Tweet', author: '', publisher: 'NPR', date: 'October 10, 2017', url: 'https://www.npr.org/2017/10/10/556962376/espn-suspends-host-jemele-hill-over-controversial-tweet', userNote: '' },
      { title: 'Laura Ingraham Told LeBron James To Shut Up And Dribble; He Went To The Hoop', author: '', publisher: 'NPR', date: 'February 19, 2018', url: 'https://www.npr.org/sections/thetwo-way/2018/02/19/587097707/laura-ingraham-told-lebron-james-', userNote: '' },
      { title: 'Dan Le Batard Calls Out ESPN’s ‘No Politics’ Policy as ‘Weak,’ ‘Cowardly’', author: '', publisher: 'Sports Illustrated', date: 'July 19, 2019', url: 'https://www.si.com/extra-mustard/2019/07/19/dan-le-batard-espn-no-politics-policy-weak-cowardly-donald-trump', userNote: '' },
      { title: 'Distinction: A Social Critique of the Judgement of Taste', author: 'Pierre Bourdieu', publisher: 'Harvard University Press', date: '1984', url: '', userNote: '' },
      { title: 'Purity and Danger: An Analysis of Concepts of Pollution and Taboo', author: 'Mary Douglas', publisher: 'Routledge', date: '1966', url: '', userNote: '' },
      { title: 'The Elementary Forms of Religious Life', author: 'Émile Durkheim', publisher: 'Free Press (trans. Karen E. Fields, 1995)', date: '1912', url: '', userNote: '' },
      { title: 'Deep Play: Notes on the Balinese Cockfight', author: 'Clifford Geertz', publisher: 'Daedalus 101(1)', date: '1972', url: '', userNote: '' },
      { title: 'Selections from the Prison Notebooks', author: 'Antonio Gramsci', publisher: 'International Publishers', date: '1971', url: '', userNote: '' },
      { title: 'Mass Communication and Para-Social Interaction', author: 'Donald Horton and R. Richard Wohl', publisher: 'Psychiatry 19(3)', date: '1956', url: '', userNote: '' },
    ],
  },
];

/**
 * NUMBERS FROM YOUR ESSAYS that the city paints on walls, screens and props (the trophy wall, the financial room,
 * the clubhouse calendar, the players' poll banner). They are copied from your steps above. If you revise a figure in
 * an essay, change it here too. Use '' to leave a graphic without a number.
 */
export const FIGURES = {
  soccer: {
    charges: '115',
    trophies: 10,
    valuationFrom: '$2.1B',
    valuationFromYear: '2017',
    valuationTo: '$5.5B',
    valuationToYear: '2026',
    revenueFrom: '$583M',
    revenueTo: '$900M',
    transferSpending: '$1.3B',
  },
  football: {
    playersForGrass: '92%',
    playersPolled: '1,700',
  },
  golf: {
    golfDays: '156',
  },
};

/**
 * GRASS AND TURF — one cell per side and topic. Leave '' for any cell you do not want to fill.
 * The exhibit shows the two sides next to each other and draws no conclusion.
 */
export const SURFACES: Record<string, { grass: string; turf: string }> = {
  playerConcerns: { grass: '', turf: '' },
  maintenance: { grass: '', turf: '' },
  multipurposeUse: { grass: '', turf: '' },
  injuryResearch: { grass: '', turf: '' },
  weather: { grass: '', turf: '' },
  cost: { grass: '', turf: '' },
  durability: { grass: '', turf: '' },
};

/**
 * PLAYING CONDITIONS — add as many case studies as you like. Copy the block, fill it in, remove the comment marks.
 * `image` is a file you put in src/assets/cases, e.g. 'field.jpg' (optional).
 */
export interface ConditionCase {
  event: string;
  date: string;
  description: string;
  source: string;
  analysis: string;
  image?: string;
}
export const CONDITION_CASES: ConditionCase[] = [
  // {
  //   event: '',
  //   date: '',
  //   description: '',
  //   source: '',
  //   analysis: '',
  //   image: '',
  // },
];

/** The opening screen. */
export const OPENING = {
  /** one or two sentences under the title on the loading screen */
  introduction: '',
};

/** The document pages. Each is yours to write; `heading` values can be changed too. */
export const PAGES: Record<'guide' | 'statement' | 'about', { heading: string; body: string }> = {
  guide: { heading: 'Museum guide', body: '' },
  statement: { heading: 'Project statement', body: '' },
  about: { heading: 'About the project', body: '' },
};

/** The bibliography on the Sources page: one entry per line. Nothing is listed until you add it. */
export const SOURCES: string[] = [
  // 'Author. Year. Title. Publisher. URL',
];
