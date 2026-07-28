/*
  ============================================================
  এই ফাইলে আপনার Firebase প্রজেক্টের কনফিগারেশন বসাতে হবে।
  README.md এ ধাপে ধাপে দেখানো আছে কীভাবে ফ্রি Firebase প্রজেক্ট বানাবেন।

  Firebase Console (console.firebase.google.com) থেকে
  Project Settings > General > Your apps > SDK setup and configuration
  এ গিয়ে এরকম একটা অবজেক্ট পাবেন — সেটা এখানে হুবহু বসিয়ে দিন।
  ============================================================
*/
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAu20z9i35e5NL0QiLt1S7vMi3sFvZ0G_E",
  authDomain: "neki-mart.firebaseapp.com",
  projectId: "neki-mart",
  storageBucket: "neki-mart.firebasestorage.app",
  messagingSenderId: "342599934067",
  appId: "1:342599934067:web:f159e5702abde09069ca06"
};

// শুধু এই ইমেইল দিয়ে লগইন করলেই এডমিন প্যানেল খুলবে
const ADMIN_EMAIL = "openshop508@gmail.com";

// গ্যালারি থেকে ছবি আপলোডের জন্য ImgBB API key (ফ্রি) — README.md এ নেওয়ার নিয়ম আছে
const IMGBB_API_KEY = "7f64f2e05b2c0fb7c60e4f7b609715c0";
