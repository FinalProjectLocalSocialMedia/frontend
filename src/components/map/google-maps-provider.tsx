import { createContext, useContext, type ReactNode } from 'react'
import { APIProvider } from '@vis.gl/react-google-maps'
import { VITE_GOOGLE_MAPS_API_KEY } from '@/config/env'

export type GoogleMapsProviderProps = {
  children?: ReactNode
  apiKey?: string
}

const GoogleMapsLoadedContext = createContext(false)

/**
 * Loads the Google Maps JavaScript API with Vietnamese locale and async script loading.
 * API key defaults to VITE_GOOGLE_MAPS_API_KEY from @/config/env.
 * Safe to nest: if already wrapped by an ancestor GoogleMapsProvider (e.g. AppLayout), renders children directly.
 */
export function GoogleMapsProvider({
  children,
  apiKey = VITE_GOOGLE_MAPS_API_KEY || '',
}: GoogleMapsProviderProps) {
  const alreadyProvided = useContext(GoogleMapsLoadedContext)
  if (alreadyProvided) {
    return <>{children}</>
  }

  return (
    <GoogleMapsLoadedContext.Provider value={true}>
      <APIProvider
        apiKey={apiKey}
        language="vi"
        region="VN"
        libraries={['maps', 'marker', 'places']}
      >
        {children}
      </APIProvider>
    </GoogleMapsLoadedContext.Provider>
  )
}
