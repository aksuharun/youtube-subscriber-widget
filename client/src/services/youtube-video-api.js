async function fetchVideoData(apiUrl, videoId, path) {
    const response = await fetch(`${apiUrl}/api/video/${path}/${videoId}`)
    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.error)
    }

    return data
}

export function createYouTubeVideoApi(apiUrl) {
    return {
        getConcurrentViewers(videoId) {
            return fetchVideoData(apiUrl, videoId, 'concurrent-viewers')
        },
        getLikes(videoId) {
            return fetchVideoData(apiUrl, videoId, 'likes')
        }
    }
}
