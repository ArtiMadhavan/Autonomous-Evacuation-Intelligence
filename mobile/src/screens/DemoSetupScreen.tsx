import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon } from '../evacuation/ui/primitives';
import { disasterStyles, type DisasterType } from '../evacuation/presentation';
import { useAppLocation } from '../navigation/LocationContext';
import type { RootStackParamList } from '../navigation/types';
import { detectCurrentLocation } from '../services/location';

type Nav = NativeStackNavigationProp<RootStackParamList, 'DemoSetup'>;
const options: Array<{ type: DisasterType; description: string }> = [
  { type: 'Flood', description: 'Flooded road area' },
  { type: 'Fire', description: 'Spreading affected area' },
  { type: 'Cyclone', description: 'Track and impact cone' },
  { type: 'Earthquake', description: 'Epicentre and damage zone' },
  { type: 'Landslide', description: 'Blocked slope corridor' },
];

export function DemoSetupScreen() {
  const navigation = useNavigation<Nav>();
  const { location, setLocation } = useAppLocation();
  const [disaster, setDisaster] = useState<DisasterType | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [validation, setValidation] = useState('');

  async function handleGps() {
    if (gpsLoading) return;
    setGpsLoading(true);
    try {
      setLocation(await detectCurrentLocation());
      setValidation('');
    } catch (error) {
      Alert.alert(
        'Could not detect your location',
        error instanceof Error
          ? error.message
          : 'Please allow location access in Settings, then try again.',
      );
    } finally {
      setGpsLoading(false);
    }
  }

  function prepareDemo() {
    if (!disaster || !location) {
      setValidation([
        !disaster ? 'Select a disaster.' : '',
        !location ? 'Choose a starting location using GPS or the map.' : '',
      ].filter(Boolean).join(' '));
      return;
    }
    navigation.navigate('EvacuationMap', {
      latitude: location.lat,
      longitude: location.lon,
      disaster,
      source: location.mode === 'gps' ? 'gps' : 'manual',
    });
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.safe}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [s.backButton, pressed && s.pressed]}
        >
          <Icon name="arrow-back" color="white" size={23} />
        </Pressable>
        <Text style={s.headerTitle}>Set up your demo</Text>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={s.badge}>
          <View style={s.badgeDot} />
          <Text style={s.badgeText}>DEMO · SIMULATED EVENTS</Text>
        </View>
        <Text style={s.title}>Choose the disaster.</Text>
        <Text style={s.subtitle}>
          The affected area and routing will change with your selection. Your location is never fixed to a particular city.
        </Text>

        <View style={s.grid}>
          {options.map(({ type, description }) => {
            const selected = disaster === type;
            return (
              <Pressable
                key={type}
                accessibilityRole="radio"
                accessibilityLabel={`${type}. ${description}`}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  setDisaster(type);
                  setValidation('');
                }}
                style={({ pressed }) => [
                  s.disasterCard,
                  selected && s.disasterCardSelected,
                  pressed && s.pressed,
                ]}
              >
                <Text style={s.disasterEmoji}>{disasterStyles[type].icon}</Text>
                <Text style={s.disasterName}>{type}</Text>
                <Text style={s.disasterDescription}>{description}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.locationHeading}>Choose your starting point</Text>
        <Pressable
          accessibilityRole="button"
          disabled={gpsLoading}
          onPress={() => void handleGps()}
          style={({ pressed }) => [s.locationButton, pressed && s.pressed]}
        >
          {gpsLoading
            ? <Icon name="hourglass-outline" size={20} color="#087457" />
            : <Icon name="locate-outline" size={21} color="#087457" />}
          <Text style={s.locationButtonText}>
            {gpsLoading ? 'Detecting your location…' : 'Use my GPS location'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('LocationSelection')}
          style={({ pressed }) => [s.locationButton, pressed && s.pressed]}
        >
          <Icon name="map-outline" size={21} color="#087457" />
          <Text style={s.locationButtonText}>Choose a point on the map</Text>
        </Pressable>

      </ScrollView>

      <View style={s.footer}>
        {validation ? <Text accessibilityLiveRegion="polite" style={s.validation}>{validation}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={prepareDemo}
          style={({ pressed }) => [s.prepareButton, pressed && s.pressed]}
        >
          <Text style={s.prepareText}>Prepare My Demo</Text>
          <Icon name="arrow-forward" color="white" size={19} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5f7fa' },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#102d4b',
    paddingHorizontal: 16,
    gap: 12,
  },
  backButton: { width: 36, height: 40, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { color: 'white', fontSize: 17, fontWeight: '700' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#e5f3e9',
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#15834c' },
  badgeText: { color: '#237547', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  title: { color: '#15263a', fontSize: 28, lineHeight: 34, fontWeight: '800', marginTop: 17 },
  subtitle: { color: '#6f7a88', fontSize: 13, lineHeight: 19, marginTop: 7, marginBottom: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 11 },
  disasterCard: {
    width: '48.2%',
    minHeight: 121,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 17,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  disasterCardSelected: { backgroundColor: '#edf7ef', borderColor: '#39965b', borderWidth: 1.5 },
  disasterEmoji: { fontSize: 27, lineHeight: 34, marginBottom: 3 },
  disasterName: { color: '#1b2939', fontSize: 14, fontWeight: '800' },
  disasterDescription: { color: '#7b8592', fontSize: 10, lineHeight: 15, marginTop: 3 },
  locationHeading: { color: '#1b2939', fontSize: 16, fontWeight: '800', marginTop: 24, marginBottom: 10 },
  locationButton: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: '#e8f3eb',
    marginBottom: 9,
  },
  locationButtonText: { color: '#22563b', fontSize: 13, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 7, backgroundColor: '#f5f7fa' },
  validation: { color: '#a43832', fontSize: 12, lineHeight: 17, marginBottom: 9 },
  prepareButton: {
    minHeight: 53,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderRadius: 14,
    backgroundColor: '#178146',
  },
  prepareText: { color: 'white', fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.75 },
});
