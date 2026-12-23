// 写真を小さくする（スマホの写真は大きく、そのままだと保存場所をすぐ使うため）

const PHOTO_MAX_SIDE = 1200; // 長いほうの辺の最大（ピクセル）

async function shrinkPhoto(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  const context = canvas.getContext("2d");
  // JPEG は透明を扱えず黒くなるので、先に白で塗る
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("写真を変換できませんでした"))),
      "image/jpeg",
      0.8
    );
  });
}
