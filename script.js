/* ==========================================================================
   MERIDIAN USD — DATIA
   Frontend Application Logic (Vanilla JavaScript)
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CONFIGURATION
   --------------------------------------------------------------------------
   IMPORTANT SECURITY NOTE ON WEB3FORMS_ACCESS_KEY:
   The Web3Forms Access Key is a public client-side form routing key (not a
   private secret credential). Before going live, configure the following in
   your Web3Forms dashboard:
     1) Allowed Domain restrictions (restrict to your exact domain).
     2) Spam protection (hCaptcha / reCAPTCHA + honeypot botcheck enabled).
   Never place private API secrets, database keys, or server tokens here.
   -------------------------------------------------------------------------- */
const WEB3FORMS_ACCESS_KEY = "YOUR_ACCESS_KEY";
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

const BUSINESS_NAME = "Meridian USD";
const BUSINESS_SUBTITLE = "Physical US Dollar Exchange Desk — Datia, Madhya Pradesh";
const WHATSAPP_NUMBER = "919479804077"; // +91 94798 04077
const DEFAULT_WHATSAPP_MESSAGE =
  "Hello, I visited your website and want to enquire about buying or selling USD.";

const STORAGE_KEYS = {
  CUSTOMERS: "meridian_usd_demo_customers_v1",
  RECEIPTS: "meridian_usd_demo_receipts_v1",
  REQUESTS: "meridian_usd_demo_requests_v1"
};

/* --------------------------------------------------------------------------
   2. DEFAULT FICTIONAL DEMO DATA (SEEDED TO localStorage)
   --------------------------------------------------------------------------
   All records below are strictly fictional demo records for frontend testing.
   -------------------------------------------------------------------------- */
const DEFAULT_CUSTOMERS = [
  {
    name: "Demo Customer One",
    customerRefId: "CUST-DAT-1001",
    verificationCode: "12345678",
    dob: "18/07/2005",
    status: "DEMO VERIFIED",
    transactionStatus: "PAID (DEMO)",
    transactionReference: "TXN-USD-2026-8841",
    linkedReceiptNumber: "REC-DAT-2026-001"
  },
  {
    name: "Demo Customer Two",
    customerRefId: "CUST-DAT-1002",
    verificationCode: "23456789",
    dob: "12/03/1996",
    status: "DEMO VERIFIED",
    transactionStatus: "PENDING",
    transactionReference: "TXN-USD-2026-5520",
    linkedReceiptNumber: "REC-DAT-2026-002"
  },
  {
    name: "Demo Customer Three",
    customerRefId: "CUST-DAT-1003",
    verificationCode: "34567890",
    dob: "05/11/1992",
    status: "DEMO VERIFIED",
    transactionStatus: "REVOKED (DEMO)",
    transactionReference: "TXN-USD-2026-9910",
    linkedReceiptNumber: "REC-DAT-2026-003"
  }
];

const DEFAULT_RECEIPTS = [
  {
    receiptNumber: "REC-DAT-2026-001",
    verificationCode: "VER-8841-DEMO",
    customerName: "Demo Customer One",
    customerMobile: "9876543210",
    transactionType: "BUY USD",
    usdAmount: 1000,
    exchangeRate: 85.2,
    inrAmount: 85200,
    transactionDate: "05 Dec 2026",
    transactionRefId: "TXN-USD-2026-8841",
    paymentStatus: "PAID (DEMO)",
    verificationStatus: "DEMO VERIFIED"
  },
  {
    receiptNumber: "REC-DAT-2026-002",
    verificationCode: "VER-5520-DEMO",
    customerName: "Demo Customer Two",
    customerMobile: "9826011482",
    transactionType: "SELL USD",
    usdAmount: 500,
    exchangeRate: 84.4,
    inrAmount: 42200,
    transactionDate: "08 Dec 2026",
    transactionRefId: "TXN-USD-2026-5520",
    paymentStatus: "PENDING",
    verificationStatus: "PENDING"
  },
  {
    receiptNumber: "REC-DAT-2026-003",
    verificationCode: "VER-9910-DEMO",
    customerName: "Demo Customer Three",
    customerMobile: "9752099341",
    transactionType: "BUY USD",
    usdAmount: 250,
    exchangeRate: 85.1,
    inrAmount: 21275,
    transactionDate: "01 Dec 2026",
    transactionRefId: "TXN-USD-2026-9910",
    paymentStatus: "CANCELLED / REVOKED",
    verificationStatus: "REVOKED"
  }
];

/* --------------------------------------------------------------------------
   3. STATE & STORAGE HELPERS
   -------------------------------------------------------------------------- */
let customers = [];
let receipts = [];
let submittedRequests = [];
let activeReceiptNumber = null;

function loadDemoData() {
  try {
    const savedCustomers = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    const savedReceipts = localStorage.getItem(STORAGE_KEYS.RECEIPTS);
    const savedRequests = localStorage.getItem(STORAGE_KEYS.REQUESTS);

    customers = savedCustomers ? JSON.parse(savedCustomers) : structuredClone(DEFAULT_CUSTOMERS);
    receipts = savedReceipts ? JSON.parse(savedReceipts) : structuredClone(DEFAULT_RECEIPTS);
    submittedRequests = savedRequests ? JSON.parse(savedRequests) : [];

    if (!savedCustomers) saveCustomers();
    if (!savedReceipts) saveReceipts();
  } catch (err) {
    customers = structuredClone(DEFAULT_CUSTOMERS);
    receipts = structuredClone(DEFAULT_RECEIPTS);
    submittedRequests = [];
  }
}

function saveCustomers() {
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
}

function saveReceipts() {
  localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(receipts));
}

function saveRequests() {
  localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(submittedRequests));
}

