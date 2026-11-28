import { Component } from 'react';
import Button from './Button';

// Un error de render ya no deja la pantalla en blanco: se explica y se ofrece
// recargar. Al cambiar de ruta (resetKey) se vuelve a intentar.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Error de interfaz:', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    // Un chunk que ya no existe tras un despliegue: recargar lo resuelve.
    const esChunk = /Loading chunk|dynamically imported module|Importing a module script failed/i.test(this.state.error?.message || '');
    return (
      <div className="container-page grid min-h-[60vh] place-items-center py-16">
        <div className="max-w-md text-center">
          <h1 className="text-3xl">{esChunk ? 'Hay una versión nueva de Platty' : 'Esta pantalla no cargó'}</h1>
          <p className="mt-3 text-muted">
            {esChunk ? 'Recarga para usar la última versión.' : 'Algo falló al mostrarla. Recargar suele resolverlo; si sigue pasando, vuelve al inicio.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button onClick={() => window.location.reload()}>Recargar</Button>
            {!esChunk && <Button variant="secondary" as="a" href="/">Ir al inicio</Button>}
          </div>
        </div>
      </div>
    );
  }
}
