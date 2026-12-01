import { FPS, TOTAL_FRAMES, VOICEOVER_DURATION_SECONDS } from '../audio/voiceover';
import { getWordTiming, secondsToFrames } from '../audio/wordTimings';

export type LightingPresetName = 'day' | 'golden' | 'twilight' | 'alert';

export type SceneId =
  | 'bedroom_awakening'
  | 'kitchen_lockdown'
  | 'washington_alert'
  | 'scale_of_wealth'
  | 'endless_spending'
  | 'buying_everything'
  | 'the_real_catch'
  | 'governing_yourself';

export interface VisualEventAnchor {
  id: string;
  word: string;
  occurrence?: number;
  timeSeconds: number;
  frame: number;
  description: string;
}

export interface SceneDefinition {
  sceneId: SceneId;
  index: number;
  title: string;
  startTime: number;
  endTime: number;
  startFrame: number;
  endFrame: number;
  narrationSegment: string;
  characters: string[];
  environment: string;
  props: string[];
  characterActions: string[];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  cameraMovement: string;
  lighting: LightingPresetName;
  visualEffects: string[];
  transitionIn: { type: 'cut' | 'flash' | 'crossfade'; frames: number };
  importantVisualEvents: VisualEventAnchor[];
}

const anchor = (
  id: string,
  word: string,
  description: string,
  occurrence: number = 0,
): VisualEventAnchor => {
  const wt = getWordTiming(word, occurrence);
  return {
    id,
    word: wt.punctuated_word,
    occurrence,
    timeSeconds: wt.start,
    frame: wt.startFrame,
    description,
  };
};

// Exact scene boundaries derived from sentence/beat transitions in wordTimingsData.json
const S1_START = 0.0;
const S2_START = getWordTiming('before', 0).start; // 8.88s
const S3_START = getWordTiming('soon', 0).start; // 14.445s
const S4_START = getWordTiming("let's", 0).start; // 22.285s
const S5_START = getWordTiming('you', 3).start; // "You could spend..." (34.49s)
const S6_START = getWordTiming('you', 4).start; // "You don't buy a mansion..." (43.365s)
const S7_START = getWordTiming('then', 0).start; // 51.605s
const S8_START = getWordTiming('you', 11).start; // "You didn't just get rich overnight..." (64.45s)

