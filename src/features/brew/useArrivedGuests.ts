import { useMemo } from 'react';

import { arrivedGuests } from '@/features/town/catalog';
import { useBrewStore } from './brewStore';
import type { GuestId } from './orders';

/** Guests whose building stands in the village (stable between renders). */
export function useArrivedGuests(): GuestId[] {
  const buildings = useBrewStore((s) => s.buildings);
  return useMemo(() => arrivedGuests(buildings.map((b) => b.type)), [buildings]);
}
