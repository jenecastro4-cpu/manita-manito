const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwsrJ-MH3tlexCk6CtM54Uz8zyNGHMLUOboWQcVFJk_W-7JSeZB_9Ixf85t4WCCvsYd/exec";

let selectedName = "";
let currentUser = { name: "", pin: "" };

const mainView = document.getElementById("mainView");
const accountView = document.getElementById("accountView");
const accountList = document.getElementById("accountList");

const registerForm = document.getElementById("registerForm");
const regMessage = document.getElementById("regMessage");

const loginModal = document.getElementById("loginModal");
const loginTitle = document.getElementById("loginTitle");
const loginForm = document.getElementById("loginForm");
const loginPin = document.getElementById("loginPin");
const loginMessage = document.getElementById("loginMessage");
const closeModal = document.getElementById("closeModal");

const userNameDisplay = document.getElementById("userNameDisplay");
const wishlistForm = document.getElementById("wishlistForm");
const wishlistInput = document.getElementById("wishlistInput");
const wishlistMessage = document.getElementById("wishlistMessage");
const logoutBtn = document.getElementById("logoutBtn");

const partnerLocked = document.getElementById("partnerLocked");
const partnerUnlocked = document.getElementById("partnerUnlocked");
const waitingStatus = document.getElementById("waitingStatus");
const partnerName = document.getElementById("partnerName");
const partnerWishlist = document.getElementById("partnerWishlist");

async function postToScript(payload) {
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Unexpected response: ${text.slice(0, 120)}`);
  }
}

async function loadAccounts() {
  accountList.innerHTML = `<p class="loading">Loading accounts...</p>`;
  try {
    const res = await fetch(SCRIPT_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const accounts = await res.json();

    if (!Array.isArray(accounts) || accounts.length === 0) {
      accountList.innerHTML = `<p class="loading">No accounts yet. Be the first to join!</p>`;
      return;
    }

    accountList.innerHTML = "";
    accounts.forEach((acc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "account-btn";
      btn.textContent = acc.name;
      btn.addEventListener("click", () => openLogin(acc.name));
      accountList.appendChild(btn);
    });
  } catch (err) {
    console.error("loadAccounts error:", err);
    accountList.innerHTML = `<p class="message error">Could not load accounts. Check Console (F12) for details.</p>`;
  }
}

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("regName").value.trim();
  const pin = document.getElementById("regPin").value.trim();

  if (!/^\d{4}$/.test(pin)) {
    showMessage(regMessage, "PIN must be exactly 4 digits.", "error");
    return;
  }

  showMessage(regMessage, "Creating account...", "");
  try {
    const data = await postToScript({ action: "register", name, pin });
    if (data.success) {
      showMessage(regMessage, data.message, "success");
      registerForm.reset();
      loadAccounts();
    } else {
      showMessage(regMessage, data.message || "Could not create account.", "error");
    }
  } catch (err) {
    console.error("register error:", err);
    showMessage(regMessage, "Request failed. Open DevTools (F12) → Console/Network.", "error");
  }
});

function openLogin(name) {
  selectedName = name;
  loginTitle.textContent = `Login as ${name}`;
  loginPin.value = "";
  loginMessage.textContent = "";
  loginModal.classList.remove("hidden");
  loginPin.focus();
}

closeModal.addEventListener("click", () => {
  loginModal.classList.add("hidden");
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const pin = loginPin.value.trim();
  showMessage(loginMessage, "Checking PIN...", "");
  try {
    const data = await postToScript({ action: "login", name: selectedName, pin });
    if (data.success) {
      currentUser = { name: data.name, pin };
      userNameDisplay.textContent = data.name;
      wishlistInput.value = data.wishlist;
      wishlistMessage.textContent = "";

      if (data.drawReady && data.assignedName) {
        partnerLocked.classList.add("hidden");
        partnerUnlocked.classList.remove("hidden");
        partnerName.textContent = data.assignedName;
        partnerWishlist.textContent = data.partnerWishlist || "They haven't added a wishlist yet.";
      } else {
        partnerUnlocked.classList.add("hidden");
        partnerLocked.classList.remove("hidden");
        waitingStatus.textContent =
          "Registration is still open. Waiting for the organizer to lock sign-ups and run the draw.";
      }

      loginModal.classList.add("hidden");
      mainView.classList.add("hidden");
      accountView.classList.remove("hidden");
    } else {
      showMessage(loginMessage, data.message || "Login failed.", "error");
    }
  } catch (err) {
    console.error("login error:", err);
    showMessage(loginMessage, "Request failed. Check Console (F12).", "error");
  }
});

wishlistForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const wishlist = wishlistInput.value.trim();
  showMessage(wishlistMessage, "Saving wishlist...", "");
  try {
    const data = await postToScript({
      action: "saveWishlist",
      name: currentUser.name,
      pin: currentUser.pin,
      wishlist,
    });
    if (data.success) {
      showMessage(wishlistMessage, "Wishlist saved to sheet!", "success");
    } else {
      showMessage(wishlistMessage, data.message || "Save failed.", "error");
    }
  } catch (err) {
    console.error("wishlist error:", err);
    showMessage(wishlistMessage, "Request failed. Check Console (F12).", "error");
  }
});

logoutBtn.addEventListener("click", () => {
  currentUser = { name: "", pin: "" };
  accountView.classList.add("hidden");
  mainView.classList.remove("hidden");
  loadAccounts();
});

function showMessage(el, text, type) {
  el.textContent = text;
  el.className = `message ${type}`;
}

loadAccounts();