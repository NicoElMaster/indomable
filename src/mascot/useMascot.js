import { useStore } from '../lib/store'

/** Cinturón y accesorios puestos de Kihap. */
export function useMascot() {
  const { settings } = useStore()
  return { belt: settings.belt, items: settings.shop?.equipped || {} }
}
