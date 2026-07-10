import React from 'react';
import { Brain } from 'lucide-react';

const LoadingSpinner = ({ message = 'Loading...' }) => (
  <div style={{
    minHeight: '100vh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: '20px'
  }}>
    <div style={{ position: 'relative', width: '60px', height: '60px' }}>
      <div style={{
        position: 'absolute', inset: 0, borderRadius: '50%',
        border: '3px solid rgba(99,102,241,0.2)',
        borderTopColor: '#6366f1',
        animation: 'spin 0.8s linear infinite'
      }} />
      <div style={{
        position: 'absolute', inset: '8px',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <Brain size={20} color="white" />
      </div>
    </div>
    <p style={{ color: '#94a3b8', fontSize: '14px', fontWeight: '500' }}>{message}</p>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

export default LoadingSpinner;