import express from 'express'
import {
    getVideoConcurrentViewerDetails,
    getVideoLikeDetails
} from '../services/video-service.js'

const router = express.Router()

// Get like count for a video
router.get('/likes/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params
        const details = await getVideoLikeDetails(videoId)

        if (!details) {
            return res.status(404).json({ error: 'Video not found or like count unavailable' })
        }

        res.json({
            videoId,
            likeCount: details.likeCount,
            liveEnded: details.liveEnded,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error fetching video like count:', error)
        res.status(500).json({ error: 'Failed to fetch video like count' })
    }
})

// Get concurrent viewer count for a live video
router.get('/concurrent-viewers/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params
        const details = await getVideoConcurrentViewerDetails(videoId)

        if (!details) {
            return res.status(404).json({ error: 'Video not found or concurrent viewers unavailable' })
        }

        res.json({
            videoId,
            concurrentViewers: details.concurrentViewers,
            liveEnded: details.liveEnded,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error fetching concurrent viewer count:', error)
        res.status(500).json({ error: 'Failed to fetch concurrent viewer count' })
    }
})

export default router
