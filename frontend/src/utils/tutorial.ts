const STORAGE_KEY = "gaming-hub-tutorial-done"

export const isTutorialDone = () => localStorage.getItem(STORAGE_KEY) !== null

export const markTutorialDone = () => localStorage.setItem(STORAGE_KEY, "1")
