const list = document.querySelector('#notices');
let previous = '';
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function entry(item) {
  const row = document.createElement('details');
  row.setAttribute('name', 'news');
  const summary = document.createElement('summary');
  const date = node('time', item.date.replaceAll('-', '.'));
  date.dateTime = item.date;
  summary.append(node('span', item.category), node('strong', (item.sample ? '[샘플] ' : '') + item.title), date);
  row.append(summary, node('p', item.body));
  if (item.link && /^https:\/\//i.test(item.link)) {
    const link = node('a', '관련 링크 열기 ↗');
    link.href = item.link;
    row.append(link);
  }
  return row;
}
async function update() {
  try {
    const response = await fetch('./notices.json?t=' + Date.now(), {cache: 'no-store'});
    if (!response.ok) throw Error();
    const items = (await response.json()).filter(item => item.published);
    const current = JSON.stringify(items);
    if (current === previous) return;
    list.replaceChildren(...(items.length ? items.map(entry) : [node('p', '등록된 공지가 없습니다.')]));
    previous = current;
  } catch {
    if (!previous) list.replaceChildren(node('p', '공지를 불러오지 못했습니다. 새로고침해 주세요.'));
  }
}
update();
window.addEventListener('focus', update);
window.addEventListener('pageshow', e => { if (e.persisted) update(); });
