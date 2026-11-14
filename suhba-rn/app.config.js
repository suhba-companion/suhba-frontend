/**
 * The Google Maps key only exists for Android: react-native-maps draws through MapKit
 * on iOS, which needs no key at all. It is injected here rather than written into
 * app.json because this repository is public.
 *
 * The key still ends up inside the APK, as it must, so it is only safe when restricted
 * in Google Cloud to the package name at.suhba.app plus the signing certificate's SHA-1
 * fingerprint. An unrestricted key is abusable by anyone who unpacks the app.
 *
 * Set it for cloud builds with:
 *   eas env:create --name GOOGLE_MAPS_API_KEY --value <key> --environment production
 */
module.exports = ({ config }) => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY

  if (apiKey === undefined || apiKey === '') {
    // Not fatal for iOS, fatal-looking for Android: the map renders a blank grey square.
    console.warn(
      '[app.config] GOOGLE_MAPS_API_KEY is not set. An Android build made now will show ' +
        'an empty map. iOS is unaffected.',
    )
    return config
  }

  return {
    ...config,
    android: {
      ...config.android,
      config: {
        ...(config.android?.config ?? {}),
        googleMaps: { apiKey },
      },
    },
  }
}
