// The words: who says what. H = the hero's short name.
import { CONFIG } from './config.js';
const H = CONFIG.HERO_SHORT;

export const STORY = {
  wake: [
    `LENNY: ...Huh? Where am I?`,
    `LENNY: Snow. Sails. Fairy lights... I'm on a PIRATE SHIP?!`,
    `* A ship is sailing through the Christmas Eve night, towards a mysterious island.`,
  ],
  tangle: [
    `???: Oi! Mind the rope!`,
    `???: ...Wait. I AM the rope.`,
    `TANGLE: Name's Tangle. I'm a knot sprite. I hold this ship together. Literally.`,
    `TANGLE: You must be ${H}! We're sailing to Keeper's Isle. Captain Cleatbeard guards the GOLDEN GLOVE there.`,
    `TANGLE: In forty years, nobody has scored a single goal past him.`,
    `TANGLE: The crew will test you first. When they attack, you become a little HEART in a box. Dodge everything!`,
    `TANGLE: You can ATTACK them... or TALK to them and BEFRIEND them. Friends are worth far more points than bruises.`,
    `TANGLE: I'll whisper hints. Let's go, ${H}!`,
    `* Tangle tied itself to your team!`,
  ],
  look: {
    snowman: [`* A snowman in a pirate hat. Someone has given it a carrot hook.`],
    barrels: [`* Barrels of oranges, for half-time.`, `TANGLE: Don't. The Chef counts them.`],
    tree: [`* A Christmas tree, tied to the mast with forty knots.`, `TANGLE: My cousins. They're on holiday.`],
    wheel: [`* The ship's wheel. It has been steered with one glove for forty years.`],
  },
  ending: [
    `CLEATBEARD: The Golden Glove is yours, ${H}. Wear it well.`,
    `TANGLE: We did it! Best. Christmas. EVER!`,
  ],
};

