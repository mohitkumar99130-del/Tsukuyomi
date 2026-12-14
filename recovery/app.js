"use strict";
const el = id => document.getElementById(id);
const KEY = 'tsukuyomi-recovery-plan-v1';
const checks = [...document.querySelectorAll('#checklist input[type="checkbox"]')];
let plan = { device: '', name: '', phone: '', completed: [] };
let photo, photoUrl, fix, photoVersion = 0, savedInBrowser = false;

try {
  const data = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (data && typeof data === 'object') {
    for (const key of ['device', 'name', 'phone']) {
      if (typeof data[key] === 'string') plan[key] = data[key].slice(0, key === 'phone' ? 25 : 60);
    }
    if (Array.isArray(data.completed)) plan.completed = data.completed.filter(value => checks.some(check => check.value === value));
  }
} catch { /* A corrupt or blocked store is treated as fresh. */ }

const cleanPhone = number => {
  const filtered = number.replace(/[().\s-]/g, '');
  return /^\+?\d{6,15}$/.test(filtered) ? filtered : '';
};

function writePlan() {
  try {
    localStorage.setItem(KEY, JSON.stringify(plan));
    return true;
  } catch { return false; }
}

function renderPlan() {
  el('phone-name').value = plan.device;
  el('contact-name').value = plan.name;
  el('contact-number').value = plan.phone;
  const dial = cleanPhone(plan.phone);
  el('contact-call').hidden = !dial;
  if (dial) el('contact-call').href = 'tel:' + dial;
  else el('contact-call').removeAttribute('href');
  for (const box of checks) box.checked = plan.completed.includes(box.value);
  updateProgress();
  renderMessage();
}

function updateProgress() {
  el('progress').value = plan.completed.length;
  el('progress-label').textContent = plan.completed.length + ' of ' + checks.length + ' complete';
}

function labelLocation() {
  if (!fix) return '';
  return 'Location when this message was prepared: https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(fix.latitude.toFixed(5) + ',' + fix.longitude.toFixed(5)) +
    ' (accuracy about ' + Math.round(fix.accuracy) + ' m).';
}

function message() {
  const lines = ['I’m working on recovering my ' + (plan.device || 'Android phone') + '. Please contact me if you can help.'];
  const note = el('note').value.trim();
  if (note) lines.push(note);
  if (fix) lines.push(labelLocation());
  return lines.join('\n\n');
}

function renderMessage() { el('preview').textContent = message(); }

el('plan-form').addEventListener('submit', event => {
  event.preventDefault();
  const number = el('contact-number').value.trim();
  if (number && !cleanPhone(number)) {
    el('plan-status').textContent = 'Enter a valid phone number (6–15 digits, with optional country code).';
    el('contact-number').focus();
    return;
  }
  plan.device = el('phone-name').value.trim();
  plan.name = el('contact-name').value.trim();
  plan.phone = number;
  savedInBrowser = writePlan();
  renderPlan();
  el('plan-status').textContent = savedInBrowser ? 'Saved on this device.' : 'Browser storage is blocked. These details will reset when you close this page.';
});

el('checklist').addEventListener('change', () => {
  plan.completed = checks.filter(box => box.checked).map(box => box.value);
  updateProgress();
  el('check-status').textContent = writePlan() ? '' : 'Browser storage is blocked. This checklist will not be saved.';
});

el('note').addEventListener('input', renderMessage);

function releasePhoto() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photo = undefined;
  photoUrl = undefined;
  el('photo-preview').removeAttribute('src');
  el('download-photo').removeAttribute('href');
  for (const id of ['photo-preview', 'download-photo', 'remove-photo']) el(id).hidden = true;
}

async function safeJpeg(file) {
  if (!/^image\/(jpeg|png|webp|avif|heic|heif|gif)$/i.test(file.type) || file.size > 15_000_000) {
    throw new Error('Choose a supported image under 15 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Photo preview is not supported in this browser.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .88));
    if (!blob) throw new Error('Could not prepare the image.');
    return new File([blob], 'tsukuyomi-photo.jpg', { type: 'image/jpeg' });
  } finally { bitmap.close(); }
}

el('photo').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  const version = ++photoVersion;
  releasePhoto();
  el('photo-status').textContent = 'Preparing a local photo preview…';
  try {
    const jpeg = await safeJpeg(file);
    if (version !== photoVersion) return;
    photo = jpeg;
    photoUrl = URL.createObjectURL(jpeg);
    el('photo-preview').src = photoUrl;
    el('download-photo').href = photoUrl;
    el('download-photo').download = jpeg.name;
    for (const id of ['photo-preview', 'download-photo', 'remove-photo']) el(id).hidden = false;
    el('photo-status').textContent = 'Photo ready. The shared copy does not keep the original image metadata.';
  } catch (error) {
    if (version !== photoVersion) return;
    event.target.value = '';
    el('photo-status').textContent = error instanceof DOMException ? 'Could not open this format. Try a JPG or PNG.' : error.message;
  }
});
el('remove-photo').addEventListener('click', () => {
  photoVersion++;
  releasePhoto();
  el('photo').value = '';
  el('photo-status').textContent = 'Photo removed.';
});

el('locate').addEventListener('click', () => {
  if (!navigator.geolocation) {
    el('location-status').textContent = 'Location is unavailable here. Open the secure HTTPS version or use Google Maps.';
    return;
  }
  el('locate').disabled = true;
  el('location-status').textContent = 'Waiting for your permission and current location…';
  navigator.geolocation.getCurrentPosition(position => {
    const { latitude, longitude, accuracy } = position.coords;
    el('locate').disabled = false;
    if (![latitude, longitude, accuracy].every(Number.isFinite)) {
      el('location-status').textContent = 'Could not read a usable position.';
      return;
    }
    fix = { latitude, longitude, accuracy };
    el('remove-location').hidden = false;
    el('location-status').textContent = 'One-time location added (about ' + Math.round(accuracy) + ' m accuracy).';
    renderMessage();
  }, error => {
    el('locate').disabled = false;
    el('location-status').textContent = error.code === 1
      ? 'Location wasn’t allowed. Change browser permissions or share directly in Maps.'
      : 'Could not get a location. Try again or share directly in Maps.';
  }, { timeout: 12000, maximumAge: 0, enableHighAccuracy: false });
});

el('remove-location').addEventListener('click', () => {
  fix = undefined;
  el('remove-location').hidden = true;
  el('location-status').textContent = 'Location removed.';
  renderMessage();
});

el('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message());
    el('share-status').textContent = 'Text copied. Photo is not included in copied text.';
  } catch {
    document.querySelector('details').open = true;
    el('share-status').textContent = 'Copy isn’t available. Select the text in the preview or download it.';
  }
});

el('download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([message() + '\n'], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tsukuyomi-recovery.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  el('share-status').textContent = 'Text download requested. Photo is separate.';
});

el('share').addEventListener('click', async () => {
  if (!navigator.share) {
    el('share-status').textContent = 'This browser has no share menu. Copy or download the text, then attach the photo separately.';
    return;
  }
  const payload = { title: 'Tsukuyomi recovery message', text: message() };
  if (photo) {
    if (!navigator.canShare?.({ files: [photo] })) {
      el('share-status').textContent = 'This browser can’t attach the photo. Download it, or remove it to share text only.';
      return;
    }
    payload.files = [photo];
  }
  try {
    await navigator.share(payload);
    el('share-status').textContent = 'Handed off to your device’s share menu.';
  } catch (error) {
    el('share-status').textContent = error.name === 'AbortError' ? 'Sharing canceled.' : 'Could not open sharing. Try copying or downloading instead.';
  }
});

renderPlan();
