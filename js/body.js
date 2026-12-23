// 身体情報の画面の動き

const $ = (id) => document.getElementById(id);
const FIELDS = Object.keys(BODY_FIELDS);

function readForm() {
  const body = {};
  for (const field of FIELDS) body[field] = $(field).value;
  return body;
}

function showError(field, message) {
  $(field + "-error").textContent = message;
  $(field).setAttribute("aria-invalid", message ? "true" : "false");
}

function showMissing() {
  const labels = missingBodyLabels(readForm());
  $("missing").textContent = labels.length
    ? `未入力：${labels.join("、")}。未入力の項目は、あとで入力するとサイズ判定に使えます`
    : "";
}

function showMessage(message) {
  $("message").textContent = message;
  $("message").scrollIntoView({ block: "nearest" });
}

// 数字以外が入ったら、その場で取りのぞいて知らせる
function cleanInput(event) {
  if (event.isComposing) return; // 日本語の変換中は、確定するまで待つ
  const input = event.target;
  const cleaned = keepNumber(input.value);
  const removed = cleaned.length < input.value.length;
  if (cleaned !== input.value) {
    // 直したあとも、カーソルが同じ場所に残るようにする
    const cursor = keepNumber(input.value.slice(0, input.selectionStart)).length;
    input.value = cleaned;
    input.setSelectionRange(cursor, cursor);
  }
  showError(input.id, removed ? "数字だけ入れられます" : "");
  $("message").textContent = "";
  showMissing();
}

async function save(event) {
  event.preventDefault();
  if ($("save").disabled) return;
  $("message").textContent = "";

  // 変換の途中で保存を押したときのために、もう一度数字だけにする
  for (const field of FIELDS) $(field).value = keepNumber($(field).value);
  const body = readForm();
  const errors = checkBody(body);
  for (const field of FIELDS) showError(field, errors[field] || "");
  showMissing();
  const firstError = Object.keys(errors)[0];
  if (firstError) {
    $(firstError).focus();
    return;
  }

  // 文字ではなく数として保存する。空欄は null（値なし）にする
  const numbers = {};
  for (const field of FIELDS) {
    numbers[field] = body[field] === "" ? null : Number(body[field]);
  }

  $("save").disabled = true;
  try {
    await saveBody(numbers);
    showMessage("保存しました");
  } catch (error) {
    console.error(error);
    showMessage("保存できませんでした。もう一度試してください");
  } finally {
    $("save").disabled = false;
  }
}

// 画面を開いたとき、保存してある値を入力欄に入れる
async function load() {
  try {
    const saved = (await getBody()) || {};
    for (const field of FIELDS) $(field).value = saved[field] ?? "";
    showMissing();
    $("body-fields").disabled = false;
  } catch (error) {
    // 読み込めないまま保存すると前の値を消してしまうので、入力できないままにする
    console.error(error);
    showMessage("読み込めませんでした。画面を開き直してください");
  }
}

for (const field of FIELDS) {
  $(field).addEventListener("input", cleanInput);
  $(field).addEventListener("compositionend", cleanInput);
}
$("body-form").addEventListener("submit", save);
load();
