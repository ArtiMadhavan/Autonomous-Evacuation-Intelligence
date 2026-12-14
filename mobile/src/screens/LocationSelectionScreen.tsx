import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import type { MapPressEvent, Region } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon } from '../evacuation/ui/primitives';
import { useAppLocation } from '../navigation/LocationContext';
import type { RootStackParamList } from '../navigation/types';
import type { UserLocation } from '../types/api';

type Nav = NativeStackNavigationProp<RootStackParamList, 'LocationSelection'>;
type Point = { latitude: number; longitude: number };
type SearchResult = { place_id: number; display_name: string; lat: string; lon: string };
const DEFAULT_REGION: Region = {
  latitude: 18,
  longitude: 0,
  latitudeDelta: 75,
  longitudeDelta: 75,
};

export function LocationSelectionScreen() {
  const navigation = useNavigation<Nav>();
  const { location, setLocation } = useAppLocation();
  const map = useRef<MapView>(null);
  const [point, setPoint] = useState<Point | null>(() =>
    location ? { latitude: location.lat, longitude: location.lon } : null,
  );
  const [label, setLabel] = useState(location?.label || '');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const initialRegion = location
    ? {
        latitude: location.lat,
        longitude: location.lon,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      }
    : DEFAULT_REGION;

  function choosePoint(next: Point, nextLabel = '') {
    setPoint(next);
    setLabel(nextLabel);
    setResults([]);
    setSearchError('');
  }

  function handleMapPress(event: MapPressEvent) {
    choosePoint(event.nativeEvent.coordinate);
  }

  async function searchPlace() {
    const searchText = query.trim();
    if (!searchText || searching) return;
    Keyboard.dismiss();
    setSearching(true);
    setSearchError('');
    setResults([]);
    try {
      const params = new URLSearchParams({
        q: searchText,
        format: 'jsonv2',
        limit: '5',
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: { 'Accept-Language': 'en' },
      });
      if (!response.ok) throw new Error('Place search is temporarily unavailable.');
      const found = await response.json() as SearchResult[];
      if (!Array.isArray(found) || found.length === 0) {
        setSearchError('No matching places found. Try another name or tap the map.');
        return;
      }
      setResults(found);
    } catch (error) {
      setSearchError(error instanceof Error
        ? `${error.message} You can still pan and tap the map.`
        : 'Place search is unavailable. You can still pan and tap the map.');
    } finally {
      setSearching(false);
    }
  }

  function selectSearchResult(result: SearchResult) {
    const next = { latitude: Number(result.lat), longitude: Number(result.lon) };
    if (!Number.isFinite(next.latitude) || !Number.isFinite(next.longitude)) {
      setSearchError('That place did not return valid coordinates. Choose another result.');
      return;
    }
    choosePoint(next, result.display_name);
    map.current?.animateToRegion({
      ...next,
      latitudeDelta: 0.025,
      longitudeDelta: 0.025,
    }, 450);
  }

  function confirmLocation() {
    if (!point) return;
    const next: UserLocation = {
      mode: 'map',
      lat: point.latitude,
      lon: point.longitude,
      node_id: '',
      label: label || 'Map point',
    };
    setLocation(next);
    navigation.goBack();
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.safe}>
      <StatusBar style="light" />
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType="none"
        onPress={handleMapPress}
        showsCompass
        showsScale
        toolbarEnabled={false}
      >
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          zIndex={1}
        />
        {point && (
          <Marker
            coordinate={point}
            draggable
            onDragEnd={(event) => choosePoint(event.nativeEvent.coordinate)}
            title={label || 'Selected location'}
            description={`${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`}
          />
        )}
      </MapView>

      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [s.backButton, pressed && s.pressed]}
        >
          <Icon name="arrow-back" color="white" size={23} />
        </Pressable>
        <Text style={s.headerTitle}>Choose a point on the map</Text>
      </View>

      <View style={s.searchArea}>
        <View style={s.searchRow}>
          <Icon name="search-outline" color="#728079" size={20} />
          <TextInput
            accessibilityLabel="Search for a place"
            autoCapitalize="words"
            autoCorrect={false}
            enterKeyHint="search"
            onChangeText={setQuery}
            onSubmitEditing={() => void searchPlace()}
            placeholder="Search for a place"
            placeholderTextColor="#87938d"
            returnKeyType="search"
            style={s.searchInput}
            value={query}
          />
          {searching
            ? <ActivityIndicator color="#087457" />
            : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Search places"
                onPress={() => void searchPlace()}
                hitSlop={8}
              >
                <Icon name="arrow-forward-circle" color="#087457" size={25} />
              </Pressable>
            )}
        </View>
        {results.length > 0 && (
          <View style={s.results}>
            {results.map((result) => (
              <Pressable
                key={result.place_id}
                accessibilityRole="button"
                onPress={() => selectSearchResult(result)}
                style={({ pressed }) => [s.result, pressed && s.pressed]}
              >
                <Icon name="location-outline" color="#087457" size={17} />
                <Text numberOfLines={2} style={s.resultText}>{result.display_name}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {searchError ? <Text style={s.searchError}>{searchError}</Text> : null}
      </View>

      <View style={s.footer}>
        <View style={s.coordinates}>
          <Icon name="location" color="#087457" size={19} />
          <View style={s.coordinateCopy}>
            <Text style={s.coordinateTitle}>
              {point ? label || 'Selected map point' : 'Tap the map to drop a pin'}
            </Text>
            <Text style={s.coordinateValue}>
              {point
                ? `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`
                : 'Search for a place or pan the map to choose a location.'}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Confirm selected location"
          disabled={!point}
          onPress={confirmLocation}
          style={({ pressed }) => [
            s.confirmButton,
            !point && s.disabledButton,
            pressed && point && s.pressed,
          ]}
        >
          <Text style={s.confirmText}>Confirm Location</Text>
          <Icon name="checkmark" color="white" size={19} />
        </Pressable>
        <Text style={s.attribution}>Map data © OpenStreetMap contributors</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#e8eee8' },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 17,
    backgroundColor: '#102d4b',
  },
  backButton: { width: 35, height: 42, justifyContent: 'center' },
  headerTitle: { color: 'white', fontSize: 16, fontWeight: '700' },
  searchArea: { position: 'absolute', top: 67, left: 14, right: 14 },
  searchRow: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: 'white',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  searchInput: { flex: 1, color: '#183731', fontSize: 14, paddingVertical: 10 },
  results: {
    marginTop: 6,
    backgroundColor: 'white',
    borderRadius: 13,
    overflow: 'hidden',
    elevation: 4,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e1e8e3',
  },
  resultText: { flex: 1, color: '#29483d', fontSize: 11, lineHeight: 15 },
  searchError: {
    color: '#8a332d',
    backgroundColor: '#fff7f4',
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 6,
  },
  footer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 8,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 },
  },
  coordinates: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 12 },
  coordinateCopy: { flex: 1, gap: 3 },
  coordinateTitle: { color: '#183731', fontSize: 13, fontWeight: '800' },
  coordinateValue: { color: '#71827b', fontSize: 11, lineHeight: 16 },
  confirmButton: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    backgroundColor: '#087457',
  },
  disabledButton: { opacity: 0.45 },
  confirmText: { color: 'white', fontSize: 14, fontWeight: '800' },
  attribution: { color: '#819087', fontSize: 9, textAlign: 'center', marginTop: 9 },
  pressed: { opacity: 0.74 },
});
