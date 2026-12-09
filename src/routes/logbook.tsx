import { getLastGym } from '@/features/gyms/lastGym'
import { LogbookScreen } from '@/features/logbook/components/LogbookScreen'

export default function Logbook() {
  const gymId = getLastGym()
  return <LogbookScreen backTo={gymId ? `/gyms/${gymId}` : '/gyms'} />
}
