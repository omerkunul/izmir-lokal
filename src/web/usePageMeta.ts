import { useEffect } from 'react';
import { Platform } from 'react-native';

// Web: per-route document title and meta description. No-op on native.
export function usePageMeta(title?: string, description?: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.title = title ? `${title.replace(/[.!]$/, "")} · lokal İzmir` : 'lokal · İzmir';
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    meta.content = (description ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
  }, [title, description]);
}
