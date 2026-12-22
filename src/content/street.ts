/**
 * Lantern Lane v6: Living Street data, landmarks, diverse neighbors, and Star Shop.
 * 100% vegetarian/BAPS-friendly, zero family names, zero copyrighted characters.
 */
import type { GradeId } from "@/lib/accounts";
import type { SubjectId } from "./lantern";

export type BuildingKind = "bakery" | "market" | "bookshop" | "teahouse" | "garden" | "bridge";

export interface StreetLandmark {
  lessonId: string;
  neighborhood: SubjectId;
  buildingKind: BuildingKind;
  buildingName: string;
  neighborName: string;
  neighborEmoji: string;
  story: string;
  /** Optional game linked to this lit landmark. */
  opensGame?: "rotli-kitchen";
}

export const GRADE_STREETS: Record<GradeId, { name: string; subtitle: string }> = {
  K: { name: "Kindergarten Street", subtitle: "Light the lanterns to wake up the lane" },
  "1": { name: "1st Grade Street", subtitle: "Every lantern opens a warm new place" },
  "2": { name: "2nd Grade Street", subtitle: "Light the lane from the bakery to the bridge" },
  "3": { name: "3rd Grade Street", subtitle: "Light the lane from the bakery to the bridge" },
  "4": { name: "4th Grade Street", subtitle: "Brighten every corner of the neighborhood" },
  "5": { name: "5th Grade Street", subtitle: "Master the lane and light the grand bridge" },
};

export const NEIGHBORHOODS: { id: SubjectId; name: string; emoji: string; badgeClass: string }[] = [
  { id: "math", name: "Math Corner", emoji: "🔢", badgeClass: "bg-sky text-ink" },
  { id: "reading", name: "Reading Row", emoji: "📖", badgeClass: "bg-peach text-ink" },
  { id: "logic", name: "Logic Bridge", emoji: "🧩", badgeClass: "bg-mint text-ink" },
];