function buildWhatsAppUrl(customMessage = DEFAULT_WHATSAPP_MESSAGE) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(customMessage)}`;
}

function maskMobileNumber(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length < 4) return "+91 ******0000";
  const last4 = digits.slice(-4);
  return `+91 ******${last4}`;
}

function formatUSD(amount) {
  const num = Number(amount) || 0;
  return `$${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} INR`;
}

function formatINRForPdf(amount) {
  const num = Number(amount) || 0;
  return `INR ${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function generateReferenceId(prefix) {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-DAT-${year}-${rand}`;
}

function formatTodayReadable() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function normalizeDobInput(value) {
  const cleaned = String(value || "").trim().replace(/[-.]/g, "/");
  return cleaned;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : ""}`;
  toast.innerHTML = `
    <i class="fa-solid ${type === "error" ? "fa-circle-exclamation" : "fa-circle-check text-emerald"}"></i>
    <span>${escapeHtml(message)}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    toast.style.transition = "all 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}

/* --------------------------------------------------------------------------
   4. NAVIGATION & ROUTING
   -------------------------------------------------------------------------- */
const VALID_VIEWS = [
  "home",
  "buy",
  "sell",
  "customer-verify",
  "verify-receipt",
  "receipt",
  "contact"
];

function navigateTo(route, options = {}) {
  const targetView = VALID_VIEWS.includes(route) ? route : "home";

  document.querySelectorAll(".page-view").forEach((section) => {
    section.classList.toggle("active", section.dataset.view === targetView);
  });

  document.querySelectorAll(".nav-link, .mobile-nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === targetView);
  });

  // Close mobile drawer if open
  const drawer = document.getElementById("mobileDrawer");
  const menuBtn = document.getElementById("mobileMenuBtn");
  if (drawer) drawer.classList.remove("open");
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");

  if (!options.skipHash) {
    window.history.replaceState(null, "", `#${targetView}`);
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initNavigation() {
  document.addEventListener("click", (e) => {
    const routeEl = e.target.closest("[data-route]");
    if (routeEl) {
      e.preventDefault();
      navigateTo(routeEl.dataset.route);
    }
  });

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("open");
      mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "").split("?")[0];
    if (VALID_VIEWS.includes(hash)) {
      navigateTo(hash, { skipHash: true });
    }
  });
}

function hydrateWhatsAppLinks() {
  const defaultUrl = buildWhatsAppUrl(DEFAULT_WHATSAPP_MESSAGE);
  document.querySelectorAll(".js-whatsapp-link").forEach((link) => {
    link.href = defaultUrl;
  });
}

/* --------------------------------------------------------------------------
   5. FAQ ACCORDION
   -------------------------------------------------------------------------- */
function initFaqAccordion() {
  const faqList = document.getElementById("faqList");
  if (!faqList) return;

  faqList.addEventListener("click", (e) => {
    const btn = e.target.closest(".faq-question");
    if (!btn) return;
    const item = btn.closest(".faq-item");
    const isActive = item.classList.contains("active");

    faqList.querySelectorAll(".faq-item").forEach((el) => {
      el.classList.remove("active");
      const qBtn = el.querySelector(".faq-question");
      if (qBtn) qBtn.setAttribute("aria-expanded", "false");
    });

    if (!isActive) {
      item.classList.add("active");
      btn.setAttribute("aria-expanded", "true");
    }
  });
}

/* --------------------------------------------------------------------------
   6. FORM VALIDATION & WEB3FORMS SUBMISSION (BUY & SELL USD)
   -------------------------------------------------------------------------- */
function setMinMeetingDates() {
  const today = new Date().toISOString().split("T")[0];
  ["buyMeetingDate", "sellMeetingDate"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.min = today;
  });

  const buyDob = document.getElementById("buyDob");
  if (buyDob) buyDob.max = today;
}

function isValidIndianMobile(val) {
  const digits = String(val || "").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 12;
}

function setFieldError(id, msg) {
  const el = document.getElementById(`err-${id}`);
  if (el) el.textContent = msg || "";
}

