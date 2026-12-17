import { Component } from '@geajs/core'
import { getAppConfig } from '../config.js'
import { router } from '../router.js'
import { createYouTubeChannelApi } from '../services/youtube-channel-api.js'
import { formatCount } from '../utils/format-count.js'
import { getQueryParam, resolveUpdateIntervalMs } from '../utils/query.js'
import { normalizeTheme } from '../utils/theme.js'

export default class YouTubeSubscribersWidget extends Component {
    channelName = 'Loading...'
    profilePicture = ''
    profilePictureAlt = 'Channel Picture'
    subscriberCountText = 'Loading subscribers...'
    error = ''
    theme = 'dark'

    created(props) {
        const config = getAppConfig()
        this.channelId = props?.channelId || router.params.channelId || ''
        this.formatType = getQueryParam(router.query, 'format') || null
        this.theme = normalizeTheme(getQueryParam(router.query, 'theme'))
        this.api = createYouTubeChannelApi(config.apiUrl)
        this.intervalId = null

        const updateIntervalMs = resolveUpdateIntervalMs(
            getQueryParam(router.query, 'interval'),
            config.defaultUpdateIntervalMs,
            config.minUpdateIntervalMs
        )

        if (!this.channelId) {
            this.error = 'Please provide a channel ID'
            return
        }

        this.initializeChannelInfo()
        this.intervalId = setInterval(() => this.updateSubscriberCount(), updateIntervalMs)
    }

    async updateSubscriberCount() {
        try {
            this.error = ''
            const data = await this.api.getSubscribers(this.channelId)
            const formatted = formatCount(data.subscriberCount, this.formatType)
            this.subscriberCountText = `${formatted} subscribers`
        } catch (error) {
            this.error = error.message || 'Failed to fetch subscriber count'
        }
    }

    async initializeChannelInfo() {
        try {
            this.error = ''
            const [nameData, pictureData] = await Promise.all([
                this.api.getName(this.channelId),
                this.api.getPicture(this.channelId)
            ])

            this.channelName = nameData.channelName
            this.profilePicture = pictureData.profilePicture
            this.profilePictureAlt = `${nameData.channelName}'s profile picture`

            await this.updateSubscriberCount()
        } catch (error) {
            this.error = error.message || 'Failed to fetch channel information'
        }
    }

    redirectToChannel() {
        if (this.channelId) {
            window.location.href = `https://www.youtube.com/channel/${this.channelId}`
        }
    }

    dispose() {
        if (this.intervalId) {
            clearInterval(this.intervalId)
            this.intervalId = null
        }
        super.dispose()
    }

    template() {
        return (
            <section class="youtube-widget youtube-subscribers-widget" data-theme={this.theme}>
                <div class="widget-container" click={this.redirectToChannel}>
                    <div class="channel-picture-wrapper">
                        <img
                            class="channel-picture"
                            src={this.profilePicture}
                            alt={this.profilePictureAlt}
                        />
                        <img
                            class="youtube-logo"
                            src="/assets/youtube_icon_red.png"
                            alt=""
                            aria-hidden="true"
                        />
                    </div>
                    <div class="channel-info">
                        <h1 class="channel-name">{this.channelName}</h1>
                        <p class="subscriber-count">{this.subscriberCountText}</p>
                    </div>
                </div>
                {this.error && <p class="error-message">{this.error}</p>}
            </section>
        )
    }
}
