import { createContext, useContext } from 'react';
import { currentUser } from './currentUser';

export const CurrentUserContext = createContext(currentUser);

export function useCurrentUser() {
  return useContext(CurrentUserContext);
}
