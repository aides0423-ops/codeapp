// SPEC.md「どう動けばOKか：服の登録」のテスト。
// 登録画面を下の枠(iframe)に開き、人と同じように入力・保存して結果を見る。

const frame = document.getElementById("screen");
const TEST_DB = "clothes-app-test";
const WARNING = "同じ名前の服があります。ブランドなどを入れないと見分けにくくなります";
const tests = [];
const test = (title, run) => tests.push({ title, run });

// ---- テスト用の道具 ----
const el = (id) => frame.contentDocument.getElementById(id);
const text = (id) => el(id).textContent;
const savedClothes = () => frame.contentWindow.getAllClothes();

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

function openScreen() {
  return new Promise((resolve) => {
    frame.onload = resolve;
    frame.src = "../index.html?test";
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

function choosePhoto(file, inputId = "photo-file") {
  const box = new DataTransfer();
  box.items.add(file);
  el(inputId).files = box.files;
  el(inputId).dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
}

async function makePhoto(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").fillRect(0, 0, width, height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return new File([blob], "test.png", { type: "image/png" });
}

// ---- テスト ----
test("名前と種類を入れて保存すると「保存しました」と出る（ブランドなどと写真は空）", async () => {
  fill({ name: "白のオーバーシャツ", type: "トップス" });
  await saveAndWait();
  equal(text("message"), "保存しました", "メッセージ");
  // 高さ600pxの短い画面でも、メッセージが画面の中に見えている
  // （画面の倍率で端数が出るので、1px未満のずれは許す）
  const place = el("message").getBoundingClientRect();
  equal(place.top > -1 && place.bottom < frame.clientHeight + 1, true, "メッセージが見える");
  const list = await savedClothes();
  equal(list.length, 1, "保存した数");
  equal(list[0].name, "白のオーバーシャツ", "名前");
  equal(list[0].brand, "", "ブランド");
  equal(list[0].photo, null, "写真");
});

test("入力した情報が全部そのまま保存される", async () => {
  const values = { name: "黒の靴", type: "靴", brand: "テスト社", size: "24.5cm", color: "黒", season: "冬" };
  fill(values);
  await saveAndWait();
  const [saved] = await savedClothes();
  for (const key of Object.keys(values)) equal(saved[key], values[key], key);
});

for (const inputId of ["photo-camera", "photo-file"]) {
  test(`写真ありで保存でき、大きい写真は小さくなる（${inputId}）`, async () => {
    fill({ name: "コート", type: "アウター" });
    choosePhoto(await makePhoto(3000, 1500), inputId);
    await saveAndWait(); // 変換が終わる前に押しても、写真つきで保存される
    equal(text("message"), "保存しました", "メッセージ");
    const [saved] = await savedClothes();
    const image = await createImageBitmap(saved.photo);
    equal(`${image.width}x${image.height}`, "1200x600", "写真の大きさ");
  });
}

test("写真を外すと、写真なしで保存される", async () => {
  fill({ name: "コート", type: "アウター" });
  choosePhoto(await makePhoto(100, 100));
  await waitFor(() => !el("photo-preview").hidden, "写真が表示される");
  el("photo-remove").click();
  await saveAndWait();
  equal((await savedClothes())[0].photo, null, "写真");
});

test("読み込めない写真は知らせ、もう一度押せば写真なしで保存できる", async () => {
  fill({ name: "コート", type: "アウター" });
  choosePhoto(new File(["写真ではない"], "bad.jpg", { type: "image/jpeg" }));
  await saveAndWait();
  equal(text("photo-error"), "この写真は読み込めませんでした。別の写真を選んでください", "エラー");
  equal((await savedClothes()).length, 0, "保存した数");
  await saveAndWait();
  equal((await savedClothes()).length, 1, "もう一度押したあとの数");
});

for (const name of ["", "   "]) {
  test(`名前が${name ? "空白だけ" : "空"}だと保存できず「名前を入れてください」と出る`, async () => {
    fill({ name, type: "トップス" });
    await saveAndWait();
    equal(text("name-error"), "名前を入れてください", "エラー");
    equal(text("type-error"), "", "種類のエラー");
    equal((await savedClothes()).length, 0, "保存した数");
  });
}

test("種類が空だと保存できず「種類を選んでください」と出る", async () => {
  fill({ name: "白のオーバーシャツ" });
  await saveAndWait();
  equal(text("type-error"), "種類を選んでください", "エラー");
  equal(text("name-error"), "", "名前のエラー");
  equal((await savedClothes()).length, 0, "保存した数");
});

test("同じ名前でブランドなどが空だと注意が出て、そのまま保存もできる", async () => {
  fill({ name: "白T", type: "トップス" });
  await saveAndWait();
  equal(text("duplicate-warning"), "", "保存直後の注意");
  fill({ name: "白T", type: "トップス" });
  await waitFor(() => text("duplicate-warning") === WARNING, "注意が出る");
  await saveAndWait();
  equal(text("message"), "保存しました", "メッセージ");
  equal((await savedClothes()).length, 2, "保存した数");
});

test("同じ名前でも、ブランドを入れると注意が消える", async () => {
  fill({ name: "白T", type: "トップス" });
  await saveAndWait();
  fill({ name: "白T" });
  await waitFor(() => text("duplicate-warning") === WARNING, "注意が出る");
  fill({ brand: "テスト社" });
  await waitFor(() => text("duplicate-warning") === "", "注意が消える");
});

test("保存ボタンを続けて2回押しても、1着だけ保存される", async () => {
  fill({ name: "白T", type: "トップス" });
  el("save").click();
  el("save").click();
  await waitFor(() => !el("save").disabled, "保存の処理が終わる");
  equal((await savedClothes()).length, 1, "保存した数");
});

test("画面を閉じて開き直しても、保存した服と写真が残っている", async () => {
  fill({ name: "コート", type: "アウター" });
  choosePhoto(await makePhoto(100, 50));
  await saveAndWait();
  await closeScreen();
  await openScreen();
  const list = await savedClothes();
  equal(list.length, 1, "残っている数");
  equal(list[0].name, "コート", "名前");
  equal((await createImageBitmap(list[0].photo)).width, 100, "写真の幅");
});

// ---- 実行 ----
(async () => {
  let failed = 0;
  for (const { title, run } of tests) {
    const line = document.createElement("li");
    try {
      await closeScreen();
      await clearData(); // 前のテストの服が残らないようにする
      await openScreen();
      await run();
      line.textContent = `○ ${title}`;
    } catch (error) {
      failed++;
      line.className = "ng";
      line.textContent = `× ${title} → ${error.message}`;
    }
    document.getElementById("results").append(line);
  }
  await closeScreen();
  await clearData();
  document.getElementById("summary").textContent =
    `終了：${tests.length}件中 ${tests.length - failed}件 ○、${failed}件 ×`;
})();
