import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import authReducer from '../features/authSlice';
export const store = configureStore({
    reducer: {
        auth: authReducer,
    },
});
// Type-safe custom hooks
export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;
