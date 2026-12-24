import {
  CorridorSegmentConfig,
  HearingActionOption,
  StakeholderConfig,
  StakeholderId,
  VisionType,
} from './types';

export const VISION_COSTS: Record<VisionType, number> = {
  empty: 0,
  bikeway: 2.0,
  housing: 3.0,
  park: 2.0,
  compromise: 0, // funded via Compromise Clause public benefit
  corporate: 0, // corporate buyout
};

export const VISION_LABELS: Record<VisionType, string> = {
  empty: 'Unassigned Rail Bed',
  bikeway: 'Protected Bikeway',
  housing: 'Affordable Housing',
  park: 'Storm-Retention Park',
  compromise: 'Pocket Park & Local Shops',
  corporate: 'Corporate Complex',
};

export const STAKEHOLDERS: StakeholderConfig[] = [
  {
    id: 'commuters',
    groupName: 'Commuters',
    repName: 'Maya Chen',
    role: 'West Depot Transit & Cycling Coalition',
    portraitKey: 'portrait_commuters',
    portraitUrl: 'assets/sprites/portrait_commuters.png',
    nx: 0.195,
    ny: 0.72,
    priorities: ['Protected Bikeway', 'Continuous Corridor', 'Safe Crossings'],
  },
  {
    id: 'shops',
    groupName: 'Small Shops',
    repName: 'Hector Morales',
    role: 'Main Street Independent Merchants',
    portraitKey: 'portrait_shops',
    portraitUrl: 'assets/sprites/portrait_shops.png',
    nx: 0.305,
    ny: 0.25,
    priorities: ['Foot Traffic', 'Affordable Housing', 'Local Storefronts'],
  },
  {
    id: 'homeowners',
    groupName: 'Flood-Zone Homeowners',
    repName: 'Evelyn Brooks',
    role: 'Creekside Residents Association',
    portraitKey: 'portrait_homeowners',
    portraitUrl: 'assets/sprites/portrait_homeowners.png',
    nx: 0.505,
    ny: 0.76,
    priorities: ['Storm-Retention Park', 'Creek Drainage', 'Low Runoff'],
  },
  {
    id: 'youth',
    groupName: 'Neighborhood Youth',
    repName: 'Devon Taylor',
    role: 'Oakridge Youth & School Council',
    portraitKey: 'portrait_youth',
    portraitUrl: 'assets/sprites/portrait_youth.png',
    nx: 0.73,
    ny: 0.23,
    priorities: ['Safe Bike Routes', 'Green Play Space', 'Family Housing'],
  },
];

