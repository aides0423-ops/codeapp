// 保存場所（IndexedDB：ブラウザの中のデータベース）とのやりとり

// テストのとき（URLの最後が ?test）は別の名前を使い、本物のデータに触らないようにする
const DB_NAME = location.search === "?test" ? "clothes-app-test" : "clothes-app";
const DB_VERSION = 1;
const CLOTHES_STORE = "clothes";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    // 初めて開いたときだけ動く。服を入れる箱を作り、番号(id)は自動でつける
    request.onupgradeneeded = () => {
      request.result.createObjectStore(CLOTHES_STORE, {
        keyPath: "id",
        autoIncrement: true,
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// 服を1つ追加して、ついた番号(id)を返す
async function addClothes(clothes) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(CLOTHES_STORE, "readwrite");
      const request = transaction.objectStore(CLOTHES_STORE).add(clothes);
      // 書き込みが最後まで終わってから「成功」とする
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

// 保存してある服を全部返す
async function getAllClothes() {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db
        .transaction(CLOTHES_STORE, "readonly")
        .objectStore(CLOTHES_STORE)
        .getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}
