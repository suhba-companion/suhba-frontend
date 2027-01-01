import { StyleSheet } from 'react-native'
import MapView, { PROVIDER_DEFAULT } from 'react-native-maps'
import type { PrayerSpot } from '../../types'
import { SpotMarker } from './SpotMarker'
import { detailRegion } from './mapRegion'

/**
 * The web disables scroll-wheel zoom here so the page keeps scrolling over the map. The
 * same reasoning applies inside a sheet, where a pannable map would swallow the drag
 * that is meant to scroll the sheet, so every gesture is off.
 */
export function SpotDetailMap({ spot }: { spot: PrayerSpot }): React.JSX.Element {
  return (
    <MapView
      style={styles.map}
      provider={PROVIDER_DEFAULT}
      initialRegion={detailRegion(spot.lat, spot.lng)}
      scrollEnabled={false}
      zoomEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      toolbarEnabled={false}
    >
      {/* One pin rather than 59, but it costs nothing to stop it re-snapshotting too —
          and a sheet that is opened and closed repeatedly mounts it again every time. */}
      <SpotMarker
        identifier={`spot-detail-${spot.id}`}
        type={spot.type}
        lat={spot.lat}
        lng={spot.lng}
      />
    </MapView>
  )
}

const styles = StyleSheet.create({
  map: { flex: 1 },
})
