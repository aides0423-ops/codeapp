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
