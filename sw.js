// এই সার্ভিস ওয়ার্কারটা ইচ্ছাকৃতভাবে খুব সাধারণ রাখা হয়েছে — কোনো ভারী ক্যাশিং করে না,
// শুধু "Add to Home Screen" / "Install app" ফিচারটা কাজ করানোর জন্য প্রয়োজন (Chrome-এর নিয়ম)।
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // সরাসরি নেটওয়ার্ক থেকে আনে, কোনো পুরনো/ক্যাশ করা তথ্য দেখায় না —
  // যাতে প্রোডাক্ট/সেটিংস পরিবর্তন করলে সাথে সাথে সবার কাছে আপডেট দেখা যায়।
  event.respondWith(fetch(event.request));
});
