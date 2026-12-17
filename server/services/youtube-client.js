import { google } from 'googleapis'
import config from '../config.js'

const youtubeClient = google.youtube({
    version: 'v3',
    auth: config.youtubeApiKey
})

export default youtubeClient
