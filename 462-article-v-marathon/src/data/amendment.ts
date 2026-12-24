import { ClauseGroup, LobbyEventTemplate } from '../types';

export function createInitialClauses(): ClauseGroup[] {
  return [
    {
      id: 'enforcement',
      title: 'I. Enforcement Authority',
      selectedIndex: 0,
      options: [
        {
          id: 'federal-mandate',
          label: 'Federal Mandate',
          summary: '+Urban +Large · -Rural',
          deltas: { rural: -6, urban: 9, large: 6, small: -4 },
        },
        {
          id: 'state-flexibility',
          label: 'State Flexibility',
          summary: '+Rural +Small · -Urban',
          deltas: { rural: 9, urban: -5, large: -4, small: 8 },
        },
      ],
    },
    {
      id: 'scope',
      title: 'II. Amendment Scope',
      selectedIndex: 0,
      options: [
        {
          id: 'broad-reform',
          label: 'Broad Reform',
          summary: '+Urban +Small · -Rural',
          deltas: { rural: -5, urban: 8, large: -2, small: 5 },
        },
        {
          id: 'targeted-provision',
          label: 'Targeted Text',
          summary: '+Rural +Large · -Urban',
          deltas: { rural: 7, urban: -4, large: 6, small: -2 },
        },
      ],
    },
    {
      id: 'funding',
      title: 'III. Implementation Formula',
      selectedIndex: 0,
      options: [
        {
          id: 'block-grants',
          label: 'Equal State Grants',
          summary: '+Small +Rural · -Large',
          deltas: { rural: 6, urban: -3, large: -5, small: 9 },
        },
        {
          id: 'population-formula',
          label: 'Population Formula',
          summary: '+Large +Urban · -Small',
          deltas: { rural: -3, urban: 6, large: 9, small: -6 },
        },
      ],
    },
    {
      id: 'review',
      title: 'IV. Oversight & Review',
      selectedIndex: 0,
      options: [
        {
          id: 'permanent-clause',
          label: 'Permanent Rule',
          summary: '+Large +Urban · -Small',
          deltas: { rural: -3, urban: 5, large: 5, small: -3 },
        },
        {
          id: 'periodic-review',
          label: 'Decennial Review',
          summary: '+Rural +Small · -Large',
          deltas: { rural: 6, urban: -2, large: -3, small: 6 },
        },
      ],
    },
  ];
}

export const LOBBY_EVENT_TEMPLATES: LobbyEventTemplate[] = [
  {
    id: 'heartland-ag',
    title: 'Heartland Farm Bureau',
    targetClauseId: 'enforcement',
    targetOptionIndex: 0,
    affectedBloc: 'rural',
    description: 'Opposes Federal Mandate; pressuring Rural legislatures to stall ratification.',
    penalty: 12,
    durationSec: 22,
  },
  {
    id: 'metro-mayors',
    title: 'Metro Mayors Coalition',
    targetClauseId: 'enforcement',
    targetOptionIndex: 1,
    affectedBloc: 'urban',
    description: 'Warns State Flexibility weakens enforcement across Urban delegations.',
    penalty: 12,
    durationSec: 22,
  },
  {
    id: 'small-state-caucus',
    title: 'Small-State Sovereignty League',
    targetClauseId: 'funding',
    targetOptionIndex: 1,
    affectedBloc: 'small',
    description: 'Protests Population Formula; rallying Small states to hold back votes.',
    penalty: 13,
    durationSec: 22,
  },
  {
    id: 'commerce-guild',
    title: 'Interstate Commerce Guild',
    targetClauseId: 'scope',
    targetOptionIndex: 0,
    affectedBloc: 'large',
    description: 'Challenges Broad Reform scope; lobbying Large state capitols against it.',
    penalty: 11,
    durationSec: 22,
  },
  {
    id: 'civic-reformers',
    title: 'Coastal Civic Alliance',
    targetClauseId: 'scope',
    targetOptionIndex: 1,
    affectedBloc: 'urban',
    description: 'Argues Targeted Text is too narrow; cooling enthusiasm in Urban hubs.',
    penalty: 11,
    durationSec: 22,
  },
  {
    id: 'state-treasurers',
    title: 'Council of State Treasurers',
    targetClauseId: 'funding',
    targetOptionIndex: 0,
    affectedBloc: 'large',
    description: 'Objects to Equal State Grants; swaying Large state assemblies.',
    penalty: 12,
    durationSec: 22,
  },
];
