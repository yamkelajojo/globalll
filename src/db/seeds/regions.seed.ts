import type { Region } from '../schema';
import { deepFreeze } from './freeze';

export const regions: readonly Region[] = deepFreeze([
  {
    id: 'rgn_ssa',
    name: 'Sub-Saharan Africa',
    code: 'SSA',
    membersCount: 90_400,
    companiesFunded: 34,
    totalFundedGgpCents: 5_820_000_000,
  },
  {
    id: 'rgn_south_asia',
    name: 'South Asia',
    code: 'SAS',
    membersCount: 61_250,
    companiesFunded: 28,
    totalFundedGgpCents: 4_410_000_000,
  },
  {
    id: 'rgn_latam',
    name: 'Latin America',
    code: 'LAM',
    membersCount: 38_900,
    companiesFunded: 21,
    totalFundedGgpCents: 3_150_000_000,
  },
  {
    id: 'rgn_mena',
    name: 'Middle East & North Africa',
    code: 'MENA',
    membersCount: 27_600,
    companiesFunded: 14,
    totalFundedGgpCents: 2_240_000_000,
  },
  {
    id: 'rgn_sea',
    name: 'Southeast Asia',
    code: 'SEA',
    membersCount: 19_800,
    companiesFunded: 11,
    totalFundedGgpCents: 1_760_000_000,
  },
]);
