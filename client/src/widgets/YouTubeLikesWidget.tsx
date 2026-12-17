import { Component } from '@geajs/core'
import { createElement, ThumbsUp } from 'lucide'
import { getAppConfig } from '../config.js'
import { router } from '../router.js'
import { createYouTubeChannelApi } from '../services/youtube-channel-api.js'
import { createYouTubeVideoApi } from '../services/youtube-video-api.js'
import { createConfettiController } from '../utils/confetti.js'
import { formatCount } from '../utils/format-count.js'
import { findHighestReachedGoal, findNextGoal, parseGoals } from '../utils/goals.js'
import { createLiveStreamController } from '../utils/live-stream-controller.js'
import { getQueryParam, resolveUpdateIntervalMs } from '../utils/query.js'
import { normalizeTheme } from '../utils/theme.js'
import { isYouTubeChannelId } from '../utils/youtube-id.js'

const GOAL_HOLD_MS = 60_000
const DELTA_SWAP_DELAY_MS = 320
const DELTA_DISPLAY_MS = 1350
const IDLE_NUDGE_DELAY_MS = 10_000

export default class YouTubeLikesWidget extends Component {
    likeCount = '--'
    goalSuffix = ''
    deltaText = ''
    hasGoals = false
    goalReached = 'false'
    error = ''
    theme = 'dark'

    cardEl = null
    iconEl = null
    iconSvgSlotEl = null
    rippleEl = null
    progressFillEl = null

