import { Linking, Platform } from 'react-native';

export type LinkPlatform = 'ios' | 'android' | 'web';

/** URL per le indicazioni stradali verso un punto, nell'app mappe del sistema. */
export const directionsUrl = (lat: number, lng: number, title: string, platform: LinkPlatform): string => {
  const coords = `${lat},${lng}`;
  const label = encodeURIComponent(title);
  switch (platform) {
    case 'ios':
      return `maps:?q=${label}&ll=${coords}`;
    case 'android':
      return `geo:${coords}?q=${coords}(${label})`;
    default:
      return `https://www.google.com/maps/search/?api=1&query=${coords}`;
  }
};

/** Apre le indicazioni nell'app mappe; se il sistema non ha un'app adatta ripiega sul web. */
export const openDirections = async (lat: number, lng: number, title: string): Promise<void> => {
  const platform: LinkPlatform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
  const native = directionsUrl(lat, lng, title, platform);
  try {
    if (platform !== 'web' && (await Linking.canOpenURL(native))) {
      await Linking.openURL(native);
      return;
    }
  } catch (error) {
    console.error('Error opening native directions:', error);
  }
  await Linking.openURL(directionsUrl(lat, lng, title, 'web'));
};
