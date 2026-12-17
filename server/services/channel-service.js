import config from '../config.js'
import { createTtlCache } from './cache.js'
import youtubeClient from './youtube-client.js'

const channelCache = createTtlCache()
const LIVE_CHECK_MAX_RESULTS = 15

async function getChannel(channelId, part, ttlMs) {
    return channelCache.getOrSet(`channel:${part}:${channelId}`, ttlMs, async () => {
        const response = await youtubeClient.channels.list({
            part,
            id: channelId
        })

        return response.data.items?.[0] || null
    })
}

async function getChannelMetadata(channelId) {
    return getChannel(channelId, 'snippet,contentDetails', config.metadataCacheTtlMs)
}

export async function getChannelSubscriberCount(channelId) {
    const channel = await getChannel(channelId, 'statistics', config.cacheTtlMs)
    const subscriberCount = channel?.statistics?.subscriberCount

    if (!channel || subscriberCount === undefined) {
        return null
    }

    return Number.parseInt(subscriberCount, 10)
}

export async function getChannelName(channelId) {
    const channel = await getChannelMetadata(channelId)

    return channel?.snippet?.title || null
}

export async function getChannelProfilePicture(channelId) {
    const channel = await getChannelMetadata(channelId)

    return channel?.snippet?.thumbnails?.default?.url || null
}

export async function getActiveLiveVideo(channelId) {
    return channelCache.getOrSet(`channel:live:${channelId}`, config.liveCheckCacheTtlMs, async () => {
        const channel = await getChannelMetadata(channelId)

        if (!channel) {
            return { channelFound: false, videoId: null }
        }

        const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads
        if (!uploadsPlaylistId) {
            return { channelFound: true, videoId: null }
        }

        let playlistItems = []
        try {
            const playlistResponse = await youtubeClient.playlistItems.list({
                part: 'contentDetails',
                playlistId: uploadsPlaylistId,
                maxResults: LIVE_CHECK_MAX_RESULTS
            })
            playlistItems = playlistResponse.data.items || []
        } catch (error) {
            const status = error?.code || error?.response?.status
            if (status === 404) {
                return { channelFound: true, videoId: null }
            }
            throw error
        }

        const videoIds = playlistItems
            .map((item) => item?.contentDetails?.videoId)
            .filter(Boolean)

        if (videoIds.length === 0) {
            return { channelFound: true, videoId: null }
        }

        const videosResponse = await youtubeClient.videos.list({
            part: 'snippet,liveStreamingDetails',
            id: videoIds.join(',')
        })

        const videos = videosResponse.data.items || []
        const activeLive = videos.find((video) => {
            const isLive = video?.snippet?.liveBroadcastContent === 'live'
            const hasNotEnded = !video?.liveStreamingDetails?.actualEndTime
            return isLive && hasNotEnded
        })

        return {
            channelFound: true,
            videoId: activeLive?.id || null
        }
    })
}
