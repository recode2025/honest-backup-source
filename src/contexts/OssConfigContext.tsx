'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface OssConfig {
  accessMode: 'direct' | 'proxy';
  customDomain?: string;
  isLoading: boolean;
}

const OssConfigContext = createContext<OssConfig>({
  accessMode: 'direct',
  customDomain: undefined,
  isLoading: true,
});

export const useOssConfig = () => useContext(OssConfigContext);

interface OssConfigProviderProps {
  children: ReactNode;
}

export function OssConfigProvider({ children }: OssConfigProviderProps) {
  const [config, setConfig] = useState<OssConfig>({
    accessMode: 'direct',
    customDomain: undefined,
    isLoading: true,
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch('/api/config');
        if (response.ok) {
          const data = await response.json();
          setConfig({
            accessMode: data.oss_access_mode === 'proxy' ? 'proxy' : 'direct',
            customDomain: data.oss_domain || undefined,
            isLoading: false,
          });
        } else {
          setConfig(prev => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error('Failed to fetch OSS config:', error);
        setConfig(prev => ({ ...prev, isLoading: false }));
      }
    };

    fetchConfig();

    // Listen for visibility change to refresh config when coming back from admin panel
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchConfig();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', fetchConfig);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', fetchConfig);
    };
  }, []);

  return (
    <OssConfigContext.Provider value={config}>
      {children}
    </OssConfigContext.Provider>
  );
}