import React, { createContext, useState, useContext, useEffect } from 'react';

const DisplayModeContext = createContext();

export function DisplayModeProvider({ children }) {
  const [mode, setMode] = useState('mobile'); // 'mobile' или 'desktop'

  useEffect(() => {
    const saved = localStorage.getItem('displayMode');
    if (saved) {
      setMode(saved);
    }
  }, []);

  const toggleMode = () => {
    const newMode = mode === 'mobile' ? 'desktop' : 'mobile';
    setMode(newMode);
    localStorage.setItem('displayMode', newMode);
  };

  return (
    <DisplayModeContext.Provider value={{ mode, toggleMode }}>
      {children}
    </DisplayModeContext.Provider>
  );
}

export function useDisplayMode() {
  return useContext(DisplayModeContext);
}