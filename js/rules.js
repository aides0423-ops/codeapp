// 決まりごと（画面や保存とは関係なく、値だけを見て判断する）

const CLOTHES_TYPES = ["トップス", "ボトムス", "アウター", "靴"];
const DETAIL_FIELDS = ["brand", "size", "color", "season"];
const DUPLICATE_WARNING =
  "同じ名前の服があります。ブランドなどを入れないと見分けにくくなります";

// 必須チェック。問題がある項目だけを { 項目名: メッセージ } で返す
function checkClothes(clothes) {
  const errors = {};
  if (clothes.name.trim() === "") {
    errors.name = "名前を入れてください";
  }
  if (!CLOTHES_TYPES.includes(clothes.type)) {
    errors.type = "種類を選んでください";
  }
  return errors;
}

// 注意を出すか。同じ名前の服があり、ブランド・サイズ・色・季節が全部空なら true
function needsDuplicateWarning(clothes, savedList) {
  const name = clothes.name.trim();
  if (name === "") return false;
  const sameName = savedList.some((saved) => saved.name === name);
  const noDetails = DETAIL_FIELDS.every((field) => clothes[field].trim() === "");
  return sameName && noDetails;
}

// ---- 身体情報 ----

const BODY_FIELDS = {
  height: { label: "身長", min: 100, max: 250, unit: "cm" },
  weight: { label: "体重", min: 20, max: 200, unit: "kg" },
  waist: { label: "ウエスト", min: 40, max: 200, unit: "cm" },
  hip: { label: "ヒップ", min: 40, max: 200, unit: "cm" },
  bust: { label: "バスト", min: 40, max: 200, unit: "cm" },
};

// 数字と小数点（1つまで）だけを残す。全角の「１６０．５」は半角に直す
function keepNumber(text) {
  const half = text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, ".");
  const [whole, ...decimals] = half.replace(/[^0-9.]/g, "").split(".");
  return decimals.length === 0 ? whole : whole + "." + decimals.join("");
}

// 範囲のチェック。空欄は問題なしとする。checkClothes と同じ形で返す
function checkBody(body) {
  const errors = {};
  for (const [field, { label, min, max, unit }] of Object.entries(BODY_FIELDS)) {
    if (body[field] === "") continue;
    const number = Number(body[field]);
    if (!(number >= min && number <= max)) {
      errors[field] = `${label}は${min}〜${max}${unit}の数字で入れてください`;
    }
  }
  return errors;
}

// 空欄の項目の名前を並べて返す（例：["ウエスト", "ヒップ"]）
function missingBodyLabels(body) {
  return Object.keys(BODY_FIELDS)
    .filter((field) => body[field] === "")
    .map((field) => BODY_FIELDS[field].label);
}
