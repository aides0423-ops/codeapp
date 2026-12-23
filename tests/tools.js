// 全部のテストで使う道具。画面を下の枠(iframe)に開き、人と同じように操作する。

const frame = document.getElementById("screen");
const TEST_DB = "clothes-app-test";
const tests = [];
// page はテストする画面のファイル名
const addTest = (page, title, run) => tests.push({ page, title, run });

// ---- テスト用の道具 ----
const el = (id) => frame.contentDocument.getElementById(id);
const text = (id) => el(id).textContent;

function equal(actual, expected, what) {
  if (actual !== expected) {
    throw new Error(`${what}：「${expected}」のはずが「${actual}」`);
  }
}

async function waitFor(check, what) {
  const limit = Date.now() + 3000;
  while (!check()) {
    if (Date.now() > limit) throw new Error(`時間切れ：${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

function openScreen(page) {
  return new Promise((resolve) => {
    frame.onload = resolve;
    frame.src = `../${page}?test`;
  });
}

function closeScreen() {
  return new Promise((resolve) => {
    frame.onload = resolve;
    frame.src = "about:blank";
  });
}

function clearData() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(TEST_DB);
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
  });
}

function fill(values) {
  for (const [id, value] of Object.entries(values)) {
    el(id).value = value;
    el(id).dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
  }
}

async function saveAndWait() {
  el("save").click();
  await waitFor(() => !el("save").disabled, "保存の処理が終わる");
}
