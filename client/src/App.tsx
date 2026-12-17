import { Component, Outlet } from '@geajs/core'
import { router } from './router.js'
import RouteError from './components/RouteError.tsx'
import YouTubeConcurrentViewersWidget from './widgets/YouTubeConcurrentViewersWidget.tsx'
import YouTubeLikesWidget from './widgets/YouTubeLikesWidget.tsx'
import YouTubeSubscribersWidget from './widgets/YouTubeSubscribersWidget.tsx'

router.setRoutes({
    '/youtube/subscribers/:channelId': YouTubeSubscribersWidget,
    '/youtube/concurrent-viewers/:targetId': YouTubeConcurrentViewersWidget,
    '/youtube/likes/:targetId': YouTubeLikesWidget,
    '*': RouteError
})

export default class App extends Component {
    template() {
        return <Outlet />
    }
}
