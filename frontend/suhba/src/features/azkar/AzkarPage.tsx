import { useAzkar } from './useAzkar'
import { AzkarNavCards } from './AzkarNavCards'
import { AzkarSection } from './AzkarSection'

export function AzkarPage(): JSX.Element {
  const { activeTab, setTab, activeList, listFor } = useAzkar()

  return (
    <div className="overflow-y-auto h-full">
      <div className="p-4 space-y-4">
        <AzkarNavCards activeTab={activeTab} setTab={setTab} listFor={listFor} />
        <AzkarSection activeTab={activeTab} activeList={activeList} />
      </div>
    </div>
  )
}
