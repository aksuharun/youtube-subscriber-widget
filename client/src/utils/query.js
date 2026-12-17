export function getQueryParam(query, key) {
    const value = query[key]
    return Array.isArray(value) ? value[0] : value
}

export function resolveUpdateIntervalMs(rawSeconds, defaultMs, minMs) {
    if (rawSeconds === undefined || rawSeconds === null || rawSeconds === '') {
        return defaultMs
    }

    const parsedSeconds = Number(rawSeconds)

    if (!Number.isFinite(parsedSeconds) || parsedSeconds <= 0) {
        return defaultMs
    }

    return Math.max(Math.round(parsedSeconds * 1000), minMs)
}
