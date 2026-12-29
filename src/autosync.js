// Otomatik eşitleme: sesin bir parçasını telefonda yazıya döker (Whisper). Ses telefondan çıkmaz.
import { File, Paths } from 'expo-file-system';
import { initWhisper } from 'whisper.rn/index';
import AudioDecode from '../modules/audiodecode';

const URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny-q5_1.bin';
const model = () => new File(Paths.document, 'ggml-tiny-q5_1.bin');
export const modelReady = () => model().exists;

export async function downloadModel(onPercent) {
  const part = new File(Paths.document, 'ggml-tiny.part');
  await File.downloadFileAsync(URL, part, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => totalBytes > 0 && onPercent(Math.round((bytesWritten / totalBytes) * 100)),
  });
  // Yarım inen dosya model sayılmasın
  if (part.size < 30e6) throw new Error('model eksik indi');
  await part.move(model());
}

let context = null;
let job = Promise.resolve();
export function listen(uri, start, seconds, language) {
  const run = async () => {
    const wav = await AudioDecode.decode(uri, start, seconds);
    context ||= await initWhisper({ filePath: model().uri, useGpu: false });
    const { segments } = await context.transcribe(wav, { language, maxThreads: 4 }).promise;
    return segments;
  };
  const result = job.then(run);
  job = result.catch(() => {});
  return result;
}

export function release() {
  job = job.then(() => context?.release()).catch(() => {}).then(() => { context = null; });
}
