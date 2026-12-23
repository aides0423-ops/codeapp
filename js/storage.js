// 保存場所（IndexedDB：ブラウザの中のデータベース）とのやりとり

// テストのとき（URLの最後が ?test）は別の名前を使い、本物のデータに触らないようにする
const DB_NAME = location.search === "?test" ? "clothes-app-test" : "clothes-app";
const DB_VERSION = 2; // 箱を増やしたら数字を上げる（1：服、2：身体情報を追加）
const CLOTHES_STORE = "clothes";
const BODY_STORE = "body";
const BODY_KEY = "me";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    // 初めて開いたときと、DB_VERSION を上げたときだけ動く。
    // 足りない箱だけを作るので、前に保存した服は消えない
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CLOTHES_STORE)) {
        // 服には番号(id)を自動でつける
        db.createObjectStore(CLOTHES_STORE, { keyPath: "id", autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(BODY_STORE)) {
        db.createObjectStore(BODY_STORE);
      }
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

// 身体情報を保存する。1人分だけなので、いつも同じ場所(BODY_KEY)に上書きする
async function saveBody(body) {
  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(BODY_STORE, "readwrite");
      transaction.objectStore(BODY_STORE).put(body, BODY_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

// 保存してある身体情報を返す（まだなければ undefined）
async function getBody() {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db
        .transaction(BODY_STORE, "readonly")
        .objectStore(BODY_STORE)
        .get(BODY_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}
