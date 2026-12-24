// The five-task story chain that pulls the traveller across the whole vale:
// a parcel north, crystals in the wilds, slimes in the ruins, a passenger
// run to the coast, and the lighthouse lit at last.

import { landmark } from "./world-data.js";

export const QUESTS = [
  {
    id: "parcel",
    title: "A Parcel for Pinehollow",
    giver: "Postmaster Bram",
    objective: "Carry Bram's parcel north to Elder Mara in Pinehollow.",
    waypoint: () => landmark("pinehollow"),
    reward: 30,
  },
  {
    id: "crystals",
    title: "Embers of the Wilds",
    giver: "Elder Mara",
    objective: "Gather 5 ember crystals from the forest and the lake shore.",
    waypoint: (state) => nearestCrystal(state),
    target: 5,
    reward: 50,
  },
  {
    id: "ruins",
    title: "Slimes of Sunspire",
    giver: "Elder Mara",
    objective: "Cross Stonebridge and defeat 3 ruin slimes at Sunspire Ruins. Click to swing your sword.",
    waypoint: () => landmark("ruins"),
    target: 3,
    reward: 80,
  },
  {
    id: "passenger",
    title: "A Ride to the Sea",
    giver: "Ferrywoman Wren",
    objective: "Fetch Wren from Emberfall Town in the ember cart (F to drive) and take her south to Gull Harbor.",
    waypoint: (state) => state.passengerAboard ? landmark("harbor") : landmark("town"),
    reward: 90,
  },
  {
    id: "lighthouse",
    title: "Light the Ember",
    giver: "Ferrywoman Wren",
    objective: "Follow the coast road east and light the Ember Lighthouse (E at its door).",
    waypoint: () => landmark("lighthouse"),
    reward: 150,
  },
];

function nearestCrystal(state) {
  if (state.crystalsHeld >= 5) return landmark("pinehollow");
  let best = null, bestD = Infinity;
  for (const c of state.crystals) {
    if (c.taken) continue;
    const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best || landmark("lake");
}

export function questProgressText(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return "The vale is at peace.";
  if (q.id === "crystals") return `Crystals gathered: ${state.crystalsHeld} / 5`;
  if (q.id === "ruins") return `Ruin slimes defeated: ${state.slimesDefeated} / 3`;
  if (q.id === "passenger")
    return state.passengerAboard ? "Wren is aboard — drive her to Gull Harbor." : "Wren waits by the town plaza fountain.";
  if (q.id === "parcel") return "The parcel is in your pack. Follow the gold marker north.";
  if (q.id === "lighthouse") return "The lamp room waits above the coast road.";
  return "";
}

export const DIALOGS = {
  bram: [
    ["Postmaster Bram", "Ah, a traveller with strong legs! This parcel is for Elder Mara in Pinehollow, north past Amber Fields."],
    ["Postmaster Bram", "Follow the north road and mind the lake shore. The gold marker on your map will guide you."],
  ],
  mara: [
    ["Elder Mara", "Bram's parcel at last — dried plums, bless him. But listen: the ember crystals that ward our woods have scattered."],
    ["Elder Mara", "Gather five of them from the forest and Lake Miren's shore. They glow orange; you cannot miss them."],
  ],
  mara2: [
    ["Elder Mara", "Five crystals, warm as coals. Now the hard part: slimes nest in Sunspire Ruins, across Stonebridge."],
    ["Elder Mara", "Your sword arm will do. Aim with the mouse and click to swing. Come back whole, traveller."],
  ],
  wren: [
    ["Ferrywoman Wren", "You cleared the ruins? Then you can surely drive. I need Gull Harbor before the tide turns."],
    ["Ferrywoman Wren", "Bring the ember cart — the little red carriage by the plaza — and I will hop in. F to climb aboard."],
  ],
  wrenHarbor: [
    ["Ferrywoman Wren", "Gull Harbor! Smell that salt. One last favour: the Ember Lighthouse has gone dark."],
    ["Ferrywoman Wren", "Take the coast road east and light her lamp. Every sailor on this shore will thank you."],
  ],
  keeper: [
    ["Keeper Ansel", "Careful on the rocks, traveller. The lamp oil is ready — press E at the door and give her a flame."],
    ["Keeper Ansel", "When she shines, the whole vale knows the way home."],
  ],
  townsfolk: [
    ["Mira the baker", "Fresh ember-buns at dawn! Sprint with Shift if you are late, but watch your stamina."],
    ["Old Fen", "Rain comes and goes over the vale. At night the town lamps and fireflies do the shining."],
    ["Tomas the smith", "Slimes bounce, but a clean sword arc settles them. Three hits apiece, no more."],
    ["Pip", "I saw a coin glinting by the road once. Bet there are more if you wander."],
    ["Sailor June", "The cart crosses Stonebridge fine. It will not swim, though — trust me on that."],
  ],
};
