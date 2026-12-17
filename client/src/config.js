export function getAppConfig() {
    return {
        apiUrl: window.ENV?.API_URL || import.meta.env.VITE_API_URL || 'http://localhost:3000',
        defaultUpdateIntervalMs: 60_000,
        minUpdateIntervalMs: 5_000,
        liveCheckIntervalMs: 180_000
    }
}
