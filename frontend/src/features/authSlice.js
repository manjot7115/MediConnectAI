import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const initialState = {
    user: JSON.parse(localStorage.getItem('mediconnect_user') || 'null'),
    token: localStorage.getItem('mediconnect_token'),
    loading: false,
    error: null,
};

// Async Thunk for Registration (auto-logs in with returned JWT)
export const registerUser = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
    try {
        const response = await axios.post(`${API_URL}/auth/register`, userData);
        const { data } = response.data;
        const userObj = {
            id: data.userId || data.id,
            email: data.email,
            displayName: data.displayName,
            role: data.role,
            createdAt: data.createdAt || new Date().toISOString(),
        };
        if (data.token) {
            localStorage.setItem('mediconnect_token', data.token);
            localStorage.setItem('mediconnect_user', JSON.stringify(userObj));
        }
        return { token: data.token, user: userObj };
    }
    catch (err) {
        return rejectWithValue(err.response?.data?.error?.message || 'Registration failed');
    }
});

// Async Thunk for Login (Unified for Patient, Doctor, and Admin)
export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
    try {
        const response = await axios.post(`${API_URL}/auth/login`, {
            email: credentials.email,
            password: credentials.password || '',
        });
        const { data } = response.data;
        const userObj = {
            id: data.userId,
            email: data.email || credentials.email,
            displayName: data.displayName,
            role: data.role,
            createdAt: new Date().toISOString(),
        };
        localStorage.setItem('mediconnect_token', data.token);
        localStorage.setItem('mediconnect_user', JSON.stringify(userObj));
        return { token: data.token, user: userObj };
    }
    catch (err) {
        return rejectWithValue(err.response?.data?.error?.message || 'Login failed');
    }
});

// Async Thunk to fetch current user profile
export const fetchCurrentUser = createAsyncThunk('auth/fetchMe', async (_, { getState, rejectWithValue }) => {
    const token = getState().auth.token;
    if (!token)
        return rejectWithValue('No token found');
    try {
        const response = await axios.get(`${API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        return response.data.data;
    }
    catch (err) {
        localStorage.removeItem('mediconnect_token');
        localStorage.removeItem('mediconnect_user');
        return rejectWithValue(err.response?.data?.error?.message || 'Session expired');
    }
});

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.error = null;
            localStorage.removeItem('mediconnect_token');
            localStorage.removeItem('mediconnect_user');
        },
        clearError: (state) => {
            state.error = null;
        },
        setMockUser: (state, action) => {
            const token = `demo-token-for-${action.payload.role}-${action.payload.id}`;
            const user = {
                id: action.payload.id,
                email: action.payload.email,
                displayName: action.payload.displayName,
                role: action.payload.role,
                createdAt: new Date().toISOString(),
            };
            state.token = token;
            state.user = user;
            localStorage.setItem('mediconnect_token', token);
            localStorage.setItem('mediconnect_user', JSON.stringify(user));
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(registerUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(registerUser.fulfilled, (state, action) => {
                state.loading = false;
                if (action.payload?.token) {
                    state.token = action.payload.token;
                    state.user = action.payload.user;
                }
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.token = action.payload.token;
                state.user = action.payload.user;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(fetchCurrentUser.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchCurrentUser.fulfilled, (state, action) => {
                state.loading = false;
                state.user = action.payload;
            })
            .addCase(fetchCurrentUser.rejected, (state, action) => {
                state.loading = false;
                state.user = null;
                state.token = null;
                state.error = action.payload;
            });
    },
});

export const { logout, clearError, setMockUser } = authSlice.actions;
export default authSlice.reducer;
