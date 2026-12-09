import React from 'react';
import { useAppSelector } from '../store';
import { DashboardLayout } from './DashboardLayout';
import { PublicLayout } from './PublicLayout';

export const AdaptiveLayout = () => {
    const { user } = useAppSelector((state) => state.auth);
    return user ? <DashboardLayout /> : <PublicLayout />;
};
