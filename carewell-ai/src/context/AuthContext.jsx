import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, signupUser, verifyOTPUser, resendOTPUser } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const data = await loginUser(email, password);
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    const signup = async (userData) => {
        try {
            const data = await signupUser(userData);
            return data;
        } catch (error) {
            throw new Error(error.message || 'Signup failed');
        }
    };

    const verifyOTP = async (email, otp) => {
        try {
            const data = await verifyOTPUser(email, otp);
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            return { success: true };
        } catch (error) {
            throw new Error(error.message || 'OTP verification failed');
        }
    };

    const resendOTP = async (email) => {
        try {
            const data = await resendOTPUser(email);
            return { success: true, message: data.message };
        } catch (error) {
            throw new Error(error.message || 'Failed to resend OTP');
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
    };

    return (
        <AuthContext.Provider value={{ user, login, signup, logout, loading, verifyOTP, resendOTP }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