export const ENEMIES = {
  sal: {
    name: 'SAL', sprite: 'sal', hp: 130, atk: 34, gain: 25, dmg: 12, music: 'battle',
    intro: [
      `SAL: HALT! Nobody walks on my deck in muddy boots!`,
      `SAL: I just mopped it. THREE times.`,
      `TANGLE: That's Sal, the deckhand. Use the arrows to dodge. Hold X to move slowly and carefully!`,
    ],
    topics: ['Praise the deck', 'Ask about the mop', 'Tell a joke'],
    moods: [
      { text: `Sal polishes a plank until it sparkles.`, right: 0, hint: `She's proud of that shiny deck!` },
      { text: `Sal hugs her mop. Its name tag says "Sir Mopsalot".`, right: 1, hint: `She really loves that mop...` },
      { text: `Sal is trying very hard not to smile.`, right: 2, hint: `She wants to laugh. Help her!` },
    ],
    replies: [
      `* You say the deck is so shiny you can see your face in it. Sal beams!`,
      `* You ask about Sir Mopsalot. Sal talks for a whole minute. She's delighted!`,
      `* "Why are pirates called pirates? Because they ARRR!" Sal snorts with laughter!`,
    ],
    wrong: `* Sal isn't really listening right now.`,
    hurt: [`SAL: Oi! Mind the mop!`, `SAL: You're making a MESS!`, `SAL: Right, that's it!`],
    friend: [`SAL: Alright, alright! You're a good one, ${H}. Muddy boots and all.`, `* Sal became your friend!`],
    beat: [`SAL: Oof... my mopping arm... Go on, then.`, `* Sal was beaten.`],
    hints: { 'Bubble Trouble': 'Bubbles wobble as they rise. Find the gaps!', 'Mop Sweep': 'Slip through the hole in each mop!', 'Bucket Splash': 'Splashes aim at you. Keep moving!' },
  },
  chef: {
    name: 'CHEF BRINE', sprite: 'chef', hp: 200, atk: 34, gain: 17, dmg: 14, music: 'battle',
    intro: [
      `CHEF BRINE: WHO is sneaking past my galley?!`,
      `CHEF BRINE: A taste-tester? No? Then you must be an INGREDIENT!`,
      `TANGLE: Chef Brine! Watch for the red flashes. They show where his knives will land.`,
    ],
    topics: ['Smell the soup', 'Ask for the recipe', 'Offer to wash up'],
    moods: [
      { text: `Something delicious is bubbling in the pot.`, right: 0, hint: `That soup smells amazing. Tell him!` },
      { text: `Chef Brine mutters about a secret ingredient.`, right: 1, hint: `He's dying to share his recipe.` },
      { text: `A tower of dirty dishes wobbles behind him.`, right: 2, hint: `Look at all that washing up...` },
      { text: `Chef Brine stirs the pot and sniffs proudly.`, right: 0, hint: `The soup again! Give it a sniff.` },
    ],
    replies: [
      `* You take a big sniff. "Best soup on the seven seas!" Chef Brine's moustache wiggles with joy.`,
      `* You ask for the recipe. "The secret... is a pinch of snow!" He's thrilled you asked.`,
      `* You offer to wash up. Chef Brine nearly cries. Nobody EVER offers!`,
    ],
    wrong: `* Chef Brine is too busy to care about that.`,
    hurt: [`CHEF BRINE: My hat!`, `CHEF BRINE: You'll spoil the soup!`, `CHEF BRINE: Out of my kitchen!`, `CHEF BRINE: Grrr!`],
    friend: [`CHEF BRINE: Ha! You have a good heart, little ${H}. Extra pudding for you tonight!`, `* Chef Brine became your friend!`],
    beat: [`CHEF BRINE: Urgh... the soup... will be late...`, `* Chef Brine was beaten.`],
    hints: { 'Fish Bone Fling': 'Bones fly straight at you. Step aside late!', 'Pepper Storm': 'Every ring has a gap. Slip through it!', 'Chop Chop': 'Red means danger. Stand where it is NOT red!', "Soup's On": 'Meatballs fly in arcs. Stay low or go between!', 'Kitchen Nightmare': 'Knives AND bones. Stay calm!' },
  },
  captain: {
    name: 'CLEATBEARD', sprite: 'captain', hp: 235, atk: 34, gain: 15, dmg: 16, music: 'boss',
    intro: [
      `CLEATBEARD: So. This is the lad who got past me crew.`,
      `CLEATBEARD: Forty years I've kept goal on the Snowflake Sea. Not ONE ball has got past these gloves.`,
      `CLEATBEARD: You want the Golden Glove, ${H}? Then dodge THIS!`,
      `TANGLE: This is it! He kicks footballs. Lots of footballs. Watch the red arrows!`,
    ],
    topics: ['Ask about his best save', 'Praise his gloves', 'Talk about football'],
    moods: [
      { text: `The captain gazes at the horizon, remembering a great match.`, right: 0, hint: `He's thinking of his greatest save.` },
      { text: `The captain flexes his enormous gloves.`, right: 1, hint: `Those gloves are his pride and joy.` },
      { text: `The captain bounces a ball on his knee, humming.`, right: 2, hint: `He just loves the game. Chat about it!` },
    ],
    replies: [
      `* You ask about his best save. "A cannonball. Tipped it over the bar!" He laughs proudly.`,
      `* You say his gloves are legendary. The captain polishes them, blushing under his beard.`,
      `* You talk football. Tactics, tricks, last-minute winners. The captain can't stop grinning.`,
    ],
    wrong: `* The captain grunts. His mind is somewhere else.`,
    hurt: [`CLEATBEARD: Ha! A tickle!`, `CLEATBEARD: Not bad, lad!`, `CLEATBEARD: Me beard!`, `CLEATBEARD: Is that all?`, `CLEATBEARD: Arrgh!`, `CLEATBEARD: Enough!`],
    friendToShootout: [
      `CLEATBEARD: Har har! I like you, ${H}. But a keeper can't just GIVE his glove away.`,
      `CLEATBEARD: There's only one way to settle this, friend to friend...`,
      `CLEATBEARD: PENALTIES! Five shots. Score three and the Golden Glove is yours!`,
      `TANGLE: Press Z when the target is far away from him. He dives quicker every shot!`,
    ],
    beatToShootout: [
      `CLEATBEARD: Oof! You hit hard. But I'm not beaten till the ball's in the net!`,
      `CLEATBEARD: PENALTIES! Five shots. Score three and the Golden Glove is yours!`,
      `TANGLE: Press Z when the target is far away from him. He dives quicker every shot!`,
    ],
    friend: [`CLEATBEARD: GOAL! In forty years... nobody... Ha! HA HA HA!`, `CLEATBEARD: You've got heart, ${H}. And a wicked right foot. I'm proud to call you a friend.`, `* Captain Cleatbeard became your friend!`],
    beat: [`CLEATBEARD: Beaten. By a boy in a scarf.`, `CLEATBEARD: Fair and square, ${H}. You've earned it.`, `* Captain Cleatbeard was beaten.`],
    hints: { 'Curling Shots': 'They bend! Watch where each ball curls.', 'Bouncing Balls': 'Bounces repeat. Duck under them!', 'Rapid-Fire Volley': 'A fan of five. Step into a gap!', 'Corner Kick Chaos': 'Curlers and bouncers together!', "Keeper's Dive": 'Gloves slam the red lanes. Balls chase you!', 'Golden Whirlpool': 'Circle with the spiral. It turns back halfway!' },
  },
};
