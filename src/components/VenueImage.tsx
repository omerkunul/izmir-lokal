import { Image, Text, View, type ImageStyle } from 'react-native';
import { Utensils } from 'lucide-react-native';
import { colors } from '../theme';
import type { Venue } from '../domain/types';
import { demoAllowed } from '../data/demo';
export function VenueImage({ venue, style }: { venue: Venue; style: ImageStyle }) {
  const source = venue.photos[0] ? { uri: venue.photos[0] } : demoAllowed && venue.id.startsWith('demo-') ? require('../../assets/demo-food.png') : null;
  return source ? <Image source={source} accessibilityLabel={venue.name} style={[style, { borderRadius: 0 }]} resizeMode="cover" /> : <View style={[style, { backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center' }]}><Utensils size={30} color={colors.red} /></View>;
}
