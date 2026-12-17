import express from 'express'
import {
    getActiveLiveVideo,
    getChannelName,
    getChannelProfilePicture,
    getChannelSubscriberCount
} from '../services/channel-service.js'

const router = express.Router()

// Get active live video ID for a channel
router.get('/live/:channelId', async (req, res) => {
    try {
        const { channelId } = req.params
        const result = await getActiveLiveVideo(channelId)

        if (!result.channelFound) {
            return res.status(404).json({ error: 'Channel not found' })
        }

        res.json({
            channelId,
            live: Boolean(result.videoId),
            videoId: result.videoId,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error checking active live video:', error)
        res.status(500).json({ error: 'Failed to check active live video' })
    }
})

// Get subscriber count for a channel
router.get('/subscribers/:channelId', async (req, res) => {
    try {
        const { channelId } = req.params
        const subscriberCount = await getChannelSubscriberCount(channelId)

        if (subscriberCount === null) {
            return res.status(404).json({ error: 'Channel not found' })
        }

        res.json({
            channelId,
            subscriberCount,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error fetching subscriber count:', error.message)
        console.error('Full error:', error)
        res.status(500).json({ error: 'Failed to fetch subscriber count' })
    }
})

// Get channel name
router.get('/name/:channelId', async (req, res) => {
    try {
        const { channelId } = req.params
        const channelName = await getChannelName(channelId)

        if (!channelName) {
            return res.status(404).json({ error: 'Channel not found' })
        }

        res.json({
            channelId,
            channelName,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error fetching channel name:', error)
        res.status(500).json({ error: 'Failed to fetch channel name' })
    }
})

// Get channel profile picture
router.get('/picture/:channelId', async (req, res) => {
    try {
        const { channelId } = req.params
        const profilePicture = await getChannelProfilePicture(channelId)

        if (!profilePicture) {
            return res.status(404).json({ error: 'Channel not found' })
        }

        res.json({
            channelId,
            profilePicture,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Error fetching profile picture:', error)
        res.status(500).json({ error: 'Failed to fetch profile picture' })
    }
})

export default router
