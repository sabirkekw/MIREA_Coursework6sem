export const SITE_URL = 'https://sabirkekw.github.io/MIREA_Coursework6sem/';
export function arUrl(pageUrl) {
  const url = new URL(pageUrl);
  // A phone cannot open the desktop's localhost. Printed QR always uses Pages.
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.protocol !== 'https:') return `${SITE_URL}ar.html`;
  return new URL('ar.html', url).href;
}
export function clamp(value, min, max, fallback = 1) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}
export function cameraError(error) {
  const messages = {
    NotAllowedError: 'Доступ к камере запрещен. Разрешите камеру в настройках сайта и попробуйте снова.',
    NotFoundError: 'Камера не найдена. Подключите ее или откройте страницу на смартфоне.',
    NotReadableError: 'Камера занята или недоступна. Закройте другие приложения с камерой и повторите попытку.',
    OverconstrainedError: 'Камера не поддерживает запрошенный режим. Попробуйте другую камеру или браузер.',
    SecurityError: 'Браузер заблокировал камеру. Откройте страницу по HTTPS в Safari или Chrome.',
    AbortError: 'Запуск камеры прерван. Повторите попытку.'
  };
  return messages[error?.name] || error?.message || 'Не удалось включить камеру. Попробуйте 3D-просмотр.';
}
export function coverSize(width, height, videoWidth, videoHeight) {
  if (!(width > 0 && height > 0 && videoWidth > 0 && videoHeight > 0)) throw new RangeError('Dimensions must be positive');
  const scale = Math.max(width / videoWidth, height / videoHeight);
  return { width: Math.ceil(videoWidth * scale), height: Math.ceil(videoHeight * scale) };
}
export function stopStream(stream) { stream?.getTracks().forEach(track => track.stop()); }
