type NativeStudyLock = { openStudyLock: () => void; enableStudyNotification: () => void; disableStudyNotification: () => void; enableAutoStudyLock: () => void; disableAutoStudyLock: () => void; isAutoStudyLockEnabled: () => boolean }
declare global { interface Window { Hannppyeom?: NativeStudyLock } }
export const nativeStudyLock = () => window.Hannppyeom
