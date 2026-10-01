import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Heart, ChevronRight } from 'lucide-react-native';
import { router } from 'expo-router';
import type { Venue } from '../domain/types';
import { colors, common, fonts } from '../theme';
import { useApp } from '../state';
import { VenueImage } from './VenueImage';
import { distanceMeters } from '../domain/discovery';
import { formatDistance } from '../i18n/messages';

export function VenueRow({ venue, compact = false, selected = false, onSelect }: { venue: Venue; compact?: boolean; selected?: boolean; onSelect?: () => void }) {
  const { t, language, favorites, toggleFavorite, origin, demo } = useApp(); const { width } = useWindowDimensions(); const small = width < 460 || compact;
  const saved = favorites.includes(venue.id);
  return <View style={[s.row, selected && { backgroundColor: colors.pale }, compact && { padding: 14 }]}><Pressable accessibilityRole="button" accessibilityLabel={venue.name} onPress={onSelect ?? (() => router.push(`/venue/${venue.id}`))} style={{ flex: 1, flexDirection: 'row', gap: 17, minWidth: 0 }}><VenueImage venue={venue} style={{ width: small ? 100 : 148, height: small ? 120 : 148 }} /><View style={{ flex: 1, gap: 7, minWidth: 0 }}><Text style={[s.name, small && { fontSize: 18, lineHeight: 24 }]} numberOfLines={2}>{venue.name}</Text><Text style={common.muted}>{t(venue.kind === 'sight' ? venue.sightCategory : venue.category)}{venue.kind === 'restaurant' ? `  /  ${'€'.repeat(venue.price)}` : ''}</Text>{demo && <Text style={s.demo}>{t('demo')}</Text>}<Text style={common.muted}>{venue.district}{origin && venue.coordinates ? ` · ${formatDistance(distanceMeters(origin, venue.coordinates), language)}` : ''}</Text>{!compact && <View style={s.tags}>{venue.diets.slice(0, 2).map(diet => <Text key={diet} style={s.tag}>{t(diet)}</Text>)}</View>}</View>{venue.kind === 'sight' && <ChevronRight size={20} color={colors.ink} />}</Pressable>{venue.kind === 'restaurant' && <Pressable accessibilityRole="button" accessibilityLabel={t(saved ? 'removeFavorite' : 'addFavorite')} accessibilityState={{ selected: saved }} onPress={() => toggleFavorite(venue.id)} style={[s.heart, saved && { backgroundColor: colors.red, borderColor: colors.red }]}><Heart size={21} color={saved ? colors.white : colors.ink} fill={saved ? colors.white : 'none'} /></Pressable>}</View>;
}
const s = StyleSheet.create({ row: { flexDirection: 'row', gap: 17, paddingVertical: 20, borderTopWidth: 1, borderTopColor: colors.line, alignItems: 'flex-start' }, name: { fontFamily: fonts.heavy, fontSize: 22, lineHeight: 29, color: colors.ink }, heart: { width: 36, height: 36, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, tag: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: colors.ink, paddingHorizontal: 7, paddingVertical: 4, borderWidth: 1, borderColor: colors.line }, demo: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink, backgroundColor: '#FFE0E6', alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 3, letterSpacing: 0.5 } });
