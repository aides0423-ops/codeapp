// 登録画面の動き

const $ = (id) => document.getElementById(id);
const TEXT_FIELDS = ["name", "type", "brand", "size", "color", "season"];

let currentPhoto = null; // 登録する写真（なければ null）
let previewUrl = null;
let photoTurn = 0; // 何回目の写真操作か（古い処理の結果を捨てるため）
let photoWork = Promise.resolve(); // 写真の変換が終わるのを待つため

function readForm() {
  const clothes = {};
  for (const field of TEXT_FIELDS) clothes[field] = $(field).value.trim();
  clothes.photo = currentPhoto;
  return clothes;
}

function showErrors(errors) {
  for (const field of ["name", "type"]) {
    $(field + "-error").textContent = errors[field] || "";
    $(field).setAttribute("aria-invalid", errors[field] ? "true" : "false");
  }
}

function setPhoto(blob) {
  currentPhoto = blob;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = blob ? URL.createObjectURL(blob) : null;
  if (previewUrl) $("photo-preview").src = previewUrl;
  else $("photo-preview").removeAttribute("src");
  $("photo-preview").hidden = !blob;
  $("photo-remove").hidden = !blob;
  $("photo-empty").hidden = Boolean(blob);
}

async function choosePhoto(event) {
  const file = event.target.files[0];
  event.target.value = ""; // 同じ写真をもう一度選べるようにする
  if (!file) return;
  const turn = ++photoTurn;
  $("message").textContent = "";
  $("photo-error").textContent = "";
  try {
    const blob = await shrinkPhoto(file);
    if (turn === photoTurn) setPhoto(blob);
  } catch (error) {
    console.error(error);
    if (turn === photoTurn) {
      $("photo-error").textContent = "この写真は読み込めませんでした。別の写真を選んでください";
    }
  }
}

function removePhoto() {
  photoTurn++;
  setPhoto(null);
  $("photo-error").textContent = "";
}

// 名前などを変えるたびに、同じ名前の注意を出すか決め直す
async function updateWarning() {
  try {
    const savedList = await getAllClothes();
    // 読み終わった時点の入力で判断する
    $("duplicate-warning").textContent =
      needsDuplicateWarning(readForm(), savedList) ? DUPLICATE_WARNING : "";
  } catch (error) {
    console.error(error); // 注意が出せなくても、入力は続けられるようにする
  }
}

// 結果を表示する。画面の外に隠れていたら、見える位置まで動かす
function showMessage(message) {
  $("message").textContent = message;
  $("message").scrollIntoView({ block: "nearest" });
}

async function save(event) {
  event.preventDefault();
  if ($("save").disabled) return; // 2回続けて押しても1着だけ保存する
  $("message").textContent = "";

  $("save").disabled = true;
  try {
    // 写真の変換を待つ。待つ間に失敗したら、写真なしで勝手に保存せず知らせる
    // （失敗を見たあとでもう一度「保存」を押せば、そのまま保存できる）
    const errorBefore = $("photo-error").textContent;
    await photoWork;
    if ($("photo-error").textContent && !errorBefore) {
      $("photo-error").scrollIntoView({ block: "center" });
      return;
    }

    const clothes = readForm();
    const errors = checkClothes(clothes);
    showErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      $(firstError).focus();
      return;
    }

    await addClothes(clothes);
    $("clothes-form").reset();
    removePhoto();
    $("duplicate-warning").textContent = "";
    showMessage("保存しました");
  } catch (error) {
    console.error(error);
    showMessage("保存できませんでした。もう一度試してください");
  } finally {
    $("save").disabled = false;
  }
}

for (const id of ["photo-camera", "photo-file"]) {
  $(id).addEventListener("change", (event) => {
    photoWork = choosePhoto(event);
  });
}
$("photo-remove").addEventListener("click", removePhoto);
$("clothes-form").addEventListener("input", (event) => {
  if (event.target.type === "file") return;
  $("message").textContent = "";
  updateWarning();
});
$("clothes-form").addEventListener("submit", save);
