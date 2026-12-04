import { createContext, ReactNode, useContext, useState } from 'react';

import type { SessionUser } from '@/db/accounts';

type Session = { user: SessionUser | null; setUser: (user: SessionUser | null) => void };

const SessionContext = createContext<Session>({ user: null, setUser: () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  return <SessionContext.Provider value={{ user, setUser }}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
