import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import MapView, { PROVIDER_DEFAULT } from 'react-native-maps'
import type { PrayerSpot, SpotType } from '../../types'
import { Card } from '../../components/Card'
import { MapPin } from './mapPin'
import { SpotMarker } from './SpotMarker'
import { VIENNA_REGION } from './mapRegion'
import { text } from '../../theme/text'

const LEGEND_ITEMS: readonly { type: SpotType; label: string }[] = [
  { type: 'Moschee', label: 'Moschee' },
  { type: 'Gebetsort', label: 'Gebetsort' },
  { type: 'Sonstige', label: 'Sonstige' },
]

/**
 * Memoised because the search field, the view toggle and the filter sheet all live in
 * `SpotsPage` above this map and re-render it. Rebuilding the map's child tree is the
 * expensive part — see `SpotMarker` for what each pin costs.
 */
function SpotsMapImpl({ spots }: { spots: PrayerSpot[] }): React.JSX.Element {
  return (
    <View style={styles.root}>
      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={VIENNA_REGION}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {spots.map((spot) => (
          <SpotMarker
            key={spot.id}
            identifier={`spot-${spot.id}`}
            type={spot.type}
            lat={spot.lat}
            lng={spot.lng}
            title={spot.name}
            description={spot.address}
          />
        ))}
      </MapView>

      <Card style={styles.legend}>
        {LEGEND_ITEMS.map(({ type, label }) => (
          <View key={type} style={styles.legendRow}>
            <MapPin type={type} width={10} stroke={false} />
            <Text style={text.cardMeta}>{label}</Text>
          </View>
        ))}
      </Card>
    </View>
  )
}

export const SpotsMap = memo(SpotsMapImpl)

const styles = StyleSheet.create({
  root: { flex: 1 },
  map: { flex: 1 },
  legend: { position: 'absolute', right: 16, bottom: 16, padding: 12, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
})
