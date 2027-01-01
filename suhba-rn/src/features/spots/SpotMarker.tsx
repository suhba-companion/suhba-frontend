import { memo, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Marker } from 'react-native-maps'
import type { SpotType } from '../../types'
import { MapPin, PIN_HEIGHT, PIN_WIDTH } from './mapPin'

/** MapKit centres a marker view; the teardrop has to hang from its tip instead. */
const PIN_ANCHOR = { x: 0.5, y: 1 }

/**
 * How long a freshly mounted marker keeps re-snapshotting itself.
 *
 * `tracksViewChanges={false}` from the very first frame is the obvious fix and the wrong
 * one: MapKit then takes its one snapshot before react-native-svg has painted the
 * teardrop, and the marker is invisible on the map for as long as it lives. The pin has
 * to be allowed to paint once first. Half a second is far more than an SVG of two paths
 * needs, and still ends long before anyone has finished looking at the map.
 */
const PAINT_GRACE_MS = 500

interface SpotMarkerProps {
  identifier: string
  type: SpotType
  lat: number
  lng: number
  title?: string
  description?: string
}

/**
 * One pin on the map.
 *
 * `tracksViewChanges` defaults to `true`, which asks react-native-maps to re-render the
 * marker's child view into a fresh bitmap on every frame, for as long as the marker
 * exists. With 59 prayer spots, each hosting a react-native-svg teardrop, that is 59
 * continuous rasterisations per frame: opening the Karte tab froze for seconds and
 * panning stuttered the whole time. App Review called the app out for running and
 * responding very slowly over it (Guideline 4, 19 December 2026). So each marker tracks
 * itself only until it has painted, then stops for good.
 *
 * Memoised on primitive props, which is the other half of the fix. The search field and
 * the filters sit above the map and re-render it on every keystroke; without this, each
 * keystroke rebuilt all 59 pins and restarted all 59 grace periods. A spot that survives
 * the filter now keeps the frozen marker it already had.
 */
function SpotMarkerImpl({
  identifier, type, lat, lng, title, description,
}: SpotMarkerProps): React.JSX.Element {
  const [tracksViewChanges, setTracksViewChanges] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setTracksViewChanges(false), PAINT_GRACE_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Marker
      identifier={identifier}
      coordinate={{ latitude: lat, longitude: lng }}
      anchor={PIN_ANCHOR}
      title={title}
      description={description}
      tracksViewChanges={tracksViewChanges}
    >
      <View style={styles.pin}>
        <MapPin type={type} />
      </View>
    </Marker>
  )
}

export const SpotMarker = memo(SpotMarkerImpl)

const styles = StyleSheet.create({
  pin: { width: PIN_WIDTH, height: PIN_HEIGHT },
})
