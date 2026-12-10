// Niwas — Global State Management
import { createContext, useContext, useReducer, useCallback, useEffect, useRef } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import sampleProperties from '../data/properties';
import { apiRequest } from '../api/client';
import { firebaseAuth } from '../config/firebase';

const AppContext = createContext(null);

const initialState = {
  properties: sampleProperties,
  users: [],
  reports: [],
  user: null,
  authLoading: true,
  authDialogOpen: false,
  authDialogMode: 'login',
  apiStatus: 'connecting',
  apiError: '',
  savedProperties: [],
  propertyNotes: {},
  toasts: [],
  filters: {
    listingType: '',
    city: '',
    search: '',
    priceMin: '',
    priceMax: '',
    propertyType: '',
    bedrooms: '',
    verifiedOnly: false,
    availableToday: false,
    ownerVerified: false,
    documentsChecked: false,
    sortBy: 'relevance',
  },
  reportSubmissions: [],
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_PROPERTIES':
      return { ...state, properties: action.payload };

    case 'SET_USERS':
      return { ...state, users: action.payload };

    case 'SET_REPORTS':
      return { ...state, reports: action.payload };

    case 'SET_API_STATUS':
      return { ...state, apiStatus: action.payload.status, apiError: action.payload.error || '' };

    case 'SET_USER':
      return { ...state, user: action.payload, authLoading: false };

    case 'SET_AUTH_DIALOG': {
      const isObject = typeof action.payload === 'object' && action.payload !== null;
      return {
        ...state,
        authDialogOpen: isObject ? Boolean(action.payload.open) : Boolean(action.payload),
        authDialogMode: isObject && action.payload.mode ? action.payload.mode : state.authDialogMode,
      };
    }

    case 'SET_SAVED_DATA':
      return {
        ...state,
        savedProperties: action.payload.savedProperties,
        propertyNotes: action.payload.propertyNotes,
      };

    case 'TOGGLE_SAVE_PROPERTY': {
      const id = action.payload;
      const saved = state.savedProperties.includes(id)
        ? state.savedProperties.filter((pid) => pid !== id)
        : [...state.savedProperties, id];
      return { ...state, savedProperties: saved };
    }

    case 'REMOVE_SAVED_PROPERTY':
      return {
        ...state,
        savedProperties: state.savedProperties.filter((id) => id !== action.payload),
      };

    case 'SET_PROPERTY_NOTE':
      return {
        ...state,
        propertyNotes: { ...state.propertyNotes, [action.payload.id]: action.payload.note },
      };

    case 'ADD_TOAST': {
      const toast = action.payload;
      return { ...state, toasts: [...state.toasts, toast] };
    }

    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };

    case 'SET_FILTERS':
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case 'RESET_FILTERS':
      return {
        ...state,
        filters: { ...initialState.filters, listingType: state.filters.listingType },
      };

    case 'SUBMIT_REPORT':
      return {
        ...state,
        reportSubmissions: [...state.reportSubmissions, action.payload],
      };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const noteTimers = useRef(new Map());
  const pendingSaveIdRef = useRef(null);
  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), 4000);
  }, []);

  const removeToast = useCallback((id) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  }, []);

  const refreshProperties = useCallback(async () => {
    try {
      const { items } = await apiRequest('/properties');
      dispatch({ type: 'SET_PROPERTIES', payload: items });
      dispatch({ type: 'SET_API_STATUS', payload: { status: 'online' } });
      return items;
    } catch (error) {
      dispatch({ type: 'SET_API_STATUS', payload: { status: 'offline', error: error.message } });
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/properties').then(({ items }) => {
      if (!active) return;
      dispatch({ type: 'SET_PROPERTIES', payload: items });
      dispatch({ type: 'SET_API_STATUS', payload: { status: 'online' } });
    }).catch((error) => {
      if (!active) return;
      dispatch({ type: 'SET_API_STATUS', payload: { status: 'offline', error: error.message } });
    });

    const demoToken = typeof window !== 'undefined' ? window.localStorage.getItem('niwas-demo-token') : null;
    if (demoToken) {
      apiRequest('/auth/me')
        .then(({ user }) => {
          if (!active) return;
          dispatch({ type: 'SET_USER', payload: user });
          apiRequest('/users/me/saved')
            .then(({ items }) => {
              if (!active) return;
              dispatch({
                type: 'SET_SAVED_DATA',
                payload: {
                  savedProperties: items.map((item) => item.id || item._id),
                  propertyNotes: Object.fromEntries(items.map((item) => [item.id || item._id, item.note || ''])),
                },
              });
            })
            .catch(() => {});
        })
        .catch((error) => {
          if (typeof window !== 'undefined' && (error?.status === 401 || error?.status === 403)) {
            window.localStorage.removeItem('niwas-demo-token');
          }
          if (!active) return;
          dispatch({ type: 'SET_USER', payload: null });
        });
    } else {
      dispatch({ type: 'SET_USER', payload: null });
    }

    let unsubscribe = null;
    if (firebaseAuth) {
      unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
        if (!active) return;
        const hasTokenSession =
          typeof window !== 'undefined' && Boolean(window.localStorage.getItem('niwas-demo-token'));
        if (!firebaseUser) {
          if (!hasTokenSession) {
            dispatch({ type: 'SET_USER', payload: null });
            dispatch({ type: 'SET_SAVED_DATA', payload: { savedProperties: [], propertyNotes: {} } });
          }
          return;
        }
        if (firebaseUser.providerData?.every((p) => p.providerId === 'password') && !firebaseUser.emailVerified) {
          if (!hasTokenSession) {
            dispatch({ type: 'SET_USER', payload: null });
            dispatch({ type: 'SET_SAVED_DATA', payload: { savedProperties: [], propertyNotes: {} } });
          }
          return;
        }

        try {
          if (typeof window !== 'undefined') window.localStorage.removeItem('niwas-demo-token');
          const { user } = await apiRequest('/auth/me');
          if (!active) return;
          dispatch({ type: 'SET_USER', payload: user });
          const { items } = await apiRequest('/users/me/saved');
          if (!active) return;
          dispatch({
            type: 'SET_SAVED_DATA',
            payload: {
              savedProperties: items.map((item) => item.id || item._id),
              propertyNotes: Object.fromEntries(items.map((item) => [item.id || item._id, item.note || ''])),
            },
          });
        } catch (error) {
          if (!active) return;
          dispatch({ type: 'SET_USER', payload: null });
          addToast(`Could not connect your Google/Firebase account to Niwas: ${error.message}`, 'error');
        }
      });
    }

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [addToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!state.user) {
      window.localStorage.removeItem('niwas-state');
      return;
    }
    window.localStorage.setItem('niwas-state', JSON.stringify({
      savedProperties: state.savedProperties,
      propertyNotes: state.propertyNotes,
    }));
  }, [state.user, state.savedProperties, state.propertyNotes]);

  const openAuthDialog = useCallback((mode) => {
    const nextMode = mode === 'signup' ? 'signup' : 'login';
    dispatch({ type: 'SET_AUTH_DIALOG', payload: { open: true, mode: nextMode } });
  }, []);

  const closeAuthDialog = useCallback(() => {
    pendingSaveIdRef.current = null;
    dispatch({ type: 'SET_AUTH_DIALOG', payload: { open: false } });
  }, []);

  const syncSavedAfterAuth = useCallback(async () => {
    let savedIds = [];
    let notes = {};
    try {
      const { items } = await apiRequest('/users/me/saved');
      savedIds = items.map((item) => item.id || item._id);
      notes = Object.fromEntries(items.map((item) => [item.id || item._id, item.note || '']));
    } catch {
      savedIds = [];
      notes = {};
    }

    const pendingId = pendingSaveIdRef.current;
    pendingSaveIdRef.current = null;
    if (pendingId && !savedIds.includes(pendingId)) {
      savedIds = [...savedIds, pendingId];
      try {
        await apiRequest(`/users/me/saved/${encodeURIComponent(pendingId)}`, { method: 'PUT' });
        addToast('Property saved to your shortlist.');
      } catch {
        // Ignored if backend offline
      }
    }

    dispatch({
      type: 'SET_SAVED_DATA',
      payload: { savedProperties: savedIds, propertyNotes: notes },
    });
  }, [addToast]);

  const toggleSaveProperty = useCallback((id) => {
    if (!state.user) {
      pendingSaveIdRef.current = id;
      addToast('Sign in or create an account to save properties.', 'info');
      openAuthDialog('login');
      return false;
    }
    const wasSaved = state.savedProperties.includes(id);
    dispatch({ type: 'TOGGLE_SAVE_PROPERTY', payload: id });
    if (state.apiStatus === 'online') {
      apiRequest(`/users/me/saved/${encodeURIComponent(id)}`, { method: wasSaved ? 'DELETE' : 'PUT' })
        .catch((error) => addToast(`Could not update saved homes: ${error.message}`, 'error'));
    }
    return true;
  }, [state.savedProperties, state.user, state.apiStatus, addToast, openAuthDialog]);

  const setPropertyNote = useCallback((id, note) => {
    dispatch({ type: 'SET_PROPERTY_NOTE', payload: { id, note } });
    if (state.user && state.apiStatus === 'online') {
      clearTimeout(noteTimers.current.get(id));
      noteTimers.current.set(id, setTimeout(() => {
        apiRequest(`/users/me/saved/${encodeURIComponent(id)}/note`, {
          method: 'PUT',
          body: JSON.stringify({ note }),
        }).catch((error) => addToast(`Could not save your note: ${error.message}`, 'error'));
      }, 500));
    }
  }, [state.user, state.apiStatus, addToast]);

  const removeSavedProperty = useCallback((id) => {
    dispatch({ type: 'REMOVE_SAVED_PROPERTY', payload: id });
    if (state.user && state.apiStatus === 'online') {
      apiRequest(`/users/me/saved/${encodeURIComponent(id)}`, { method: 'DELETE' })
        .catch((error) => addToast(`Could not remove saved home: ${error.message}`, 'error'));
    }
  }, [state.user, state.apiStatus, addToast]);

  const setFilters = useCallback((filters) => {
    dispatch({ type: 'SET_FILTERS', payload: filters });
  }, []);

  const resetFilters = useCallback(() => {
    dispatch({ type: 'RESET_FILTERS' });
  }, []);

  const submitReport = useCallback(async (report) => {
    if (!state.user) throw new Error('Sign in with Firebase before submitting a report.');
    const { report: savedReport } = await apiRequest(`/properties/${encodeURIComponent(report.propertyId)}/reports`, {
      method: 'POST',
      body: JSON.stringify({ reason: report.reason, details: report.details }),
    });
    dispatch({ type: 'SUBMIT_REPORT', payload: savedReport });
    return savedReport;
  }, [state.user]);

  const login = useCallback(async (email, password) => {
    const { token, user } = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (typeof window !== 'undefined') window.localStorage.setItem('niwas-demo-token', token);
    dispatch({ type: 'SET_USER', payload: user });
    addToast(`Welcome back, ${user.name}!`);
    await syncSavedAfterAuth();
    return user;
  }, [addToast, syncSavedAfterAuth]);

  const register = useCallback(async (name, email, password) => {
    const { token, user } = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (typeof window !== 'undefined') window.localStorage.setItem('niwas-demo-token', token);
    dispatch({ type: 'SET_USER', payload: user });
    addToast(`Account created! Welcome to Niwas, ${user.name}.`);
    await syncSavedAfterAuth();
    return user;
  }, [addToast, syncSavedAfterAuth]);

  const signInDemo = useCallback(async (role = 'admin') => {
    try {
      const { token, user } = await apiRequest('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      if (typeof window !== 'undefined') window.localStorage.setItem('niwas-demo-token', token);
      dispatch({ type: 'SET_USER', payload: user });
      addToast(`Signed in as ${user.name} (${user.role === 'admin' ? 'Administrator' : 'User'})`);
      await syncSavedAfterAuth();
      return user;
    } catch (err) {
      addToast(`Demo sign in failed: ${err.message}`, 'error');
      throw err;
    }
  }, [addToast, syncSavedAfterAuth]);

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseAuth) {
      throw new Error('Firebase web credentials are not configured yet.');
    }
    const result = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
    if (!result.user) {
      throw new Error('Google sign-in did not return an account.');
    }
    if (typeof window !== 'undefined') window.localStorage.removeItem('niwas-demo-token');
    const { user } = await apiRequest('/auth/me');
    dispatch({ type: 'SET_USER', payload: user });
    addToast(`Signed in with Google as ${user.name}!`);
    await syncSavedAfterAuth();
    return user;
  }, [addToast, syncSavedAfterAuth]);

  const signOut = useCallback(async () => {
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('niwas-demo-token');
      window.localStorage.removeItem('niwas-state');
    }
    pendingSaveIdRef.current = null;
    dispatch({ type: 'SET_USER', payload: null });
    dispatch({ type: 'SET_SAVED_DATA', payload: { savedProperties: [], propertyNotes: {} } });
    addToast('Signed out successfully.');
  }, [addToast]);

  const isPropertySaved = useCallback(
    (id) => Boolean(state.user) && state.savedProperties.includes(id),
    [state.user, state.savedProperties]
  );

  return (
    <AppContext.Provider
      value={{
        ...state,
        signOut,
        signInDemo,
        signInWithGoogle,
        login,
        register,
        openAuthDialog,
        closeAuthDialog,
        toggleSaveProperty,
        setPropertyNote,
        updatePropertyNote: setPropertyNote,
        removeSavedProperty,
        addToast,
        removeToast,
        setFilters,
        resetFilters,
        submitReport,
        isPropertySaved,
        refreshProperties,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

export default AppContext;
