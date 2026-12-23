set -x
P=com.kelimeokur.app
try() {
  adb logcat -c
  adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
  sleep 25
  echo "=== $1: pid=$(adb shell pidof $P)"
  adb logcat -d | grep -E "AndroidRuntime|ReactNativeJS|FATAL|libc    |DEBUG   " | head -80
  adb shell am force-stop $P
}
adb install -r v5.apk && try temiz-kurulum
adb uninstall $P
adb install -r v3.apk && try eski-surum
adb install -r v5.apk && try guncelleme