export const LANDMARKS: Record<string, StreetLandmark> = {
  // Kindergarten
  "k-math-1": {
    lessonId: "k-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Asha",
    neighborEmoji: "🫓",
    story: "Asha opened the Rotli Bakery and stacked warm golden rotlis by the window.",
    opensGame: "rotli-kitchen",
  },
  "k-math-2": {
    lessonId: "k-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Mango Stand",
    neighborName: "Mateo",
    neighborEmoji: "🥭",
    story: "Mateo hung a bright clock above the mango baskets so everyone knows snack time.",
  },
  "k-read-1": {
    lessonId: "k-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Story Bookshop",
    neighborName: "Mei",
    neighborEmoji: "📚",
    story: "Mei lit the bookshop lamp and set out picture books for the whole lane.",
  },
  "k-read-2": {
    lessonId: "k-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Chai Porch",
    neighborName: "Samira",
    neighborEmoji: "🫖",
    story: "Samira poured sweet spiced milk tea and read short poems on the porch.",
  },
  "k-logic-1": {
    lessonId: "k-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Pattern Garden",
    neighborName: "Kofi",
    neighborEmoji: "🌻",
    story: "Kofi planted sunflowers and marigolds in a cheerful repeating row.",
  },
  "k-logic-2": {
    lessonId: "k-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Lantern Bridge",
    neighborName: "Hana",
    neighborEmoji: "🌉",
    story: "Hana hung glowing paper lanterns all across the sparkling bridge.",
  },

  // 1st Grade
  "g1-math-1": {
    lessonId: "g1-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Priya",
    neighborEmoji: "🫓",
    story: "Priya baked fresh rotlis and sweet ladoos for every neighbor on the lane.",
    opensGame: "rotli-kitchen",
  },
  "g1-math-2": {
    lessonId: "g1-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Fruit Cart",
    neighborName: "Diego",
    neighborEmoji: "🍊",
    story: "Diego sorted sweet oranges into neat bundles of ten at the corner stand.",
  },
  "g1-read-1": {
    lessonId: "g1-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Letter Loft",
    neighborName: "Lin",
    neighborEmoji: "📖",
    story: "Lin painted bright letter tiles along the cozy bookshop doorway.",
  },
  "g1-read-2": {
    lessonId: "g1-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Story Porch",
    neighborName: "Nora",
    neighborEmoji: "🍵",
    story: "Nora welcomed friends with warm herbal tea and evening folktales.",
  },
  "g1-logic-1": {
    lessonId: "g1-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Firefly Park",
    neighborName: "Tariq",
    neighborEmoji: "🌿",
    story: "Tariq lined the garden path with stepping stones in the exact right order.",
  },
  "g1-logic-2": {
    lessonId: "g1-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Lantern Bridge",
    neighborName: "Amara",
    neighborEmoji: "🌉",
    story: "Amara lit the bridge arches so fireflies dance above the river.",
  },

  // 2nd Grade
  "g2-math-1": {
    lessonId: "g2-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Kavita",
    neighborEmoji: "🫓",
    story: "Kavita opened the warm kitchen window and shared trays of soft rotlis.",
    opensGame: "rotli-kitchen",
  },
  "g2-math-2": {
    lessonId: "g2-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Clock & Coin Shop",
    neighborName: "Leo",
    neighborEmoji: "🕰️",
    story: "Leo wound the big brass clock so the whole street chimes on the hour.",
  },
  "g2-read-1": {
    lessonId: "g2-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Word Workshop",
    neighborName: "Yuki",
    neighborEmoji: "📚",
    story: "Yuki opened a reading nook filled with adventures from around the world.",
  },
  "g2-read-2": {
    lessonId: "g2-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Fable Teahouse",
    neighborName: "Zara",
    neighborEmoji: "🫖",
    story: "Zara shared warm ginger tea and stories about kindness and courage.",
  },
  "g2-logic-1": {
    lessonId: "g2-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Number Garden",
    neighborName: "Rohan",
    neighborEmoji: "🌼",
    story: "Rohan arranged glowing garden lamps in neat skip-counting rows.",
  },
  "g2-logic-2": {
    lessonId: "g2-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Lantern Bridge",
    neighborName: "Sofia",
    neighborEmoji: "🌉",
    story: "Sofia opened the Lantern Bridge with twinkling lights reflected in the water.",
  },

  // 3rd Grade
  "g3-math-1": {
    lessonId: "g3-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Meera",
    neighborEmoji: "🫓",
    story: "Meera opened the Rotli Bakery and packed equal trays of warm rotlis.",
    opensGame: "rotli-kitchen",
  },
  "g3-math-2": {
    lessonId: "g3-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Pie & Fruit Stand",
    neighborName: "Carlos",
    neighborEmoji: "🥧",
    story: "Carlos sliced fresh mango pies into equal fractions for the festival.",
  },
  "g3-read-1": {
    lessonId: "g3-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Lantern Library",
    neighborName: "Kenji",
    neighborEmoji: "📚",
    story: "Kenji switched on the golden reading lamps in the Lantern Library.",
  },
  "g3-read-2": {
    lessonId: "g3-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Wordsmith Porch",
    neighborName: "Layla",
    neighborEmoji: "🍵",
    story: "Layla hung painted wooden signs with clever word pairs on her porch.",
  },
  "g3-logic-1": {
    lessonId: "g3-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Balance Garden",
    neighborName: "Dev",
    neighborEmoji: "⚖️",
    story: "Dev built a wooden wind chime scale that balances in the evening breeze.",
  },
  "g3-logic-2": {
    lessonId: "g3-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Lantern Bridge",
    neighborName: "Elena",
    neighborEmoji: "🌉",
    story: "Elena lit the mosaic lanterns across the bridge to welcome the whole street.",
  },

  // 4th Grade
  "g4-math-1": {
    lessonId: "g4-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Ananya",
    neighborEmoji: "🫓",
    story: "Ananya fired up the big tawa to serve warm rotlis for the block party.",
    opensGame: "rotli-kitchen",
  },
  "g4-math-2": {
    lessonId: "g4-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Spice & Grain Shop",
    neighborName: "Omar",
    neighborEmoji: "🧺",
    story: "Omar measured cardamom, saffron, and sweet rice down to the tenth.",
  },
  "g4-read-1": {
    lessonId: "g4-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Explorer Bookshop",
    neighborName: "Sora",
    neighborEmoji: "📖",
    story: "Sora opened the balcony window and shared stories of inventors and explorers.",
  },
  "g4-read-2": {
    lessonId: "g4-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Root & Tea Cafe",
    neighborName: "Maya",
    neighborEmoji: "🫖",
    story: "Maya painted word roots on ceramic teacups in the warm cafe window.",
  },
  "g4-logic-1": {
    lessonId: "g4-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Rule Observatory",
    neighborName: "Kwame",
    neighborEmoji: "🔭",
    story: "Kwame set up a brass telescope in the garden to chart the night stars.",
  },
  "g4-logic-2": {
    lessonId: "g4-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Lantern Bridge",
    neighborName: "Clara",
    neighborEmoji: "🌉",
    story: "Clara guided the lantern boats smoothly beneath the glowing bridge.",
  },

  // 5th Grade
  "g5-math-1": {
    lessonId: "g5-math-1",
    neighborhood: "math",
    buildingKind: "bakery",
    buildingName: "Rotli Bakery",
    neighborName: "Neha",
    neighborEmoji: "🫓",
    story: "Neha shared half-rotlis and quarter-slices so every guest got an exact portion.",
    opensGame: "rotli-kitchen",
  },
  "g5-math-2": {
    lessonId: "g5-math-2",
    neighborhood: "math",
    buildingKind: "market",
    buildingName: "Craft & Box Studio",
    neighborName: "Marco",
    neighborEmoji: "📦",
    story: "Marco crafted wooden gift boxes sized just right for festival sweets.",
  },
  "g5-read-1": {
    lessonId: "g5-read-1",
    neighborhood: "reading",
    buildingKind: "bookshop",
    buildingName: "Poetry Bookshop",
    neighborName: "Amina",
    neighborEmoji: "✨",
    story: "Amina hung glowing verses like fireflies across the bookshop glass.",
  },
  "g5-read-2": {
    lessonId: "g5-read-2",
    neighborhood: "reading",
    buildingKind: "teahouse",
    buildingName: "Writers' Porch",
    neighborName: "Min",
    neighborEmoji: "✒️",
    story: "Min hosted a cozy evening of crisp sentences and warm cardamom tea.",
  },
  "g5-logic-1": {
    lessonId: "g5-logic-1",
    neighborhood: "logic",
    buildingKind: "garden",
    buildingName: "Riddle Gazebo",
    neighborName: "Vikram",
    neighborEmoji: "🌿",
    story: "Vikram carved playful word riddles into the cedar benches of the gazebo.",
  },
  "g5-logic-2": {
    lessonId: "g5-logic-2",
    neighborhood: "logic",
    buildingKind: "bridge",
    buildingName: "Grand Lantern Bridge",
    neighborName: "Lucia",
    neighborEmoji: "🌉",
    story: "Lucia lit the grand arch of the bridge, shining all the way down Lantern Lane.",
  },
};