export const CORRIDOR_SEGMENTS: CorridorSegmentConfig[] = [
  {
    id: 0,
    name: 'West Depot',
    zoneNote: 'Transit plaza & commuter hub',
    nx: 0.125,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 24, housing: 6, park: 4, compromise: 14, corporate: -8 },
      shops: { bikeway: 10, housing: 12, park: 2, compromise: 14, corporate: -6 },
      homeowners: { bikeway: 4, housing: -2, park: 10, compromise: 8, corporate: -8 },
      youth: { bikeway: 10, housing: 6, park: 8, compromise: 10, corporate: -8 },
    },
  },
  {
    id: 1,
    name: 'Market Row',
    zoneNote: 'Adjacent to local main-street shops',
    nx: 0.275,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 16, housing: 4, park: 2, compromise: 12, corporate: -6 },
      shops: { bikeway: 14, housing: 22, park: 4, compromise: 24, corporate: -18 },
      homeowners: { bikeway: 4, housing: -4, park: 10, compromise: 10, corporate: -10 },
      youth: { bikeway: 8, housing: 10, park: 6, compromise: 14, corporate: -10 },
    },
  },
  {
    id: 2,
    name: 'Main Plaza',
    zoneNote: 'Central junction near creek & shops',
    nx: 0.425,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 16, housing: 6, park: 6, compromise: 14, corporate: -10 },
      shops: { bikeway: 12, housing: 20, park: 6, compromise: 22, corporate: -20 },
      homeowners: { bikeway: 2, housing: -10, park: 20, compromise: 14, corporate: -22 },
      youth: { bikeway: 8, housing: 10, park: 12, compromise: 16, corporate: -14 },
    },
  },
  {
    id: 3,
    name: 'Creek Basin',
    zoneNote: 'Low-lying floodplain above the creek',
    nx: 0.575,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 14, housing: 2, park: 6, compromise: 10, corporate: -8 },
      shops: { bikeway: 6, housing: 10, park: 8, compromise: 12, corporate: -12 },
      homeowners: { bikeway: 2, housing: -18, park: 34, compromise: 16, corporate: -26 },
      youth: { bikeway: 8, housing: 6, park: 18, compromise: 14, corporate: -14 },
    },
  },
  {
    id: 4,
    name: 'School Spur',
    zoneNote: 'Direct access to track & schoolyard',
    nx: 0.725,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 16, housing: 4, park: 4, compromise: 10, corporate: -8 },
      shops: { bikeway: 8, housing: 12, park: 4, compromise: 12, corporate: -8 },
      homeowners: { bikeway: 4, housing: -4, park: 16, compromise: 10, corporate: -10 },
      youth: { bikeway: 20, housing: 12, park: 22, compromise: 18, corporate: -18 },
    },
  },
  {
    id: 5,
    name: 'East Junction',
    zoneNote: 'Eastern residential & greenway link',
    nx: 0.875,
    ny: 0.50,
    affinities: {
      commuters: { bikeway: 20, housing: 8, park: 4, compromise: 12, corporate: -6 },
      shops: { bikeway: 8, housing: 16, park: 4, compromise: 12, corporate: -6 },
      homeowners: { bikeway: 4, housing: -2, park: 14, compromise: 10, corporate: -8 },
      youth: { bikeway: 12, housing: 12, park: 12, compromise: 12, corporate: -8 },
    },
  },
];

export const PETITION_SPAWN_SLOTS: Array<{ nx: number; ny: number; neighborhood: string }> = [
  { nx: 0.14, ny: 0.24, neighborhood: 'West Blocks' },
  { nx: 0.44, ny: 0.20, neighborhood: 'Main Street' },
  { nx: 0.56, ny: 0.25, neighborhood: 'Oakridge Homes' },
  { nx: 0.86, ny: 0.22, neighborhood: 'School Campus' },
  { nx: 0.11, ny: 0.80, neighborhood: 'Depot Square' },
  { nx: 0.34, ny: 0.78, neighborhood: 'West Creek' },
  { nx: 0.67, ny: 0.78, neighborhood: 'East Creek' },
  { nx: 0.88, ny: 0.76, neighborhood: 'Cedar Lane' },
];

export const HEARING_ACTIONS_ROUND_1: HearingActionOption[] = [
  {
    id: 'open_qa',
    title: 'Host Open Listening Session',
    description: 'Publish all map drafts publicly and record resident amendments for every zone.',
    tag: '+10 Trust · +6 All Groups',
    trustDelta: 10,
    approvalDeltas: { commuters: 6, shops: 6, homeowners: 6, youth: 6 },
  },
  {
    id: 'drainage_study',
    title: 'Commission Creek Drainage Study',
    description: 'Share transparent flood modeling with Creekside Homeowners and add permeable curbs.',
    tag: '+8 Trust · +16 Homeowners · +6 Youth',
    trustDelta: 8,
    approvalDeltas: { homeowners: 16, youth: 6, commuters: 2 },
  },
  {
    id: 'merchant_voucher',
    title: 'Co-Design Main Street Crossings',
    description: 'Add bike racks, loading bays, and wayfinding signs that bring commuters into local shops.',
    tag: '+8 Trust · +14 Shops · +10 Commuters',
    trustDelta: 8,
    approvalDeltas: { shops: 14, commuters: 10, youth: 4 },
  },
];

