import express from 'express'
import cors from 'cors'
import channelRoutes from './routes/channel.js'
import videoRoutes from './routes/video.js'
import config from './config.js'

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// API Routes
app.use('/api/channel', channelRoutes)
app.use('/api/video', videoRoutes)

// Error handling middleware
app.use((err, req, res, _next) => {
    console.error(err.stack)
    res.status(500).json({ error: 'Something broke!' })
})

app.listen(config.port, () => {
    console.log(`API server running at http://localhost:${config.port}`)
})
