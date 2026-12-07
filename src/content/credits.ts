/** Technical and asset credits (not academic sources). */
export const ASSET_CREDITS: { item: string; credit: string }[] = [
  {
    item: 'Sports City: architecture, vehicle, stadium, courts, props, people and the illustrated map',
    credit:
      'Built procedurally for this project in Three.js from one plan of the city (src/world). No third-party 3D models and no EA or 2K assets. The people walking in the city are anonymous model figures. The hero murals use photographs of real athletes: see the photograph credits.',
  },
  {
    item: 'Hero murals: photographs',
    credit:
      'Twelve images chosen by the author, enlarged, cut out and brush-filtered for this project (src/assets/photos). Copyright stays with the photographers and publishers; used here for a class project. Found at: SAPIENS, “college football, racial capitalism” (Getty Images 1173861641); Sports Illustrated daily cover, 16 April 2021; CBC Sports, Shireen Ahmed on the Olympic hijab ban; The Conversation, 4 August 2024; the poster for the film “C.B.: Power to the Player” (Javier Wallace and Funmi Ogunro). The author still has to add the photographer or agency for the seven images saved from Google Images: the beam, the handshake, the medal podium, the Gold Coast 2018 runner, the New York runner, the gym portrait and the sprinter.',
  },
  {
    item: 'Signs, painted lettering, courts, posters, window displays and screens',
    credit: 'Original canvas drawings made in the browser at load time (src/world/art.ts, draw.ts). Shop and street names are fictional or numerical homage.',
  },
  {
    item: 'Three.js',
    credit: 'three.js authors, MIT License. The 3D library the city runs on.',
  },
  {
    item: 'Typefaces',
    credit:
      'Barlow Condensed (Jeremy Tribby), Inter (Rasmus Andersson), Space Grotesk (Florian Karsten) and Source Serif 4 (Frank Grießhammer / Adobe), all under the SIL Open Font License 1.1, bundled through Fontsource packages.',
  },
  {
    item: 'Sound',
    credit: 'Synthesised in the browser with the Web Audio API. No recordings. Off by default, with captions.',
  },
  {
    item: 'Illustrative data',
    credit: 'Every player code, score, schedule, workload bar, product and post in the city is invented for demonstration. None describes a real athlete, brand or event.',
  },
];
