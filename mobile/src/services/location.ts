import * as Location from 'expo-location';
import type { UserLocation } from '../types/api';

export async function detectCurrentLocation(): Promise<UserLocation> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error(
      permission.canAskAgain
        ? 'Allow location access when prompted, then try again. You can also choose a point on the map.'
        : 'Location access is turned off for AEI. Enable it in your phone settings, or choose a point on the map.',
    );
  }

  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error('Turn on Location Services in your phone settings, then try GPS again.');
  }

  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const { latitude, longitude } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error('Your phone returned invalid coordinates.');
    }
    return {
      mode: 'gps',
      lat: latitude,
      lon: longitude,
      node_id: '',
      label: 'Current GPS location',
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'Your phone returned invalid coordinates.') {
      throw error;
    }
    throw new Error('Your phone could not get a GPS fix. Move near a window and try again.');
  }
}
