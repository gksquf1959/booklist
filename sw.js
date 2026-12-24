const CACHE_NAME = 'toreadlist-v5';
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon.png'
];

// 설치: 필요한 파일 캐시에 저장
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 활성화: 이전 캐시 전부 삭제
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// fetch: 네트워크 우선, 실패하면 캐시
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return; // 읽기 요청만 처리

  // 수정: 우리 사이트 파일(index.html 등)은 브라우저 사본을 건너뛰고 항상 서버에 새 버전 확인
  const sameOrigin = new URL(req.url).origin === self.location.origin;

  event.respondWith(
    fetch(req, sameOrigin ? { cache: 'no-cache' } : undefined)
      .then(response => {
        // 정상 응답만 캐시에 저장
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return response;
      })
      .catch(() =>
        // 수정: 오프라인이면 캐시에서 찾고, 없으면 index.html
        caches.match(req).then(cached => cached || caches.match('./index.html'))
      )
  );
});
