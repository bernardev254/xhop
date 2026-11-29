const BUSINESS_KEY = "xhop.business";
const ACTIVITY_PREFIX = "xhop.activity.";
const LINKS_PREFIX = "xhop.links.";
const CUSTOMER_PREFIX = "xhop.customer.";

function read(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function remove(key) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
}

export function loadBusiness() {
  return read(BUSINESS_KEY, null);
}

export function saveBusiness(business) {
  write(BUSINESS_KEY, business);
}

export function clearBusiness(publicKey) {
  const target = publicKey || loadBusiness()?.publicKey;
  if (target) {
    remove(`${ACTIVITY_PREFIX}${target}`);
    remove(`${LINKS_PREFIX}${target}`);
    remove(`${CUSTOMER_PREFIX}${target}`);
  }
  remove(BUSINESS_KEY);
}

export function loadActivity(publicKey) {
  if (!publicKey) return [];
  const activity = read(`${ACTIVITY_PREFIX}${publicKey}`, []);
  return Array.isArray(activity) ? activity : [];
}

export function addActivity(publicKey, entry) {
  if (!publicKey) return [];
  const activity = loadActivity(publicKey);
  const next = [entry, ...activity].slice(0, 60);
  write(`${ACTIVITY_PREFIX}${publicKey}`, next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("xhop:activity", { detail: publicKey }));
  }
  return next;
}

export function updateActivity(publicKey, id, patch) {
  if (!publicKey) return [];
  const activity = loadActivity(publicKey);
  const next = activity.map((entry) =>
    entry.id === id ? { ...entry, ...patch } : entry,
  );
  write(`${ACTIVITY_PREFIX}${publicKey}`, next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("xhop:activity", { detail: publicKey }));
  }
  return next;
}

export function clearActivity(publicKey) {
  if (!publicKey) return;
  remove(`${ACTIVITY_PREFIX}${publicKey}`);
}

export function loadPaymentLinks(publicKey) {
  if (!publicKey) return [];
  const links = read(`${LINKS_PREFIX}${publicKey}`, []);
  return Array.isArray(links) ? links : [];
}

export function savePaymentLink(publicKey, link) {
  if (!publicKey) return [];
  const links = [link, ...loadPaymentLinks(publicKey)].slice(0, 8);
  write(`${LINKS_PREFIX}${publicKey}`, links);
  return links;
}

export function loadDemoCustomer(publicKey) {
  if (!publicKey) return null;
  return read(`${CUSTOMER_PREFIX}${publicKey}`, null);
}

export function saveDemoCustomer(publicKey, customer) {
  if (!publicKey) return;
  write(`${CUSTOMER_PREFIX}${publicKey}`, customer);
}
