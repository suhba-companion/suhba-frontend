import { useState } from 'react'
import type { Dhikr } from '../../types'
import { DHIKR_LIST } from '../../data/dhikr'
import { AZKAR_SABAH } from '../../data/azkarSabah'
import { AZKAR_MASA } from '../../data/azkarMasa'

// Drei Sammlungen, in der Reihenfolge des Tages: morgens, abends, und das freie
// Gedenken, das an keine Tageszeit gebunden ist.
export type AzkarTab = 'sabah' | 'masa' | 'dhikr'

export const AZKAR_COLLECTIONS: AzkarTab[] = ['sabah', 'masa', 'dhikr']

const LISTS: Record<AzkarTab, Dhikr[]> = {
  sabah: AZKAR_SABAH,
  masa: AZKAR_MASA,
  dhikr: DHIKR_LIST,
}

interface UseAzkarReturn {
  activeTab: AzkarTab
  setTab: (tab: AzkarTab) => void
  activeList: Dhikr[]
  listFor: (tab: AzkarTab) => Dhikr[]
}

export function useAzkar(): UseAzkarReturn {
  const [activeTab, setTab] = useState<AzkarTab>('sabah')

  return {
    activeTab,
    setTab,
    activeList: LISTS[activeTab],
    listFor: (tab) => LISTS[tab],
  }
}
