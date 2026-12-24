import type { Flavour, Keeper } from './types';

export const FLAVOURS: Record<Flavour, { name: string; color: string; ink: string; beats: Flavour[] }> = {
  spicy: { name: 'Spicy', color: '#ff5a3c', ink: '#8f1f14', beats: ['sour'] },
  sour: { name: 'Sour', color: '#9ccc3a', ink: '#46660f', beats: ['sweet'] },
  sweet: { name: 'Sweet', color: '#ff7fb0', ink: '#992a5c', beats: ['spicy'] },
  salty: { name: 'Salty', color: '#5ba8ff', ink: '#1f4f94', beats: ['bitter'] },
  bitter: { name: 'Bitter', color: '#9a7bff', ink: '#46309c', beats: ['salty'] },
};
export const edge = (a: Flavour, b: Flavour) => (FLAVOURS[a].beats.includes(b) ? 1.4 : FLAVOURS[b].beats.includes(a) ? 0.8 : 1);

export const KEEPERS: Keeper[] = [
  {
    id: 'kohaku', name: 'Kohaku', family: 'Enju', rarity: 5, flavour: 'spicy', role: 'Striker', age: 24, stall: 'Sparklers', tag: 'Fifth-generation firework maker, first-generation fire hazard',
    bio: 'Her family has lit the harbour show for a hundred years. She was politely asked to practise somewhere with fewer boats, so she moved to a rooftop.',
    color: '#e8432e', color2: '#ffc24a', base: { hp: 980, atk: 172, def: 78, spd: 104, crit: 0.12 },
    basic: { name: 'Hand flare', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 1, who: 'target' }] },
    skill: { name: 'Triple fuse', text: 'Three quick bursts on one foe, then sets it smouldering for 2 turns.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.78, who: 'target', hits: 3 }, { k: 'dot', mult: 0.4, turns: 2, who: 'target' }] },
    ult: { name: 'Hundred-year bloom', shout: 'Look up! Look up, look up, look UP!', text: 'A full harbour finale. Heavy damage to every foe.', aim: 'none', fx: [{ k: 'dmg', mult: 2.5, who: 'foes', shell: 1.5 }] },
    hello: 'You turned the crank! Perfect timing, I need someone to hold this end.',
    lines: [
      { t: 'If it fizzles, it was a test. If it explodes, it was also a test.', m: 'joy' }, { t: 'My eyebrows grew back. Notice anything? No? Good.', m: 'sly' },
      { t: 'You can smell rain two hours out if you store powder for a living.', m: 'calm' }, { t: 'Every shell has one second where nobody in the city is thinking about anything else. I make those seconds.', m: 'happy' }, { t: 'Don\'t poke the goggles.', m: 'angry' },
    ],
  },
  {
    id: 'sorane', name: 'Sorane', family: 'Mikage', rarity: 5, flavour: 'bitter', role: 'Mixer', age: 26, stall: 'Star charts', tag: 'Sells maps of a sky that no longer lines up',
    bio: 'An observatory astronomer until the moon stopped turning and every table she had ever written became wrong overnight. She finds this extremely interesting.',
    color: '#6a55c8', color2: '#ffd873', base: { hp: 1020, atk: 138, def: 88, spd: 112, crit: 0.05 },
    basic: { name: 'Small correction', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.9, who: 'target' }] },
    skill: { name: 'Redraw the chart', text: 'An ally deals 35% more damage for 3 turns and moves up the queue.', aim: 'ally', fx: [{ k: 'mod', stat: 'dmg', v: 0.35, turns: 3, who: 'ally', name: 'Charted' }, { k: 'push', v: -0.35, who: 'ally' }] },
    ult: { name: 'Second moonrise', shout: 'Hold still. I am moving the sky.', text: 'Everyone gains 30% attack for 3 turns and 20 energy. Lands a wave on every foe.', aim: 'none', fx: [{ k: 'mod', stat: 'atk', v: 0.3, turns: 3, who: 'allies', name: 'Moonrise' }, { k: 'energy', v: 20, who: 'allies' }, { k: 'dmg', mult: 1.1, who: 'foes' }] },
    hello: 'So the machine works in both directions. I will need a larger notebook.',
    lines: [
      { t: 'You blink every four seconds. More when you\'re lying.', m: 'sly' }, { t: 'I don\'t sleep badly. I sleep elsewhere on the clock.', m: 'calm' },
      { t: 'The moon isn\'t broken. It\'s paused. Those are very different repairs.', m: 'calm' }, { t: 'Someone bought a chart today for a sky from thirty years ago. She said it was the night her husband proposed.', m: 'happy' }, { t: 'Please don\'t touch the orrery. It thinks you\'re Jupiter.', m: 'shock' },
    ],
  },
  {
    id: 'arare', name: 'Arare', family: 'Yukishiro', rarity: 5, flavour: 'sweet', role: 'Mender', age: 22, stall: 'Shaved ice', tag: 'Has never once been warm, or in a hurry',
    bio: 'Runs the coldest stall in the market in the thickest sweater in the market. Regulars say one spoonful fixes a bad day. She says it is mostly the syrup.',
    color: '#ff7fa4', color2: '#ffe08a', base: { hp: 1120, atk: 130, def: 92, spd: 98, crit: 0.05 },
    basic: { name: 'Brain freeze', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.85, who: 'target' }] },
    skill: { name: 'Extra syrup', text: 'Big heal for one ally and a smaller one for everybody.', aim: 'ally', fx: [{ k: 'heal', mult: 1.7, who: 'ally' }, { k: 'heal', mult: 0.6, who: 'allies' }] },
    ult: { name: 'Snow day', shout: 'Everybody stop. We\'re having a snow day.', text: 'Heals everybody, clears their ailments, and slows every foe down the queue.', aim: 'none', fx: [{ k: 'cleanse', who: 'allies' }, { k: 'heal', mult: 1.9, who: 'allies' }, { k: 'push', v: 0.3, who: 'foes' }] },
    hello: 'Oh, hi. Was I in there long? It was nice. Very round.',
    lines: [
      { t: 'You look like a two-scoop problem.', m: 'happy' }, { t: 'Strawberry is a feeling. Melon is a colour. Nobody knows what blue is.', m: 'calm' }, { t: 'I fell asleep standing up again. The queue was very polite about it.', m: 'shy' },
      { t: 'Free topping if you tell me the best part of your day.', m: 'joy' }, { t: 'My hands are cold. Here, feel. ...See? Ha ha.', m: 'sly' },
    ],
  },
  {
    id: 'malli', name: 'Malli', family: 'Arul', rarity: 5, flavour: 'salty', role: 'Warden', age: 25, stall: 'Garlands', tag: 'Cries at weddings, funerals, and good bread',
    bio: 'Strings jasmine faster than people can order it. She takes one look at you, decides what sort of evening you are having, and is right.',
    color: '#c2185f', color2: '#ffcb4d', base: { hp: 1380, atk: 118, def: 128, spd: 95, crit: 0.05 },
    basic: { name: 'Petal sting', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.9, who: 'target' }] },
    skill: { name: 'Woven tight', text: 'Shields the whole team for 2 turns and draws foes to herself.', aim: 'none', fx: [{ k: 'shield', mult: 1.6, who: 'allies', turns: 2 }, { k: 'taunt', turns: 2 }] },
    ult: { name: 'A thousand and one knots', shout: 'You touch them, you go through me!', text: 'A strong team shield, 30% defence for 3 turns, and damage to every foe.', aim: 'none', fx: [{ k: 'shield', mult: 2.6, who: 'allies', turns: 3 }, { k: 'mod', stat: 'def', v: 0.3, turns: 3, who: 'allies', name: 'Knotted' }, { k: 'dmg', mult: 1.2, who: 'foes' }] },
    hello: 'There you are! Have you eaten? You have not eaten. Sit.',
    lines: [
      { t: 'I\'m not crying. It\'s the flowers. I\'m crying about the flowers.', m: 'sad' }, { t: 'Here, this one is for you. It suits your worried face.', m: 'happy' }, { t: 'My grandmother could do forty knots a minute, with gossip.', m: 'joy' },
      { t: 'Jasmine opens at night. Sensible plant. Good company.', m: 'calm' }, { t: 'If that ghost comes near my stall again I will tie it into something pretty.', m: 'angry' },
    ],
  },
  {
    id: 'rin', name: 'Rin', family: 'Takigawa', rarity: 4, flavour: 'salty', role: 'Breaker', age: 21, stall: 'Goldfish', tag: 'Ninety-nine fish on one paper scoop. Ask her about it',
    bio: 'Holds the all-city scooping record and has never forgiven the hundredth fish. Fast hands, short sentences.',
    color: '#e23a35', color2: '#57b0ff', base: { hp: 900, atk: 148, def: 74, spd: 118, crit: 0.1 },
    basic: { name: 'Quick dip', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.95, who: 'target' }] },
    skill: { name: 'Clean scoop', text: 'Hits one foe and tears at its shell for triple effect.', aim: 'foe', fx: [{ k: 'dmg', mult: 1.7, who: 'target', shell: 3 }] },
    ult: { name: 'The hundredth fish', shout: 'Got you.', text: 'Five strikes on one foe that chew through its shell.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.85, who: 'target', hits: 5, shell: 1.4 }] },
    hello: 'You\'re the one who turned it? Fine. Keep up.',
    lines: [
      { t: 'Wrist. It\'s all wrist.', m: 'calm' }, { t: 'The fish are not prizes. They\'re roommates.', m: 'calm' }, { t: 'One hundred. I was one away. It looked at me.', m: 'angry' }, { t: '...You can feed them. Small pinch. SMALL.', m: 'shock' }, { t: 'You came by yesterday too. I\'m just saying I noticed.', m: 'shy' },
    ],
  },
  {
    id: 'jun', name: 'Jun', family: 'Kurose', rarity: 4, flavour: 'bitter', role: 'Breaker', age: 27, stall: 'Coffee', tag: 'Open from midnight until he regrets it',
    bio: 'Used to write software for an elevator company. Now pushes a coffee cart up nineteen floors because the lift is, in his words, somebody else\'s problem.',
    color: '#7a4a34', color2: '#8fb08a', base: { hp: 940, atk: 144, def: 82, spd: 101, crit: 0.07 },
    basic: { name: 'Short black', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.95, who: 'target' }] },
    skill: { name: 'Over-extracted', text: 'Damages one foe and cuts its defence by 35% for 3 turns.', aim: 'foe', fx: [{ k: 'dmg', mult: 1.35, who: 'target', shell: 1.6 }, { k: 'mod', stat: 'def', v: -0.35, turns: 3, who: 'target', name: 'Watered down' }] },
    ult: { name: 'Last orders', shout: 'We\'re closing. Drink up.', text: 'Damages every foe and cuts their attack by 25% for 3 turns.', aim: 'none', fx: [{ k: 'dmg', mult: 1.8, who: 'foes', shell: 1.4 }, { k: 'mod', stat: 'atk', v: -0.25, turns: 3, who: 'foes', name: 'Closing time' }] },
    hello: 'It\'s 3 a.m. and I fell out of the moon. Sure. What are you having?',
    lines: [
      { t: 'I don\'t do latte art. I do a dot. It\'s a good dot.', m: 'calm' }, { t: 'You\'re up late. So am I. We should both be embarrassed.', m: 'sly' }, { t: 'Kohaku asked if coffee burns. I have moved my beans.', m: 'shock' },
      { t: 'On the house. Don\'t tell the others, I have a reputation to be tired about.', m: 'happy' }, { t: 'People tell you things at 4 a.m. I mostly just hold the cup.', m: 'calm' },
    ],
  },
  {
    id: 'suzu', name: 'Suzu', family: 'Himori', rarity: 4, flavour: 'sweet', role: 'Striker', age: 23, stall: 'Candy apples', tag: 'Top seller nine nights running. She will bring it up',
    bio: 'Could sell a candy apple to a dentist. Keeps a ledger of everyone\'s daily takings, purely, she says, out of interest.',
    color: '#d8213f', color2: '#ff9db0', base: { hp: 880, atk: 160, def: 70, spd: 106, crit: 0.14 },
    basic: { name: 'Free sample', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 1, who: 'target' }] },
    skill: { name: 'Hard sell', text: 'Strikes a foe and splashes those beside it. Suzu gains 15% crit for 2 turns.', aim: 'foe', fx: [{ k: 'mod', stat: 'crit', v: 0.15, turns: 2, who: 'self', name: 'On a roll' }, { k: 'dmg', mult: 1.55, who: 'blast' }] },
    ult: { name: 'Everything must go', shout: 'Final offer, darling!', text: 'A crushing swing at one foe that splashes its neighbours.', aim: 'foe', fx: [{ k: 'dmg', mult: 3.4, who: 'blast', shell: 1.4 }] },
    hello: 'A new customer! I mean, a new friend. Friends get ten percent off.',
    lines: [
      { t: 'Nine nights. In a row. I had a sash made.', m: 'joy' }, { t: 'The crack when you bite through? That\'s the sound of quality, darling.', m: 'happy' }, { t: 'I don\'t have a rival. Arare has a queue, that\'s all. A very long queue.', m: 'angry' },
      { t: 'I gave one away today. To a kid. If you tell anyone I\'ll deny it.', m: 'shy' }, { t: 'Smile! You\'re standing in front of my best angle.', m: 'sly' },
    ],
  },
  {
    id: 'kaede', name: 'Kaede', family: 'Tsumugi', rarity: 4, flavour: 'sour', role: 'Mixer', age: 25, stall: 'Fortunes', tag: 'Every fortune comes true. He writes them afterwards',
    bio: 'Sells paper masks and paper luck. Nobody has seen him write a single slip, and nobody has ever drawn a wrong one.',
    color: '#5d7a4c', color2: '#dbe04a', base: { hp: 930, atk: 134, def: 80, spd: 115, crit: 0.08 },
    basic: { name: 'Paper cut', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.9, who: 'target' }] },
    skill: { name: 'Suspiciously good luck', text: 'The team gains 14% crit and 12% speed for 2 turns.', aim: 'none', fx: [{ k: 'mod', stat: 'crit', v: 0.14, turns: 2, who: 'allies', name: 'Lucky' }, { k: 'mod', stat: 'spd', v: 0.12, turns: 2, who: 'allies', name: 'Tailwind' }] },
    ult: { name: 'Read the back', shout: 'Oh dear. You drew that one?', text: 'Hits every foe, poisons their luck for 3 turns, and refunds 2 lamp oil.', aim: 'none', fx: [{ k: 'dmg', mult: 1.35, who: 'foes' }, { k: 'dot', mult: 0.45, turns: 3, who: 'foes' }, { k: 'oil', v: 2 }] },
    hello: 'You were always going to pull me. I have the slip here somewhere.',
    lines: [
      { t: 'Your fortune says "ask again later." I agree with it.', m: 'sly' }, { t: 'The mask? It has better manners than I do.', m: 'calm' }, { t: 'I told Hina she\'d meet a tall stranger. It was a lamp post. Still counts.', m: 'joy' },
      { t: 'Luck is only attention with good timing.', m: 'calm' }, { t: 'You want an honest one? ...Rest tomorrow. That\'s not a fortune. I\'m just saying it.', m: 'happy' },
    ],
  },
  {
    id: 'toma', name: 'Toma', family: 'Ishida', rarity: 3, flavour: 'spicy', role: 'Warden', age: 24, stall: 'Griddle', tag: 'Will feed you first and ask questions later',
    bio: 'Flips forty at a time and talks the whole way through. The unofficial big brother of the roof, mostly because nobody stopped him.',
    color: '#d9882e', color2: '#34508c', base: { hp: 1200, atk: 112, def: 112, spd: 96, crit: 0.05 },
    basic: { name: 'Quick flip', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.95, who: 'target' }] },
    skill: { name: 'Behind the griddle', text: 'Shields himself, taunts, and hits one foe.', aim: 'foe', fx: [{ k: 'shield', mult: 2.4, who: 'self', turns: 2 }, { k: 'taunt', turns: 2 }, { k: 'dmg', mult: 1, who: 'target' }] },
    ult: { name: 'Forty at once', shout: 'Order up! Mind your fingers!', text: 'Hits every foe and tops up the whole team\'s health.', aim: 'none', fx: [{ k: 'dmg', mult: 1.5, who: 'foes' }, { k: 'heal', mult: 0.9, who: 'allies' }] },
    hello: 'Hey! New boss! You like octopus? You\'re about to.',
    lines: [
      { t: 'Hot. Hot! That one\'s hot. ...I did say.', m: 'shock' }, { t: 'My little sister says my dancing is bad for business.', m: 'joy' }, { t: 'You look after the machine, I look after lunch. Fair deal.', m: 'happy' }, { t: 'The secret is ginger. The other secret is not telling people about the ginger.', m: 'sly' }, { t: 'Quiet nights make me nervous now. I\'d rather have the noise.', m: 'sad' },
    ],
  },
  {
    id: 'hina', name: 'Hina', family: 'Yamabuki', rarity: 3, flavour: 'sour', role: 'Striker', age: 21, stall: 'Marble soda', tag: 'Delivers anywhere. Has fallen off most of it',
    bio: 'Carries crates of marble soda across the rooftops because the stairs are, quote, for people with time. Keeps every marble.',
    color: '#3fae74', color2: '#f5cf4a', base: { hp: 830, atk: 140, def: 66, spd: 122, crit: 0.1 },
    basic: { name: 'Pop the marble', text: 'Hits one foe.', aim: 'foe', fx: [{ k: 'dmg', mult: 1, who: 'target' }] },
    skill: { name: 'Shaken, not sorry', text: 'Two fizzing hits on one foe, then Hina moves up the queue.', aim: 'foe', fx: [{ k: 'dmg', mult: 0.9, who: 'target', hits: 2 }, { k: 'push', v: -0.25, who: 'self' }] },
    ult: { name: 'Express delivery', shout: 'Special delivery, sign here, bye!', text: 'Rockets through every foe in one pass.', aim: 'none', fx: [{ k: 'dmg', mult: 1.75, who: 'foes' }] },
    hello: 'Did I land on anything? Did I land on anything expensive?',
    lines: [
      { t: 'Jump first, map later!', m: 'joy' }, { t: 'I have four hundred and twelve marbles. This is a normal amount.', m: 'happy' }, { t: 'You ever see the city from the water tank? You should. Don\'t tell Malli I said that.', m: 'sly' }, { t: 'I\'m not lost. I\'m early for somewhere else.', m: 'shock' }, { t: 'Race you to the vents. Go!', m: 'joy' },
    ],
  },
];
export const K = Object.fromEntries(KEEPERS.map((k) => [k.id, k])) as Record<string, Keeper>;

export const MIXES: Record<string, { name: string; text: string }> = {
  'spicy+sweet': { name: 'Sticky heat', text: 'burns the foe for 2 turns' },
  'sour+sweet': { name: 'Fizz', text: 'bursts over every foe' },
  'bitter+salty': { name: 'Clarity', text: 'gives the team 8 energy' },
  'sour+spicy': { name: 'Backdraft', text: 'a big extra hit' },
  'salty+sweet': { name: 'Caramel', text: 'pushes the foe back in the queue' },
  'bitter+sweet': { name: 'Midnight mocha', text: 'heals the team' },
  'salty+spicy': { name: 'Crackle', text: 'tears at the shell' },
  'salty+sour': { name: 'Brine', text: 'lowers defence for 2 turns' },
  'bitter+spicy': { name: 'Char', text: 'lowers attack for 2 turns' },
  'bitter+sour': { name: 'Sharp', text: 'raises the striker\'s crit for 2 turns' },
};
export const mixKey = (a: Flavour, b: Flavour) => [a, b].sort().join('+');
