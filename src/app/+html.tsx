import { ScrollViewStyleReset } from 'expo-router/html';
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="de"><head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="theme-color" content="#C8102E" /><title>lokal · İzmir</title><ScrollViewStyleReset /><style>{`*{box-sizing:border-box}button,input,textarea{border-radius:0!important}body{background:#fff}a{text-decoration:none}button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #C8102E;outline-offset:3px}.maplibregl-ctrl-group,.maplibregl-ctrl-group button{border-radius:0!important}.maplibregl-ctrl-attrib{font-size:9px!important}`}</style></head><body>{children}</body></html>;
}
