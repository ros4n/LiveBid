import axios from 'axios';

// Shared HTTP client for all API calls
// Uses HttpOnly cookies for JWT auth - no token storage in JS
const client = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    // baseURL: "http://localhost:8000/api/",
    withCredentials: true,  // Essential for sending cookies automatically
    headers: {
        'Content-Type': 'application/json',
    },
});

// CSRF double-submit token. The backend sets a csrftoken cookie and rejects
// unsafe methods (POST/PUT/PATCH/DELETE) that don't echo it back in the
// X-CSRFToken header - but the frontend and backend are different origins,
// so JS here can never read that cookie via document.cookie. The backend
// hands the value over directly in login/profile response bodies instead;
// we cache it in memory (cleared on reload, like the JWT itself) and attach
// it to every state-changing request.
let csrfToken = null;

client.interceptors.request.use((config) => {
    const method = (config.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method) && csrfToken) {
        config.headers['X-CSRFToken'] = csrfToken;
    }
    return config;
});

// The access cookie lasts 20 minutes and the refresh cookie 10 days. On a 401,
// renew the session once and replay the request. Requests that fail together
// share one refresh call.
let refreshInFlight = null;
const NO_REFRESH = ['/login/', '/admin/login/', '/register/', '/logout/', '/token/refresh/'];

client.interceptors.response.use(
    (response) => {
        if (response.data?.csrf_token) {
            csrfToken = response.data.csrf_token;
        }
        return response;
    },
    async (error) => {
        const { config, response } = error;
        if (response?.status !== 401 || !config || config.retried || NO_REFRESH.includes(config.url)) {
            throw error;
        }
        try {
            refreshInFlight ??= client.post('/token/refresh/').finally(() => { refreshInFlight = null; });
            await refreshInFlight;
        } catch {
            throw error; // The session is really over; report the original 401
        }
        return client({ ...config, retried: true });
    }
);

const isPaginatedPayload = (payload) => {
    return Boolean(
        payload &&
        typeof payload === 'object' &&
        Array.isArray(payload.results) &&
        (Object.prototype.hasOwnProperty.call(payload, 'next') ||
            Object.prototype.hasOwnProperty.call(payload, 'count'))
    );
};

const getAllPaginated = async (url, config = {}) => {
    let requestUrl = url;
    let pageIndex = 0;
    let finalResponse = null;
    let mergedResults = [];

    while (requestUrl) {
        const response = await client.get(requestUrl, pageIndex === 0 ? config : undefined);
        finalResponse = response;
        const payload = response.data;

        if (!isPaginatedPayload(payload)) {
            return response;
        }

        mergedResults = mergedResults.concat(payload.results);
        requestUrl = payload.next || null;
        pageIndex += 1;

        if (pageIndex > 500) {
            throw new Error('Pagination limit exceeded while fetching API results.');
        }
    }

    return {
        ...finalResponse,
        data: mergedResults,
    };
};

// Auth endpoints
export const registerUser = (data) => client.post('/register/', data);  // { name, email, password }
export const loginUser = (data) => client.post('/login/', data);        // { email, password }
export const logoutUser = () => client.post('/logout/');                 // Clears cookies
export const loginAdmin = (data) => client.post('/admin/login/', data);
export const refreshToken = () => client.post('/token/refresh/');

// Protected endpoints (cookies sent automatically)
export const getProfile = () => client.get('/profile/');

// Auction endpoints (public)
// `filters` maps directly to backend query params: category_id, search, ordering, status (active list only)
export const getAuctions = (filters = {}) => getAllPaginated('/auctions/', { params: { page_size: 100, ...filters } });
export const getAuctionById = (id) => client.get(`/auctions/${id}/`);
export const getEndedAuctions = (filters = {}) => getAllPaginated('/auctions/ended/', { params: { page_size: 100, ...filters } });

// Admin auction endpoints (protected)
export const getAdminAuctions = () => getAllPaginated('/admin/auctions/', { params: { page_size: 100 } });
export const deleteAdminAuction = (id) => client.delete(`/admin/auctions/${id}/`);
export const closeExpiredAuctions = () => client.post('/admin/auctions/close-expired/');
export const getAdminStats = () => client.get('/admin/stats/');

// Admin user endpoints (protected)
export const getAdminUsers = () => getAllPaginated('/admin/users/', { params: { page_size: 100 } });
export const updateAdminUserBalance = (userId, balance) => client.patch(`/admin/users/${userId}/`, { balance });
export const deleteAdminUser = (userId) => client.delete(`/admin/users/${userId}/`);

// Bid endpoints (protected - requires login)
export const placeBid = (data) => client.post('/bids/place/', data);    // { auction_id, amount }

// Auction Registration endpoints
export const registerForAuction = (auctionId) => client.post(`/auctions/${auctionId}/register/`, {});
export const getRegisteredUsers = (auctionId) => client.get(`/auctions/${auctionId}/registered-users/`);

// User's bid for specific auction
export const getUserBidForAuction = (auctionId, userId) => client.get(`/auctions/${auctionId}/users/${userId}/`);

// Auction bid history
export const getAuctionBidHistory = (auctionId) => client.get(`/auctions/${auctionId}/bids/`);

// Auction creation endpoint
export const createAuction = (formData) => client.post('/create-auction/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
});

// MyBids
export const myBids = (id) => getAllPaginated(`/my-bids/${id}/`, { params: { page_size: 100 } });

// My Auctions (seller's auctions)
export const myAuctions = (id) => getAllPaginated(`/my-auctions/${id}/`, { params: { page_size: 100 } });
export const deleteMyAuction = (userId, auctionId) => client.delete(`/my-auctions/${userId}/`, { data: { auction_id: auctionId } });
export const updateMyAuction = (userId, auctionId, data) => client.patch(`/my-auctions/${userId}/`, { auction_id: auctionId, ...data });

// Won Items
export const winItems = (id) => getAllPaginated(`/win-items/${id}/`, { params: { page_size: 100 } });

// Watchlist ("Saved" auctions)
export const getWatchlist = (userId) => getAllPaginated(`/users/${userId}/watchlist/`, { params: { page_size: 100 } });
export const addToWatchlist = (auctionId) => client.post(`/auctions/${auctionId}/watch/`);
export const removeFromWatchlist = (auctionId) => client.delete(`/auctions/${auctionId}/watch/`);

// Notifications
export const getNotifications = (id, since) => {
    const params = since ? { since } : {};
    return client.get(`/notifications/${id}/`, { params });
};





// Media URL helper
const apiRoot = client.defaults.baseURL?.replace(/\/?api\/?$/, '') || import.meta.env.VITE_API_URL;

export const getMediaUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${apiRoot}${path.startsWith('/') ? '' : '/'}${path}`;
};

// Export client for use in other API modules
export default client;