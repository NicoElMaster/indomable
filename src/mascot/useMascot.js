import { useStore } from '../lib/store'

/** Cinturón y accesorios puestos de Kihap. */
export function useMascot() {
  const store = useStore()
  return { belt: store?.settings?.belt || 'rojo-negra', items: store?.settings?.shop?.equipped || {} }
}
