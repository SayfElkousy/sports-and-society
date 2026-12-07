/**
 * ARTWORKS — what a visitor sees when they stop at a mural or sculpture.
 * `symbolism` only names what is drawn. `userExplanation` and `source` are yours: leave '' and the site shows a
 * placeholder. No quotations, biographies or interpretations are written for you.
 */
export interface Artwork {
  id: string;
  athleteName: string;
  artworkTitle: string;
  symbolism: string;
  userExplanation: string;
  source: string;
}

export const ARTWORKS: Artwork[] = [
  { id: 'claiborne', athleteName: 'C.B. Claiborne', artworkTitle: 'Claiborne Court', symbolism: 'Film poster; the number 35 on the court and a blue door', userExplanation: '', source: '' },
  { id: 'edwards', athleteName: 'Harry Edwards', artworkTitle: 'The Podium', symbolism: 'Raised fist, empty steps, microphone, folded newspaper', userExplanation: '', source: '' },
  { id: 'pacquiao', athleteName: 'Manny Pacquiao', artworkTitle: 'Pacquiao Street', symbolism: 'Two boxers, ropes, gloves on a wire', userExplanation: '', source: '' },
  { id: 'biles', athleteName: 'Simone Biles', artworkTitle: 'Biles Way', symbolism: 'Balance beam, rings of motion, taped trophy', userExplanation: '', source: '' },
  { id: 'kroc', athleteName: 'Janae Kroc', artworkTitle: 'Kroc Gym', symbolism: 'Barbell, plates, repeated portrait', userExplanation: '', source: '' },
  { id: 'iverson', athleteName: 'Allen Iverson', artworkTitle: 'Iverson Lane', symbolism: 'Crossover footprints, headband, repeated posters', userExplanation: '', source: '' },
  { id: 'clark', athleteName: 'Caitlin Clark', artworkTitle: 'The Long Three', symbolism: 'Arcs from far beyond the line', userExplanation: '', source: '' },
  { id: 'suni', athleteName: 'Sunisa Lee', artworkTitle: 'Suni Square', symbolism: 'Beam and flags', userExplanation: '', source: '' },
  { id: 'wall-of-names', athleteName: '', artworkTitle: 'Wall of Names', symbolism: 'Names painted on a wall', userExplanation: '', source: '' },
  { id: 'athlete-asset', athleteName: '', artworkTitle: 'The Athlete / The Asset', symbolism: 'A runner and a price tag', userExplanation: '', source: '' },
  { id: 'the-crowd', athleteName: '', artworkTitle: 'The Crowd', symbolism: 'Many small figures forming one shape', userExplanation: '', source: '' },
  { id: 'athlete-activist', athleteName: '', artworkTitle: 'Athlete / Activist', symbolism: 'One figure, two words', userExplanation: '', source: '' },
];
export const ARTWORK_BY_ID: Record<string, Artwork> = Object.fromEntries(ARTWORKS.map((a) => [a.id, a]));

/** Names painted on the Wall of Names. Add or remove freely. */
export const NAMES: string[] = [
  'Simone Biles', 'Sunisa Lee', 'Allen Iverson', 'Caitlin Clark', 'Manny Pacquiao', 'Tiger Woods', 'Christian Laettner', 'Jeremy Lin', 'Layshia Clarendon', 'Janae Marie Kroc',
  'Tommie Smith', 'John Carlos', 'Harry Edwards', 'C.B. Claiborne', 'W. Montague Cobb', 'Naomi Osaka', 'Kevin Love', 'Jackie Robinson', 'Jesse Owens', 'Billie Jean King',
  'Curt Flood', 'Muhammad Ali', 'Kathrine Switzer', 'Willie O’Ree', 'Ibtihaj Muhammad', 'Dick Fosbury', 'Maya Moore', 'Michael Phelps', 'Wayne Gretzky', 'USWNT',
];
