import { createContext, useContext } from 'react'
import { fit, type Scene } from '../fit/fit'

export const SceneContext = createContext<Scene>(fit(1440, 790))

// Which photo of the table is showing and how big it is. Table fills it.
export const useScene = () => useContext(SceneContext)
