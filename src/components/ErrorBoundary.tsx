import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[React ErrorBoundary caught error]:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-4 text-center select-none text-slate-100">
          <div className="max-w-md w-full bg-slate-900 border-2 border-red-500/70 rounded-3xl p-6 shadow-2xl backdrop-blur-xl">
            <span className="text-4xl mb-3 block">⚠️</span>
            <h2 className="text-xl font-black text-amber-400 mb-2">
              ¡Ups! Ocurrió una interrupción
            </h2>
            <p className="text-xs text-slate-300 mb-5 leading-relaxed">
              No te preocupes, tu lugar en la partida y tus cartas están guardadas en el servidor.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer transition-all"
            >
              🔄 Continuar Jugando
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
