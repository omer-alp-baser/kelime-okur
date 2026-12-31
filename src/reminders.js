// Yedek hatırlatması: kaybedilecek bir şey birikmişse ve iki haftadır yedek alınmadıysa
const DAY = 86400000;
export const needsBackup = (prefs, words, books, now = Date.now()) =>
  !prefs.backupDir && (words >= 10 || books >= 2)
  && now - Math.max(prefs.savedAt || 0, prefs.backupAsked || 0) > 14 * DAY;
