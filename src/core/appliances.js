// Typical UK household appliances.
//
// Two kinds of appliance:
//  - "power": draws roughly `watts` while switched on. Cost depends on time.
//  - "cycle": uses roughly `kwhPerUse` per load/cycle/day. Cost depends on the number of uses.
//
// Values are typical figures, rounded, for a rough guide. Real appliances vary,
// so every tool lets people enter the watts from their own appliance's label.

export const CATEGORIES = {
  kitchen: "Kitchen",
  laundry: "Laundry",
  heating: "Heating & hot water",
  personal: "Personal care",
  entertainment: "Entertainment & work",
  lighting: "Lighting",
  home: "Around the home",
};

export const APPLIANCES = [
  // Kitchen
  { id: "kettle", name: "Kettle", category: "kitchen", kind: "power", watts: 3000, typicalMinutes: 3, useLabel: "boil", aliases: ["kettle boil", "electric kettle"], tip: "Boil only the water you need: half a kettle takes about half the energy." },
  { id: "microwave", name: "Microwave", category: "kitchen", kind: "power", watts: 1200, typicalMinutes: 5, useLabel: "use", aliases: ["microwave oven"], tip: "Great for reheating small portions: far cheaper than heating up a whole oven." },
  { id: "air-fryer", name: "Air fryer", category: "kitchen", kind: "power", watts: 1500, typicalMinutes: 20, useLabel: "meal", aliases: ["airfryer"], tip: "Cheaper than the oven for small meals because it heats a much smaller space, with little or no preheating." },
  { id: "oven", name: "Electric oven", category: "kitchen", kind: "power", watts: 2000, typicalMinutes: 45, extraKwhPerUse: 0.3, useLabel: "meal", aliases: ["oven", "fan oven", "cooker"], note: "Includes about 0.3 kWh for preheating each use.", tip: "Batch-cook and keep the door shut: each opening lets heat escape." },
  { id: "hob-ring", name: "Electric hob ring", category: "kitchen", kind: "power", watts: 1800, typicalMinutes: 20, useLabel: "use", aliases: ["hob", "electric hob", "ceramic hob", "induction hob", "cooker ring"], tip: "Put a lid on the pan: it boils faster and uses less energy." },
  { id: "slow-cooker", name: "Slow cooker", category: "kitchen", kind: "power", watts: 200, typicalMinutes: 480, useLabel: "meal", aliases: ["crockpot", "crock pot"], tip: "Low power over many hours: often cheaper than an oven for stews." },
  { id: "toaster", name: "Toaster", category: "kitchen", kind: "power", watts: 1000, typicalMinutes: 3, useLabel: "round", aliases: [], tip: "Cheaper than using the grill for toast." },
  { id: "coffee-machine", name: "Pod coffee machine", category: "kitchen", kind: "power", watts: 1400, typicalMinutes: 2, useLabel: "cup", aliases: ["coffee machine", "coffee maker", "pod machine"], tip: "Switch it off after use: some keep water hot on standby." },
  { id: "dishwasher", name: "Dishwasher", category: "kitchen", kind: "cycle", kwhPerUse: 1.05, useLabel: "load", aliases: ["dish washer"], tip: "Run full loads on the eco programme: it takes longer but uses less energy." },
  { id: "fridge-freezer", name: "Fridge freezer", category: "kitchen", kind: "cycle", kwhPerUse: 0.8, useLabel: "day", aliases: ["fridge", "freezer"], note: "Runs all day, so one 'use' is one day.", tip: "Keep it about three-quarters full and defrost the freezer when ice builds up." },

  // Laundry
  { id: "washing-machine", name: "Washing machine (40°C)", category: "laundry", kind: "cycle", kwhPerUse: 0.7, useLabel: "load", aliases: ["washing machine", "washer", "washing"], tip: "Washing at 30°C instead of 40°C uses noticeably less energy." },
  { id: "tumble-dryer", name: "Tumble dryer", category: "laundry", kind: "cycle", kwhPerUse: 4.5, useLabel: "load", aliases: ["dryer", "condenser dryer", "vented dryer"], tip: "One of the most expensive appliances to run: dry outside or on a rack when you can." },
  { id: "heat-pump-dryer", name: "Heat pump tumble dryer", category: "laundry", kind: "cycle", kwhPerUse: 1.5, useLabel: "load", aliases: ["heat pump dryer"], tip: "Uses far less energy per load than a standard tumble dryer." },
  { id: "heated-airer", name: "Heated clothes airer", category: "laundry", kind: "power", watts: 250, typicalMinutes: 240, useLabel: "load", aliases: ["heated airer", "heated drying rack", "clothes airer"], tip: "Cover it with a sheet to trap the heat and dry clothes faster." },
  { id: "iron", name: "Iron", category: "laundry", kind: "power", watts: 1500, typicalMinutes: 30, useLabel: "session", aliases: ["clothes iron", "steam iron"], note: "Average power: the iron switches its heater on and off.", tip: "Iron in one batch rather than heating it up several times." },

  // Heating & hot water
  { id: "fan-heater", name: "Electric fan heater", category: "heating", kind: "power", watts: 2000, typicalMinutes: 60, useLabel: "hour", aliases: ["fan heater", "electric heater", "space heater", "heater"], tip: "Heat only the room you're in, and close the door." },
  { id: "oil-radiator", name: "Oil-filled radiator", category: "heating", kind: "power", watts: 1500, typicalMinutes: 60, useLabel: "hour", aliases: ["oil heater", "oil filled radiator", "oil radiator"], note: "Assumes full power; with the thermostat cycling, real use is often lower.", tip: "Use the thermostat setting rather than running it flat out." },
  { id: "electric-blanket", name: "Electric blanket", category: "heating", kind: "power", watts: 60, typicalMinutes: 60, useLabel: "night", aliases: ["heated blanket"], tip: "Very cheap to run: warming the bed costs far less than heating the bedroom." },
  { id: "electric-shower", name: "Electric shower", category: "heating", kind: "power", watts: 9500, typicalMinutes: 8, useLabel: "shower", aliases: ["shower"], tip: "Cutting a shower from 10 to 8 minutes saves a fifth of its cost." },
  { id: "immersion-heater", name: "Immersion heater", category: "heating", kind: "power", watts: 3000, typicalMinutes: 60, useLabel: "hour", aliases: ["immersion", "water heater"], tip: "Use a timer instead of leaving it on." },
  { id: "dehumidifier", name: "Dehumidifier", category: "heating", kind: "power", watts: 200, typicalMinutes: 480, useLabel: "day", aliases: [], tip: "Close windows and doors in the room so it doesn't dry the whole street's air." },
  { id: "portable-ac", name: "Portable air conditioner", category: "heating", kind: "power", watts: 1000, typicalMinutes: 60, useLabel: "hour", aliases: ["air conditioner", "air con", "aircon"], tip: "Close curtains on sunny days so it has less heat to remove." },

  // Personal care
  { id: "hair-dryer", name: "Hair dryer", category: "personal", kind: "power", watts: 1800, typicalMinutes: 10, useLabel: "use", aliases: ["hairdryer", "blow dryer"], tip: "Towel-dry first: less time with the dryer on." },
  { id: "hair-straighteners", name: "Hair straighteners", category: "personal", kind: "power", watts: 50, typicalMinutes: 15, useLabel: "use", aliases: ["straighteners"], tip: "Low cost to run; the main thing is switching them off after use." },

  // Entertainment & work
  { id: "tv", name: "TV (LED, 43–55\")", category: "entertainment", kind: "power", watts: 80, typicalMinutes: 240, useLabel: "evening", aliases: ["tv", "television", "telly"], tip: "Turn it off at the switch rather than leaving it on standby." },
  { id: "games-console", name: "Games console (gaming)", category: "entertainment", kind: "power", watts: 200, typicalMinutes: 120, useLabel: "session", aliases: ["games console", "console", "playstation", "xbox", "ps5"], tip: "Turn off 'instant on' or rest modes if you don't need them." },
  { id: "laptop", name: "Laptop", category: "entertainment", kind: "power", watts: 50, typicalMinutes: 240, useLabel: "session", aliases: ["notebook"], tip: "Laptops use a fraction of a desktop PC's power." },
  { id: "gaming-pc", name: "Desktop gaming PC", category: "entertainment", kind: "power", watts: 400, typicalMinutes: 180, useLabel: "session", aliases: ["desktop pc", "gaming pc", "pc", "computer"], tip: "Use a power-saving mode for browsing and work." },
  { id: "wifi-router", name: "Wi-Fi router", category: "entertainment", kind: "power", watts: 10, typicalMinutes: 1440, useLabel: "day", aliases: ["router", "wifi", "broadband router"], tip: "Small but always on, so it adds up over a year." },
  { id: "phone-charge", name: "Phone charge", category: "entertainment", kind: "cycle", kwhPerUse: 0.015, useLabel: "full charge", aliases: ["phone", "phone charger", "charging phone", "mobile"], tip: "Costs very little: a year of daily charges is well under £2." },

  // Lighting
  { id: "led-bulb", name: "LED bulb", category: "lighting", kind: "power", watts: 8, typicalMinutes: 300, useLabel: "evening", aliases: ["led", "led light", "light bulb", "bulb"], tip: "LEDs use around a seventh of the energy of old-style bulbs for the same light." },
  { id: "old-bulb", name: "Old-style bulb (incandescent)", category: "lighting", kind: "power", watts: 60, typicalMinutes: 300, useLabel: "evening", aliases: ["incandescent bulb", "old bulb", "filament bulb", "halogen bulb"], tip: "Swapping to LED pays back quickly in rooms where lights are on for hours." },

  // Around the home
  { id: "vacuum", name: "Vacuum cleaner", category: "home", kind: "power", watts: 750, typicalMinutes: 30, useLabel: "clean", aliases: ["hoover", "vacuum cleaner", "hoovering"], tip: "Empty the bin and clean the filter: suction drops when it's full." },
  { id: "ev-charger", name: "Electric car charger (7 kW)", category: "home", kind: "power", watts: 7000, typicalMinutes: 60, useLabel: "hour", aliases: ["ev charger", "electric car", "ev", "car charger"], tip: "Many EV tariffs have much cheaper overnight rates: enter yours for an exact cost." },
  { id: "lawnmower", name: "Electric lawnmower", category: "home", kind: "power", watts: 1200, typicalMinutes: 30, useLabel: "mow", aliases: ["lawn mower", "mower"], tip: "Mow when the grass is dry: wet grass makes the motor work harder." },
];

/** Lower-case, strip punctuation and extra spaces. */
export function normalise(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Find an appliance by id, name or alias. Returns undefined if nothing matches well. */
export function findAppliance(query) {
  const q = normalise(query);
  if (!q) return undefined;
  const exact = APPLIANCES.find(
    (a) => a.id === q.replace(/ /g, "-") || normalise(a.name) === q || a.aliases.some((x) => normalise(x) === q),
  );
  if (exact) return exact;
  // Whole-word containment either way: "my tumble dryer" → Tumble dryer, "dryer" → first dryer.
  // Whole words avoid false hits like "evening" matching the alias "ev".
  const padded = ` ${q} `;
  return APPLIANCES.find((a) =>
    [a.name, ...a.aliases].some((x) => {
      const name = normalise(x);
      return ` ${name} `.includes(padded) || padded.includes(` ${name} `);
    }),
  );
}

/** Up to three appliance names that share a word with the query, for "did you mean" messages. */
export function suggestAppliances(query) {
  const words = normalise(query).split(" ").filter((w) => w.length > 2);
  return APPLIANCES.filter((a) => words.some((w) => normalise([a.name, ...a.aliases].join(" ")).includes(w)))
    .slice(0, 3)
    .map((a) => a.name);
}
