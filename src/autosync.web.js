// Tarayıcı önizlemesinde konuşma tanıma yok
export const modelReady = () => false;
export const downloadModel = async () => { throw new Error('tarayıcıda yok'); };
export const listen = async () => [];
export const release = () => {};
