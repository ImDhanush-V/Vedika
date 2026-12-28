// API Configuration
const isDevelopment = import.meta.env.MODE === 'development';

export const config = {
    apiUrl: import.meta.env.VITE_API_URL || (isDevelopment
        ? 'http://localhost:5000/api'
        : 'https://vedika-ayurveda-api.onrender.com/api'),

    frontendUrl: import.meta.env.VITE_FRONTEND_URL || (isDevelopment
        ? 'http://localhost:5173'
        : 'https://vedikaayurveda.in'),
};

export const API_URL = config.apiUrl;
export const FRONTEND_URL = config.frontendUrl;
