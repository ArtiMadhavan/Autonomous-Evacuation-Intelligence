import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppLocation } from '../navigation/LocationContext';
import type { RootStackParamList } from '../navigation/types';
import type { UserLocation } from '../types/api';

type Nav = NativeStackNavigationProp<RootStackParamList, 'LocationSelection'>;

export function LocationSelectionScreen() {
  const navigation = useNavigation<Nav>();
  const { location, setLocation } = useAppLocation();
  const [lat, setLat] = useState(String(location?.lat ?? 18));
  const [lon, setLon] = useState(String(location?.lon ?? 0));
  const [label, setLabel] = useState(location?.label ?? '');

  function nudgeLat(delta: number) {
    setLat(String((Number(lat) || 0) + delta));
  }

  function nudgeLon(delta: number) {
    setLon(String((Number(lon) || 0) + delta));
  }

  function confirmLocation() {
    const nextLat = Number(lat);
    const nextLon = Number(lon);
    if (!Number.isFinite(nextLat) || !Number.isFinite(nextLon)) return;

    const next: UserLocation = {
      mode: 'map',
      lat: nextLat,
      lon: nextLon,
      node_id: '',
      label: label.trim() || 'Map point',
    };
    setLocation(next);
    navigation.goBack();
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={s.safe}>
      <StatusBar style="light" />
      <View style={s.mapFallback}>
        <Text style={s.mapTitle}>Map view unavailable in Expo Web</Text>
        <Text style={s.mapText}>Use latitude and longitude to choose a simulated point.</Text>
        <View style={s.grid}>
          {[-0.02, -0.01, 0.01, 0.02].map((value) => (
            <Pressable key={`lat-${value}`} style={s.nudge} onPress={() => nudgeLat(value)}>
              <Text style={s.nudgeText}>{value > 0 ? '+' : ''}{value} lat</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={s.panel}>
        <View style={s.header}>
          <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={s.back}>
            <Text style={s.backText}>Back</Text>
          </Pressable>
          <Text style={s.title}>Choose a point</Text>
        </View>

        <Text style={s.label}>Latitude</Text>
        <TextInput value={lat} onChangeText={setLat} keyboardType="decimal-pad" style={s.input} />

        <Text style={s.label}>Longitude</Text>
        <TextInput value={lon} onChangeText={setLon} keyboardType="decimal-pad" style={s.input} />

        <Text style={s.label}>Label</Text>
        <TextInput value={label} onChangeText={setLabel} style={s.input} placeholder="Map point" />

        <View style={s.controls}>
          {[-0.02, -0.01, 0.01, 0.02].map((value) => (
            <Pressable key={`lon-${value}`} style={s.nudge} onPress={() => nudgeLon(value)}>
              <Text style={s.nudgeText}>{value > 0 ? '+' : ''}{value} lon</Text>
            </Pressable>
          ))}
        </View>

        <Pressable accessibilityRole="button" onPress={confirmLocation} style={s.confirm}>
          <Text style={s.confirmText}>Use this location</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#edf1e8' },
  mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  mapTitle: { fontSize: 20, fontWeight: '800', color: '#23483c' },
  mapText: { fontSize: 14, color: '#587065', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 },
  panel: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  back: { backgroundColor: '#087457', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  backText: { color: 'white', fontWeight: '700' },
  title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800', color: '#23483c', marginRight: 52 },
  label: { fontSize: 12, fontWeight: '700', color: '#587065', marginTop: 8, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#ccd8d2', borderRadius: 9, paddingHorizontal: 12, height: 42, color: '#19382f' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  nudge: { borderWidth: 1, borderColor: '#b8cbc3', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  nudgeText: { color: '#087457', fontWeight: '700', fontSize: 12 },
  confirm: { backgroundColor: '#087457', borderRadius: 10, alignItems: 'center', paddingVertical: 13, marginTop: 14 },
  confirmText: { color: 'white', fontWeight: '800', fontSize: 16 },
});
