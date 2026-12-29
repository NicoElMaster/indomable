import { Component } from 'react'

/** Si una pantalla falla, muestra un aviso en vez de dejar la app en blanco. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error('Pantalla con error', error, info?.componentStack)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="tile m-2 p-5 text-center">
        <p className="text-4xl">🐯💥</p>
        <p className="mt-2 text-lg font-black">Algo falló en esta pantalla</p>
        <p className="text-sm font-bold text-muted">Tus datos están a salvo. Cuéntale a quien te ayuda con la app qué estabas haciendo.</p>
        <button onClick={() => this.setState({ error: null })} className="mt-3 rounded-2xl bg-chung px-4 py-2 font-black text-white">Reintentar</button>
      </div>
    )
  }
}
