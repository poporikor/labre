const M = () => (window.LABRE_MSG ? window.LABRE_MSG() : {});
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
  if (!value) message = M().required;
  else if (input.type === 'email' && (!input.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
    || value.split('@')[0].length > 64 || /^\.|\.\.|\.@/.test(value))) {
    message = M().email;
  } else if (value.length > input.maxLength) message = M().toolong;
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
  if (payload._honey) return showError(M().check);
  if (Date.now() - loadedAt < 3000) return showError(M().wait);
  if ((payload.message.match(/https?:\/\//gi) || []).length > 2) return showError(M().links);
  const now = Date.now();
  while (attempts.length && now - attempts[0] >= 600000) attempts.shift();
  if (attempts.length >= 5) return showError(M().many);
  attempts.push(now);
  button.disabled = true;
  for (const field of fields) field.readOnly = true;
  form.setAttribute('aria-busy', 'true');
  status.dataset.state = 'pending';
  status.textContent = M().sending;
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
      return showError(M().server);
    }
    // FormSubmit sometimes returns JSON with a text/html Content-Type.
    const result = await response.json();
    if (/activat|verif|confirm|check (your )?(e-?mail|inbox)/i.test(result.message)) {
      return showError(M().auth);
    }
    if (!response.ok || ![true, 'true'].includes(result.success) || result.error) {
      return showError(M().fail);
    }
    form.reset();
    status.dataset.state = 'success';
    status.textContent = M().sent;
  } catch {
    showError(M().unknown);
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    for (const field of fields) field.readOnly = false;
    form.removeAttribute('aria-busy');
  }
});
button.disabled = false;
