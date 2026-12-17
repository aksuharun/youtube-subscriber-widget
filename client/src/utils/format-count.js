export function formatCount(count, formatType) {
    const numericCount = Number(count)

    if (!Number.isFinite(numericCount)) {
        return '--'
    }

    if (formatType === 'raw') {
        return numericCount.toLocaleString()
    }

    if (numericCount >= 1_000_000) {
        const compact = (numericCount / 1_000_000)
            .toFixed(2)
            .replace(/\.0+$/, '')
            .replace(/(\.\d*[1-9])0+$/, '$1')
        return `${compact}M`
    }

    if (numericCount >= 1_000) {
        const compact = (numericCount / 1_000)
            .toFixed(2)
            .replace(/\.0+$/, '')
            .replace(/(\.\d*[1-9])0+$/, '$1')
        return `${compact}K`
    }

    return numericCount.toString()
}
