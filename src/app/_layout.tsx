import { Stack } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from '../state';
import { Header, BottomNav } from '../components/Header';
import { colors } from '../theme';

export default function Layout() {
  const [ready, error] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_700Bold, Manrope_800ExtraBold });
  if (!ready && !error) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator color={colors.red} /></View>;
  return <SafeAreaProvider><AppProvider><SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top', 'bottom']}><StatusBar style="dark" /><Header /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }} /><BottomNav /></SafeAreaView></AppProvider></SafeAreaProvider>;
}
