type Card = [
  title: string,
  answer: string,
  analogy: string,
  deeper: string,
  file: string,
];
type Question = [string, string[], number, string];
type Guide = {
  cards: Card[];
  quiz: Question[];
  experiment: string;
  careers: [string, string][];
};
export const duelGuide: Guide = {
  cards: [
    [
      "The game loop",
      "Each turn reads your controls, moves the fighters and draws a picture.",
      "A flipbook changes one drawing at a time.",
      "Pause and step. A simulation frame updates both fighters together. Drawing can happen less often than the rules run.",
      "engine.ts",
    ],
    [
      "Why 60 steps?",
      "Each physics step represents exactly one sixtieth of a second.",
      "A kitchen timer ticks even if you only glance at it occasionally.",
      "The loop saves elapsed time and spends it in equal steps. It limits catch-up after long stalls. Try reducing the drawing rate while a match runs.",
      "engine.ts",
    ],
    [
      "Where a hit lands",
      "An attack checks an invisible volume against the opponent’s body.",
      "Like luggage inside a measuring frame, even a corner counts.",
      "Red marks the hitbox, green the hurtbox and blue the push boundary. In 3D the body uses a radius. Blue shows the box around that cylinder. Reach, height and sideways distance all matter.",
      "physics.ts",
    ],
    [
      "Who moves first?",
      "Every swing has startup, active frames that can hit, then recovery.",
      "A boxer can pull back a jab sooner than a big hook.",
      "Being plus means regaining control first. Block a katana light on its first active frame after the parry window. Compare nine frames of block stun to the remaining attack frames. Hit-stop freezes both equally.",
      "physics.ts",
    ],
    [
      "The combat triangle",
      "Light interrupts a slow heavy, a held guard stops light and heavy breaks guard.",
      "Think rock, paper, scissors with timing.",
      "Perfect parries add a five-frame exception. Play several rounds against the bot. Your win rate depends on spacing, weapon and difficulty. A short streak cannot establish balance.",
      "physics.ts",
    ],
    [
      "What gives a hit weight?",
      "A brief freeze, camera jolt, sparks and sound make contact easier to notice.",
      "A drumbeat gives a dancer’s landing extra force.",
      "Hit-stop pauses combat for a few steps. Sparks fly under gravity and rebound off the platform. Switch each cue off and compare. Reduced motion suppresses camera shake and particles.",
      "render.ts",
    ],
    [
      "Forgiving early inputs",
      "A buffer saves a slightly early attack until your fighter is ready.",
      "It’s like tapping the lift button just before the doors close.",
      "Press heavy near the end of a light attack. A longer window remembers it longer. The reverse trick, coyote time, allows a jump just after leaving a ledge. This enclosed arena has no ledges.",
      "physics.ts",
    ],
    [
      "Inside the bot",
      "The bot checks distance and incoming swings, then makes a partly random choice.",
      "A goalkeeper watches the striker and guesses a side.",
      "Easy waits 29 frames, Medium 16 and Aggro 9 between decisions. Faster settings also guard more often against incoming attacks. Try backing away to trigger pursuit.",
      "physics.ts",
    ],
    [
      "Playing through lag",
      "Late controls can be delayed or replayed from an earlier frame.",
      "Imagine correcting the score after a referee reviews a replay.",
      "In this offline experiment, delay holds back the opponent’s input. Rollback predicts idle, restores an earlier state and replays known inputs. The actual room sends small guest button messages and authoritative host snapshots separately.",
      "engine.ts",
    ],
    [
      "How browsers meet",
      "The server matches two players. Their browsers then try a direct connection.",
      "A router is an apartment lobby with one street address for many flats.",
      "NAT shares a public address. STUN helps discover it. WebRTC connects the browsers. TURN is a relay for networks that block direct connections. This build has no TURN service. Campus Wi-Fi may block it.",
      "room.ts",
    ],
    [
      "Can we trust a ranking?",
      "Elo estimates how likely each player is to win, then rewards surprises.",
      "Beating the top seed counts more than winning as the favourite.",
      "A ranked system should verify batch membership on the server, ask both players to confirm a result and investigate mismatches. Here ratings are a calculator only. No practice match changes standings.",
      "room.ts",
    ],
    [
      "Fair batch standings",
      "Win rate divides wins by games so busy groups don’t automatically lead.",
      "Compare exam percentages when papers have different totals.",
      "Illustration only. A wins 8 of 10 against B. C wins 3 of 3 against D. C has a higher percentage but much less evidence. Require enough matches before drawing conclusions.",
      "physics.ts",
    ],
  ],
  quiz: [
    [
      "Which frames can deal damage?",
      ["Startup", "Active", "Recovery"],
      1,
      "Only the active window checks for a hit.",
    ],
    [
      "What beats a held guard?",
      ["Heavy", "Light"],
      0,
      "Heavy breaks guard after the parry window.",
    ],
    [
      "Why replay old frames?",
      ["Improve shadows", "Correct a late input"],
      1,
      "Rollback recalculates a prediction.",
    ],
  ],
  experiment:
    "Predict how far a katana can hit. Pause at the edge of a swing, change reach, then step once. Compare the red volume with the green body.",
  careers: [
    [
      "Game developer · build a fixed-step loop",
      "https://gafferongames.com/post/fix_your_timestep/",
    ],
    [
      "Network engineer · connect two browsers",
      "https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API",
    ],
    [
      "Security engineer · validate input",
      "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html",
    ],
  ],
};
export const raceGuide: Guide = {
  cards: [
    [
      "From eye to screen",
      "A simple visual reaction often takes about 200–250 ms, before extra device delays.",
      "Think of a relay race from your eyes to your finger.",
      "One millisecond is a thousandth of a second. We measure the total from the lights-out update to input. The chain illustrates the stages. The browser cannot measure your nerves or exact screen delay.",
      "Lights.tsx",
    ],
    [
      "One state at a time",
      "A state machine tracks the current phase and what can happen next.",
      "A traffic light follows a sequence.",
      "Start moves from waiting to counting. The fifth pair starts the hold. Darkness means go. A press before go leads straight to a false-start result.",
      "Lights.tsx",
    ],
    [
      "The surprise hold",
      "An unpredictable pause makes you react instead of counting ahead.",
      "Like a friend dropping a ruler for you to catch.",
      "This game waits between 600 and 2,900 ms after the count. A fixed 1,200 ms lets you anticipate the start. Compare your attempts in each mode.",
      "Lights.tsx",
    ],
    [
      "Which clock counts?",
      "Measuring the first press avoids waiting for a click on release.",
      "Use a stopwatch for a sprint and a wall clock for lunch.",
      "performance.now() moves steadily. Date.now() follows the system clock, which can change. setTimeout can run late. Polling reads input on the next drawing frame and adds variable delay called jitter.",
      "Lights.tsx",
    ],
    [
      "Frames and refresh rate",
      "A 60 Hz screen shows a new picture about every 16.67 ms.",
      "Imagine checking a platform clock only when a train passes.",
      "This simulator rounds a response up to the next display frame. A 144 Hz frame lasts about 6.94 ms. The slider models a screen and cannot change your actual hardware.",
      "physics.ts",
    ],
    [
      "Your typical start",
      "The middle value, or median, resists one lucky guess or long distraction.",
      "One slow delivery can push up the average for the whole week.",
      "A histogram groups results into bins. A long tail of slow times is called right skew. The mean adds times and divides by attempts. Compare it with the minimum and median of up to 50 runs.",
      "physics.ts",
    ],
    [
      "Can a score be trusted?",
      "The server independently checks a submitted time.",
      "A race official checks the stopwatch before awarding a medal.",
      "Twenty milliseconds is implausible for a visual response plus device delay. This practice validator rejects under 100 ms and flags over 1,500 ms. A threshold alone cannot prove honesty. Network travel is outside the local timer.",
      "../../api/game/validate/route.ts",
    ],
    [
      "Jumping the start",
      "Moving before lights out is a false start.",
      "It’s like crossing the line before the whistle.",
      "Real F1 uses equipment on the grid and sporting regulations to assess early movement. Officials can apply penalties. Our practice rule simply discards the attempt, without claiming to reproduce official timing limits.",
      "Lights.tsx",
    ],
  ],
  quiz: [
    [
      "What does a fixed hold reward?",
      ["Anticipation", "Screen brightness"],
      0,
      "A repeatable delay lets you count ahead.",
    ],
    [
      "Which resists one very slow result?",
      ["Mean", "Median"],
      1,
      "The median uses the middle of the sorted times.",
    ],
    [
      "How long is a 60 Hz frame?",
      ["60 ms", "16.67 ms"],
      1,
      "Divide 1,000 ms by 60.",
    ],
  ],
  experiment:
    "Predict your next time. Try three random starts, then switch to a fixed hold. Can you beat your prediction without jumping the start?",
  careers: [
    [
      "Game developer · draw on each frame",
      "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame",
    ],
    [
      "Performance engineer · measure precise time",
      "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now",
    ],
    [
      "Data analyst · interpret distributions",
      "https://www.itl.nist.gov/div898/handbook/eda/section3/histogra.htm",
    ],
  ],
};
export const starter = [
  'let state = "waiting"',
  'function start() { state = "counting" }',
  "start()",
  'setTimeout(() => { state = "holding" }, 1000)',
  'setTimeout(() => { state = "go"; console.log(state); state = "result" }, 2200)',
].join("\n");
export const terms: Record<string, string> = {
  Active: "The part of a strike that can connect.",
  "AI / bot": "Rules or models that control a computer player.",
  "Block stun": "A short wait after stopping an attack.",
  Buffer: "Short-term storage for an early command.",
  "Coyote time": "A short grace period after stepping off a ledge.",
  Elo: "A rating system that adjusts for the opponent’s strength.",
  Frame: "One picture or one step in a simulation.",
  FPS: "Pictures drawn per second.",
  "Game loop": "Repeatedly reading controls, updating and drawing.",
  Hitbox: "The space an attack covers.",
  "Hit-stop": "A brief pause on impact.",
  Host: "The player whose device runs the shared simulation.",
  Hurtbox: "The part of a fighter an attack can touch.",
  Hz: "Cycles per second.",
  Input: "A command such as a key press.",
  Jitter: "Variation in a delay.",
  "Lag / latency": "How long information takes to arrive.",
  Mean: "Sum divided by count.",
  Median: "The centre of sorted values, averaging the middle pair if needed.",
  ms: "Milliseconds, or thousandths of a second.",
  NAT: "A router sharing a public address between devices.",
  P2P: "A direct connection between peers, here the two browsers.",
  Parry: "A precisely timed guard that stuns an attacker.",
  Polling: "Checking repeatedly for a change.",
  Pushbox: "The space that keeps bodies apart.",
  Recovery: "The time a move takes to finish after it can no longer hit.",
  "Relay / TURN": "A server that forwards data between peers.",
  Rollback: "Restoring an earlier state and replaying corrected inputs.",
  Snapshot: "A copy of a game at one instant.",
  Startup: "The wind-up before an attack can hit.",
  "State machine": "A set of states and rules for moving between them.",
  STUN: "A service that tells a device its public network address.",
  Timestep: "How much simulated time each update covers.",
  WebRTC: "Browser technology for live peer connections.",
  "Win rate": "The proportion of games won.",
  Histogram: "A count of observations in each range.",
  "Refresh rate": "How often a display updates.",
  Server: "A computer that handles requests from other devices.",
  Validation: "Checking data against rules before accepting it.",
  "Right skew": "A distribution with a longer tail of large values.",
};
