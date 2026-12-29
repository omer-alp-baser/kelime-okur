package com.kelimeokur.audiodecode

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

private const val RATE = 16000

class AudioDecodeModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("KelimeAudioDecode")

    // [start, start + seconds) aralığını WAV olarak önbelleğe yazar, dosya yolunu döner
    AsyncFunction("decode") { uri: String, start: Double, seconds: Double ->
      val pcm = read(Uri.parse(uri), (start * 1_000_000).toLong(), ((start + seconds) * 1_000_000).toLong())
      val file = File(context.cacheDir, "kelime-dinle.wav")
      val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
      header.put("RIFF".toByteArray()).putInt(36 + pcm.size).put("WAVEfmt ".toByteArray())
      header.putInt(16).putShort(1).putShort(1).putInt(RATE).putInt(RATE * 2).putShort(2).putShort(16)
      header.put("data".toByteArray()).putInt(pcm.size)
      file.outputStream().use { it.write(header.array()); it.write(pcm) }
      file.absolutePath
    }
  }

  private fun read(uri: Uri, from: Long, to: Long): ByteArray {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      extractor.setDataSource(context, uri, null)
      val track = (0 until extractor.trackCount).first {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
      }
      val format = extractor.getTrackFormat(track)
      extractor.selectTrack(track)
      extractor.seekTo(from, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
      var rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
      var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
      var float = false
      val decoder = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
      codec = decoder
      decoder.configure(format, null, null, 0)
      decoder.start()

      val out = ByteArrayOutputStream()
      val info = MediaCodec.BufferInfo()
      var inputDone = false
      // Yeniden örnekleme: bir çıkış örneğine düşen giriş örneklerinin ortalaması alınır
      var sum = 0f
      var count = 0
      var phase = 0
      var idle = 0
      while (idle < 200) {
        if (!inputDone) {
          val i = decoder.dequeueInputBuffer(10_000)
          if (i >= 0) {
            val size = extractor.readSampleData(decoder.getInputBuffer(i)!!, 0)
            if (size < 0 || extractor.sampleTime >= to) {
              decoder.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              decoder.queueInputBuffer(i, 0, size, extractor.sampleTime, 0)
              extractor.advance()
            }
          }
        }
        val o = decoder.dequeueOutputBuffer(info, 10_000)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val f = decoder.outputFormat
          rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
          channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          float = f.containsKey(MediaFormat.KEY_PCM_ENCODING) && f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
        } else if (o >= 0) {
          idle = 0
          if (info.presentationTimeUs >= from && info.size > 0) {
            val data = decoder.getOutputBuffer(o)!!.order(ByteOrder.nativeOrder())
            data.position(info.offset)
            data.limit(info.offset + info.size)
            val frames = info.size / (channels * if (float) 4 else 2)
            repeat(frames) {
              var mixed = 0f
              repeat(channels) { mixed += if (float) data.float else data.short / 32768f }
              sum += mixed / channels
              count++
              phase += RATE
              if (phase >= rate) {
                val value = (sum / count * 32767).toInt().coerceIn(-32768, 32767)
                while (phase >= rate) {
                  out.write(value and 0xff)
                  out.write((value shr 8) and 0xff)
                  phase -= rate
                }
                sum = 0f
                count = 0
              }
            }
          }
          decoder.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
        } else if (inputDone) {
          idle++
        }
      }
      return out.toByteArray()
    } finally {
      codec?.release()
      extractor.release()
    }
  }
}