export const SCENE_TIMELINE: SceneDefinition[] = [
  {
    sceneId: 'bedroom_awakening',
    index: 1,
    title: '01. The Trillion-Dollar Notification',
    startTime: S1_START,
    endTime: S2_START,
    startFrame: 0,
    endFrame: secondsToFrames(S2_START, FPS),
    narrationSegment:
      'You wake up, grab your phone, and open your banking app. There is a one followed by 12 zeros sitting in your checking account, a trillion dollars.',
    characters: ['Everyman Hero (Pajamas)'],
    environment: 'Sunlit Bedroom Apartment',
    props: [
      'Wooden Bed & Striped Blanket',
      'Nightstand & Alarm Lamp',
      'Oversized Smartphone (Glowing Banking UI)',
      'Framed Wall Window with Morning Rays',
    ],
    characterActions: ['wake/jump in bed', 'reach & grab phone', 'look closely', 'jaw-drop shock'],
    cameraPosition: [0.4, 2.2, 4.4],
    cameraTarget: [0, 1.35, 0],
    cameraMovement: 'Establishing push-in to over-the-shoulder phone close-up + Dutch tilt on trillion',
    lighting: 'day',
    visualEffects: ['Phone screen HDR bloom', '12-zero golden shockwave', 'Cartoon surprise stars & sparkles'],
    transitionIn: { type: 'cut', frames: 0 },
    importantVisualEvents: [
      anchor('wake_up', 'wake', 'Hero pops upright in bed as morning light hits', 0),
      anchor('grab_phone', 'phone', 'Hero grabs glowing smartphone from nightstand', 0),
      anchor('open_app', 'banking', 'Camera pushes in to reveal banking app interface', 0),
      anchor('twelve_zeros', '12', 'Digits roll across screen: $1,000,000,000,000', 0),
      anchor('trillion_impact', 'trillion', 'Camera punch + 7-frame shake + golden sparkle burst', 0),
    ],
  },
  {
    sceneId: 'kitchen_lockdown',
    index: 2,
    title: '02. Immediate Fraud Lockdown',
    startTime: S2_START,
    endTime: S3_START,
    startFrame: secondsToFrames(S2_START, FPS),
    endFrame: secondsToFrames(S3_START, FPS),
    narrationSegment:
      "Before you even make coffee, the problems start. Your bank's fraud system locks the account immediately.",
    characters: ['Everyman Hero (Pajamas & Slippers)'],
    environment: 'Stylized Apartment Kitchen',
    props: [
      'Kitchen Island & Espresso Coffee Maker',
      'Steaming Ceramic Mug',
      'Phone on Counter',
      'Giant 3D Iron Fraud Padlock',
    ],
    characterActions: ['walk to counter', 'pour coffee', 'freeze startled', 'spill/recoil'],
    cameraPosition: [2.4, 2.0, 4.1],
    cameraTarget: [0.2, 1.3, 0],
    cameraMovement: '4-frame white flash into kitchen glide + rapid push-in and slam shake on locks',
    lighting: 'alert',
    visualEffects: ['Red fraud beacon pulse', 'Giant padlock slam shockwave', 'Coffee steam & splash sprites'],
    transitionIn: { type: 'flash', frames: 4 },
    importantVisualEvents: [
      anchor('make_coffee', 'coffee', 'Hero walks up to steaming coffee maker', 0),
      anchor('problems_start', 'problems', 'Phone flashes warning alert on kitchen counter', 0),
      anchor('fraud_locks', 'locks', 'Massive stylized iron padlock slams onto phone with camera kick', 0),
      anchor('locked_immediate', 'immediately', 'Red FROZEN seal pulses, hero drops coffee mug', 0),
    ],
  },
  {
    sceneId: 'washington_alert',
    index: 3,
    title: '03. Washington Panic',
    startTime: S3_START,
    endTime: S4_START,
    startFrame: secondsToFrames(S3_START, FPS),
    endFrame: secondsToFrames(S4_START, FPS),
    narrationSegment:
      'Soon after, your phone starts blowing up with blocked numbers from Washington because someone at the Federal Reserve thinks a foreign government just broke the financial system.',
    characters: ['Everyman Hero', 'Fed Director', '2 Panicked Fed Analysts'],
    environment: 'Apartment to Capitol & Federal Reserve Marble Plaza',
    props: [
      'Vibrating Smartphone with Ringing FX',
      'Neoclassical Marble Columns & Pediment',
      'Falling Ledger Monolith & Ticker Board',
      'Red Emergency Beacon Dome',
    ],
    characterActions: ['react to buzzing phone', 'Fed officials run & wave arms', 'point at breaking column'],
    cameraPosition: [0.0, 2.3, 6.2],
    cameraTarget: [0, 1.6, 0],
    cameraMovement: 'Phone shake close-up -> whip crossfade to grand marble Federal Reserve tracking shot',
    lighting: 'day',
    visualEffects: ['Cartoon ring-ring vibration arcs', 'Red warning sirens', 'Cracking marble dust puffs'],
    transitionIn: { type: 'crossfade', frames: 8 },
    importantVisualEvents: [
      anchor('blowing_up', 'blowing', 'Phone leaps off table buzzing with red call notifications', 0),
      anchor('washington_cut', 'washington', 'Crossfade to Washington marble Federal Reserve plaza', 0),
      anchor('federal_reserve', 'federal', 'Suited Fed officials sprint & panic beneath columns', 0),
      anchor('broke_system', 'broke', 'Giant ledger pillar cracks and tilts with 7-frame impact shake', 0),
    ],
  },
  {
    sceneId: 'scale_of_wealth',
    index: 4,
    title: '04. Million vs Billion vs Trillion',
    startTime: S4_START,
    endTime: S5_START,
    startFrame: secondsToFrames(S4_START, FPS),
    endFrame: secondsToFrames(S5_START, FPS),
    narrationSegment:
      "Let's say the money is completely legal though. Your brain still hits a wall. A million dollars changes your lifestyle. A billion dollars buys you influence. A trillion dollars isn't wealth anymore. It's a geopolitical event.",
    characters: ['Everyman Hero', '3 Bowing Lobbyists'],
    environment: 'Grand Perspective Scale Plaza',
    props: [
      'Giant Brick Wall',
      'Stylized Sports Coupe & Villa ($1M)',
      'Steel-Glass Corporate Skyscraper ($1B)',
      'Colossal Golden Monolith & Orbiting Miniature Earth ($1T)',
    ],
    characterActions: ['relieved sigh', 'run & bonk into brick wall', 'look up in awe'],
    cameraPosition: [-3.5, 2.2, 7.5],
    cameraTarget: [0, 1.5, 0],
    cameraMovement: 'Pan across 3 escalating scale monuments -> sweeping pull-back & tilt-up to Trillion Spire',
    lighting: 'golden',
    visualEffects: ['Green legal stamp glow', 'Cartoon impact stars on wall bonk', 'Golden monument aura & sun halo'],
    transitionIn: { type: 'crossfade', frames: 8 },
    importantVisualEvents: [
      anchor('legal_relief', 'legal', 'Green APPROVED aura clears the red haze', 0),
      anchor('hits_wall', 'wall', 'Hero sprints and bonks head-first into towering brick wall', 0),
      anchor('million_lifestyle', 'million', 'Camera glides to sleek $1M sports car & villa', 0),
      anchor('billion_influence', 'billion', 'Camera rises past $1B skyscraper & bowing suits', 0),
      anchor('trillion_event', 'geopolitical', 'Colossal golden $1T spire & orbiting globe dwarf the skyline', 0),
    ],
  },
  {
    sceneId: 'endless_spending',
    index: 5,
    title: '05. A Million a Day Forever',
    startTime: S5_START,
    endTime: S6_START,
    startFrame: secondsToFrames(S5_START, FPS),
    endFrame: secondsToFrames(S6_START, FPS),
    narrationSegment:
      "You could spend a million dollars every single day for the rest of your life, and the number on your screen wouldn't even look like it moved. Price tags simply stop existing.",
    characters: ['Everyman Hero (Sunglasses & Suit)'],
    environment: 'Golden Spending Plaza with Giant Balance Billboard',
    props: [
      'Colossal 3D LED Balance Screen ($1,000,000,000,000)',
      'Cash Cannon / Fountain of Gold Coins & Bills',
      'Orbiting Sun/Moon Day-Cycle Arch',
      'Floating 3D Price Tags',
    ],
    characterActions: ['happy dance / tossing cash', 'point at unmoving screen', 'watch price tags pop'],
    cameraPosition: [0.0, 2.4, 7.2],
    cameraTarget: [0, 2.2, -1],
    cameraMovement: 'Orbiting celebration shot -> push-in on unmoving trillion counter -> pop pull-out',
    lighting: 'day',
    visualEffects: ['Cash bill fountain particles', 'Digit flicker on last cent', 'Soap-bubble price tag pops'],
    transitionIn: { type: 'crossfade', frames: 6 },
    importantVisualEvents: [
      anchor('spend_million', 'spend', 'Hero launches stacks of cash from golden fountain', 0),
      anchor('every_day', 'day', 'Sun and moon spin rapidly overhead showing passing years', 0),
      anchor('screen_unmoved', 'moved', 'Close-up on giant screen: top 11 digits never budge', 0),
      anchor('price_tags_pop', 'existing', 'Floating 3D price tags pop into cartoon sparkle clouds', 0),
    ],
  },
  {
    sceneId: 'buying_everything',
    index: 6,
    title: '06. Buying the Grid',
    startTime: S6_START,
    endTime: S7_START,
    startFrame: secondsToFrames(S6_START, FPS),
    endFrame: secondsToFrames(S7_START, FPS),
    narrationSegment:
      "You don't buy a mansion. You buy the entire ZIP code. You don't invest in a company. You buy the whole industry plus the power grid running it.",
    characters: ['Everyman Hero (Executive Trenchcoat)'],
    environment: 'Painted Valley: Neighborhood ZIP Code, Industrial Complex & Power Grid',
    props: [
      'Ornate Mansion & 18 Painted Neighborhood Houses',
      'Gold Ownership Pennant Flags',
      'Factory Smokestacks, Gantry Cranes & Silos',
      'High-Voltage Transmission Pylons & Spinning Wind Turbines',
    ],
    characterActions: ['point boldly', 'snap fingers to claim blocks', 'stand surveying valley'],
    cameraPosition: [6.0, 5.0, 12.0],
    cameraTarget: [0, 1.5, 0],
    cameraMovement: 'Mansion close-up -> soaring aerial pull-back over whole ZIP code -> whip pan to power grid',
    lighting: 'golden',
    visualEffects: ['Popping golden roof flags', 'Factory steam puffs', 'Glowing electric power lines (bloom)'],
    transitionIn: { type: 'crossfade', frames: 8 },
    importantVisualEvents: [
      anchor('buy_mansion', 'mansion', 'Single ornate mansion lands cleanly in foreground', 0),
      anchor('zip_code', 'zip', 'Aerial zoom-out reveals entire painted neighborhood claiming flags', 0),
      anchor('whole_industry', 'industry', 'Industrial valley of factories & cranes rises on the flank', 0),
      anchor('power_grid', 'grid', 'Transmission towers & glowing electric cables surge to life', 0),
    ],
  },
  {
    sceneId: 'the_real_catch',
    index: 7,
    title: '07. Every Handshake Has an Angle',
    startTime: S7_START,
    endTime: S8_START,
    startFrame: secondsToFrames(S7_START, FPS),
    endFrame: secondsToFrames(S8_START, FPS),
    narrationSegment:
      'Then the real catch sets in. Nothing costs anything to you, which sounds like paradise until you realize nobody will ever be completely honest with you again. Every friend, every date, every handshake comes with an angle.',
    characters: [
      'Everyman Hero (Isolated)',
      'Smiling Friend with Hidden Contract',
      'Date with Dollar-Sign Eyes',
      'Scheming Handshaker',
    ],
    environment: 'Moody Twilight Courtyard & Café Terrace',
    props: [
      'Marble Fountain & Palm Silhouette',
      'Bistro Table with Candles',
      'Hidden Contract Scroll & Protractor Angle Lines',
      'Warm Streetlamps in Cool Twilight Fog',
    ],
    characterActions: ['turn suspiciously', 'sly smiles & hidden papers', 'insincere handshake'],
    cameraPosition: [0.0, 1.9, 5.2],
    cameraTarget: [0, 1.4, 0],
    cameraMovement: 'Slow isolating dolly push-in -> lateral glide past friend, café date, and handshake',
    lighting: 'twilight',
    visualEffects: ['Shallow DOF isolation (cInf 14)', 'Floating cartoon $ eyes & angle geometry', 'Twilight mist'],
    transitionIn: { type: 'crossfade', frames: 10 },
    importantVisualEvents: [
      anchor('real_catch', 'catch', 'Warm sunset fades into cool, isolating twilight', 0),
      anchor('nobody_honest', 'nobody', 'Surrounding figures step from shadows with painted smiles', 0),
      anchor('every_friend', 'friend', 'Friend hides thick contract behind back while waving', 0),
      anchor('every_date', 'date', 'Café date leans across candlelit table with $ eyes', 0),
      anchor('every_handshake', 'handshake', 'Glowing geometric angle overlay reveals hidden motive', 0),
    ],
  },
  {
    sceneId: 'governing_yourself',
    index: 8,
    title: '08. Governing Yourself Before Lunch',
    startTime: S8_START,
    endTime: VOICEOVER_DURATION_SECONDS,
    startFrame: secondsToFrames(S8_START, FPS),
    endFrame: TOTAL_FRAMES,
    narrationSegment:
      "You didn't just get rich overnight. You accidentally turned yourself into a mid sized country, and now you have to figure out how to govern yourself before lunch.",
    characters: ['Everyman Hero (Crooked Crown & Lunchbox)', '4 Clamoring Ministers/Advisors'],
    environment: 'Sovereign Balcony Podium Overlooking Mini-Country',
    props: [
      'Grand Sovereign Podium & Red Carpet',
      'Sovereign Flags & Border Gates',
      'Giant Grandfather/Tower Clock (11:55)',
      'Humble Brown-Bag Lunch & Sandwich',
    ],
    characterActions: ['wear crooked crown', 'overwhelmed reaction to ministers', 'deadpan hold up sandwich'],
    cameraPosition: [0.0, 2.2, 4.6],
    cameraTarget: [0, 1.6, 0],
    cameraMovement: 'Podium rise reveal -> slow dramatic pull-out showing hero as a tiny nation before lunch',
    lighting: 'golden',
    visualEffects: ['Sovereign banner flutter', 'Clock tick impulse', 'Warm golden-hour rim light'],
    transitionIn: { type: 'crossfade', frames: 8 },
    importantVisualEvents: [
      anchor('rich_overnight', 'overnight', 'Morning light breaks as balcony podium rises', 0),
      anchor('midsized_country', 'country', 'Camera pulls back to reveal borders, flags & mini city', 0),
      anchor('govern_yourself', 'govern', 'Ministers swarm podium waving policy scrolls & microphones', 0),
      anchor('before_lunch', 'lunch', 'Clock hits 11:55; hero deadpans holding a humble sandwich', 0),
    ],
  },
];

