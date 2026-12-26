// Every machine's controls, normal settings and formula, with no drawing code.
// The 3D page, the agents and the bridge that serves other sites all read this one file.
import * as physics from './physics.js';

export const catalog = {
  clock: {
    state: { length: 99.4, mass: 1, place: 'Earth' },
    controls: [
      { id: 'length', part: 'pendulum', label: 'Pendulum length', type: 'range', min: 50, max: 150, step: 0.2, unit: 'cm' },
      { id: 'mass', part: 'bob', label: 'Weight of the bob', type: 'range', min: 0.5, max: 5, step: 0.5, unit: 'kg' },
      { id: 'place', part: 'pendulum', label: 'Where the clock hangs', type: 'choice', options: ['Moon', 'Mars', 'Earth', 'Jupiter'] },
    ],
    physics: physics.clock,
    formula: 'One swing out and back takes 2π√(length ÷ gravity) seconds. The gears count each swing as 2 seconds.',
    limits: 'Exact for small swings. Weight of the bob does not appear in the formula.',
  },
  bike: {
    state: { front: 44, rear: 18, chain: true },
    controls: [
      { id: 'rear', part: 'rear', label: 'Teeth on the back gear', type: 'range', min: 11, max: 34, step: 1, unit: 'teeth' },
      { id: 'front', part: 'front', label: 'Teeth on the front gear', type: 'range', min: 28, max: 52, step: 1, unit: 'teeth' },
      { id: 'chain', part: 'chain', label: 'Chain', type: 'toggle', on: 'On', off: 'Off' },
    ],
    physics: physics.bike,
    formula: 'Speed is front teeth ÷ back teeth × 2.1 m wheel roll × 60 pedal turns a minute.',
    limits: 'Exact for the gears. The wheel size and 60 pedal turns a minute are typical values.',
  },
  lock: {
    state: { error: 0, pins: 5 },
    controls: [
      { id: 'error', part: 'key', label: 'One notch on the key cut wrong by', type: 'range', min: 0, max: 1, step: 0.05, unit: 'mm' },
      { id: 'pins', part: 'drivers', label: 'Pins inside', type: 'range', min: 1, max: 6, step: 1, unit: 'pins' },
    ],
    physics: physics.lock,
    formula: 'Six cut depths for each pin, so 6 to the power of the number of pins. It turns if the cut is within 0.1 mm.',
    limits: 'Counting is exact. The 0.1 mm a real lock forgives is a typical value.',
  },
  cooker: {
    state: { weight: 100, seal: true, blocked: false },
    controls: [
      { id: 'weight', part: 'weight', label: 'How heavy the whistle weight is', type: 'range', min: 0, max: 150, step: 10, unit: '%' },
      { id: 'seal', part: 'gasket', label: 'Rubber ring in the lid', type: 'toggle', on: 'In', off: 'Missing' },
      { id: 'blocked', part: 'vent', label: 'Steam vent', type: 'toggle', on: 'Blocked', off: 'Clear' },
    ],
    physics: physics.cooker,
    formula: 'The weight sets the pressure, and the Antoine equation turns pressure into a boiling point.',
    limits: 'The boiling point is standard. The 2 bar safety plug and the cooking time are typical values.',
  },
  pen: {
    state: { spring: 100, notch: true },
    controls: [
      { id: 'spring', part: 'spring', label: 'Spring strength', type: 'range', min: 0, max: 200, step: 10, unit: '%' },
      { id: 'notch', part: 'notches', label: 'Shallow slots that hold the tip out', type: 'toggle', on: 'There', off: 'Filed off' },
    ],
    physics: physics.pen,
    formula: "Hooke's law: push is spring stiffness × squeeze.",
    limits: 'The law is standard. The stiffness and friction are typical values.',
  },
  zip: {
    state: { gap: 100, wedge: true, missing: 0 },
    controls: [
      { id: 'gap', part: 'slider', label: 'How wide the slider has stretched', type: 'range', min: 100, max: 120, step: 1, unit: '%' },
      { id: 'missing', part: 'teeth', label: 'Teeth missing in a row', type: 'range', min: 0, max: 3, step: 1, unit: 'teeth' },
      { id: 'wedge', part: 'wedge', label: 'Wedge inside the slider', type: 'toggle', on: 'There', off: 'Gone' },
    ],
    physics: physics.zip,
    formula: 'The hooks are 0.6 mm deep. Every bit the slider widens is taken off that. Under 35% they let go.',
    limits: 'A teaching model. The hook size and the 35% limit are typical values.',
  },
  scissors: {
    state: { cut: 4, handle: 8, loose: false },
    controls: [
      { id: 'cut', part: 'card', label: 'Distance from the screw to the cut', type: 'range', min: 1, max: 12, step: 0.5, unit: 'cm' },
      { id: 'handle', part: 'bladeA', label: 'Handle length', type: 'range', min: 4, max: 12, step: 0.5, unit: 'cm' },
      { id: 'loose', part: 'screw', label: 'Screw', type: 'toggle', on: 'Loose', off: 'Tight' },
    ],
    physics: physics.scissors,
    formula: 'Push at the cut is hand push × handle length ÷ distance from the screw to the cut.',
    limits: 'The lever law is standard. The 20 newton squeeze is a typical value.',
  },
};
