/**
 * ============================================================================
 *  YOUR WRITING GOES HERE
 * ============================================================================
 *  Sports City has two kinds of places:
 *
 *  - EXHIBITS (this file): the five exhibits. Only these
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
 *  - `id` links a step to its camera and what happens in the city (the cage
 *    rising, the field changing...). Those live in src/content/presentation.ts.
 *    You can change a heading or text freely without touching them.
 *  - `cites`: which sources support a step (1 = the exhibit's first source).
 *    They are named under the step's text and listed in full on the last screen.
 *  - `sources`: shown on the last step of the exhibit. Every field may stay ''.
 *    Nothing is shown that you did not type.
 *  - `enabled: false` hides an exhibit everywhere; `inPresentation: false`
 *    keeps it in the city but out of Presentation Mode.
 * ============================================================================
 */
import type { PlaceId } from '../state/model';

export interface Source {
  title: string;
  author: string;
  publisher: string;
  date: string;
  /** for a page with no publication date: when you read it, e.g. '6 Dec. 2026' */
  accessed?: string;
  url: string;
  userNote: string;
}

export interface ExhibitStep {
  /** links the step to its camera and city action in presentation.ts */
  id: string;
  /** the step's name on screen */
  heading: string;
  /** your writing for this step, exactly as it should read */
  text: string;
  /** which of the exhibit's `sources` support this step (1 = the first source); shown under the text */
  cites?: number[];
  /** a short sequence shown as a diagram instead of text (the last step of the Sports Megaphone) */
  chain?: string[];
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
    centralQuestion: 'Who can buy control of sport?',
    steps: [
      {
        id: 'money',
        heading: 'The money',
        text: `In September 2026, Manchester City was found guilty of 115 charges violating the Premier League’s financial fair play rules over a nine-season period. Some of the charges they were found guilty of include using “sham contracts” to inflate the revenue of the club and reduce costs, a “significant breach” of the league’s spending limits, and an attempt to “conceal the true state of its finances.” The Premier League has taken over a decade to complete its investigation of Manchester City. During that period of investigation, the club has won 10 major trophies, including three Premier League titles.`,
        cites: [1, 2],
      },
      {
        id: 'accountability',
        heading: 'Accountability',
        text: `Accountability has been an issue throughout the entire process. During the period of investigation, Manchester City’s valuation has grown from $2.1 billion in 2017 to $5.5 billion in 2026 with their revenue increasing from $583 million to $900 million. Part of the reason for the Premier League’s gradual review process of Manchester City has been the fact that the club has generated so much revenue for the league, a valuable component that would be lost if found guilty of their charges and relegated to the lower league.`,
        cites: [1, 3, 4],
      },
      {
        id: 'power',
        heading: 'Power beyond football',
        text: `Manchester City is owned by the Abu Dhabi United Group, an investment group headed by the Emirati royal Sheikh Mansour. Mansour, the current vice president and deputy prime minister of the United Arab Emirates, has invested over $1.3 billion into transfer spending for the club. However, fans and the league have focused more on the fair play violations made by Manchester City and paid no attention to any violations relating to how the funds are being raised. One of Sheikh Mansour’s major revenue streams is the UAE’s support of the RSF forces in the Sudan War, providing the Rapid Support Forces with weapons in exchange for access to the gold mines in the country.`,
        cites: [3],
      },
      {
        id: 'sportswashing',
        heading: 'Sportswashing',
        text: `The United Arab Emirates has used investments such as in Manchester City and Formula 1 Racing to distract fans from their involvement in conflicts such as Sudan. This form of sportswashing allows the country to control its public image internationally, even when news such as Manchester City’s violation of financial fair play becomes the top story relating to the country’s prime minister.`,
      },
    ],
    sources: [
      { title: 'Man City Charges: The Premier League’s Multi-Year Investigation Explained', author: 'Gott, Tom', publisher: 'Sports Illustrated', date: '25 Sept. 2026', accessed: '', url: 'https://www.si.com/soccer/man-city-charges-premier-league-multi-year-investigation-explained', userNote: '' },
      { title: 'Premier League Statement: Manchester City FC', author: '', publisher: 'Premier League', date: '', accessed: '6 Dec. 2026', url: 'https://www.premierleague.com/en/news/4727779/premier-league-statement-manchester-city-fc', userNote: '' },
      { title: 'Why Man City’s Big Spending Is Paying off - and Tottenham’s Isn’t', author: '', publisher: 'Yahoo! Sports', date: '', accessed: '6 Dec. 2026', url: 'https://sports.yahoo.com/articles/why-man-city-big-spending-144509011.html', userNote: '' },
      { title: 'Manchester City', author: '', publisher: 'Forbes', date: '', accessed: '7 Dec. 2026', url: 'https://www.forbes.com/teams/manchester-city/', userNote: '' },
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
    centralQuestion: 'What happens when one organization controls the platform?',
    // your "UFC Pay" section, split into these sections
    steps: [
      {
        id: 'fight',
        heading: 'The fight',
        text: `Mixed martial arts has seen its fan base grow significantly over the past decade.`,
      },
      {
        id: 'corporate',
        heading: 'Corporate structure',
        text: `At the helm of this wave of popularity is the UFC, which tripled its valuation from $4 billion to $12 billion in seven years.`,
        cites: [4],
      },
      {
        id: 'pay',
        heading: 'Fighter pay',
        text: `But as the sport’s revenue has grown, the UFC’s compensation of fighters remains a major point of criticism from both fans and fighters. One study reported that the UFC paid just 18.6% of its total revenue to fighters, by far the lowest of any major sports league. To put that into perspective, players receive 54.2% of total revenue in the NBA, 46.9% in the NFL, and 33.1% in the English Premier League.`,
        cites: [3, 5],
      },
      {
        id: 'expenses',
        heading: 'Fighter expenses',
        text: `And those findings don’t even factor in that fighters see roughly half of their paychecks go to expenses like taxes, managers, and training camps.`,
        cites: [2],
      },
      {
        id: 'market',
        heading: 'Market power',
        text: `The reason the UFC can get away with this is its dominance of mixed martial arts. A 2025 lawsuit alleged that the UFC controlled approximately 90% of the revenue from professional MMA bouts.`,
        cites: [1, 5],
      },
      {
        id: 'contracts',
        heading: 'Contracts and promotional control',
        text: `And by acquiring competitors such as the World Fighting Alliance, Pride Fighting Championships, and Strikeforce, the UFC has left fighters with no choice but to sign its restrictive contracts.`,
        cites: [5],
      },
      {
        id: 'debt',
        heading: 'Fighter debt',
        text: `Because of the insufficient financial support for fighters, many grapple with large amounts of debt in attempting to kickstart their careers. Expenses such as housing, nutrition, training, travel, equipment, and medical bills all mount on the already stressful lives of people in the profession.`,
      },
      {
        id: 'image',
        heading: 'Selling the image',
        text: `Instead of seeing this side of the fighting industry, the UFC’s control over the media allows them to push only their wealthy stars into the limelight to convince fans that the life of a UFC fighter is glamorous. Prior to fights, UFC CEO Dana White often announces that thousands of dollars will be added to the prize for winners which further contributes to the narrative, but fans fail to understand that even a thousand dollar bonus can’t make up for the months of training expenses.`,
      },
      {
        id: 'oligarchy',
        heading: 'Oligarchy',
        text: `The UFC knows it has a monopoly on combat sports, so it refuses to pay fighters what they are owed.`,
      },
    ],
    sources: [
      { title: 'Cirkunovs v. Zuffa LLC et al (2:25-cv-00914), Nevada District Court', author: '', publisher: 'PACER Monitor', date: '', accessed: '6 Dec. 2026', url: 'https://www.pacermonitor.com/public/case/58205970/Cirkunovs_v_Zuffa_LLC_et_al', userNote: '' },
      { title: 'UFC Star Reveals the Truth Fans Don’t Realize Half of Earnings Go to Taxes and Other Deductions', author: 'Markey, Ross', publisher: 'The SportsRush', date: '2 Apr. 2025', accessed: '', url: 'https://thesportsrush.com/ufc-news-ufc-star-reveals-the-truth-fans-dont-realize-half-of-earnings-go-to-taxes-and-other-deductions/', userNote: '' },
      { title: 'Unsealed Docs: UFC Once Commissioned Its Own Fighter Pay Study', author: 'Marrocco, Steven', publisher: 'MMA Fighting', date: '31 Jan. 2024', accessed: '', url: 'https://www.mmafighting.com/2024/1/31/24056305/unsealed-docs-ufc-once-commissioned-its-own-fighter-pay-study', userNote: '' },
      { title: 'WWE & UFC Conference Call', author: '', publisher: 'Corporate WWE', date: '', accessed: '6 Dec. 2026', url: 'https://corporate.wwe.com/f/docs/events-presentations/project-stunner-newco-ir-deck.pdf', userNote: '' },
      { title: 'The Rise, Controversy, and Economics of the Ultimate Fighting Championship', author: 'Zhang, George Ryan', publisher: 'Scholarly Review Journal, Leadership & Innovation Lab', date: '9 Sept. 2026', accessed: '', url: 'https://www.scholarlyreview.org/article/170070-the-rise-controversy-and-economics-of-the-ultimate-fighting-championship', userNote: '' },
    ],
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
    centralQuestion: 'Who controls the physical space of sport?',
    steps: [
      {
        id: 'surface',
        heading: 'Grass vs turf',
        text: `The United States hosted the 2026 World Cup this past summer, using its mega-sized NFL stadiums to hold matches throughout the tournament. As per Fifa regulations, NFL stadium owners were obligated to replace the turf surfaces with grass. Professional soccer players like Real Madrid star Jude Bellingham were very vocal about the fields being “not great at all” and “tough on the knees.” To enjoy a share of the over $15 billion in revenue from the World Cup, NFL owners were more than willing to transform their stadiums into the perfect grass soccer pitches. But a poll released by the NFL Players Association shows that “92% of roughly 1,700 polled players say they want grass over turf.”`,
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
    sources: [],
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
    centralQuestion: 'What happens when sports, business, and political elites share the same networks?',
    steps: [
      {
        id: 'politics',
        heading: 'Politics',
        text: `President Trump has had his fair share of involvement in sport. From the Fifa Peace Prize awarded to him by Gianni Infantino after losing the Nobel Peace Prize to the comments he made on the WNBA, claiming that nobody should watch the league if they won’t stand for the anthem.`,
        cites: [1],
      },
      {
        id: 'network',
        heading: 'PGA / PIF network',
        text: `It isn’t a mystery that the president is a huge fan of golf. In fact the president has spent 156 days of his second term on the golf course. In February 2025, when the PGA Tour held negotiations on a deal with Saudi Arabia’s Public Investment Fund, Trump was asked to step in. Because of his relationship with both parties, the president was able to facilitate that deal between the two groups. Coincidentally, 6 months later, the PGA Tour announced a signature event that would return the PGA tour to Trump’s Doral golf course after withdrawing events from the venue in 2016.`,
      },
      {
        id: 'elite',
        heading: 'Elite networks',
        text: `Sports continue to take advantage of a relationship with politics, allowing politicians like Donald Trump to influence golf fans’ political image of the president while legitimizing leagues such as the PGA during lucrative deals. When golf fans step onto the Doral golf course, their perception of the sport will become conflated with the elements of the golf course that the president can manipulate for his personal agenda.`,
      },
    ],
    sources: [
      { title: 'Trump: Don’t Watch WNBA If Players Won’t Stand for Anthem', author: '', publisher: 'Yahoo! Sports', date: '', accessed: '6 Dec. 2026', url: 'https://sports.yahoo.com/articles/trump-dont-watch-wnba-players-005549260.html', userNote: '' },
    ],
  },

  /* ------------------------------------------------ 05 · Sports Media District */
  // Built from the sentences in your final brief. No source was supplied for this exhibit, so it has no source screen.
  {
    id: 'media',
    place: 'attention',
    enabled: true,
    inPresentation: true,
    exhibitTitle: 'The Sports Megaphone',
    venue: 'Sports Media District',
    shortLabel: 'The Sports Megaphone',
    centralQuestion: 'Who controls the conversation?',
    steps: [
      {
        id: 'audience',
        heading: 'Sports audience',
        text: `Sports commentators build large, loyal audiences through basketball, football, debate, entertainment, and personality.`,
      },
      {
        id: 'politics',
        heading: 'Sports → politics',
        text: `Stephen A. Smith is known primarily through sport. He has begun using that same platform to discuss politics.`,
      },
      {
        id: 'amplified',
        heading: 'Whose voice gets amplified?',
        text: `The issue is not that sports commentators are forbidden from discussing politics. The issue is that attention itself can become power. What happens when a wealthy media personality can convert sports fame into political influence?`,
      },
      {
        id: 'mic',
        heading: 'The microphone',
        text: ``,
        chain: ['Sports', 'Audience', 'Attention', 'Political access', 'Influence'],
      },
    ],
    sources: [],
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
