import { Text, View } from 'react-native';
import type { Filters } from '../domain/types';
import { amenityKeys, categories, diets } from '../domain/types';
import { useApp } from '../state';
import { common } from '../theme';
import { Button, Choice, Sheet } from './ui';

export function FilterSheet({ visible, filters, setFilters, onClose }: { visible: boolean; filters: Filters; setFilters: (f: Filters) => void; onClose: () => void }) {
  const { t } = useApp();
  const toggle = (field: 'categories' | 'prices' | 'diets' | 'amenities', value: string | number) => {
    const values = filters[field] as (string | number)[];
    setFilters({ ...filters, [field]: values.includes(value) ? values.filter(x => x !== value) : [...values, value] });
  };
  return <Sheet visible={visible} title={t('filters')} onClose={onClose}>{[
    { key: 'categories' as const, title: 'type' as const, values: categories },
    { key: 'prices' as const, title: 'price' as const, values: [1,2,3,4] },
    { key: 'diets' as const, title: 'diet' as const, values: diets },
    { key: 'amenities' as const, title: 'amenities' as const, values: amenityKeys },
  ].map(section => <View key={section.key} style={{ gap: 12 }}><Text style={common.label}>{t(section.title)}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{section.values.map(value => <Choice key={value} title={typeof value === 'number' ? '€'.repeat(value) : t(value)} selected={(filters[section.key] as (string | number)[]).includes(value)} onPress={() => toggle(section.key, value)} />)}</View></View>)}<Button title={t('applyFilters')} onPress={onClose} /><Button title={t('reset')} secondary onPress={() => setFilters({ ...filters, categories: [], prices: [], diets: [], amenities: [] })} /></Sheet>;
}
