async function fetchChannelData(apiUrl, channelId, path) {
    const response = await fetch(`${apiUrl}/api/channel/${path}/${channelId}`)
    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.error)
    }

    return data
}

export function createYouTubeChannelApi(apiUrl) {
    return {
        getName(channelId) {
            return fetchChannelData(apiUrl, channelId, 'name')
        },
        getPicture(channelId) {
            return fetchChannelData(apiUrl, channelId, 'picture')
        },
        getSubscribers(channelId) {
            return fetchChannelData(apiUrl, channelId, 'subscribers')
        },
        getActiveLiveVideo(channelId) {
            return fetchChannelData(apiUrl, channelId, 'live')
        }
    }
}
