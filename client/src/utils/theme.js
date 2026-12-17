const allowedThemes = ['dark', 'light', 'transparent']

export function normalizeTheme(theme) {
    return allowedThemes.includes(theme) ? theme : 'dark'
}