    created(props) {
        const config = getAppConfig()
        this.targetId = props?.targetId || props?.videoId || router.params.targetId || router.params.videoId || ''
        this.isChannelMode = isYouTubeChannelId(this.targetId)
        this.formatType = getQueryParam(router.query, 'format') || null
        this.theme = normalizeTheme(getQueryParam(router.query, 'theme'))
        this.goals = parseGoals(router.query.goals)
        this.hasGoals = this.goals.length > 0
        this.channelApi = createYouTubeChannelApi(config.apiUrl)
        this.videoApi = createYouTubeVideoApi(config.apiUrl)
        this.confetti = createConfettiController()

        this.activeGoal = null
        this.celebratingGoal = null
        this.lastCelebratedGoal = null
        this.previousNumericCount = null
        this.currentNumericCount = null
        this.progressPercent = 0

        this.goalHoldTimeoutId = null
        this.deltaSwapTimeoutId = null
        this.deltaHideTimeoutId = null
        this.nudgeTimeoutId = null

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
            onFetchMetric: (videoId) => this.updateLikeCount(videoId),
            onOffline: () => this.resetToOffline(),
            onError: (message) => {
                this.error = message
            }
        })

        this.liveController.start()
    }

    onAfterRender() {
        if (this.iconSvgSlotEl && !this.iconSvgSlotEl.hasChildNodes()) {
            const icon = createElement(ThumbsUp, {
                class: 'metric-icon',
                'aria-hidden': 'true',
                width: 20,
                height: 20,
                'stroke-width': 2.3
            })
            this.iconSvgSlotEl.append(icon)
        }

        if (this.progressFillEl) {
            this.progressFillEl.style.width = `${this.progressPercent}%`
        }
    }

    resetToOffline() {
        if (this.goalHoldTimeoutId) {
            clearTimeout(this.goalHoldTimeoutId)
            this.goalHoldTimeoutId = null
        }
        this.clearDeltaTimers()
        this.clearNudgeTimers()
        this.confetti.clearPendingBursts()

        this.error = ''
        this.likeCount = '--'
        this.goalSuffix = ''
        this.goalReached = 'false'
        this.activeGoal = null
        this.celebratingGoal = null
        this.lastCelebratedGoal = null
        this.previousNumericCount = null
        this.currentNumericCount = null
        this.progressPercent = 0

        if (this.progressFillEl) {
            this.progressFillEl.style.width = '0%'
        }
    }

    syncGoalDisplay(numericCount) {
        if (!this.hasGoals) {
            this.goalSuffix = ''
            this.goalReached = 'false'
            this.progressPercent = 0
            return
        }

        const displayGoal = this.celebratingGoal ?? this.activeGoal
        if (!displayGoal) {
            this.goalSuffix = ''
            this.goalReached = 'false'
            this.progressPercent = 0
            return
        }

        const formattedGoal = formatCount(displayGoal, this.formatType)
        this.goalSuffix = `\u00a0/ ${formattedGoal}`

        const reached = this.celebratingGoal !== null || numericCount >= displayGoal
        this.goalReached = reached ? 'true' : 'false'
        this.progressPercent = Math.min(100, Math.max(0, Math.round((numericCount / displayGoal) * 100)))

        if (this.progressFillEl) {
            this.progressFillEl.style.width = `${this.progressPercent}%`
        }
    }

    clearNudgeTimers() {
        if (this.nudgeTimeoutId) {
            clearTimeout(this.nudgeTimeoutId)
            this.nudgeTimeoutId = null
        }
        if (this.cardEl) {
            this.cardEl.classList.remove('nudging')
        }
    }

    clearDeltaTimers() {
        if (this.deltaSwapTimeoutId) {
            clearTimeout(this.deltaSwapTimeoutId)
            this.deltaSwapTimeoutId = null
        }
        if (this.deltaHideTimeoutId) {
            clearTimeout(this.deltaHideTimeoutId)
            this.deltaHideTimeoutId = null
        }
        if (this.cardEl) {
            this.cardEl.classList.remove('showing-delta')
        }
    }

    triggerNudgeOnce() {
        if (!this.cardEl) return
        this.cardEl.classList.remove('nudging')
        void this.cardEl.offsetWidth
        this.cardEl.classList.add('nudging')
    }

    startIdleNudgeCycle() {
        this.clearNudgeTimers()
        this.triggerNudgeOnce()
        this.nudgeTimeoutId = setTimeout(() => {
            this.nudgeTimeoutId = null
            if (this.celebratingGoal === null) {
                this.triggerNudgeOnce()
            }
        }, IDLE_NUDGE_DELAY_MS)
    }

    triggerGoalCelebration(reachedGoal) {
        const finalGoal = this.goals[this.goals.length - 1]
        const isFinalGoal = reachedGoal === finalGoal

        this.celebratingGoal = reachedGoal
        this.lastCelebratedGoal = reachedGoal
        this.syncGoalDisplay(this.currentNumericCount ?? reachedGoal)

        if (this.cardEl) {
            this.cardEl.classList.remove('celebrating')
            void this.cardEl.offsetWidth
            this.cardEl.classList.add('celebrating')
            this.confetti.burstFromElement(this.cardEl, { isFinalGoal })
        }

        if (this.goalHoldTimeoutId) {
            clearTimeout(this.goalHoldTimeoutId)
        }

        this.goalHoldTimeoutId = setTimeout(() => {
            this.goalHoldTimeoutId = null
            this.celebratingGoal = null
            const latestCount = this.currentNumericCount ?? reachedGoal
            const nextGoal = findNextGoal(this.goals, latestCount)
            this.activeGoal = nextGoal !== null ? nextGoal : finalGoal
            this.syncGoalDisplay(latestCount)
        }, GOAL_HOLD_MS)
    }

    playIncreaseAnimation(diff, nextNumericCount) {
        this.clearDeltaTimers()
        this.deltaText = `+${formatCount(diff, this.formatType)}`

        if (this.iconEl) {
            this.iconEl.classList.remove('icon-pop')
            void this.iconEl.offsetWidth
            this.iconEl.classList.add('icon-pop')
        }

        if (this.rippleEl) {
            this.rippleEl.classList.remove('active')
            void this.rippleEl.offsetWidth
            this.rippleEl.classList.add('active')
        }

        if (this.cardEl) {
            this.cardEl.classList.add('showing-delta')
        }

        this.deltaSwapTimeoutId = setTimeout(() => {
            this.deltaSwapTimeoutId = null
            this.likeCount = formatCount(nextNumericCount, this.formatType)
        }, DELTA_SWAP_DELAY_MS)

        this.deltaHideTimeoutId = setTimeout(() => {
            this.deltaHideTimeoutId = null
            if (this.cardEl) {
                this.cardEl.classList.remove('showing-delta')
            }
        }, DELTA_DISPLAY_MS)
    }

    async updateLikeCount(videoId) {
        try {
            this.error = ''
            const data = await this.videoApi.getLikes(videoId)

            if (this.isChannelMode && data.liveEnded) {
                return { liveEnded: true }
            }

            const numericCount = Number(data.likeCount)
            if (!Number.isFinite(numericCount)) {
                this.likeCount = '--'
                return { liveEnded: false }
            }

            const isFirstLoad = this.previousNumericCount === null
            const diff = isFirstLoad ? 0 : numericCount - this.previousNumericCount
            this.currentNumericCount = numericCount

            if (isFirstLoad) {
                if (this.hasGoals) {
                    const nextGoal = findNextGoal(this.goals, numericCount)
                    const finalGoal = this.goals[this.goals.length - 1]
                    this.activeGoal = nextGoal !== null ? nextGoal : finalGoal
                    if (nextGoal === null) {
                        this.lastCelebratedGoal = finalGoal
                    }
                }
                this.likeCount = formatCount(numericCount, this.formatType)
                this.syncGoalDisplay(numericCount)
                this.previousNumericCount = numericCount
                return { liveEnded: false }
            }

            if (diff > 0) {
                this.clearNudgeTimers()

                if (this.hasGoals && this.celebratingGoal === null && this.activeGoal !== null) {
                    const highestReached = findHighestReachedGoal(this.goals, numericCount)
                    const shouldCelebrate = highestReached !== null
                        && numericCount >= this.activeGoal
                        && (this.lastCelebratedGoal === null || highestReached > this.lastCelebratedGoal)

                    if (shouldCelebrate) {
                        this.triggerGoalCelebration(highestReached)
                    } else {
                        this.syncGoalDisplay(numericCount)
                    }
                } else {
                    this.syncGoalDisplay(numericCount)
                }

                this.playIncreaseAnimation(diff, numericCount)
                this.previousNumericCount = numericCount
                return { liveEnded: false }
            }

            if (diff < 0) {
                this.clearDeltaTimers()
                this.likeCount = formatCount(numericCount, this.formatType)
                this.syncGoalDisplay(numericCount)
                this.previousNumericCount = numericCount
                return { liveEnded: false }
            }

            this.syncGoalDisplay(numericCount)
            if (this.celebratingGoal === null) {
                this.startIdleNudgeCycle()
            }

            return { liveEnded: false }
        } catch (error) {
            this.error = error.message || 'Failed to fetch like count'
            return { liveEnded: false }
        }
    }

    dispose() {
        if (this.liveController) {
            this.liveController.dispose()
            this.liveController = null
        }
        if (this.goalHoldTimeoutId) {
            clearTimeout(this.goalHoldTimeoutId)
            this.goalHoldTimeoutId = null
        }
        this.clearDeltaTimers()
        this.clearNudgeTimers()
        this.confetti.dispose()
        super.dispose()
    }

    template() {
        return (
            <section
                class="youtube-widget youtube-metric-wrapper youtube-likes-wrapper"
                data-theme={this.theme}
                aria-label="Video likes"
                aria-live="polite"
            >
                <div
                    class="video-metric-widget youtube-likes-widget"
                    data-goal-reached={this.goalReached}
                    ref={this.cardEl}
                >
                    <div class="chip-bg-clip">
                        {this.hasGoals && (
                            <div class="goal-progress">
                                <div class="goal-progress-fill" ref={this.progressFillEl}></div>
                            </div>
                        )}
                    </div>
                    <span class="metric-icon-wrapper" ref={this.iconEl}>
                        <span class="nudge-star s1" aria-hidden="true">✦</span>
                        <span class="nudge-star s2" aria-hidden="true">✦</span>
                        <span class="nudge-star s3" aria-hidden="true">✦</span>
                        <span class="sonar-ripple" ref={this.rippleEl} aria-hidden="true"></span>
                        <span class="metric-icon-svg" ref={this.iconSvgSlotEl}></span>
                    </span>
                    <span class="metric-count">
                        <span class="delta-viewport">
                            <span class="delta-reel">
                                <span class="delta-page">
                                    <span>{this.likeCount}</span>
                                    {this.hasGoals && (
                                        <span class="metric-goal-suffix">{this.goalSuffix}</span>
                                    )}
                                </span>
                                <span class="delta-page">
                                    <span class="delta-text">{this.deltaText}</span>
                                </span>
                            </span>
                        </span>
                    </span>
                </div>
                {this.error && <p class="error-message">{this.error}</p>}
            </section>
        )
    }
}