export const HEARING_ACTIONS_ROUND_2: HearingActionOption[] = [
  {
    id: 'community_benefits',
    title: 'Sign Community Benefits Agreement',
    description: 'Use verified resident petitions to guarantee local hiring, youth play spaces, and flood safeguards.',
    tag: 'Needs 4 Petitions · +12 Trust · +10 All',
    minPetitions: 4,
    trustDelta: 12,
    approvalDeltas: { commuters: 10, shops: 10, homeowners: 10, youth: 12 },
  },
  {
    id: 'green_grant',
    title: 'Apply for Regional Greenway Grant',
    description: 'Submit your hybrid sketch for state matching funds to finish remaining corridor segments.',
    tag: '+$3.0M Budget · +6 Trust',
    budgetDelta: 3.0,
    trustDelta: 6,
    approvalDeltas: { commuters: 6, homeowners: 6, youth: 6 },
  },
  {
    id: 'expedite_vote',
    title: 'Fast-Track Hearing (Skip Q&A)',
    description: 'Save administrative overhead (+$2.0M) but residents resent rushed public comment.',
    tag: '+$2.0M · -16 Trust · -8 All',
    budgetDelta: 2.0,
    trustDelta: -16,
    approvalDeltas: { commuters: -8, shops: -8, homeowners: -8, youth: -8 },
  },
];

export function buildStakeholderQuote(
  id: StakeholderId,
  approval: number,
  opposed: boolean,
  counts: Record<VisionType, number>,
): string {
  if (opposed) {
    switch (id) {
      case 'commuters':
        return 'We were left out of the draft! Our cycling coalition is mobilizing to oppose this at City Council.';
      case 'shops':
        return 'Main Street merchants feel ignored. Without foot traffic and local protection, we are rallying NO votes.';
      case 'homeowners':
        return 'Paving near the creek puts our basements underwater! Creekside residents are organizing against this plan.';
      case 'youth':
        return 'You forgot the schoolyard and our families. Students and parents are packing the council chamber to protest.';
    }
  }

  if (approval >= 68) {
    switch (id) {
      case 'commuters':
        return 'This greenway link finally gives cyclists and depot commuters a safe, connected route across town!';
      case 'shops':
        return 'Foot traffic from the housing and bikeway will keep our independent storefronts thriving for years.';
      case 'homeowners':
        return 'The storm-retention basins above the creek give our neighborhood real flood protection and beauty.';
      case 'youth':
        return 'Safe paths to the track, green hangouts, and housing for local families—we are proud to back this!';
    }
  }

  if (approval >= 45) {
    switch (id) {
      case 'commuters':
        return counts.bikeway < 2
          ? 'A promising start, though adding another Protected Bikeway segment near the depots would seal our support.'
          : 'We appreciate being heard. Keep the corridor connected as you finalize the hybrid proposal.';
      case 'shops':
        return counts.housing < 1
          ? 'Parks are lovely, but Affordable Housing or a Pocket Park near Market Row would bring steady customers.'
          : 'Good momentum for Main Street—just keep corporate chains from crowding out our local shops.';
      case 'homeowners':
        return counts.park < 1
          ? 'Please assign Storm-Retention Park space near Creek Basin before we can fully endorse the plan.'
          : 'We are cautiously optimistic as long as runoff stays controlled along the creek.';
      case 'youth':
        return 'We like the direction! Adding a Storm Park or Bikeway by the School Spur would really win us over.';
    }
  }

  switch (id) {
    case 'commuters':
      return 'Right now this plan leaves commuters stranded with disconnected crossings. We need Protected Bikeways!';
    case 'shops':
      return 'Nothing here brings shoppers to Market Row—and corporate sprawl would hurt our small businesses.';
    case 'homeowners':
      return 'Warning: Creek Basin has no flood retention! Heavy rain will flood our homes if this passes.';
    case 'youth':
      return 'Where do students walk, bike, or gather? Please include safe routes and green space by the school.';
  }
}
