export function createTtlCache() {
    const entries = new Map()
    const inFlight = new Map()

    return {
        async getOrSet(key, ttlMs, loader) {
            const now = Date.now()
            const cached = entries.get(key)

            if (cached && cached.expiresAt > now) {
                return cached.value
            }

            if (inFlight.has(key)) {
                return inFlight.get(key)
            }

            const promise = Promise.resolve()
                .then(loader)
                .then((value) => {
                    entries.set(key, {
                        value,
                        expiresAt: Date.now() + ttlMs
                    })
                    return value
                })
                .finally(() => {
                    inFlight.delete(key)
                })

            inFlight.set(key, promise)
            return promise
        }
    }
}
