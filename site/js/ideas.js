// Questions a visitor can try with one click and no AI. Each one is a fixed change.
export const SHORT = { bike: 'Bike', clock: 'Clock', lock: 'Lock', cooker: 'Cooker', pen: 'Pen', zip: 'Zip', scissors: 'Scissors' };
export const ideas = {
  bike: [['What if the back gear had 12 teeth?', { rear: '12' }], ['What if I pick the easiest gear for a hill?', { rear: '34', front: '28' }], ['What if the chain fell off?', { chain: 'Off' }]],
  clock: [['What if this clock was on the Moon?', { place: 'Moon' }], ['What if the bob was five times heavier?', { mass: '5' }], ['What if the pendulum was 1 cm longer?', { length: '100.4' }]],
  lock: [['What if one notch was 0.2 mm off?', { error: '0.2' }], ['What if the lock had only two pins?', { pins: '2' }], ['What if it had six pins?', { pins: '6' }]],
  cooker: [['What if the rubber ring was missing?', { seal: 'Missing' }], ['What if the whistle weight was half as heavy?', { weight: '50' }], ['What if the vent got blocked?', { blocked: 'Blocked' }]],
  pen: [['What if there was no spring?', { spring: '0' }], ['What if the spring was twice as strong?', { spring: '200' }], ['What if the shallow slots wore away?', { notch: 'Filed off' }]],
  zip: [['What if the slider got loose?', { gap: '115' }], ['What if three teeth fell out?', { missing: '3' }], ['What if the wedge was gone?', { wedge: 'Gone' }]],
  scissors: [['What if I cut close to the screw?', { cut: '1.5' }], ['What if the handles were longer?', { handle: '12' }], ['What if the screw was loose?', { loose: 'Loose' }]],
};
