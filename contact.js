const form = document.querySelector('#inquiry');
const button = form.querySelector('button');
const status = document.querySelector('#inquiry-status');
const fields = ['name', 'email', 'message'].map(name => form.elements.namedItem(name));
const attempts = [];
const loadedAt = Date.now();

function showError(message) {
  status.dataset.state = 'error';
  status.textContent = message;
}

function validate(input) {
  const error = document.getElementById(input.id + '-error');
  const value = input.value.trim();
  let message = '';
  if (!value) message = '필수 입력 항목입니다.';
  else if (input.type === 'email' && (!input.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
    || value.split('@')[0].length > 64 || /^\.|\.\.|\.@/.test(value))) {
    message = '올바른 이메일 주소를 입력해 주세요.';
  } else if (value.length > input.maxLength) message = '입력 가능한 길이를 초과했습니다.';
  error.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
}

for (const field of fields) {
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') validate(field);
    if (!button.disabled) status.textContent = '';
  });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  status.textContent = '';
  const invalid = fields.filter(field => !validate(field));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }
  const payload = Object.fromEntries(new FormData(form));
  if (payload._honey) return showError('입력 내용을 확인해 주세요.');
  if (Date.now() - loadedAt < 3000) return showError('잠시 후 다시 시도해 주세요.');
  if ((payload.message.match(/https?:\/\//gi) || []).length > 2) return showError('링크는 최대 2개까지 넣을 수 있습니다.');
  const now = Date.now();
  while (attempts.length && now - attempts[0] >= 600000) attempts.shift();
  if (attempts.length >= 5) return showError('요청이 많습니다. 10분 후 다시 시도해 주세요.');
  attempts.push(now);
  button.disabled = true;
  for (const field of fields) field.readOnly = true;
  form.setAttribute('aria-busy', 'true');
  status.dataset.state = 'pending';
  status.textContent = '보내는 중입니다.';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({
        ...payload,
        _subject: 'LABRE 홈페이지 문의',
        _blacklist: 'viagra, casino, crypto giveaway, loan offer, seo service, backlink',
        _url: location.origin + location.pathname
      }),
      signal: controller.signal,
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'origin'
    });
    if (response.status >= 500) {
      return showError('FormSubmit 서비스 오류로 접수 여부를 확인할 수 없습니다. 입력 내용은 유지됩니다. 급한 문의는 이메일을 이용해 주세요.');
    }
    // FormSubmit sometimes returns JSON with a text/html Content-Type.
    const result = await response.json();
    if (/activat|verif|confirm|check (your )?(e-?mail|inbox)/i.test(result.message)) {
      return showError('수신 주소 인증이 필요합니다. 이메일로 직접 문의해 주세요.');
    }
    if (!response.ok || ![true, 'true'].includes(result.success) || result.error) {
      return showError('전송을 확인하지 못했습니다. 이메일로 직접 문의해 주세요.');
    }
    form.reset();
    status.dataset.state = 'success';
    status.textContent = 'FormSubmit이 문의를 접수했습니다. 메일 도착 여부는 확인되지 않았습니다.';
  } catch {
    showError('전송 여부를 확인할 수 없습니다. 이메일로 직접 문의해 주세요.');
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    for (const field of fields) field.readOnly = false;
    form.removeAttribute('aria-busy');
  }
});
button.disabled = false;
