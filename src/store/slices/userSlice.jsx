import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  sessionLoaded: false,
  notificaciones: []
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action) {
      const { user, token } = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token);
      }
      state.user = user;
      state.token = token;
      state.isAuthenticated = true;
    },
    clearUser(state) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.notificaciones = [];
    },
    loadUserFromStorage(state) {
      if (typeof window !== 'undefined') {
        try {
          const storedUser = localStorage.getItem('user');
          const storedToken = localStorage.getItem('token');
          if (storedUser && storedToken) {
            state.user = JSON.parse(storedUser);
            state.token = storedToken;
            state.isAuthenticated = true;
          }
        } catch (error) {
          console.error("Error al cargar user/token desde localStorage", error);
        }
      }
      state.sessionLoaded = true;
    },
    updateSaldo(state, action) {
      const nuevoSaldo = action.payload;
      if (state.user) {
        state.user.saldo = nuevoSaldo;
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(state.user));
        }
      }
    },
    updateGanancias(state, action) {
      const nuevasGanancias = action.payload;
      if (state.user) {
        state.user.ganancias = nuevasGanancias;
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(state.user));
        }
      }
    },
    applyDashboardFinances(state, action) {
      if (!state.user) return;
      const { saldo, ganancias } = action.payload;
      state.user.saldo = saldo;
      state.user.ganancias = ganancias;
      localStorage.setItem("user", JSON.stringify(state.user));
    },
    updateUserAvatar(state, action) {
      if (!state.user) return;
      state.user.avatar_url = action.payload;
      if (typeof window !== "undefined") localStorage.setItem("user", JSON.stringify(state.user));
    },
    removeNotificacion(state, action) {
      state.notificaciones = state.notificaciones.filter((item) => item.id !== action.payload);
    },
    setNotificaciones(state, action) {
      state.notificaciones = action.payload;
    },
  },
});

export const {
  setUser,
  clearUser,
  loadUserFromStorage,
  updateSaldo,
  updateGanancias, // ✅ nueva acción exportada
  applyDashboardFinances,
  updateUserAvatar,
  removeNotificacion,
  setNotificaciones
} = userSlice.actions;

export default userSlice.reducer;