export type ShopSlot = "wearable" | "paint" | "garden" | "pet" | "lights";

export interface ShopItem {
  id: string;
  slot: ShopSlot;
  name: string;
  emoji: string;
  cost: number;
  description: string;
  /** Swatch colors for paint or accent preview */
  swatch?: [string, string];
}

export const SHOP_SLOTS: { id: ShopSlot; label: string; emoji: string }[] = [
  { id: "wearable", label: "Buddy Outfits", emoji: "🎩" },
  { id: "paint", label: "House Paint", emoji: "🎨" },
  { id: "garden", label: "Lane Gardens", emoji: "🌺" },
  { id: "pet", label: "Street Pets", emoji: "🐢" },
  { id: "lights", label: "Festival Lights", emoji: "🪔" },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Buddy wearables
  { id: "wear-sunhat", slot: "wearable", name: "Sunny Hat", emoji: "👒", cost: 1, description: "A cheerful woven hat for your buddy." },
  { id: "wear-scarf", slot: "wearable", name: "Star Scarf", emoji: "🧣", cost: 2, description: "A cozy marigold scarf with tiny stars." },
  { id: "wear-cape", slot: "wearable", name: "Explorer Cape", emoji: "🦸", cost: 3, description: "A breezy teal cape for lighting the lane." },
  { id: "wear-crown", slot: "wearable", name: "Lantern Crown", emoji: "👑", cost: 5, description: "A glowing golden crown for a bright thinker." },

  // House paint
  { id: "paint-mint", slot: "paint", name: "Mint Cottage", emoji: "🏡", cost: 2, description: "Fresh mint walls with warm terracotta roofs.", swatch: ["#B8E6D2", "#C96A3B"] },
  { id: "paint-mango", slot: "paint", name: "Mango Sunset", emoji: "🧡", cost: 3, description: "Warm mango walls with berry roofs.", swatch: ["#FFD59E", "#B84A58"] },
  { id: "paint-sky", slot: "paint", name: "Sky Villa", emoji: "💙", cost: 4, description: "Soft sky-blue walls with marigold roofs.", swatch: ["#BAE0FF", "#D98A2B"] },

  // Lane gardens
  { id: "garden-marigold", slot: "garden", name: "Marigold Pots", emoji: "🌼", cost: 2, description: "Bright marigold flower pots along the lane." },
  { id: "garden-lotus", slot: "garden", name: "Lotus Pond", emoji: "🪷", cost: 3, description: "A peaceful glowing lotus pond beside the path." },
  { id: "garden-mango", slot: "garden", name: "Mango Tree", emoji: "🌳", cost: 4, description: "A leafy mango tree heavy with golden fruit." },

  // Street pets
  { id: "pet-turtle", slot: "pet", name: "Pip the Turtle", emoji: "🐢", cost: 2, description: "A friendly little turtle who walks with your buddy." },
  { id: "pet-peacock", slot: "pet", name: "Kira the Peacock", emoji: "🦚", cost: 3, description: "A bright peacock who dances by the lanterns." },
  { id: "pet-elephant", slot: "pet", name: "Golu the Elephant", emoji: "🐘", cost: 5, description: "A cheerful baby elephant who loves festivals." },

  // Festival lights
  { id: "lights-string", slot: "lights", name: "Twinkle Lights", emoji: "✨", cost: 2, description: "Warm string lights draped across the night sky." },
  { id: "lights-diyas", slot: "lights", name: "Clay Diyas", emoji: "🪔", cost: 3, description: "Glowing clay diyas lining the whole lane." },
  { id: "lights-sky", slot: "lights", name: "Sky Lanterns", emoji: "🏮", cost: 5, description: "Floating paper lanterns drifting among the stars." },
];