function showFormAlert(elId, message) {
  const box = document.getElementById(elId);
  if (!box) return;
  if (!message) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  box.className = "form-alert error";
  box.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i><span>${escapeHtml(message)}</span>`;
}

function setButtonLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.querySelector(".btn-text").classList.toggle("hidden", loading);
  btn.querySelector(".btn-loader").classList.toggle("hidden", !loading);
}

async function submitToWeb3Forms(payload) {
  // If user has not replaced placeholder key yet, run clean local demo simulation
  if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY === "YOUR_ACCESS_KEY") {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return { ok: true, demoMode: true };
  }

  const response = await fetch(WEB3FORMS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      access_key: WEB3FORMS_ACCESS_KEY,
      ...payload
    })
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to submit request right now. Please try WhatsApp.");
  }
  return { ok: true, demoMode: false, data: result };
}

function initBuySellForms() {
  // "Same as Mobile" checkboxes
  const buySame = document.getElementById("buySameAsMobile");
  const buyMobile = document.getElementById("buyMobile");
  const buyWhatsapp = document.getElementById("buyWhatsapp");
  if (buySame && buyMobile && buyWhatsapp) {
    buySame.addEventListener("change", () => {
      if (buySame.checked) buyWhatsapp.value = buyMobile.value;
    });
    buyMobile.addEventListener("input", () => {
      if (buySame.checked) buyWhatsapp.value = buyMobile.value;
    });
  }

  const sellSame = document.getElementById("sellSameAsMobile");
  const sellMobile = document.getElementById("sellMobile");
  const sellWhatsapp = document.getElementById("sellWhatsapp");
  if (sellSame && sellMobile && sellWhatsapp) {
    sellSame.addEventListener("change", () => {
      if (sellSame.checked) sellWhatsapp.value = sellMobile.value;
    });
    sellMobile.addEventListener("input", () => {
      if (sellSame.checked) sellWhatsapp.value = sellMobile.value;
    });
  }

  // BUY USD SUBMIT
  const buyForm = document.getElementById("buyUsdForm");
  if (buyForm) {
    buyForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showFormAlert("buyFormAlert", "");

      const fullName = document.getElementById("buyFullName").value.trim();
      const mobile = document.getElementById("buyMobile").value.trim();
      const whatsapp = document.getElementById("buyWhatsapp").value.trim();
      const dob = document.getElementById("buyDob").value.trim();
      const amount = Number(document.getElementById("buyAmount").value);
      const meetingDate = document.getElementById("buyMeetingDate").value.trim();
      const message = document.getElementById("buyMessage").value.trim();
      const honeypot = buyForm.querySelector('input[name="botcheck"]').checked;

      if (honeypot) return;

      let valid = true;
      setFieldError("buyFullName", fullName.length < 2 ? "Please enter your full name." : "");
      if (fullName.length < 2) valid = false;

      setFieldError("buyMobile", !isValidIndianMobile(mobile) ? "Enter a valid 10-digit mobile number." : "");
      if (!isValidIndianMobile(mobile)) valid = false;

      setFieldError("buyWhatsapp", !isValidIndianMobile(whatsapp) ? "Enter a valid 10-digit WhatsApp number." : "");
      if (!isValidIndianMobile(whatsapp)) valid = false;

      setFieldError("buyDob", !dob ? "Please select your date of birth." : "");
      if (!dob) valid = false;

      setFieldError("buyAmount", !amount || amount < 10 ? "Enter an amount of at least $10 USD." : "");
      if (!amount || amount < 10) valid = false;

      setFieldError("buyMeetingDate", !meetingDate ? "Please select a preferred meeting date." : "");
      if (!meetingDate) valid = false;

      if (!valid) {
        showFormAlert("buyFormAlert", "Please fix the highlighted fields before submitting.");
        return;
      }

      const refNumber = generateReferenceId("BUY");
      setButtonLoading("buySubmitBtn", true);

      try {
        const res = await submitToWeb3Forms({
          subject: `New BUY USD Request (${refNumber}) — Meridian USD Datia`,
          from_name: `${BUSINESS_NAME} Website`,
          request_reference: refNumber,
          transaction_type: "BUY USD (Physical Notes)",
          full_name: fullName,
          mobile_number: mobile,
          whatsapp_number: whatsapp,
          date_of_birth: dob,
          usd_amount_required: `$${amount} USD`,
          preferred_meeting_date: meetingDate,
          additional_message: message || "None"
        });

        // Save locally as strictly PENDING (NEVER auto-paid)
        submittedRequests.unshift({
          requestId: refNumber,
          transactionType: "BUY USD",
          customerName: fullName,
          mobileNumber: mobile,
          whatsappNumber: whatsapp,
          dob,
          usdAmount: amount,
          meetingDate,
          message,
          status: "PENDING",
          createdAt: formatTodayReadable()
        });
        saveRequests();

        // Populate confirmation UI
        document.getElementById("buyRefDisplay").textContent = refNumber;
        document.getElementById("buySummaryDetails").innerHTML = `
          <div class="confirm-summary-row"><span>Customer</span><strong>${escapeHtml(fullName)}</strong></div>
          <div class="confirm-summary-row"><span>Request Type</span><strong>BUY USD (Physical Notes)</strong></div>
          <div class="confirm-summary-row"><span>USD Amount Required</span><strong class="mono-text">${formatUSD(amount)}</strong></div>
          <div class="confirm-summary-row"><span>Preferred Meeting Date</span><strong>${escapeHtml(meetingDate)}</strong></div>
          <div class="confirm-summary-row"><span>Current Status</span><strong class="text-emerald">PENDING CONFIRMATION</strong></div>
        `;

        const waMsg = `Hello, I submitted a BUY USD request on your website.\nReference: ${refNumber}\nName: ${fullName}\nAmount: $${amount} USD\nPreferred Date: ${meetingDate}`;
        document.getElementById("buyConfirmWhatsapp").href = buildWhatsAppUrl(waMsg);
        document.getElementById("buyDemoNotice").classList.toggle("hidden", !res.demoMode);

        buyForm.classList.add("hidden");
        document.getElementById("buyConfirmation").classList.remove("hidden");
        showToast(`Buy request ${refNumber} submitted.`);
      } catch (error) {
        showFormAlert("buyFormAlert", error.message);
        showToast("Submission failed. Please check connection.", "error");
      } finally {
        setButtonLoading("buySubmitBtn", false);
      }
    });

    document.getElementById("buyResetBtn").addEventListener("click", () => {
      buyForm.reset();
      buyForm.classList.remove("hidden");
      document.getElementById("buyConfirmation").classList.add("hidden");
    });
  }

  // SELL USD SUBMIT
  const sellForm = document.getElementById("sellUsdForm");
  if (sellForm) {
    sellForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showFormAlert("sellFormAlert", "");

      const fullName = document.getElementById("sellFullName").value.trim();
      const mobile = document.getElementById("sellMobile").value.trim();
      const whatsapp = document.getElementById("sellWhatsapp").value.trim();
      const amount = Number(document.getElementById("sellAmount").value);
      const meetingDate = document.getElementById("sellMeetingDate").value.trim();
      const message = document.getElementById("sellMessage").value.trim();
      const honeypot = sellForm.querySelector('input[name="botcheck"]').checked;

      if (honeypot) return;

      let valid = true;
      setFieldError("sellFullName", fullName.length < 2 ? "Please enter your full name." : "");
      if (fullName.length < 2) valid = false;

      setFieldError("sellMobile", !isValidIndianMobile(mobile) ? "Enter a valid 10-digit mobile number." : "");
      if (!isValidIndianMobile(mobile)) valid = false;

      setFieldError("sellWhatsapp", !isValidIndianMobile(whatsapp) ? "Enter a valid 10-digit WhatsApp number." : "");
      if (!isValidIndianMobile(whatsapp)) valid = false;

      setFieldError("sellAmount", !amount || amount < 10 ? "Enter an amount of at least $10 USD." : "");
      if (!amount || amount < 10) valid = false;

      setFieldError("sellMeetingDate", !meetingDate ? "Please select a preferred meeting date." : "");
      if (!meetingDate) valid = false;

      if (!valid) {
        showFormAlert("sellFormAlert", "Please fix the highlighted fields before submitting.");
        return;
      }

      const requestId = generateReferenceId("SELL");
      setButtonLoading("sellSubmitBtn", true);

      try {
        const res = await submitToWeb3Forms({
          subject: `New SELL USD Request (${requestId}) — Meridian USD Datia`,
          from_name: `${BUSINESS_NAME} Website`,
          request_id: requestId,
          transaction_type: "SELL USD (Physical Notes)",
          full_name: fullName,
          mobile_number: mobile,
          whatsapp_number: whatsapp,
          usd_amount_available: `$${amount} USD`,
          preferred_meeting_date: meetingDate,
          additional_message: message || "None"
        });

        submittedRequests.unshift({
          requestId,
          transactionType: "SELL USD",
          customerName: fullName,
          mobileNumber: mobile,
          whatsappNumber: whatsapp,
          dob: "",
          usdAmount: amount,
          meetingDate,
          message,
          status: "PENDING",
          createdAt: formatTodayReadable()
        });
        saveRequests();

        document.getElementById("sellRefDisplay").textContent = requestId;
        document.getElementById("sellSummaryDetails").innerHTML = `
          <div class="confirm-summary-row"><span>Customer</span><strong>${escapeHtml(fullName)}</strong></div>
          <div class="confirm-summary-row"><span>Request Type</span><strong>SELL USD (Physical Notes)</strong></div>
          <div class="confirm-summary-row"><span>USD Amount Available</span><strong class="mono-text">${formatUSD(amount)}</strong></div>
          <div class="confirm-summary-row"><span>Preferred Meeting Date</span><strong>${escapeHtml(meetingDate)}</strong></div>
          <div class="confirm-summary-row"><span>Current Status</span><strong class="text-emerald">PENDING CONFIRMATION</strong></div>
        `;

        const waMsg = `Hello, I submitted a SELL USD request on your website.\nRequest ID: ${requestId}\nName: ${fullName}\nUSD Available: $${amount} USD\nPreferred Date: ${meetingDate}`;
        document.getElementById("sellConfirmWhatsapp").href = buildWhatsAppUrl(waMsg);
        document.getElementById("sellDemoNotice").classList.toggle("hidden", !res.demoMode);

        sellForm.classList.add("hidden");
        document.getElementById("sellConfirmation").classList.remove("hidden");
        showToast(`Sell request ${requestId} submitted.`);
      } catch (error) {
        showFormAlert("sellFormAlert", error.message);
        showToast("Submission failed. Please check connection.", "error");
      } finally {
        setButtonLoading("sellSubmitBtn", false);
      }
    });

    document.getElementById("sellResetBtn").addEventListener("click", () => {
      sellForm.reset();
      sellForm.classList.remove("hidden");
      document.getElementById("sellConfirmation").classList.add("hidden");
    });
  }
}

/* --------------------------------------------------------------------------
   7. CUSTOMER VERIFICATION (DEMO INTERFACE)
   -------------------------------------------------------------------------- */
function attachDobAutoSlash(inputEl) {
  if (!inputEl) return;
  inputEl.addEventListener("input", () => {
    let v = inputEl.value.replace(/\D/g, "").slice(0, 8);
    if (v.length >= 5) {
      v = `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
    } else if (v.length >= 3) {
      v = `${v.slice(0, 2)}/${v.slice(2)}`;
    }
    inputEl.value = v;
  });
}

