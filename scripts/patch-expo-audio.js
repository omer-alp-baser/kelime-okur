// expo-audio'nun kilit ekranı oynatıcısına hız ve "sonraki bölüm" düğmelerini ekler (npm ci sonrası çalışır)
const fs = require('fs');
const dir = 'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/';

function patch(file, find, replace) {
  const text = fs.readFileSync(dir + file, 'utf8');
  if (text.includes(replace)) return;
  if (!text.includes(find)) throw new Error(`expo-audio yaması uygulanamadı: ${file}: ${find}`);
  fs.writeFileSync(dir + file, text.replace(find, () => replace));
}

patch('AudioControlsService.kt', '    session.setCustomLayout(mediaButtons)\n', `    if (playable is expo.modules.audio.AudioPlaylist) {
      val speed = playable.player.playbackParameters.speed
      mediaButtons.add(
        CommandButton.Builder(
          if (speed > 1.1f) CommandButton.ICON_PLAYBACK_SPEED_1_2
          else if (speed < 0.9f) CommandButton.ICON_PLAYBACK_SPEED_0_8
          else CommandButton.ICON_PLAYBACK_SPEED_1_0
        )
          .setDisplayName("Hız")
          .setSessionCommand(SessionCommand(ACTION_SPEED, Bundle.EMPTY))
          .setSlots(CommandButton.SLOT_BACK_SECONDARY, CommandButton.SLOT_OVERFLOW)
          .build()
      )
      mediaButtons.add(
        CommandButton.Builder(CommandButton.ICON_NEXT)
          .setDisplayName("Sonraki bölüm")
          .setSessionCommand(SessionCommand(ACTION_NEXT_TRACK, Bundle.EMPTY))
          .setSlots(CommandButton.SLOT_FORWARD_SECONDARY, CommandButton.SLOT_OVERFLOW)
          .build()
      )
    }

    session.setCustomLayout(mediaButtons)
`);
patch('AudioControlsService.kt', '  fun seekForward() {\n    currentPlayable', `  fun cycleSpeed() {
    val playlist = currentPlayable as? expo.modules.audio.AudioPlaylist ?: return
    val speed = playlist.player.playbackParameters.speed
    playlist.setPlaybackRate(if (speed > 1.1f) 0.8f else if (speed < 0.9f) 1f else 1.25f)
  }

  fun seekForward() {
    currentPlayable`);
patch('AudioControlsService.kt', '      override fun onPlaybackStateChanged(playbackState: Int) {\n', `      override fun onPlaybackParametersChanged(playbackParameters: androidx.media3.common.PlaybackParameters) {
        updateSessionCustomLayout(playable.player.isPlaying)
      }

      override fun onPlaybackStateChanged(playbackState: Int) {
`);
patch('AudioControlsService.kt', '    const val ACTION_SEEK_FORWARD =', '    const val ACTION_SPEED = "expo.modules.audio.action.SPEED"\n    const val ACTION_SEEK_FORWARD =');
patch('AudioMediaSessionCallback.kt', '        .apply {\n          if (service.supportsPreviousTrack()) {\n            add(SessionCommand(', '        .add(SessionCommand(AudioControlsService.ACTION_SPEED, Bundle.EMPTY))\n        .apply {\n          if (service.supportsPreviousTrack()) {\n            add(SessionCommand(');
patch('AudioMediaSessionCallback.kt', '      else -> super.onCustomCommand', `      AudioControlsService.ACTION_SPEED -> {
        service.cycleSpeed()
        Futures.immediateFuture(SessionResult(SessionResult.RESULT_SUCCESS))
      }
      else -> super.onCustomCommand`);

// Oynatıcı bildiriminde uygulamanın kendi simgesi (iki yerde geçiyor)
{
  const file = dir + 'AudioControlsService.kt';
  const text = fs.readFileSync(file, 'utf8');
  const find = '.setSmallIcon(androidx.media3.session.R.drawable.media3_icon_circular_play)';
  const replace = '.setSmallIcon(resources.getIdentifier("ic_kelime", "drawable", packageName))';
  if (text.includes(find)) fs.writeFileSync(file, text.split(find).join(replace));
  else if (!text.includes(replace)) throw new Error('expo-audio yaması uygulanamadı: bildirim simgesi');
}