export function shopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((i) => i.id === id);
}

/** Spoken lines for the living street, buddy nudges, and Star Shop (all rendered with Chirp 3 HD). */
export const STREET_SPOKEN = {
  startNext: "Tap the glowing pulsing lantern to start your next adventure!",
  oneMoreBridge: "One more lantern to light the bridge! Tap the glowing lantern.",
  allLit: "Every lantern on this street is lit! Tap any house to visit a neighbor, or check the Star Shop.",
  openBakery: "Light the first lantern to open the Rotli Bakery!",
  shopWelcome: "Spend your stars on paint, gardens, pets, festival lights, and buddy outfits!",
  boughtItem: "Awesome choice! Look at how bright your lane looks now.",
} as const;

export function streetNudge(litCount: number, totalCount: number): { display: string; spoken: string } {
  if (totalCount > 0 && litCount >= totalCount) {
    return { display: "Every lantern on this street is lit!", spoken: STREET_SPOKEN.allLit };
  }
  if (litCount === 0) {
    return { display: "Tap the glowing lantern to open the bakery!", spoken: STREET_SPOKEN.openBakery };
  }
  if (totalCount - litCount === 1) {
    return { display: "One more lantern to the bridge!", spoken: STREET_SPOKEN.oneMoreBridge };
  }
  return { display: "Tap the pulsing lantern for your next adventure!", spoken: STREET_SPOKEN.startNext };
}

/** Spoken reactions when kids tap objects & hidden surprises on the living street (v7). */
export const STREET_TAP_SPOKEN = {
  moon: "The crescent moon winks at you! Good evening, explorer!",
  stars: "Make a wish! A shooting star zoomed across the sky!",
  fireflies: "Surprise! You found the secret fireflies hiding by the lane!",
  buddy: "Hi friend! Tap the pulsing lantern and let's go learn!",
  pet: "Your pet is so happy to walk the lane with you!",
  houseLit: "Welcome, neighbor! Thanks for lighting our lantern!",
  houseUnlit: "Light this glowing lantern to open the house and meet a new neighbor!",
  garden: "The flowers shimmer in the warm lantern glow!",
  lights: "Twinkle, twinkle! Your festival lights make the whole street glow!",
  roomWelcome: "Welcome to your Buddy Room! Drag your lanterns, pets, and gifts anywhere you like.",
  roomPlaced: "Nice spot! Your Buddy Room looks so cozy!",
} as const;

/** Short, rhythmic, natural sing-song celebration chants (Chirp 3 HD Sulafat + marimba jingle). */
export const CELEBRATION_CHANTS = [
  "One, two, three, shine so bright! You lit up the lane tonight!",
  "Way to go, way to grow! Watch your golden lantern glow!",
  "Tap, clap, hooray! You solved it your own way!",
  "Hooray, hooray! You earned a star today!",
] as const;

export function pickChant(seed = Date.now()): string {
  return CELEBRATION_CHANTS[Math.abs(seed) % CELEBRATION_CHANTS.length];
}

/** Starter items every child can drag around their Buddy Room even before buying from the Star Shop. */
export const ROOM_STARTER_ITEMS: { id: string; name: string; emoji: string; defaultX: number; defaultY: number }[] = [
  { id: "starter-lamp", name: "Paper Lantern", emoji: "🏮", defaultX: 22, defaultY: 36 },
  { id: "starter-books", name: "Story Books", emoji: "📚", defaultX: 78, defaultY: 66 },
  { id: "starter-plant", name: "Window Plant", emoji: "🪴", defaultX: 20, defaultY: 72 },
];
