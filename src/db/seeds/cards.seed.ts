import type { Card } from '../schema';
import { deepFreeze } from './freeze';

export const cards: readonly Card[] = deepFreeze([
  {
    id: 'crd_demo_debit',
    userId: 'usr_demo',
    type: 'debit',
    brand: 'ggp',
    last4: '4242',
    holderName: 'Amara Nkosi',
    expiryMonth: 9,
    expiryYear: 2029,
    status: 'active',
    theme: 'graphite',
    createdAt: '2024-02-20T10:00:00Z',
  },
  {
    id: 'crd_demo_credit',
    userId: 'usr_demo',
    type: 'credit',
    brand: 'ggp',
    last4: '8712',
    holderName: 'Amara Nkosi',
    expiryMonth: 3,
    expiryYear: 2028,
    status: 'frozen',
    theme: 'silver',
    createdAt: '2025-06-04T12:15:00Z',
  },
]);
