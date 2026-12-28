import axios from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

if (!rawBaseUrl) {
    console.error(
        '[API Config] VITE_API_URL is not configured. In development, set it in .env.development (e.g. http://localhost:5002).'
    );
}

const API_BASE_URL = rawBaseUrl ? `${rawBaseUrl}/api` : '/api';

if (import.meta.env.DEV) {
    console.info(`[API Config] Using backend base URL: ${API_BASE_URL}`);
}

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000, // Prevent infinite loading spinners if a request stalls
    headers: {
        'Content-Type': 'application/json',
    },
});

const extractErrorMessage = (error, fallback) => {
    if (error.code === 'ECONNABORTED') {
        return 'Request timed out after 30 seconds. Please verify your local backend is running and try again.';
    }
    if (!error.response) {
        return `Cannot reach backend at ${API_BASE_URL}. Please ensure the backend server is running and CORS allows this origin.`;
    }
    return error.response?.data?.message || fallback;
};

export const predictColleges = async (data) => {
    try {
        const response = await api.post('/predict', data);
        return response.data;
    } catch (error) {
        throw extractErrorMessage(error, 'Failed to predict colleges.');
    }
};

export const getBranches = async () => {
    try {
        const response = await api.get('/predict/branches');
        return response.data;
    } catch (error) {
        throw extractErrorMessage(error, 'Failed to fetch branches.');
    }
};

export const generateCompleteCollegeList = async (data) => {
    try {
        const response = await api.post('/generate-complete-college-list', data);
        return response.data;
    } catch (error) {
        throw extractErrorMessage(error, 'Failed to generate college list.');
    }
};

export const searchColleges = async (params) => {
    try {
        const response = await api.get('/colleges/search', { params });
        return response.data;
    } catch (error) {
        throw extractErrorMessage(error, 'Failed to search colleges.');
    }
};

export default api;
