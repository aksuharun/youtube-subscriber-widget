export function parseGoals(rawGoals) {
    if (rawGoals === undefined || rawGoals === null || rawGoals === '') {
        return []
    }

    const parts = Array.isArray(rawGoals)
        ? rawGoals.flatMap((entry) => String(entry).split(','))
        : String(rawGoals).split(',')

    const unique = new Set()

    for (const part of parts) {
        const trimmed = part.trim()
        if (!trimmed) continue
        const parsed = Number(trimmed)
        if (Number.isInteger(parsed) && parsed > 0) {
            unique.add(parsed)
        }
    }

    return Array.from(unique).sort((a, b) => a - b)
}

export function findNextGoal(goals, currentCount) {
    if (!Array.isArray(goals) || goals.length === 0) {
        return null
    }

    const numericCount = Number(currentCount)
    const next = goals.find((goal) => goal > numericCount)
    return next !== undefined ? next : null
}

export function findHighestReachedGoal(goals, currentCount) {
    if (!Array.isArray(goals) || goals.length === 0) {
        return null
    }

    const numericCount = Number(currentCount)
    let highest = null

    for (const goal of goals) {
        if (goal <= numericCount) {
            highest = goal
        } else {
            break
        }
    }

    return highest
}
