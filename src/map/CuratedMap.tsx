import { useState } from 'react';
import { Text, View } from 'react-native';
import { Map, Camera, Marker } from '@maplibre/maplibre-react-native';
import { mapStyle } from './style';
import type { CuratedMapProps } from './types';
import { colors, common, fonts } from '../theme';
import { useApp } from '../state';
import { Button } from '../components/ui';

export default function CuratedMap({ places, selectedId, onSelect, origin, onPickOrigin }: CuratedMapProps) {
  const [error, setError] = useState(false); const [revision, setRevision] = useState(0); const { t } = useApp();
  const selected = places.find(v => v.id === selectedId)?.coordinates;
  return <View style={{ flex: 1, minHeight: 300 }}><Map key={revision} style={{ flex: 1 }} mapStyle={mapStyle} attribution onDidFailLoadingMap={() => setError(true)} onPress={event => { const [longitude, latitude] = event.nativeEvent.lngLat; onPickOrigin?.({ longitude, latitude }); }}><Camera initialViewState={{ center: [27.134,38.428], zoom: 13 }} {...(selected ? { center: [selected.longitude, selected.latitude], duration: 450 } : {})} />{places.filter(v => v.coordinates && v.status === 'published').map((v, i) => <Marker key={v.id} id={v.id} lngLat={[v.coordinates!.longitude,v.coordinates!.latitude]} onPress={() => onSelect(v)}><View style={{ width: 36, height: 36, backgroundColor: selectedId === v.id ? colors.ink : colors.red, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white }}><Text style={{ fontFamily: fonts.heavy, color: colors.white, fontSize: 15 }}>{i + 1}</Text></View></Marker>)}{origin && <Marker id="user-origin" lngLat={[origin.longitude,origin.latitude]}><View style={{ width: 14, height: 14, backgroundColor: colors.ink, borderWidth: 3, borderColor: colors.white }} /></Marker>}</Map>{error && <View style={{ position: 'absolute', bottom: 15, left: 15, right: 15, padding: 16, backgroundColor: colors.white, gap: 12 }}><Text style={common.muted}>{t('mapError')}</Text><Button title={t('retry')} onPress={() => { setError(false); setRevision(r => r + 1); }} /></View>}</View>;
}
