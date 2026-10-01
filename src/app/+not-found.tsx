import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { MapPinOff } from 'lucide-react-native';
import { useApp } from '../state';
import { Button } from '../components/ui';
import { colors, common } from '../theme';
import { usePageMeta } from '../web/usePageMeta';

export default function NotFound() {
  const { t } = useApp();
  usePageMeta(t('pageNotFound'));
  return <View style={common.center}><View style={{ width: '100%', maxWidth: 420, gap: 18, alignItems: 'center' }}><MapPinOff size={40} strokeWidth={1.5} color={colors.red} /><Text style={[common.heading, { textAlign: 'center' }]}>{t('pageNotFound')}</Text><Text style={[common.muted, { textAlign: 'center' }]}>{t('pageNotFoundText')}</Text><Button title={t('toStart')} onPress={() => router.replace('/')} /></View></View>;
}
