// SPEC.md「どう動けばOKか：身体情報の登録」のテスト

{
const test = (title, run) => addTest("body.html", title, run);
const savedBody = () => frame.contentWindow.getBody();
const ready = () => waitFor(() => !el("body-fields").disabled, "入力できるようになる");
const ALL = { height: "160.5", weight: "50", waist: "65", hip: "90", bust: "85" };

async function reopen() {
  await closeScreen();
  await openScreen("body.html");
  await ready();
}

test("数値を入れて保存すると「保存しました」と出て、数として保存される", async () => {
  await ready();
  fill(ALL);
  equal(text("missing"), "", "未入力の表示");
  await saveAndWait();
  equal(text("message"), "保存しました", "メッセージ");
  const saved = await savedBody();
  for (const key of Object.keys(ALL)) equal(saved[key], Number(ALL[key]), key);
});

for (const [typed, expected] of [["abc", ""], ["16a0", "160"], ["-160", "160"], ["1e2", "12"], ["16.5.3", "16.53"]]) {
  test(`数字以外は入力できない（「${typed}」→「${expected}」）`, async () => {
    await ready();
    fill({ height: typed });
    equal(el("height").value, expected, "入力欄");
    equal(text("height-error"), "数字だけ入れられます", "お知らせ");
  });
}

test("全角の数字は半角に直る", async () => {
  await ready();
  fill({ height: "１６０．５" });
  equal(el("height").value, "160.5", "入力欄");
  equal(text("height-error"), "", "エラー");
});

// 範囲のぎりぎり内側は保存でき、ぎりぎり外側は保存できない
for (const [field, label, min, max, unit] of [
  ["height", "身長", 100, 250, "cm"],
  ["weight", "体重", 20, 200, "kg"],
  ["waist", "ウエスト", 40, 200, "cm"],
  ["hip", "ヒップ", 40, 200, "cm"],
  ["bust", "バスト", 40, 200, "cm"],
]) {
  test(`${label}は${min}〜${max}${unit}だけ保存でき、範囲外は理由が出る`, async () => {
    await ready();
    for (const outside of [min - 0.1, max + 0.1]) {
      fill({ [field]: String(outside) });
      await saveAndWait();
      equal(text(field + "-error"), `${label}は${min}〜${max}${unit}の数字で入れてください`, `${outside}のエラー`);
      equal(await savedBody(), undefined, `${outside}の保存結果`);
    }
    for (const inside of [min, max]) {
      fill({ [field]: String(inside) });
      await saveAndWait();
      equal(text(field + "-error"), "", `${inside}のエラー`);
      equal((await savedBody())[field], inside, "保存した値");
    }
  });
}

test("身長300cmは保存できず、前に保存した値も変わらない", async () => {
  await ready();
  fill({ height: "160" });
  await saveAndWait();
  fill({ height: "300" });
  await saveAndWait();
  equal(text("message"), "", "メッセージ");
  equal((await savedBody()).height, 160, "保存してある身長");
});

test("小数点だけだと保存できない", async () => {
  await ready();
  fill({ height: "." });
  await saveAndWait();
  equal(await savedBody(), undefined, "保存結果");
});

test("空欄があっても保存でき、未入力の項目が表示される", async () => {
  await ready();
  fill({ height: "160", weight: "50" });
  await saveAndWait();
  equal(text("message"), "保存しました", "メッセージ");
  equal(
    text("missing"),
    "未入力：ウエスト、ヒップ、バスト。未入力の項目は、あとで入力するとサイズ判定に使えます",
    "未入力の表示"
  );
  equal((await savedBody()).waist, null, "空欄の項目");
});

test("画面を閉じて開き直すと、保存した数値が入力欄に入っている", async () => {
  await ready();
  fill({ ...ALL, waist: "" });
  await saveAndWait();
  await reopen();
  equal(el("height").value, "160.5", "身長");
  equal(el("waist").value, "", "空欄だったウエスト");
});

test("あとで数値を変更したり、空欄に戻したりして保存し直せる", async () => {
  await ready();
  fill(ALL);
  await saveAndWait();
  await reopen();
  fill({ weight: "52.5", waist: "" });
  await saveAndWait();
  await reopen();
  equal(el("weight").value, "52.5", "体重");
  equal(el("waist").value, "", "ウエスト");
  equal(el("height").value, "160.5", "変えていない身長");
});

test("機能1のときの保存場所から新しくしても、登録済みの服が消えない", async () => {
  await ready();
  await closeScreen();
  await clearData();
  // 機能1を公開したときと同じ形（バージョン1、服の箱だけ）を作る
  await new Promise((resolve, reject) => {
    const request = indexedDB.open(TEST_DB, 1);
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore("clothes", { keyPath: "id", autoIncrement: true })
        .add({ name: "前からある服", type: "靴" });
    };
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
    request.onerror = () => reject(request.error);
  });
  await openScreen("body.html");
  await ready();
  fill({ height: "160" });
  await saveAndWait();
  const clothes = await frame.contentWindow.getAllClothes();
  equal(clothes.length, 1, "服の数");
  equal(clothes[0].name, "前からある服", "服の名前");
  equal((await savedBody()).height, 160, "身長");
});
}
