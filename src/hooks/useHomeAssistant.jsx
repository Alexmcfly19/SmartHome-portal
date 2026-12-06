import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { callService, fetchStates, testConnection } from '../services/homeAssistant.js';

const CONFIG_KEY = 'ferdowsi-home-assistant-config';
const MAPPING_KEY = 'ferdowsi-home-assistant-entity-map';

const HomeAssistantContext = createContext(null);

function loadJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
}

export function HomeAssistantProvider({ children }) {
  const [config, setConfig] = useState(() => loadJson(CONFIG_KEY, { baseUrl: '', token: '' }));
  const [mappings, setMappings] = useState(() => loadJson(MAPPING_KEY, {}));
  const [states, setStates] = useState({});
  const [status, setStatus] = useState('disconnected');
  const [error, setError] = useState('');

  const isConnected = status === 'connected';

  const persistConfig = useCallback((nextConfig) => {
    setConfig(nextConfig);
    localStorage.setItem(CONFIG_KEY, JSON.stringify(nextConfig));
  }, []);

  const persistMappings = useCallback((nextMappings) => {
    setMappings(nextMappings);
    localStorage.setItem(MAPPING_KEY, JSON.stringify(nextMappings));
  }, []);

  const refreshStates = useCallback(async () => {
    if (!config.baseUrl || !config.token) return;
    const result = await fetchStates(config);
    const nextStates = {};
    result.forEach((entity) => {
      nextStates[entity.entity_id] = entity;
    });
    setStates(nextStates);
  }, [config]);

  const connect = useCallback(async () => {
    setStatus('connecting');
    setError('');
    try {
      await testConnection(config);
      setStatus('connected');
      await refreshStates();
    } catch (err) {
      setStatus('error');
      setError(err.message);
    }
  }, [config, refreshStates]);

  const disconnect = useCallback(() => {
    setStatus('disconnected');
    setStates({});
    setError('');
  }, []);

  const getEntityMapping = useCallback((deviceName) => mappings[deviceName] || '', [mappings]);

  const setEntityMapping = useCallback((deviceName, entityId) => {
    const normalized = String(entityId || '').trim();
    persistMappings({ ...mappings, [deviceName]: normalized });
  }, [mappings, persistMappings]);

  const removeEntityMapping = useCallback((deviceName) => {
    const next = { ...mappings };
    delete next[deviceName];
    persistMappings(next);
  }, [mappings, persistMappings]);

  const getEntityState = useCallback((entityId) => states[entityId] || null, [states]);

  const callEntityService = useCallback(async (entityId, service, payload = {}) => {
    const domain = entityId.split('.')[0];
    await callService({ ...config, domain, service, payload });
    await refreshStates();
  }, [config, refreshStates]);

  useEffect(() => {
    if (!isConnected) return undefined;
    const interval = setInterval(() => {
      refreshStates().catch((err) => {
        setStatus('error');
        setError(err.message);
      });
    }, 15000);
    return () => clearInterval(interval);
  }, [isConnected, refreshStates]);

  const value = useMemo(() => ({
    config,
    setConfig: persistConfig,
    mappings,
    states,
    status,
    error,
    isConnected,
    connect,
    disconnect,
    refreshStates,
    getEntityMapping,
    setEntityMapping,
    removeEntityMapping,
    getEntityState,
    callEntityService,
  }), [config, persistConfig, mappings, states, status, error, isConnected, connect, disconnect, refreshStates, getEntityMapping, setEntityMapping, removeEntityMapping, getEntityState, callEntityService]);

  return <HomeAssistantContext.Provider value={value}>{children}</HomeAssistantContext.Provider>;
}

export function useHomeAssistant() {
  const context = useContext(HomeAssistantContext);
  if (!context) throw new Error('useHomeAssistant must be used inside HomeAssistantProvider');
  return context;
}
