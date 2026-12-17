const CHANNEL_ID_PATTERN = /^UC[A-Za-z0-9_-]{22}$/

export function isYouTubeChannelId(value) {
    return typeof value === 'string' && CHANNEL_ID_PATTERN.test(value)
}
