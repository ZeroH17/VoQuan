import { audioManager } from './audioManager.js';

/**
 * ContactForm — Accessible Vietnamese validation + confirmation message
 */
export function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const fullNameInput = document.getElementById('full-name');
  const phoneInput = document.getElementById('phone');
  const programInput = document.getElementById('program');
  const errName = document.getElementById('error-full-name');
  const errPhone = document.getElementById('error-phone');
  const errProgram = document.getElementById('error-program');
  const successBox = document.getElementById('form-success');
  const successText = document.getElementById('form-success-text');
  const resetBtn = document.getElementById('form-reset-btn');

  function setError(input, errEl, message) {
    if (!input || !errEl) return;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errEl.textContent = message;
    } else {
      input.removeAttribute('aria-invalid');
      errEl.textContent = '';
    }
  }

  function cleanPhone(raw) {
    return raw.replace(/[\s.-]/g, '');
  }

  function validate() {
    let valid = true;
    const nameVal = fullNameInput.value.trim();
    const phoneVal = cleanPhone(phoneInput.value.trim());
    const programVal = programInput.value.trim();

    if (nameVal.length < 2) {
      setError(fullNameInput, errName, 'Vui lòng nhập họ và tên đầy đủ.');
      valid = false;
    } else {
      setError(fullNameInput, errName, '');
    }

    if (!/^0\d{9,10}$/.test(phoneVal)) {
      setError(phoneInput, errPhone, 'Số điện thoại chưa hợp lệ (bắt đầu bằng 0, gồm 10–11 chữ số).');
      valid = false;
    } else {
      setError(phoneInput, errPhone, '');
    }

    if (!programVal) {
      setError(programInput, errProgram, 'Vui lòng chọn lớp học bạn quan tâm.');
      valid = false;
    } else {
      setError(programInput, errProgram, '');
    }

    return valid;
  }

  // Clear inline error as soon as user fixes a field
  [
    [fullNameInput, errName],
    [phoneInput, errPhone],
    [programInput, errProgram],
  ].forEach(([input, errEl]) => {
    if (!input) return;
    input.addEventListener('input', () => setError(input, errEl, ''));
    input.addEventListener('change', () => setError(input, errEl, ''));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const nameVal = fullNameInput.value.trim();
    const programVal = programInput.value.trim();
    const selectedSchedule = form.querySelector('input[name="schedule"]:checked');
    const scheduleVal = selectedSchedule ? selectedSchedule.value : 'linh hoạt';

    if (successText) {
      successText.textContent = `Cảm ơn ${nameVal}. Võ đường đã giữ chỗ tập thử lớp "${programVal}" khung ${scheduleVal} và sẽ gọi lại cho bạn trong ngày.`;
    }
    if (successBox) successBox.hidden = false;

    audioManager.unlock().then(() => audioManager.playConfirmChime());
    form.reset();
    if (successBox) successBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (successBox) successBox.hidden = true;
      if (fullNameInput) fullNameInput.focus();
    });
  }
}
