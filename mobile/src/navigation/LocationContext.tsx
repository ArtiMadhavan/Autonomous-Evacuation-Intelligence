import React, { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { UserLocation } from '../types/api';

type AppLocationContextValue = {
  location: UserLocation | null;
  setLocation: (location: UserLocation) => void;
};

const AppLocationContext = createContext<AppLocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const value = useMemo(() => ({ location, setLocation }), [location]);
  return (
    <AppLocationContext.Provider value={value}>
      {children}
    </AppLocationContext.Provider>
  );
}

export function useAppLocation() {
  const context = useContext(AppLocationContext);
  if (!context) throw new Error('useAppLocation must be used inside LocationProvider.');
  return context;
}
