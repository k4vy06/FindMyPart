import { useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  updateBusinessProfile,
  updateCurrentUser,
} from '../services/api';
import { AuthContext } from './authContextObject';

const DEFAULT_DEMO_USER = {
  id: 0,
  clerk_id: 'demo_factory_001',
  full_name: 'Varun Deshmukh (Demo)',
  email: 'demo.factory@findmypart.local',
  phone_number: '+91 98220 00112',
  account_type: 'factory',
  can_buy: true,
  can_sell: true,
  is_active: true,
  demo_mode: true,
  business_profile: {
    id: 0,
    business_name: 'AutoLine Precision Industries (Demo)',
    business_type: 'Factory / Manufacturer',
    address: 'Plot C-42, Hingna MIDC Industrial Estate',
    city: 'Nagpur',
    state: 'Maharashtra',
    industrial_area: 'MIDC Hingna',
    pincode: '440016',
    gstin: '',
    udyam_number: '',
    gstin_verified: false,
    udyam_verified: false,
  },
  permissions: {
    account_type: 'factory',
    can_buy: true,
    can_sell: true,
    allowed_views: [
      'dashboard',
      'catalogue',
      'find-part',
      'suppliers',
      'inventory',
      'requests',
      'profile',
      'verification',
      'analytics',
      'about',
      'settings',
    ],
  },
};

export function AuthProvider({ children }) {
  const [localUser, setLocalUser] = useState(DEFAULT_DEMO_USER);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((data) => {
        if (cancelled) return;
        if (data?.user) {
          setLocalUser(data.user);
        }
        setAuthError('');
      })
      .catch(() => {
        // Keep local fallback demo profile if backend is temporarily unreachable
        if (!cancelled) {
          setAuthError('');
        }
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const refreshProfile = useCallback(() => {
    setAuthLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const saveUserProfile = async (payload) => {
    const data = await updateCurrentUser(payload);
    if (data?.user) {
      setLocalUser(data.user);
    }
    return data;
  };

  const saveBusinessProfile = async (payload) => {
    const data = await updateBusinessProfile(payload);
    if (data?.user) {
      setLocalUser(data.user);
    }
    return data;
  };

  const permissions = localUser?.permissions || DEFAULT_DEMO_USER.permissions;

  return (
    <AuthContext.Provider
      value={{
        demoMode: true,
        isLoaded: true,
        isSignedIn: true,
        localUser,
        onboarded: true,
        permissions,
        authLoading,
        authError,
        refreshProfile,
        saveUserProfile,
        saveBusinessProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
