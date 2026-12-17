import { isYouTubeChannelId } from './youtube-id.js'

export function createLiveStreamController({
    targetId,
    channelApi,
    liveCheckIntervalMs,
    metricIntervalMs,
    onFetchMetric,
    onOffline,
    onError
}) {
    const isChannelMode = isYouTubeChannelId(targetId)
    let activeVideoId = isChannelMode ? null : targetId
    let discoveryTimeoutId = null
    let metricIntervalId = null
    let disposed = false

    function clearDiscoveryTimer() {
        if (discoveryTimeoutId) {
            clearTimeout(discoveryTimeoutId)
            discoveryTimeoutId = null
        }
    }

    function clearMetricTimer() {
        if (metricIntervalId) {
            clearInterval(metricIntervalId)
            metricIntervalId = null
        }
    }

    function scheduleDiscoveryCheck() {
        clearDiscoveryTimer()
        if (disposed) return
        discoveryTimeoutId = setTimeout(() => {
            discoveryTimeoutId = null
            checkForActiveLiveStream()
        }, liveCheckIntervalMs)
    }

    async function pollMetric() {
        if (disposed || !activeVideoId) return

        const videoId = activeVideoId
        const result = await onFetchMetric(videoId)

        if (disposed || activeVideoId !== videoId) return

        if (isChannelMode && result?.liveEnded) {
            clearMetricTimer()
            activeVideoId = null
            onOffline()
            scheduleDiscoveryCheck()
        }
    }

    function startMetricPolling(videoId) {
        clearDiscoveryTimer()
        clearMetricTimer()
        activeVideoId = videoId
        pollMetric()
        metricIntervalId = setInterval(() => pollMetric(), metricIntervalMs)
    }

    async function checkForActiveLiveStream() {
        if (disposed) return

        try {
            const data = await channelApi.getActiveLiveVideo(targetId)
            if (disposed) return

            if (data.live && data.videoId) {
                startMetricPolling(data.videoId)
            } else {
                onOffline()
                scheduleDiscoveryCheck()
            }
        } catch (error) {
            if (disposed) return
            onError(error.message || 'Failed to check active live stream')
            scheduleDiscoveryCheck()
        }
    }

    function start() {
        if (!targetId) {
            onError('Please provide a channel ID or video ID')
            return
        }

        if (isChannelMode) {
            onOffline()
            checkForActiveLiveStream()
        } else {
            startMetricPolling(targetId)
        }
    }

    function dispose() {
        disposed = true
        clearDiscoveryTimer()
        clearMetricTimer()
        activeVideoId = null
    }

    return {
        start,
        dispose
    }
}
