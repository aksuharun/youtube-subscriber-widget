function getRequiredEnvVar(name) {
    const value = process.env[name]

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`)
    }

    return value
}

function getPositiveIntEnvVar(name, fallbackValue) {
    const rawValue = process.env[name]

    if (!rawValue) {
        return fallbackValue
    }

    const parsedValue = Number.parseInt(rawValue, 10)
    return Number.isNaN(parsedValue) || parsedValue <= 0 ? fallbackValue : parsedValue
}

const config = Object.freeze({
    port: getPositiveIntEnvVar('PORT', 3000),
    youtubeApiKey: getRequiredEnvVar('YOUTUBE_API_KEY'),
    cacheTtlMs: getPositiveIntEnvVar('CACHE_TTL_MS', 60_000),
    metadataCacheTtlMs: getPositiveIntEnvVar('METADATA_CACHE_TTL_MS', 3_600_000),
    liveCheckCacheTtlMs: getPositiveIntEnvVar('LIVE_CHECK_CACHE_TTL_MS', 180_000)
})

export default config
