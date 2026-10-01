import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import * as Location from 'expo-location';
import { repository } from './data/repository';
import { demoAllowed, demoVenues } from './data/demo';
import type { Coordinate, Language, Venue } from './domain/types';
import { errorMessage, translate, type MessageKey } from './i18n/messages';

type AppState = {
  language: Language; setLanguage: (l: Language) => void; t: (k: MessageKey, values?: Record<string, string | number>) => string;
  favorites: string[]; toggleFavorite: (id: string) => void; radius: number; setRadius: (n: number) => void;
  places: Venue[]; loading: boolean; error: string | null; reload: () => Promise<void>;
  origin?: Coordinate; setOrigin: (c: Coordinate) => void; locate: () => Promise<boolean>; demo: boolean; notice: string | null; setNotice: (n: string | null) => void;
};
const Context = createContext<AppState | null>(null);
const preferenceKey = 'lokal:preferences:v1';
const cachedKey = 'lokal:catalog:v1';
// Web: ?demo=1 opts this browser tab into the fictional fixtures until ?demo=0, so in-app links and reloads keep it.
function webDemoRequested(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const requested = new URLSearchParams(window.location.search).get('demo');
  try {
    if (requested === '1') sessionStorage.setItem('lokal:demo', '1');
    if (requested === '0') sessionStorage.removeItem('lokal:demo');
    return sessionStorage.getItem('lokal:demo') === '1';
  } catch { return requested === '1'; }
}
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'de');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [radius, setRadius] = useState(1000);
  const [hydrated, setHydrated] = useState(false);
  const [places, setPlaces] = useState<Venue[]>([]);
  const [origin, setOrigin] = useState<Coordinate>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [demo] = useState(() => demoAllowed && (process.env.EXPO_PUBLIC_DEMO_MODE === '1' || webDemoRequested()));
  const writes = useRef(Promise.resolve());
  useEffect(() => { AsyncStorage.getItem(preferenceKey).then(raw => {
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.language === 'tr' || saved.language === 'de') setLanguage(saved.language);
    if (Array.isArray(saved.favorites)) setFavorites(saved.favorites.filter((id: unknown) => typeof id === 'string'));
    if ([250, 500, 1000, 2000, 5000].includes(saved.radius)) setRadius(saved.radius);
  }).catch(() => setNotice('storageError')).finally(() => setHydrated(true)); }, []);
  useEffect(() => {
    if (!hydrated) return;
    const value = JSON.stringify({ version: 1, language, favorites, radius });
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(preferenceKey, value)).catch(() => setNotice('storageError'));
  }, [language, favorites, radius, hydrated]);
  useEffect(() => { if (Platform.OS === 'web') document.documentElement.lang = language; }, [language]);
  const reload = async () => {
    setLoading(true); setError(null);
    try {
      if (demo) { setPlaces(demoVenues); return; }
      const data = await repository.list(); setPlaces(data); await AsyncStorage.setItem(cachedKey, JSON.stringify(data));
    } catch {
      setError('offline');
      try { const raw = await AsyncStorage.getItem(cachedKey); if (raw) setPlaces(JSON.parse(raw).filter((v: Venue) => v.status === 'published')); } catch { setPlaces([]); }
    } finally { setLoading(false); }
  };
  useEffect(() => { void reload(); }, []);
  const locate = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync(); if (permission.status !== 'granted') { setNotice('locationDenied'); return false; }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (position.coords.accuracy !== null && position.coords.accuracy > 500) { setNotice('locationDenied'); return false; }
      setOrigin({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setNotice('originSet'); return true;
    } catch { setNotice('locationDenied'); return false; }
  };
  const value: AppState = { language, setLanguage, t: (k, values) => translate(k, language, values), favorites, toggleFavorite: id => setFavorites(previous => previous.includes(id) ? previous.filter(x => x !== id) : [...previous, id]), radius, setRadius, places, loading, error, reload, origin, setOrigin, locate, demo, notice, setNotice };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useApp() { const value = useContext(Context); if (!value) throw new Error('AppProvider missing'); return value; }
