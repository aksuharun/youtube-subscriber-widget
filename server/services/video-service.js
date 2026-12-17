import config from '../config.js'
import { createTtlCache } from './cache.js'
import youtubeClient from './youtube-client.js'

const videoCache = createTtlCache()

async function getVideo(videoId) {
    return videoCache.getOrSet(`video:${videoId}`, config.cacheTtlMs, async () => {
        const response = await youtubeClient.videos.list({
            part: 'statistics,liveStreamingDetails',
            id: videoId
        })

        return response.data.items?.[0] || null
    })
}

function isLiveStreamEnded(video) {
    return Boolean(video?.liveStreamingDetails?.actualEndTime)
}

export async function getVideoLikeDetails(videoId) {
    const video = await getVideo(videoId)
    const likeCount = video?.statistics?.likeCount

    if (!video || likeCount === undefined) {
        return null
    }

    return {
        likeCount: Number.parseInt(likeCount, 10),
        liveEnded: isLiveStreamEnded(video)
    }
}

export async function getVideoConcurrentViewerDetails(videoId) {
    const video = await getVideo(videoId)

    if (!video || !video.liveStreamingDetails) {
        return null
    }

    const liveEnded = isLiveStreamEnded(video)
    const concurrentViewers = video.liveStreamingDetails.concurrentViewers

    if (liveEnded) {
        return {
            concurrentViewers: null,
            liveEnded: true
        }
    }

    if (concurrentViewers === undefined) {
        if (video.liveStreamingDetails.actualStartTime) {
            return {
                concurrentViewers: 0,
                liveEnded: false
            }
        }
        return null
    }

    return {
        concurrentViewers: Number.parseInt(concurrentViewers, 10),
        liveEnded: false
    }
}
