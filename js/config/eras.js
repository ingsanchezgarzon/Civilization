// Data-driven definitions: resources, buildings (recipes) and the four eras.
// The engine never hardcodes era logic — it only reads these tables.

export const RESOURCES = {
  berries:     { name: 'Berries',     value: 2,  color: '#e0559d' },
  wood:        { name: 'Wood',        value: 3,  color: '#8d6e63' },
  food:        { name: 'Food',        value: 6,  color: '#ffb74d' },
  grain:       { name: 'Grain',       value: 3,  color: '#d4c15a' },
  flour:       { name: 'Flour',       value: 7,  color: '#efe6c8' },
  bread:       { name: 'Bread',       value: 14, color: '#c98a3d' },
  iron_ore:    { name: 'Iron Ore',    value: 5,  color: '#90a4ae' },
  coal:        { name: 'Coal',        value: 5,  color: '#5c5c5c' },
  steel:       { name: 'Steel',       value: 18, color: '#b0bec5' },
  tools:       { name: 'Tools',       value: 32, color: '#64b5f6' },
  silicon:     { name: 'Silicon',     value: 9,  color: '#b39ddb' },
  electronics: { name: 'Electronics', value: 70, color: '#4dd0e1' },
};

// Natural resource nodes scattered by world generation (not placeable).
export const RESOURCE_NODES = {
  berry_bush: { name: 'Berry Bush', resource: 'berries', regen: 0.25, cap: 25, color: '#ad1457', icon: 'b' },
  forest:     { name: 'Forest',     resource: 'wood',    regen: 0.15, cap: 25, color: '#33691e', icon: 'f' },
};

// Placeable buildings. cls: production | storage | settlement.
// Production: inputs -> outputs every `ticks` ticks (empty inputs = extractor).
export const BUILDINGS = {
  // --- Era 0: Ancient (1-to-1 chains) ---
  hut:        { name: 'Gathering Hut', cls: 'production', era: 0, cost: 30,  ticks: 6,
                inputs: { berries: 1 }, outputs: { food: 1 }, color: '#a1887f', icon: 'H' },
  settlement: { name: 'Settlement',    cls: 'settlement', era: 0, cost: 100, color: '#ffd54f', icon: 'S' },

  // --- Era 1: Medieval (1-to-N chains, storage) ---
  farm:    { name: 'Farm',    cls: 'production', era: 1, cost: 50, ticks: 8,
             inputs: {}, outputs: { grain: 1 }, color: '#9e9d24', icon: 'F' },
  mill:    { name: 'Mill',    cls: 'production', era: 1, cost: 60, ticks: 6,
             inputs: { grain: 2 }, outputs: { flour: 1 }, color: '#d7ccc8', icon: 'M' },
  bakery:  { name: 'Bakery',  cls: 'production', era: 1, cost: 80, ticks: 7,
             inputs: { flour: 1, wood: 1 }, outputs: { bread: 1 }, color: '#bf8040', icon: 'B' },
  granary: { name: 'Granary', cls: 'storage',    era: 1, cost: 40, capacity: 60, color: '#8d9f5a', icon: 'G' },

  // --- Era 2: Modern (N-to-N multi-stage, rail, heavy industry) ---
  iron_mine:  { name: 'Iron Mine',  cls: 'production', era: 2, cost: 80, ticks: 6,
                inputs: {}, outputs: { iron_ore: 1 }, color: '#78909c', icon: 'I' },
  coal_mine:  { name: 'Coal Mine',  cls: 'production', era: 2, cost: 80, ticks: 6,
                inputs: {}, outputs: { coal: 1 }, color: '#424242', icon: 'C' },
  steelworks: { name: 'Steelworks', cls: 'production', era: 2, cost: 150, ticks: 8,
                inputs: { iron_ore: 2, coal: 1 }, outputs: { steel: 1 }, color: '#90a4ae', icon: 'W' },
  toolworks:  { name: 'Toolworks',  cls: 'production', era: 2, cost: 120, ticks: 8,
                inputs: { steel: 1, wood: 1 }, outputs: { tools: 1 }, color: '#42a5f5', icon: 'T' },
  warehouse:  { name: 'Warehouse',  cls: 'storage',    era: 2, cost: 70, capacity: 150, color: '#7986cb', icon: 'Wh' },

  // --- Era 3: Contemporary (global high-value networks) ---
  silicon_mine: { name: 'Silicon Mine', cls: 'production', era: 3, cost: 120, ticks: 6,
                  inputs: {}, outputs: { silicon: 1 }, color: '#9575cd', icon: 'Si' },
  electronics_factory: { name: 'Electronics Factory', cls: 'production', era: 3, cost: 300, ticks: 10,
                  inputs: { silicon: 2, steel: 1 }, outputs: { electronics: 1 }, color: '#26c6da', icon: 'E' },
  hub:          { name: 'Distribution Hub', cls: 'storage', era: 3, cost: 120, capacity: 400, color: '#4db6ac', icon: 'D' },
};

export const ERAS = [
  {
    id: 'ancient', name: 'Ancient Era',
    theme: { accent: '#7cb342', ground: '#1a2416' },
    demands: ['berries', 'food'],
    advance: { population: 30, deliveredValue: 400 },
    rail: false, disruptions: false,
  },
  {
    id: 'medieval', name: 'Medieval Era',
    theme: { accent: '#c9a227', ground: '#221f13' },
    demands: ['food', 'bread'],
    advance: { population: 60, deliveredValue: 2000 },
    rail: false, disruptions: false,
  },
  {
    id: 'modern', name: 'Modern Era',
    theme: { accent: '#e07b39', ground: '#231a13' },
    demands: ['bread', 'tools'],
    advance: { population: 120, deliveredValue: 8000 },
    rail: true, disruptions: false,
  },
  {
    id: 'contemporary', name: 'Contemporary Era',
    theme: { accent: '#3fb6c9', ground: '#121e22' },
    demands: ['tools', 'electronics'],
    advance: null, // final era
    rail: true, disruptions: true,
  },
];

export function buildingsForEra(eraIndex) {
  return Object.entries(BUILDINGS)
    .filter(([, b]) => b.era <= eraIndex)
    .map(([key, b]) => ({ key, ...b }));
}
