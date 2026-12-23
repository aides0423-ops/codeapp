// ---- 実行 ----
(async () => {
  let failed = 0;
  for (const { page, title, run } of tests) {
    const line = document.createElement("li");
    try {
      await closeScreen();
      await clearData(); // 前のテストの服が残らないようにする
      await openScreen(page);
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
