import { Component } from '@geajs/core'
import { createElement, Eye } from 'lucide'
import { getAppConfig } from '../config.js'
import { router } from '../router.js'
import { createYouTubeChannelApi } from '../services/youtube-channel-api.js'
import { createYouTubeVideoApi } from '../services/youtube-video-api.js'
import { formatCount } from '../utils/format-count.js'
import { createLiveStreamController } from '../utils/live-stream-controller.js'
import { getQueryParam, resolveUpdateIntervalMs } from '../utils/query.js'
import { normalizeTheme } from '../utils/theme.js'

export default class YouTubeConcurrentViewersWidget extends Component {
    viewerCount = '--'
    error = ''
    theme = 'dark'
    iconEl = null

    created(props) {
        const config = getAppConfig()
        this.targetId = props?.targetId || props?.videoId || router.params.targetId || router.params.videoId || ''
        this.formatType = getQueryParam(router.query, 'format') || null
        this.theme = normalizeTheme(getQueryParam(router.query, 'theme'))
        this.channelApi = createYouTubeChannelApi(config.apiUrl)
        this.videoApi = createYouTubeVideoApi(config.apiUrl)

        const updateIntervalMs = resolveUpdateIntervalMs(
            getQueryParam(router.query, 'interval'),
            config.defaultUpdateIntervalMs,
            config.minUpdateIntervalMs
        )

        this.liveController = createLiveStreamController({
            targetId: this.targetId,
            channelApi: this.channelApi,
            liveCheckIntervalMs: config.liveCheckIntervalMs,
            metricIntervalMs: updateIntervalMs,
            onFetchMetric: (videoId) => this.updateConcurrentViewers(videoId),
            onOffline: () => this.resetToOffline(),
            onError: (message) => {
                this.error = message
            }
        })

        this.liveController.start()
    }

    onAfterRender() {
        if (this.iconEl && !this.iconEl.hasChildNodes()) {
            const icon = createElement(Eye, {
                class: 'metric-icon',
                'aria-hidden': 'true',
                width: 21,
                height: 21,
                'stroke-width': 2.3
            })
            this.iconEl.append(icon)
        }
    }

    resetToOffline() {
        this.error = ''
        this.viewerCount = '--'
    }

    async updateConcurrentViewers(videoId) {
        try {
            this.error = ''
            const data = await this.videoApi.getConcurrentViewers(videoId)

            if (data.liveEnded) {
                this.viewerCount = '--'
                return { liveEnded: true }
            }

            this.viewerCount = formatCount(data.concurrentViewers, this.formatType)
            return { liveEnded: false }
        } catch (error) {
            this.error = error.message || 'Failed to fetch concurrent viewers'
            return { liveEnded: false }
        }
    }

    dispose() {
        if (this.liveController) {
            this.liveController.dispose()
            this.liveController = null
        }
        super.dispose()
    }

    template() {
        return (
            <section
                class="youtube-widget youtube-metric-wrapper"
                data-theme={this.theme}
                aria-label="Concurrent viewers"
                aria-live="polite"
            >
                <div class="video-metric-widget youtube-concurrent-viewers-widget">
                    <span class="metric-icon-wrapper" ref={this.iconEl}></span>
                    <span class="metric-count">{this.viewerCount}</span>
                </div>
                {this.error && <p class="error-message">{this.error}</p>}
            </section>
        )
    }
}
