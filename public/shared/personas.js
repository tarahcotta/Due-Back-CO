// The four personas from the project brief, and the made-up details that let
// a visitor walk through each one's flow. Shared by the server (which creates
// the sample data) and the app (which shows the picker).
//
// Every name is invented and every number is in the 555-01xx range, which is
// set aside for fiction.

export const PERSONAS = {
  hiker: {
    title: 'Visitor hiking alone',
    short: 'Hiker',
    who: 'From out of state, with no one local to tell. The trail often has no signal.',
    todo: 'Plan a hike, then check in, or stay late and see who we contact.',
    button: 'Try it as the hiker',
    start: '#/plan',
    under18: false,
    name: 'Alex',
    phone: '3035550110',
    contacts: [],
    draft: {
      kind: 'trip', practice: true, chip: 3, startName: 'Herman Gulch Trailhead', route: 'Herman Lake and back',
      car: 'Silver rental car, main lot', clothing: 'Red jacket, black pants',
    },
  },
  walker: {
    title: 'Coloradan heading home at night',
    short: 'Heading home',
    who: 'Walking or riding home late after a shift, a concert or a night out. Lives alone.',
    todo: 'Set a short timer, with a discreet screen and a silent way to ask for help.',
    button: 'Try it as the person heading home',
    start: '#/walk',
    under18: false,
    name: 'Riley',
    phone: '3035550120',
    contacts: [{ name: 'Jordan', phone: '3035550121', kind: 'adult' }],
    draft: { kind: 'walk', practice: true, walkMinutes: 'other', otherMinutes: '3', discreet: true, startName: 'Denver Union Station' },
  },
  teen: {
    title: 'Teen, 13 to 17',
    short: 'Teen',
    who: 'Out somewhere they haven\'t told their parents about.',
    todo: 'Read what stays private, pick who we text first, then plan a trip.',
    button: 'Try it as the teen',
    start: '#/setup/promise',
    // Setup is the point of this flow, so the number and contacts are left
    // for the visitor to confirm. The forms suggest these details.
    after: '#/plan',
    under18: true,
    name: 'Casey',
    pendingPhone: '3035550130',
    contacts: [],
    suggest: {
      adult: { name: 'Aunt Dana', phone: '303-555-0131' },
      friend: { name: 'Quinn', phone: '303-555-0132' },
    },
    draft: { kind: 'trip', practice: true, chip: 3, startName: 'Chautauqua Trailhead' },
  },
  responder: {
    title: 'Search and rescue coordinator',
    short: 'Coordinator',
    who: 'Someone missed a check-in in their county, and they have to decide what to do.',
    todo: 'Sign in, open the trip plan and choose the next step.',
    button: 'Try it as the coordinator',
    start: '#/responder',
    // The overdue hiker whose plan the coordinator receives.
    under18: false,
    name: 'Morgan',
    phone: '3035550140',
    contacts: [{ name: 'Taylor', phone: '3035550141', kind: 'adult' }],
    overdueTrip: {
      startName: 'Brainard Lake Trailhead', route: 'Mount Audubon trail', car: 'Blue Subaru wagon, winter lot',
      clothing: 'Orange shell, grey hat', reply: 'I haven\'t heard anything.',
    },
  },
};
