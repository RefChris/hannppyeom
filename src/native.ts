type NativeStudyLock = { openStudyLock: () => void; enableStudyNotification: () => void; disableStudyNotification: () => void }
declare global { interface Window { Hannppyeom?: NativeStudyLock } }
export const nativeStudyLock = () => window.Hannppyeom
