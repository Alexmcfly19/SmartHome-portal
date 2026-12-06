import { useCallback, useState } from 'react';
import { devices as defaultDevices } from '../data/dashboard-data.js';
import { useHomeAssistant } from './useHomeAssistant.jsx';

const STORAGE_KEY = 'ferdowsi-devices';

function loadDevices() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [...defaultDevices];
  try {
    return JSON.parse(saved);
  } catch (error) {
    console.error('Error parsing devices from localStorage:', error);
    return [...defaultDevices];
  }
}

function persist(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function useManagedDevices() {
  const homeAssistant = useHomeAssistant();
  const [devices, setDevices] = useState(loadDevices);

  const updateDevice = useCallback((idx, changes) => {
    setDevices((list) => {
      const next = list.map((device, i) => (i === idx ? { ...device, ...changes } : device));
      persist(next);
      return next;
    });
  }, []);

  const toggleDevice = useCallback((idx) => {
    const device = devices[idx];
    if (!device) return;

    const entityId = homeAssistant.getEntityMapping(device.name);
    const nextState = device.state === 'on' ? 'off' : 'on';

    if (homeAssistant.isConnected && entityId) {
      const domain = entityId.split('.')[0];
      const service = nextState === 'on' ? 'turn_on' : 'turn_off';
      updateDevice(idx, { state: nextState });
      homeAssistant.callEntityService(entityId, service, {}).catch((error) => {
        console.error('Home Assistant service call failed:', error);
        updateDevice(idx, { state: device.state });
      });
      return;
    }

    updateDevice(idx, { state: nextState });
  }, [devices, homeAssistant, updateDevice]);

  const setDim = useCallback((idx, val) => {
    const device = devices[idx];
    if (!device) return;

    const entityId = homeAssistant.getEntityMapping(device.name);
    updateDevice(idx, { dim: val });

    if (homeAssistant.isConnected && entityId && entityId.startsWith('light.')) {
      homeAssistant.callEntityService(entityId, 'turn_on', {
        brightness_pct: Math.max(0, Math.min(100, Number(val) || 0)),
      }).catch((error) => console.error('Home Assistant brightness call failed:', error));
    }
  }, [devices, homeAssistant, updateDevice]);

  const addDevice = useCallback((device) => {
    setDevices((list) => {
      const next = [...list, device];
      persist(next);
      return next;
    });
  }, []);

  const deleteDevice = useCallback((idx) => {
    setDevices((list) => {
      const next = list.filter((_, i) => i !== idx);
      persist(next);
      return next;
    });
  }, []);

  const applyChanges = useCallback((changes) => {
    setDevices((list) => {
      const next = list.map((device) => {
        const change = changes.find((item) => item.name === device.name);
        if (!change) return device;
        return { ...device, state: change.state, ...(change.dim !== undefined ? { dim: change.dim } : {}) };
      });
      persist(next);
      return next;
    });
  }, []);

  return { devices, toggleDevice, setDim, addDevice, deleteDevice, applyChanges };
}