export const getSceneAtFrame = (frame: number): SceneDefinition => {
  for (const s of SCENE_TIMELINE) {
    if (frame >= s.startFrame && frame < s.endFrame) return s;
  }
  return SCENE_TIMELINE[SCENE_TIMELINE.length - 1];
};

export interface ActiveSceneLayer {
  scene: SceneDefinition;
  alpha: number;
}

/**
 * Returns 1 active scene, or 2 overlapping scenes during a crossfade transition.
 */
export const getSceneLayersAtFrame = (frame: number): ActiveSceneLayer[] => {
  for (let i = 1; i < SCENE_TIMELINE.length; i++) {
    const curr = SCENE_TIMELINE[i];
    const prev = SCENE_TIMELINE[i - 1];
    if (curr.transitionIn.type === 'crossfade') {
      const half = Math.floor(curr.transitionIn.frames / 2);
      if (frame >= curr.startFrame - half && frame < curr.startFrame + half) {
        const alpha =
          (frame - (curr.startFrame - half) + 1) / (curr.transitionIn.frames + 1);
        return [
          { scene: prev, alpha: 1 },
          { scene: curr, alpha },
        ];
      }
    }
  }
  return [{ scene: getSceneAtFrame(frame), alpha: 1 }];
};

/**
 * White 4-frame flash intensity on Scene 2 entry ("Before you even make coffee...").
 */
export const getFlashOpacityAtFrame = (frame: number): number => {
  const s2 = SCENE_TIMELINE[1];
  const d = frame - s2.startFrame;
  if (d >= 0 && d < 4) {
    return [0.95, 0.7, 0.4, 0.15][d];
  }
  return 0;
};
