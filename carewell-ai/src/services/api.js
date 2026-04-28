const API_URL = 'http://localhost:5001/api';

export const loginUser = async (email, password) => {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    if (!response.ok) throw new Error('Login failed');
    return await response.json();
};

export const signupUser = async (userData) => {
    const response = await fetch(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
    });
    if (!response.ok) throw new Error('Signup failed');
    return await response.json();
};

export const verifyOTPUser = async (email, otp) => {
    const response = await fetch(`${API_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'OTP verification failed');
    }
    return await response.json();
};

export const resendOTPUser = async (email) => {
    const response = await fetch(`${API_URL}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to resend OTP');
    }
    return await response.json();
};

export const getProfile = async (userId) => {
    const response = await fetch(`${API_URL}/profile?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch profile');
    return await response.json();
};

export const updateProfile = async (userId, profileData) => {
    const response = await fetch(`${API_URL}/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...profileData }),
    });
    if (!response.ok) throw new Error('Profile update failed');
    return await response.json();
};

export const getRecommendation = async (data) => {
    try {
        const response = await fetch(`${API_URL}/recommend`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            throw new Error('Failed to fetch recommendation');
        }

        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

export const getPlan = async (userId) => {
    try {
        const response = await fetch(`${API_URL}/plan?userId=${userId}`);
        if (!response.ok) {
            if (response.status === 404) return null; // Plan not found
            throw new Error('Failed to fetch plan');
        }
        const data = await response.json();
        return data; // Returns plan object or null
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
};

export const getStats = async (userId) => {
    const response = await fetch(`${API_URL}/stats?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch stats');
    return await response.json();
};

export const getWeeklyStats = async (userId) => {
    const response = await fetch(`${API_URL}/stats/weekly?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch weekly stats');
    return await response.json();
};

export const updateStats = async (data) => {
    const response = await fetch(`${API_URL}/stats/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update stats');
    return await response.json();
};

// --- Wellness API ---

export const logWellness = async (userId, moodScore, note, activityType = 'mood_check', extras = {}) => {
    const response = await fetch(`${API_URL}/wellness/log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, moodScore, note, activityType, ...extras }),
    });
    if (!response.ok) throw new Error('Failed to log wellness activity');
    return await response.json();
};

export const getWellnessHistory = async (userId) => {
    const response = await fetch(`${API_URL}/wellness/history?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch wellness history');
    return await response.json();
};

export const sendWellnessChat = async (userId, message, history = []) => {
    const response = await fetch(`${API_URL}/wellness/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, message, history }),
    });
    if (!response.ok) throw new Error('Failed to get chat response');
    return await response.json();
};

export const getWellnessStats = async (userId) => {
    const response = await fetch(`${API_URL}/wellness/stats?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch wellness stats');
    return await response.json();
};

// --- Nutrition API ---

export const getNutritionPlan = async (data) => {
    const response = await fetch(`${API_URL}/nutrition/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to get nutrition plan');
    return await response.json();
};

export const getNutritionFoods = async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/nutrition/foods?${query}`);
    if (!response.ok) throw new Error('Failed to get foods');
    return await response.json();
};
