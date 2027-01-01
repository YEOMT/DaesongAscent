import { createContext, useContext } from 'react'
export const Rev09 = createContext<boolean | 'run-0.9.2'>(false)
export const useRev09 = () => useContext(Rev09)
