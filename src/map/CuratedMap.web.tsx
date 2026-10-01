import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { mapStyle } from './style';
import type { CuratedMapProps } from './types';
import { colors, common, fonts } from '../theme';
import { useApp } from '../state';

export default function CuratedMap({ places, selectedId, onSelect, origin, onPickOrigin }: CuratedMapProps) {
  const container = useRef<HTMLDivElement>(null); const map = useRef<maplibregl.Map | null>(null); const markers = useRef<maplibregl.Marker[]>([]);
  const [error, setError] = useState(false); const [revision, setRevision] = useState(0); const { t, language } = useApp();
  const picking = useRef(onPickOrigin); picking.current = onPickOrigin;
  useEffect(() => {
    if (!container.current) return;
    setError(false);
    let instance: maplibregl.Map;
    try {
      // Metro does not copy import.meta-relative ESM workers. Serve the installed version locally.
      maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
      instance = new maplibregl.Map({ container: container.current, style: mapStyle as maplibregl.StyleSpecification, center: origin ? [origin.longitude, origin.latitude] : [27.134,38.428], zoom: 13.1, attributionControl: { compact: true }, locale: { 'Map.Title': t('map'), 'NavigationControl.ZoomIn': t('zoomIn'), 'NavigationControl.ZoomOut': t('zoomOut'), 'AttributionControl.ToggleAttribution': t('attribution') } });
      map.current = instance;
      instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      instance.on('error', () => setError(true));
      instance.on('click', event => { picking.current?.({ latitude: event.lngLat.lat, longitude: event.lngLat.lng }); });
    } catch { setError(true); }
    return () => { markers.current.forEach(m => m.remove()); markers.current = []; instance?.remove(); map.current = null; };
  }, [revision, language]);
  useEffect(() => {
    if (!map.current) return;
    markers.current.forEach(m => m.remove()); markers.current = [];
    places.filter(v => v.coordinates && v.status === 'published').forEach((v, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = String(i + 1); button.setAttribute('aria-label', v.name);
      Object.assign(button.style, { background: selectedId === v.id ? colors.ink : colors.red, color: 'white', width: '36px', height: '36px', border: '2px solid white', borderRadius: '0', font: '800 15px Manrope_800ExtraBold, sans-serif', cursor: 'pointer' });
      button.addEventListener('click', event => { event.stopPropagation(); onSelect(v); });
      markers.current.push(new maplibregl.Marker({ element: button }).setLngLat([v.coordinates!.longitude, v.coordinates!.latitude]).addTo(map.current!));
    });
    if (origin) {
      const element = document.createElement('div'); Object.assign(element.style, { width: '14px', height: '14px', border: '3px solid white', background: colors.ink });
      markers.current.push(new maplibregl.Marker({ element }).setLngLat([origin.longitude, origin.latitude]).addTo(map.current));
    }
    return () => { markers.current.forEach(m => m.remove()); markers.current = []; };
  }, [places, selectedId, origin, revision, language]);
  useEffect(() => {
    const v = places.find(p => p.id === selectedId);
    if (v?.coordinates) map.current?.easeTo({ center: [v.coordinates.longitude,v.coordinates.latitude], duration: 450 });
  }, [selectedId]);
  return <View style={{ flex: 1, minHeight: 300, position: 'relative' }}><div ref={container} style={{ position: 'absolute', inset: 0 }} />{error && <View style={{ position: 'absolute', bottom: 20, left: 15, right: 15, backgroundColor: colors.white, padding: 16, gap: 12 }}><Text style={common.muted}>{t('mapError')}</Text><Pressable accessibilityRole="button" onPress={() => setRevision(r => r + 1)} style={{ width: '100%', backgroundColor: colors.red, padding: 12, alignItems: 'center' }}><Text style={{ fontFamily: fonts.bold, color: colors.white }}>{t('retry')}</Text></Pressable></View>}</View>;
}
