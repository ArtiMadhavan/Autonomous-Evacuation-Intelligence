import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import * as Network from 'expo-network';
import { Icon } from '../evacuation/ui/primitives';
import { detectCurrentLocation } from '../services/location';
import { useAppLocation } from '../navigation/LocationContext';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const cards = [
  {
    title: 'Detect Current Location',
    description: 'Detect GPS now, then choose a disaster and prepare nearby routes.',
    icon: 'locate-outline' as const,
    action: 'gps',
  },
  {
    title: 'Choose Location on Map',
    description: 'Drop a pin anywhere. Choose a start point for your local training route.',
    icon: 'map-outline' as const,
    action: 'map',
  },
  {
    title: 'Enter Demo Mode',
    description: 'Choose a disaster and location. Trigger a road closure and watch rerouting.',
    icon: 'flask-outline' as const,
    action: 'demo',
  },
];

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { location, setLocation } = useAppLocation();
  const [connected, setConnected] = useState<boolean | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const update = (state: Network.NetworkState) => {
      if (active) setConnected(state.isConnected === true);
    };
    void Network.getNetworkStateAsync().then(update).catch(() => {
      if (active) setConnected(null);
    });
    const subscription = Network.addNetworkStateListener(update);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  async function handleGps() {
    if (gpsLoading) return;
    setGpsLoading(true);
    try {
      const detectedLocation = await detectCurrentLocation();
      setLocation(detectedLocation);
      navigation.navigate('DemoSetup');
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

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.scroll} bounces={false}>
        <View style={s.header}>
          <View style={s.brandRow}>
            <View style={s.brandMark}>
              <Icon name="shield-checkmark" color="white" size={23} />
            </View>
            <View style={s.brandText}>
              <Text style={s.brand}>AEI</Text>
              <Text style={s.brandSubtitle}>AI Emergency Intelligence</Text>
            </View>
            <View style={s.connectedBadge}>
              <View style={[s.connectedDot, connected === false && s.offlineDot]} />
              <Text style={s.connectedText}>
                {connected === null ? 'Checking' : connected ? 'Connected' : 'Offline'}
              </Text>
            </View>
          </View>
          <Text style={s.headerCaption}>A clearer way to find a safer route.</Text>
        </View>

        <View style={s.content}>
          <View style={s.locationCard}>
            <View style={s.locationIcon}>
              <Icon name="location-outline" color={s.colors.green} size={22} />
            </View>
            <View style={s.locationCopy}>
              <Text style={s.locationTitle}>Current location</Text>
              {location ? (
                <>
                  <Text style={s.locationValue}>{location.label}</Text>
                  <Text style={s.locationHint}>
                    {location.lat.toFixed(5)}, {location.lon.toFixed(5)}
                  </Text>
                </>
              ) : (
                <Text style={s.locationHint}>
                  Not detected yet – you can use GPS or choose a map point.
                </Text>
              )}
            </View>
          </View>

          <Text style={s.sectionTitle}>Where would you like to start?</Text>
          <View style={s.options}>
            {cards.map((card) => {
              const isGps = card.action === 'gps';
              const onPress = () => {
                if (card.action === 'gps') void handleGps();
                else if (card.action === 'map') navigation.navigate('LocationSelection');
                else navigation.navigate('DemoSetup');
              };
              return (
                <Pressable
                  key={card.action}
                  accessibilityRole="button"
                  accessibilityLabel={card.title}
                  accessibilityState={{ busy: isGps && gpsLoading }}
                  disabled={isGps && gpsLoading}
                  onPress={onPress}
                  style={({ pressed }) => [s.optionCard, pressed && s.pressed]}
                >
                  <View style={s.optionIcon}>
                    {isGps && gpsLoading
                      ? <ActivityIndicator color={s.colors.green} />
                      : <Icon name={card.icon} color={s.colors.green} size={24} />}
                  </View>
                  <View style={s.optionCopy}>
                    <Text style={s.optionTitle}>{card.title}</Text>
                    <Text style={s.optionDescription}>{card.description}</Text>
                  </View>
                  {!isGps || !gpsLoading
                    ? <Icon name="chevron-forward" color={s.colors.muted} size={20} />
                    : null}
                </Pressable>
              );
            })}
          </View>

          <Text style={s.disclaimer}>
            Training prototype. The current road network is a local schematic fallback.
            Hazards, shelter availability and road-closure events are simulated. No
            official emergency feed is connected.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = {
  colors: {
    brand: '#075840',
    green: '#087457',
    ink: '#183731',
    muted: '#637771',
    canvas: '#f5f8f6',
    line: '#dfe8e3',
    mint: '#e9f4ef',
  },
  safe: { flex: 1, backgroundColor: '#f5f8f6' },
  scroll: { flexGrow: 1, paddingBottom: 22 },
  header: {
    backgroundColor: '#075840',
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 24,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandMark: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff1c',
  },
  brandText: { flex: 1 },
  brand: { color: 'white', fontSize: 24, lineHeight: 27, fontWeight: '900', letterSpacing: 2 },
  brandSubtitle: { color: '#d4e9df', fontSize: 11, marginTop: 1 },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#ffffff20',
  },
  connectedDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#8de0ad' },
  offlineDot: { backgroundColor: '#ffd08a' },
  connectedText: { color: 'white', fontSize: 11, fontWeight: '700' },
  headerCaption: { color: '#d4e9df', fontSize: 13, marginTop: 18 },
  content: { paddingHorizontal: 18, paddingTop: 18 },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 15,
    borderRadius: 17,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e6ece8',
  },
  locationIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#e9f4ef',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCopy: { flex: 1, gap: 3 },
  locationTitle: { color: '#183731', fontSize: 13, fontWeight: '800' },
  locationValue: { color: '#36564b', fontSize: 12, fontWeight: '600' },
  locationHint: { color: '#71827b', fontSize: 11, lineHeight: 16 },
  sectionTitle: {
    color: '#183731',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 25,
    marginBottom: 13,
  },
  options: { gap: 10 },
  optionCard: {
    minHeight: 87,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#e4ebe6',
    backgroundColor: 'white',
  },
  optionIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#e9f4ef',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: { flex: 1, gap: 4 },
  optionTitle: { color: '#183731', fontSize: 14, fontWeight: '800' },
  optionDescription: { color: '#71827b', fontSize: 11, lineHeight: 16 },
  disclaimer: {
    color: '#71827b',
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 15,
  },
  pressed: { opacity: 0.75 },
} as const satisfies Record<string, object>;
