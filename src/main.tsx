import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Robust Error Boundary to catch runtime crashes
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("System Failure:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100vh', 
          width: '100vw', 
          background: '#0a0a0a', 
          color: '#e5e5e5', 
          fontFamily: 'monospace',
          padding: '2rem'
        }}>
          <div style={{ maxWidth: '800px', width: '100%' }}>
            <h1 style={{ color: '#ef4444', fontSize: '2rem', marginBottom: '1rem', borderBottom: '1px solid #333', paddingBottom: '0.5rem' }}>
              CRITICAL SYSTEM FAILURE
            </h1>
            <div style={{ 
              background: '#1a1a1a', 
              border: '1px solid #333', 
              borderRadius: '8px', 
              padding: '1.5rem', 
              overflowX: 'auto',
              marginBottom: '1.5rem'
            }}>
              <p style={{ color: '#ef4444', fontWeight: 'bold', marginBottom: '0.5rem' }}>{this.state.error?.name || 'Error'}</p>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#a3a3a3', fontSize: '0.9rem' }}>
                {this.state.error?.message}
              </pre>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => window.location.reload()} 
                  style={{
                    padding: '0.75rem 1.5rem', 
                    background: '#2563eb', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px', 
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontFamily: 'monospace'
                  }}
                >
                  REBOOT SYSTEM
                </button>
                <button 
                   onClick={() => { localStorage.clear(); window.location.reload(); }}
                   style={{
                    padding: '0.75rem 1.5rem', 
                    background: 'transparent', 
                    color: '#ef4444', 
                    border: '1px solid #ef4444', 
                    borderRadius: '4px', 
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontFamily: 'monospace'
                  }}
                >
                   HARD RESET (CLEAR MEMORY)
                </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

import { VoiceProvider } from './context/VoiceContext';

// ... existing code ...

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <VoiceProvider>
        <App />
      </VoiceProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
