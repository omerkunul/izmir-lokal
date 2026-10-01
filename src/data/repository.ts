import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import type { Venue } from '../domain/types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured = Boolean(supabaseUrl && supabaseKey);
const secureStorage = {
  getItem: (key: string) => Platform.OS === 'web' ? Promise.resolve(sessionStorage.getItem(key)) : SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => Platform.OS === 'web' ? Promise.resolve(sessionStorage.setItem(key, value)) : SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => Platform.OS === 'web' ? Promise.resolve(sessionStorage.removeItem(key)) : SecureStore.deleteItemAsync(key),
};
const cloud = cloudConfigured ? createClient(supabaseUrl!, supabaseKey!, { auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }) : null;
export const localMode = !cloud && __DEV__;
const localHost = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
export const apiBase = process.env.EXPO_PUBLIC_API_URL ?? `http://${localHost}:8787`;
let nativeToken: string | null = null;

async function localRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!localMode) throw new Error('setupRequired');
  if (Platform.OS !== 'web' && nativeToken === null) nativeToken = await secureStorage.getItem('lokal-admin');
  const response = await fetch(apiBase + path, { method, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(nativeToken ? { Authorization: `Bearer ${nativeToken}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json(); if (!response.ok) throw new Error(data.error ?? 'error'); return data;
}
function fromRow(row: any): Venue { return { ...row.payload, id: row.id, status: row.status, verification: row.verification, coordinates: row.coordinates, updatedAt: row.updated_at }; }
function payloadOf(v: Venue) { const { id, status, verification, coordinates, updatedAt, ...payload } = v; return payload; }
export const repository = {
  async list(admin = false): Promise<Venue[]> {
    if (!cloud) return localMode ? localRequest(admin ? '/api/admin/venues' : '/api/venues') : [];
    let query = cloud.from('venues').select('*'); if (!admin) query = query.eq('status', 'published');
    const { data, error } = await query; if (error) throw new Error('error'); return (data ?? []).map(fromRow);
  },
  async login(email: string, password: string) {
    if (cloud) {
      const { data, error } = await cloud.auth.signInWithPassword({ email, password }); if (error) throw new Error('invalidCredentials');
      const { data: admin } = await cloud.from('admin_users').select('id').eq('id', data.user.id).maybeSingle();
      if (!admin) { await cloud.auth.signOut(); throw new Error('unauthorized'); }
    } else {
      const data = await localRequest<{ token: string }>('/api/auth/login', 'POST', { password });
      if (Platform.OS !== 'web') { nativeToken = data.token; await secureStorage.setItem('lokal-admin', nativeToken); }
    }
  },
  async session(): Promise<boolean> {
    if (cloud) { const { data } = await cloud.auth.getUser(); if (!data.user) return false; const { data: admin } = await cloud.from('admin_users').select('id').eq('id', data.user.id).maybeSingle(); return Boolean(admin); }
    return localMode ? (await localRequest<{ admin: boolean }>('/api/auth/session')).admin : false;
  },
  async logout() { if (cloud) await cloud.auth.signOut(); else { await localRequest('/api/auth/logout', 'POST', {}); nativeToken = null; if (Platform.OS !== 'web') await secureStorage.removeItem('lokal-admin'); } },
  async save(v: Venue): Promise<Venue> {
    if (!cloud) return localRequest('/api/admin/venues', 'POST', v);
    const { data, error } = await cloud.from('venues').upsert({ id: v.id, payload: payloadOf(v), status: v.status }).select().single();
    if (error) { const codes = ['translationsRequired', 'verificationRequired', 'requiredFields', 'invalidVenue', 'outsideIzmir', 'invalidPrice', 'invalidYear', 'invalidPopularity', 'invalidCoordinates', 'invalidPhoto']; throw new Error(codes.find(code => error.message.includes(code)) ?? 'error'); }
    return fromRow(data);
  },
  async verify(id: string): Promise<Venue> {
    if (!cloud) return localRequest(`/api/admin/venues/${encodeURIComponent(id)}/verify`, 'POST', {});
    const { data, error } = await cloud.functions.invoke('verify-links', { body: { id } }); if (error) throw new Error('providerUnavailable'); return fromRow(data);
  },
  async remove(id: string) { if (!cloud) await localRequest(`/api/admin/venues/${encodeURIComponent(id)}`, 'DELETE'); else { const { error } = await cloud.from('venues').delete().eq('id', id); if (error) throw new Error('error'); } },
  async upload(uri: string, mimeType = 'image/jpeg'): Promise<string> {
    const bytes = await (await fetch(uri)).arrayBuffer();
    if (cloud) {
      const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
      const { error } = await cloud.storage.from('venue-photos').upload(path, bytes, { contentType: mimeType, upsert: false }); if (error) throw new Error('invalidPhoto');
      return cloud.storage.from('venue-photos').getPublicUrl(path).data.publicUrl;
    }
    const response = await fetch(apiBase + '/api/admin/upload', { method: 'POST', credentials: 'include', headers: { 'Content-Type': mimeType, ...(nativeToken ? { Authorization: `Bearer ${nativeToken}` } : {}) }, body: bytes });
    const result = await response.json(); if (!response.ok) throw new Error(result.error ?? 'invalidPhoto'); return apiBase + result.url;
  },
};
