import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AzkarCard } from './AzkarCard'
import { AzkarCounterModal } from './AzkarCounterModal'
import type { AzkarTab } from './useAzkar'
import type { Dhikr } from '../../types'

interface AzkarSectionProps {
  activeTab: AzkarTab
  activeList: Dhikr[]
}

export function AzkarSection({ activeTab, activeList }: AzkarSectionProps): JSX.Element {
  const { t } = useTranslation()
  const [selectedDhikr, setSelectedDhikr] = useState<Dhikr | null>(null)

  return (
    <>
      <ul
        className="space-y-3 list-none p-0 m-0"
        role="tabpanel"
        aria-label={t(`azkar.listLabel.${activeTab}`)}
      >
        {activeList.map((dhikr) => (
          <AzkarCard key={dhikr.id} dhikr={dhikr} onSelect={setSelectedDhikr} />
        ))}
      </ul>

      {selectedDhikr !== null && (
        <AzkarCounterModal dhikr={selectedDhikr} onClose={() => setSelectedDhikr(null)} />
      )}
    </>
  )
}
