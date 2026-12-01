// Everything personal lives here, so it can be changed without touching the game.
export const CONFIG = {
  HERO: 'Leanard',          // full name: trophy, endings
  HERO_SHORT: 'Lenny',      // what the crew call him
  FROM: 'Jacob',            // who the present is from

  // Shown on the normal ending, under "Merry Christmas, <HERO>! From <FROM>".
  MESSAGE: 'I hope this little adventure made you smile. Keep dodging, keep trying, and never give up. Have the best Christmas ever!',

  // Shown on the secret ending, when he beats the creator's score.
  SECRET_MESSAGE: 'You actually did it. I played this over and over and you STILL beat me. You are officially the captain now. I am so proud of you!',

  // The creator's high score. null = not recorded yet (no secret ending until it is set).
  CREATOR_SCORE: null,

  // Creator mode: on the title screen press the keys J A C O B in order.
  // Set to false before giving the game to Lenny.
  CREATOR_MODE: true,
};