function renderDemoCustomerDirectory() {
  const container = document.getElementById("demoCustomerList");
  if (!container) return;

  container.innerHTML = customers
    .map(
      (c, idx) => `
      <div class="mini-record-item" data-fill-cust="${idx}" title="Click to populate verification fields">
        <strong>${escapeHtml(c.name)}</strong>
        <span>Code: ${escapeHtml(c.verificationCode)} &bull; DOB: ${escapeHtml(c.dob)}</span>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-fill-cust]").forEach((el) => {
    el.addEventListener("click", () => {
      const rec = customers[Number(el.dataset.fillCust)];
      if (!rec) return;
      document.getElementById("verifyCustName").value = rec.name;
      document.getElementById("verifyCustCode").value = rec.verificationCode;
      document.getElementById("verifyCustDob").value = rec.dob;
    });
  });
}

function initCustomerVerification() {
  const form = document.getElementById("customerVerifyForm");
  const dobInput = document.getElementById("verifyCustDob");
  attachDobAutoSlash(dobInput);
  attachDobAutoSlash(document.getElementById("newCustDob"));
  renderDemoCustomerDirectory();

  const fillBtn = document.getElementById("fillDemoCustomerBtn");
  if (fillBtn) {
    fillBtn.addEventListener("click", () => {
      document.getElementById("verifyCustName").value = "Demo Customer One";
      document.getElementById("verifyCustCode").value = "12345678";
      document.getElementById("verifyCustDob").value = "18/07/2005";
    });
  }

  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const nameInput = document.getElementById("verifyCustName").value.trim().toLowerCase();
    const codeInput = document.getElementById("verifyCustCode").value.trim();
    const dobNormalized = normalizeDobInput(document.getElementById("verifyCustDob").value);

    const errBox = document.getElementById("custVerifyError");
    const resultBox = document.getElementById("custVerifyResult");

    const match = customers.find(
      (c) =>
        c.name.trim().toLowerCase() === nameInput &&
        c.verificationCode.trim() === codeInput &&
        normalizeDobInput(c.dob) === dobNormalized
    );

    if (!match) {
      resultBox.classList.add("hidden");
      errBox.classList.remove("hidden");
      return;
    }

    errBox.classList.add("hidden");
    resultBox.classList.remove("hidden");

    document.getElementById("resCustName").textContent = match.name;
    document.getElementById("resCustRefId").textContent = match.customerRefId;
    document.getElementById("resCustDob").textContent = match.dob;
    document.getElementById("resCustStatus").textContent = match.status;
    document.getElementById("resCustVerStatus").textContent = match.status;
    document.getElementById("resCustTxnStatus").textContent = match.transactionStatus;
    document.getElementById("resCustTxnRef").textContent = match.transactionReference;

    const actionsEl = document.getElementById("resCustActions");
    const linkedReceipt = receipts.find((r) => r.receiptNumber === match.linkedReceiptNumber);

    if (linkedReceipt && linkedReceipt.verificationStatus === "DEMO VERIFIED") {
      actionsEl.innerHTML = `
        <button type="button" class="btn btn-primary btn-sm" id="openLinkedReceiptBtn">
          <i class="fa-solid fa-file-invoice-dollar"></i> View Paid Demo Receipt (${escapeHtml(linkedReceipt.receiptNumber)})
        </button>
      `;
      document.getElementById("openLinkedReceiptBtn").addEventListener("click", () => {
        openReceiptView(linkedReceipt.receiptNumber);
      });
    } else if (linkedReceipt) {
      actionsEl.innerHTML = `
        <button type="button" class="btn btn-outline-light btn-sm" id="checkLinkedReceiptBtn">
          <i class="fa-solid fa-magnifying-glass"></i> Check Linked Receipt Status (${escapeHtml(linkedReceipt.receiptNumber)})
        </button>
      `;
      document.getElementById("checkLinkedReceiptBtn").addEventListener("click", () => {
        navigateTo("verify-receipt");
        document.getElementById("receiptSearchInput").value = linkedReceipt.receiptNumber;
        verifyReceiptByQuery(linkedReceipt.receiptNumber);
      });
    } else {
      actionsEl.innerHTML = "";
    }
  });
}

/* --------------------------------------------------------------------------
   8. RECEIPT VIEWER, QR CODE & PREMIUM jsPDF GENERATION
   -------------------------------------------------------------------------- */
function getReceiptVerificationUrl(receiptNumber) {
  const base = window.location.href.split("#")[0].split("?")[0];
  return `${base}?verify=${encodeURIComponent(receiptNumber)}#verify-receipt`;
}

function generateQrDataUrl(text) {
  return new Promise((resolve) => {
    const temp = document.createElement("div");
    temp.style.position = "fixed";
    temp.style.left = "-9999px";
    temp.style.top = "-9999px";
    document.body.appendChild(temp);

    try {
      new QRCode(temp, {
        text,
        width: 180,
        height: 180,
        colorDark: "#060d1c",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
      });

      setTimeout(() => {
        const canvas = temp.querySelector("canvas");
        const img = temp.querySelector("img");
        let dataUrl = null;
        if (canvas) {
          dataUrl = canvas.toDataURL("image/png");
        } else if (img && img.src) {
          dataUrl = img.src;
        }
        temp.remove();
        resolve(dataUrl);
      }, 60);
    } catch (e) {
      temp.remove();
      resolve(null);
    }
  });
}

function openReceiptView(receiptNumber) {
  const rec = receipts.find((r) => r.receiptNumber === receiptNumber);
  if (!rec) {
    showToast("Receipt record not found.", "error");
    return;
  }

  if (rec.verificationStatus !== "DEMO VERIFIED") {
    showToast("Receipts can only be viewed after being manually marked as PAID (DEMO).", "error");
    return;
  }

  activeReceiptNumber = rec.receiptNumber;

  document.getElementById("recDocNumber").textContent = rec.receiptNumber;
  document.getElementById("recCustName").textContent = rec.customerName;
  document.getElementById("recCustMobile").textContent = maskMobileNumber(rec.customerMobile);
  document.getElementById("recDate").textContent = rec.transactionDate;
  document.getElementById("recType").textContent = `${rec.transactionType} (Physical Notes)`;
  document.getElementById("recTxnRef").textContent = rec.transactionRefId;
  document.getElementById("recPayStatus").textContent = rec.paymentStatus;
  document.getElementById("recUsdAmount").textContent = formatUSD(rec.usdAmount);
  document.getElementById("recRate").textContent = `1 USD = ₹${Number(rec.exchangeRate).toFixed(2)} INR`;
  document.getElementById("recInrAmount").textContent = formatINR(rec.inrAmount);
  document.getElementById("recVerCode").textContent = rec.verificationCode;
  document.getElementById("recStatusTag").textContent = rec.verificationStatus;

  // Render live QR Code pointing to Verification Page
  const qrContainer = document.getElementById("receiptQrCode");
  qrContainer.innerHTML = "";
  const verifyUrl = getReceiptVerificationUrl(rec.receiptNumber);

  if (typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
      text: verifyUrl,
      width: 112,
      height: 112,
      colorDark: "#060d1c",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  navigateTo("receipt");
}

async function downloadReceiptPDF(receiptNumber) {
  const rec = receipts.find((r) => r.receiptNumber === receiptNumber);
  if (!rec) {
    showToast("Receipt not found.", "error");
    return;
  }

  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast("PDF library is still loading. Check internet connection.", "error");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;

  // 1. Dark Navy Header Banner
  doc.setFillColor(6, 13, 28);
  doc.rect(0, 0, pageWidth, 44, "F");

  // Emerald Accent Stripe
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 44, pageWidth, 2.5, "F");

  // Drawn Brand Logo Emblem
  doc.setFillColor(16, 185, 129);
  doc.roundedRect(16, 11, 14, 14, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("M", 23, 20.5, { align: "center" });

  // Brand Title
  doc.setFontSize(19);
  doc.text(BUSINESS_NAME, 35, 19);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(180, 196, 218);
  doc.text(BUSINESS_SUBTITLE, 35, 25.5);
  doc.text("WhatsApp & Phone: +91 94798 04077  |  Physical USD Notes Only", 35, 31.5);

  // Right Header Receipt Label
  doc.setFillColor(16, 185, 129);
  doc.roundedRect(142, 11, 52, 7.5, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("DEMO TRANSACTION RECEIPT", 168, 16, { align: "center" });

  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.text(rec.receiptNumber, 194, 27, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(180, 196, 218);
  doc.text(`Date: ${rec.transactionDate}`, 194, 33, { align: "right" });

  // 2. Customer & Transaction Metadata Columns
  let y = 58;
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("CUSTOMER DETAILS", 16, y);
  doc.text("TRANSACTION IDENTIFIERS", 112, y);

  doc.setDrawColor(226, 232, 240);
  doc.line(16, y + 2.5, 98, y + 2.5);
  doc.line(112, y + 2.5, 194, y + 2.5);

  y += 10;
  const drawKv = (label, value, xLabel, xVal, rowY, mono = false) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, xLabel, rowY);

    doc.setFont(mono ? "courier" : "helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(String(value), xVal, rowY, { align: "right" });
  };

  drawKv("Customer Name", rec.customerName, 16, 98, y);
  drawKv("Transaction Type", rec.transactionType, 112, 194, y);
  y += 8;
  drawKv("Mobile (Masked)", maskMobileNumber(rec.customerMobile), 16, 98, y, true);
  drawKv("Transaction Ref ID", rec.transactionRefId, 112, 194, y, true);
  y += 8;
  drawKv("Transaction Date", rec.transactionDate, 16, 98, y);
  drawKv("Payment Status", rec.paymentStatus, 112, 194, y);

  // 3. Financial Summary Card
  y += 14;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(16, y, 178, 46, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("EXCHANGE BREAKDOWN (PHYSICAL US DOLLAR NOTES)", 22, y + 9);

  doc.setDrawColor(203, 213, 225);
  doc.line(22, y + 12.5, 188, y + 12.5);

  drawKv("Physical USD Amount", formatUSD(rec.usdAmount), 22, 188, y + 20, true);
  drawKv("Agreed Exchange Rate", `1 USD = INR ${Number(rec.exchangeRate).toFixed(2)}`, 22, 188, y + 28, true);

  // Highlighted INR Total Band
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(20, y + 33, 170, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(6, 95, 70);
  doc.text("Total Settlement Amount (INR)", 24, y + 39.5);
  doc.setFont("courier", "bold");
  doc.setFontSize(11.5);
  doc.text(formatINRForPdf(rec.inrAmount), 186, y + 39.5, { align: "right" });

  // 4. Verification Code & QR Code Block
  y += 58;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(16, y, 178, 52, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("RECEIPT VERIFICATION CODE", 22, y + 11);

  doc.setFont("courier", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(rec.verificationCode, 22, y + 20);

  doc.setFillColor(209, 250, 229);
  doc.roundedRect(22, y + 25, 42, 7.5, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(6, 95, 70);
  doc.text(rec.verificationStatus, 43, y + 30, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Scan the QR code to open the receipt verification page for", 22, y + 40);
  doc.text("this demonstration record.", 22, y + 45);

  const qrUrl = getReceiptVerificationUrl(rec.receiptNumber);
  const qrImg = await generateQrDataUrl(qrUrl);
  if (qrImg) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(148, y + 6, 40, 40, 2, 2, "FD");
    doc.addImage(qrImg, "PNG", 150.5, y + 8.5, 35, 35);
  }

  // 5. Bottom Legal / Demo Disclaimer Footer
  doc.setFillColor(11, 19, 36);
  doc.rect(0, 267, pageWidth, 30, "F");
  doc.setTextColor(253, 230, 138);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("FRONTEND PROTOTYPE DISCLAIMER (DEMO RECEIPT)", 16, 276);

  doc.setTextColor(180, 196, 218);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    "This PDF receipt was generated locally in the browser using demo localStorage data. It is not an independently",
    16,
    282
  );
  doc.text(
    "authenticated financial receipt or legal confirmation. Meridian USD Datia deals exclusively in physical USD notes.",
    16,
    287
  );

  doc.save(`${rec.receiptNumber}_MeridianUSD_Receipt.pdf`);
  showToast(`Downloaded ${rec.receiptNumber}.pdf`);
}

/* --------------------------------------------------------------------------
   9. RECEIPT VERIFICATION PAGE (ALL 4 STATUSES)
   -------------------------------------------------------------------------- */
function getStatusVisuals(status) {
  switch (status) {
    case "DEMO VERIFIED":
      return { pillClass: "status-verified", icon: "fa-circle-check", note: "This demo receipt is marked PAID (DEMO) in local storage." };
    case "PENDING":
      return { pillClass: "status-pending", icon: "fa-clock", note: "This demo record is currently PENDING and has not been marked paid." };
    case "REVOKED":
      return { pillClass: "status-revoked", icon: "fa-ban", note: "This demo receipt has been manually REVOKED and is no longer valid." };
    default:
      return { pillClass: "status-invalid", icon: "fa-triangle-exclamation", note: "No matching demo receipt number or verification code was found." };
  }
}

function verifyReceiptByQuery(rawQuery) {
  const query = String(rawQuery || "").trim().toUpperCase();
  const output = document.getElementById("receiptVerifyOutput");
  if (!output) return;

  if (!query) {
    output.classList.add("hidden");
    return;
  }

  const found = receipts.find(
    (r) =>
      r.receiptNumber.toUpperCase() === query ||
      r.verificationCode.toUpperCase() === query
  );

  output.classList.remove("hidden");

  if (!found) {
    const vis = getStatusVisuals("INVALID");
    output.innerHTML = `
      <div class="glass-card verify-result-card" style="margin-top:0; border-color: rgba(239,68,68,0.45);">
        <div class="vr-header">
          <div>
            <span class="vr-eyebrow" style="color:#fca5a5;">RECEIPT LOOKUP RESULT</span>
            <h3>Record Not Found</h3>
          </div>
          <span class="status-pill ${vis.pillClass}"><i class="fa-solid ${vis.icon}"></i> INVALID</span>
        </div>
        <p style="color:#cbd5e1; font-size:0.94rem;">
          No demo receipt matched <strong class="mono-text">${escapeHtml(query)}</strong>. ${vis.note}
        </p>
      </div>
    `;
    return;
  }

  const vis = getStatusVisuals(found.verificationStatus);
  const canDownload = found.verificationStatus === "DEMO VERIFIED";

  output.innerHTML = `
    <div class="glass-card verify-result-card" style="margin-top:0;">
      <div class="vr-header">
        <div>
          <span class="vr-eyebrow">DEMO RECEIPT RECORD</span>
          <h3>${escapeHtml(found.customerName)}</h3>
        </div>
        <span class="status-pill ${vis.pillClass}">
          <i class="fa-solid ${vis.icon}"></i> ${escapeHtml(found.verificationStatus)}
        </span>
      </div>

      <p style="color:#94a3b8; font-size:0.88rem; margin-bottom:16px;">${vis.note}</p>

      <div class="vr-grid">
        <div class="vr-item">
          <span>Receipt Number</span>
          <strong class="mono-text">${escapeHtml(found.receiptNumber)}</strong>
        </div>
        <div class="vr-item">
          <span>Verification Code</span>
          <strong class="mono-text">${escapeHtml(found.verificationCode)}</strong>
        </div>
        <div class="vr-item">
          <span>Transaction Type</span>
          <strong>${escapeHtml(found.transactionType)}</strong>
        </div>
        <div class="vr-item">
          <span>Transaction Date</span>
          <strong>${escapeHtml(found.transactionDate)}</strong>
        </div>
        <div class="vr-item">
          <span>USD Amount</span>
          <strong class="mono-text">${formatUSD(found.usdAmount)}</strong>
        </div>
        <div class="vr-item">
          <span>INR Amount</span>
          <strong class="mono-text">${formatINR(found.inrAmount)}</strong>
        </div>
        <div class="vr-item">
          <span>Payment Status</span>
          <strong>${escapeHtml(found.paymentStatus)}</strong>
        </div>
        <div class="vr-item">
          <span>Verification Status</span>
          <strong>${escapeHtml(found.verificationStatus)}</strong>
        </div>
      </div>

      <div class="vr-actions">
        ${
          canDownload
            ? `
              <button type="button" class="btn btn-primary" id="verifyPageDownloadPdfBtn">
                <i class="fa-solid fa-file-arrow-down"></i> DOWNLOAD RECEIPT PDF
              </button>
              <button type="button" class="btn btn-outline-light" id="verifyPageOpenReceiptBtn">
                <i class="fa-solid fa-eye"></i> View Full Receipt &amp; QR
              </button>
            `
            : `
              <button type="button" class="btn btn-outline-light" disabled title="Only DEMO VERIFIED paid receipts can be downloaded">
                <i class="fa-solid fa-lock"></i> PDF Download Unavailable (${escapeHtml(found.verificationStatus)})
              </button>
            `
        }
      </div>
    </div>
  `;

  if (canDownload) {
    document.getElementById("verifyPageDownloadPdfBtn").addEventListener("click", () => {
      downloadReceiptPDF(found.receiptNumber);
    });
    document.getElementById("verifyPageOpenReceiptBtn").addEventListener("click", () => {
      openReceiptView(found.receiptNumber);
    });
  }
}

function initReceiptVerification() {
  const form = document.getElementById("receiptVerifyForm");
  const input = document.getElementById("receiptSearchInput");

  if (form && input) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      verifyReceiptByQuery(input.value);
    });
  }

  document.querySelectorAll("[data-test-receipt]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const code = chip.dataset.testReceipt;
      input.value = code;
      verifyReceiptByQuery(code);
    });
  });

  const pdfBtn = document.getElementById("downloadReceiptPdfBtn");
  if (pdfBtn) {
    pdfBtn.addEventListener("click", () => {
      if (activeReceiptNumber) {
        downloadReceiptPDF(activeReceiptNumber);
      }
    });
  }
}

/* --------------------------------------------------------------------------
   10. DEMO OPERATOR CONSOLE (MANUAL PAYMENT APPROVAL & DATA MANAGER)
   -------------------------------------------------------------------------- */
function renderDemoConsole() {
  // Tab 1: Pending Requests
  const reqList = document.getElementById("consoleRequestsList");
  if (reqList) {
    if (submittedRequests.length === 0) {
      reqList.innerHTML = `
        <div class="console-item">
          <p style="color:#94a3b8; font-size:0.9rem;">
            No customer requests submitted yet. Submit a Buy USD or Sell USD form to see it appear here as <strong>PENDING</strong>, then manually mark it paid to generate a demo receipt.
          </p>
        </div>
      `;
    } else {
      reqList.innerHTML = submittedRequests
        .map(
          (req, idx) => `
          <div class="console-item">
            <div class="console-item-top">
              <strong class="mono-text">${escapeHtml(req.requestId)} &bull; ${escapeHtml(req.transactionType)}</strong>
              <span class="status-pill ${req.status === "PAID (DEMO)" ? "status-verified" : "status-pending"}">${escapeHtml(req.status)}</span>
            </div>
            <div class="console-item-meta">
              <span>Customer: <strong>${escapeHtml(req.customerName)}</strong> (${escapeHtml(maskMobileNumber(req.mobileNumber))})</span>
              <span>Amount: <strong class="mono-text">${formatUSD(req.usdAmount)}</strong> &bull; Meeting: ${escapeHtml(req.meetingDate)}</span>
            </div>
            <div class="console-actions">
              ${
                req.status === "PENDING"
                  ? `
                    <input type="number" step="0.05" value="${req.transactionType === "BUY USD" ? "85.20" : "84.40"}" class="rate-inline-input" id="rate-req-${idx}" title="Agreed INR per 1 USD" />
                    <button type="button" class="btn btn-primary btn-sm" data-mark-paid="${idx}">
                      <i class="fa-solid fa-check-double"></i> Manually Mark Paid &amp; Issue Receipt
                    </button>
                  `
                  : `
                    <button type="button" class="btn btn-outline-light btn-sm" data-open-rec="${escapeHtml(req.receiptNumber)}">
                      <i class="fa-solid fa-receipt"></i> Open Receipt (${escapeHtml(req.receiptNumber)})
                    </button>
                  `
              }
            </div>
          </div>
        `
        )
        .join("");

      reqList.querySelectorAll("[data-mark-paid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.markPaid);
          const req = submittedRequests[idx];
          const rateInput = document.getElementById(`rate-req-${idx}`);
          const rate = Number(rateInput ? rateInput.value : 85.0) || 85.0;

          const receiptNum = `REC-DAT-${new Date().getFullYear()}-${String(receipts.length + 1).padStart(3, "0")}`;
          const verCode = `VER-${Math.floor(1000 + Math.random() * 9000)}-DEMO`;
          const txnRef = `TXN-USD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

          const newReceipt = {
            receiptNumber: receiptNum,
            verificationCode: verCode,
            customerName: req.customerName,
            customerMobile: req.mobileNumber,
            transactionType: req.transactionType,
            usdAmount: req.usdAmount,
            exchangeRate: rate,
            inrAmount: Math.round(req.usdAmount * rate * 100) / 100,
            transactionDate: formatTodayReadable(),
            transactionRefId: txnRef,
            paymentStatus: "PAID (DEMO)",
            verificationStatus: "DEMO VERIFIED"
          };

          receipts.unshift(newReceipt);
          req.status = "PAID (DEMO)";
          req.receiptNumber = receiptNum;

          saveReceipts();
          saveRequests();
          renderDemoConsole();
          showToast(`Marked paid! Demo receipt ${receiptNum} issued.`);
        });
      });

      reqList.querySelectorAll("[data-open-rec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          closeDemoConsole();
          openReceiptView(btn.dataset.openRec);
        });
      });
    }
  }

  // Tab 2: Manage Demo Receipts
  const recList = document.getElementById("consoleReceiptsList");
  if (recList) {
    recList.innerHTML = receipts
      .map((rec, idx) => {
        const vis = getStatusVisuals(rec.verificationStatus);
        return `
          <div class="console-item">
            <div class="console-item-top">
              <strong class="mono-text">${escapeHtml(rec.receiptNumber)} (${escapeHtml(rec.verificationCode)})</strong>
              <span class="status-pill ${vis.pillClass}">${escapeHtml(rec.verificationStatus)}</span>
            </div>
            <div class="console-item-meta">
              <span>${escapeHtml(rec.customerName)} &bull; ${escapeHtml(rec.transactionType)} &bull; ${formatUSD(rec.usdAmount)} / ${formatINR(rec.inrAmount)}</span>
            </div>
            <div class="console-actions">
              <button type="button" class="btn btn-outline-light btn-sm" data-set-status="${idx}:DEMO VERIFIED">Set Demo Verified</button>
              <button type="button" class="btn btn-outline-light btn-sm" data-set-status="${idx}:PENDING">Set Pending</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-set-status="${idx}:REVOKED">Revoke</button>
              ${
                rec.verificationStatus === "DEMO VERIFIED"
                  ? `<button type="button" class="btn btn-primary btn-sm" data-view-receipt="${escapeHtml(rec.receiptNumber)}">View Receipt</button>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    recList.querySelectorAll("[data-set-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [idxStr, newStatus] = btn.dataset.setStatus.split(":");
        const rec = receipts[Number(idxStr)];
        if (!rec) return;
        rec.verificationStatus = newStatus;
        rec.paymentStatus =
          newStatus === "DEMO VERIFIED"
            ? "PAID (DEMO)"
            : newStatus === "PENDING"
            ? "PENDING"
            : "CANCELLED / REVOKED";
        saveReceipts();
        renderDemoConsole();
        showToast(`${rec.receiptNumber} updated to ${newStatus}.`);
      });
    });

    recList.querySelectorAll("[data-view-receipt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeDemoConsole();
        openReceiptView(btn.dataset.viewReceipt);
      });
    });
  }
}

function openDemoConsole() {
  renderDemoConsole();
  document.getElementById("demoConsoleModal").classList.remove("hidden");
}

function closeDemoConsole() {
  document.getElementById("demoConsoleModal").classList.add("hidden");
}

function initDemoConsole() {
  ["openDemoConsoleBtn", "mobileDemoConsoleBtn", "footerConsoleLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openDemoConsole();
      });
    }
  });

  ["closeDemoConsoleBtn", "doneDemoConsoleBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", closeDemoConsole);
  });

  const modal = document.getElementById("demoConsoleModal");
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeDemoConsole();
    });
  }

  // Modal tabs
  document.querySelectorAll(".modal-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const target = tabBtn.dataset.tab;
      document.querySelectorAll(".modal-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".modal-pane").forEach((p) => p.classList.remove("active"));
      tabBtn.classList.add("active");
      document.getElementById(`pane-${target}`).classList.add("active");
    });
  });

  // Add new fictional demo customer
  const addForm = document.getElementById("addDemoCustomerForm");
  if (addForm) {
    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("newCustName").value.trim();
      const code = document.getElementById("newCustCode").value.trim();
      const dob = normalizeDobInput(document.getElementById("newCustDob").value);
      const txnStatus = document.getElementById("newCustTxnStatus").value;

      if (!name || !code || dob.length < 8) {
        showToast("Please complete all demo customer fields (DD/MM/YYYY).", "error");
        return;
      }

      const nextNum = 1001 + customers.length;
      customers.push({
        name,
        customerRefId: `CUST-DAT-${nextNum}`,
        verificationCode: code,
        dob,
        status: "DEMO VERIFIED",
        transactionStatus: txnStatus,
        transactionReference: `TXN-USD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        linkedReceiptNumber: ""
      });

      saveCustomers();
      renderDemoCustomerDirectory();
      addForm.reset();
      showToast(`Added fictional demo customer: ${name}`);
    });
  }

  // Reset default demo data
  const resetBtn = document.getElementById("resetDemoDataBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      customers = structuredClone(DEFAULT_CUSTOMERS);
      receipts = structuredClone(DEFAULT_RECEIPTS);
      submittedRequests = [];
      saveCustomers();
      saveReceipts();
      saveRequests();
      renderDemoCustomerDirectory();
      renderDemoConsole();
      showToast("Demo records restored to default test data.");
    });
  }
}

/* --------------------------------------------------------------------------
   11. INITIALIZATION & DEEP-LINK QR HANDLING
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  loadDemoData();
  hydrateWhatsAppLinks();
  initNavigation();
  initFaqAccordion();
  setMinMeetingDates();
  initBuySellForms();
  initCustomerVerification();
  initReceiptVerification();
  initDemoConsole();

  // Support direct QR scan links: index.html?verify=REC-DAT-2026-001
  const params = new URLSearchParams(window.location.search);
  const verifyParam = params.get("verify");
  if (verifyParam) {
    navigateTo("verify-receipt", { skipHash: true });
    const searchInput = document.getElementById("receiptSearchInput");
    if (searchInput) searchInput.value = verifyParam;
    verifyReceiptByQuery(verifyParam);
    return;
  }

  // Respect initial hash if provided
  const initialHash = window.location.hash.replace("#", "").split("?")[0];
  if (VALID_VIEWS.includes(initialHash) && initialHash !== "receipt") {
    navigateTo(initialHash, { skipHash: true });
  }
});
