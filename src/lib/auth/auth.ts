/**
 * المصادقة والصلاحيات — متجر مِيرَاد الثابت (Static Export)
 *
 * المبادئ:
 * - لا تُخزَّن أي كلمة مرور كنص صريح في الكود أو في التخزين.
 * - عند أول دخول لحساب مصرّح به، تُنشئ صاحبة الحساب كلمة المرور وتُثبَّت
 *   كتجزئة PBKDF2-SHA256 مع ملح عشوائي داخل التخزين المخصص (localStorage).
 * - لا توجد خاصية «استرداد» أو «إعادة تعيين» كلمة المرور في الواجهة أو النظام.
 * - الدخول مقصور على الحساب الأساسي وأي حساب مشرف يضيفه المدير العام لاحقاً.
 * - الجلسة محلية بمدة صلاحية محددة، وتُتحقق من وجود الحساب وتجزئته.
 *
 * ملاحظة: التصدير الثابت لا يملك خادماً؛ لذلك يتم الحفظ محلياً، مع تجهيز
 * تجزئات متوافقة مع قاعدة البيانات (password_hash / password_salt / iterations)
 * لتُستخدم لاحقاً عند نشر API خلفي (Cloudflare D1 أو غيره).
 *
 * على Vercel: تُجرَّب جلسة الخادم (Neon + كوكي HttpOnly) أولاً، ويبقى
 * localStorage ذاكرة واجهة/احتياطاً آمناً عند غياب قاعدة البيانات.
 */

import { postJsonResult, requestJson } from "@/lib/api/client"

// ============================================================
// الأنواع
// ============================================================

export type UserRole = "super_admin" | "moderator" | "customer" | "guest"
export type AdminRole = "super_admin" | "moderator"

/** الصلاحيات المتاحة في لوحة التحكم. */
export type Permission =
  | "view_dashboard"
  | "view_orders"
  | "view_customers"
  | "update_order_status"
  | "manage_admins"
  | "financial_settings"
  | "print_invoice"
  | "print_shipping_label"
  | "manage_catalog"
  | "manage_coupons"
  | "manage_reviews"
  | "manage_marketing"
  | "manage_live_editor"

/** مصفوفة الصلاحيات: المشرف العام يملك كل شيء، والمشرف يقتصر على الطلبات والعملاء. */
export const permissionRequirements: Record<Permission, UserRole[]> = {
  view_dashboard: ["super_admin", "moderator"],
  view_orders: ["super_admin", "moderator"],
  view_customers: ["super_admin", "moderator"],
  update_order_status: ["super_admin", "moderator"],
  manage_admins: ["super_admin"],
  financial_settings: ["super_admin"],
  print_invoice: ["super_admin", "moderator"],
  print_shipping_label: ["super_admin", "moderator"],
  manage_catalog: ["super_admin"],
  manage_coupons: ["super_admin"],
  manage_reviews: ["super_admin"],
  manage_marketing: ["super_admin"],
  manage_live_editor: ["super_admin"],
}

/** حساب إداري محفوظ محلياً — كلمة المرور مجزّأة فقط. */
export type AdminAccount = {
  email: string
  full_name_ar: string
  role: AdminRole
  is_primary: boolean
  password_hash: string | null
  password_salt: string | null
  password_iterations: number | null
  password_set_at: string | null
  created_at: string
  updated_at: string
}

/** جلسة المستخدم في التصدير الثابت. */
export type SessionUser = {
  id: number
  email: string
  role: UserRole
  brand_id: string
  full_name_ar: string
  issued_at: number
  expires_at: number
  /** الجلسة أنشأها الخادم (Vercel + Neon) وليست محلية فقط. */
  server_verified?: boolean
}

/** حساب المستخدم كما هو في قاعدة البيانات (للتوافق مع db.ts). */
export type DBUser = {
  id: number
  email: string
  password_hash: string | null
  role: UserRole
  brand_id: string
  full_name_ar: string
  full_name_en: string | null
  is_email_verified: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export type LoginResult = {
  success: boolean
  user: SessionUser | null
  error: string | null
  /** الحساب موجود لكن لم تُعيَّن له كلمة مرور بعد — أول دخول. */
  needsSetup?: boolean
  /** بيانات مختصرة لعرض شاشة أول دخول. */
  account?: {
    email: string
    full_name_ar: string
    role: AdminRole
    is_primary: boolean
  }
}

// ============================================================
// الثوابت والتخزين
// ============================================================

/** الحساب الأساسي الوحيد المسموح به مبدئياً. */
export const PRIMARY_ADMIN_EMAIL = "ayatkamal284@gmail.com"

export const ADMIN_ACCOUNTS_STORAGE_KEY = "mirad_admin_accounts"
export const SESSION_STORAGE_KEY = "mirad_session_user"

/** مدة الجلسة: 12 ساعة. */
export const SESSION_DURATION_MS = 12 * 60 * 60 * 1000

/** عدد تكرارات PBKDF2 — قوة كافية للتجزئة المحلية. */
const PBKDF2_ITERATIONS = 100_000
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 200

const BRAND_ID = "mirad" as const

function nowIso(): string {
  return new Date().toISOString()
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function defaultPrimaryAccount(): AdminAccount {
  const now = nowIso()
  return {
    email: PRIMARY_ADMIN_EMAIL,
    full_name_ar: "آيات كمال",
    role: "super_admin",
    is_primary: true,
    password_hash: null,
    password_salt: null,
    password_iterations: null,
    password_set_at: null,
    created_at: now,
    updated_at: now,
  }
}

function isAdminRole(value: unknown): value is AdminRole {
  return value === "super_admin" || value === "moderator"
}

function sanitizeAccount(raw: unknown): AdminAccount | null {
  if (!raw || typeof raw !== "object") return null
  const entry = raw as Record<string, unknown>
  if (typeof entry.email !== "string" || !entry.email.includes("@")) return null
  const role = isAdminRole(entry.role) ? entry.role : "moderator"
  const now = nowIso()
  return {
    email: normalizeEmail(entry.email),
    full_name_ar:
      typeof entry.full_name_ar === "string" && entry.full_name_ar.trim()
        ? entry.full_name_ar.trim()
        : "مشرفة مِيرَاد",
    role,
    is_primary: entry.is_primary === true || normalizeEmail(entry.email) === PRIMARY_ADMIN_EMAIL,
    password_hash: typeof entry.password_hash === "string" ? entry.password_hash : null,
    password_salt: typeof entry.password_salt === "string" ? entry.password_salt : null,
    password_iterations:
      typeof entry.password_iterations === "number" && entry.password_iterations > 0
        ? entry.password_iterations
        : null,
    password_set_at: typeof entry.password_set_at === "string" ? entry.password_set_at : null,
    created_at: typeof entry.created_at === "string" ? entry.created_at : now,
    updated_at: typeof entry.updated_at === "string" ? entry.updated_at : now,
  }
}

function readAccountsRaw(): AdminAccount[] {
  if (typeof window === "undefined") return [defaultPrimaryAccount()]
  try {
    const raw = window.localStorage.getItem(ADMIN_ACCOUNTS_STORAGE_KEY)
    if (!raw) return [defaultPrimaryAccount()]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [defaultPrimaryAccount()]
    const accounts = parsed
      .map(sanitizeAccount)
      .filter((account): account is AdminAccount => account !== null)
    return ensurePrimary(accounts)
  } catch {
    return [defaultPrimaryAccount()]
  }
}

function ensurePrimary(accounts: AdminAccount[]): AdminAccount[] {
  const hydrated = accounts.map((account) => {
    if (normalizeEmail(account.email) === PRIMARY_ADMIN_EMAIL) {
      return {
        ...account,
        email: PRIMARY_ADMIN_EMAIL,
        role: "super_admin" as AdminRole,
        is_primary: true,
      }
    }
    return { ...account, is_primary: false }
  })
  if (!hydrated.some((account) => account.is_primary)) {
    hydrated.unshift(defaultPrimaryAccount())
  }
  // منع تكرار البريد داخل المصفوفة
  const seen = new Set<string>()
  return hydrated.filter((account) => {
    if (seen.has(account.email)) return false
    seen.add(account.email)
    return true
  })
}

function writeAccounts(accounts: AdminAccount[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(ADMIN_ACCOUNTS_STORAGE_KEY, JSON.stringify(ensurePrimary(accounts)))
  } catch {
    // تجاهل تعذّر التخزين — ستظهر رسالة عند المحاولة التالية
  }
}

/** قائمة الحسابات الإدارية (الحساب الأساسي مضمون دائماً). */
export function listAdmins(): AdminAccount[] {
  const accounts = readAccountsRaw()
  // تثبيت الحساب الأساسي عند أول قراءة حتى يظهر في الإدارة قبل أول دخول.
  if (typeof window !== "undefined") {
    try {
      if (!window.localStorage.getItem(ADMIN_ACCOUNTS_STORAGE_KEY)) {
        writeAccounts(accounts)
      }
    } catch {
      // تجاهل
    }
  }
  return accounts
}

export function getAdminByEmail(email: string): AdminAccount | null {
  const target = normalizeEmail(email)
  if (!target) return null
  return listAdmins().find((account) => account.email === target) ?? null
}

export function isPrimaryAdmin(email: string): boolean {
  return normalizeEmail(email) === PRIMARY_ADMIN_EMAIL
}

// ============================================================
// تجزئة كلمة المرور — PBKDF2-SHA256 مع ملح عشوائي
// ============================================================

function getSubtleCrypto(): SubtleCrypto {
  const holder = globalThis as typeof globalThis & { crypto?: Crypto }
  if (!holder.crypto?.subtle) {
    throw new Error(
      "المتصفح لا يدعم التخزين الآمن لكلمة المرور. افتحي الموقع عبر HTTPS أو localhost.",
    )
  }
  return holder.crypto.subtle
}

function getRandomValues(bytes: Uint8Array): Uint8Array {
  const holder = globalThis as typeof globalThis & { crypto?: Crypto }
  if (!holder.crypto?.getRandomValues) {
    throw new Error("المتصفح لا يدعم مولد الأرقام العشوائية الآمن.")
  }
  return holder.crypto.getRandomValues(bytes)
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

/** نسخة بمخزن ArrayBuffer مستقل تتوافق مع BufferSource في Web Crypto. */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.length)
  copy.set(bytes)
  return copy.buffer
}

function createSalt(): string {
  return bytesToBase64(getRandomValues(new Uint8Array(16)))
}

async function derivePasswordHash(
  password: string,
  saltBase64: string,
  iterations: number,
): Promise<string> {
  const subtle = getSubtleCrypto()
  const encoder = new TextEncoder()
  const keyMaterial = await subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
  const bits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(base64ToBytes(saltBase64)),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  )
  return bytesToBase64(new Uint8Array(bits))
}

/** مقارنة ثابتة الزمن تقريباً لتقليل تسريب التوقيت. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function emailToNumericId(email: string): number {
  let hash = 0
  for (let i = 0; i < email.length; i += 1) {
    hash = (hash * 31 + email.charCodeAt(i)) >>> 0
  }
  return hash || 1
}

// ============================================================
// الجلسة
// ============================================================

function readStoredSession(): SessionUser | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SessionUser>
    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      typeof parsed.issued_at !== "number" ||
      typeof parsed.expires_at !== "number"
    ) {
      return null
    }
    return parsed as SessionUser
  } catch {
    return null
  }
}

function saveSession(session: SessionUser): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // تجاهل
  }
}

function createSession(account: AdminAccount): SessionUser {
  const issued = Date.now()
  const session: SessionUser = {
    id: emailToNumericId(account.email),
    email: account.email,
    role: account.role,
    brand_id: BRAND_ID,
    full_name_ar: account.full_name_ar,
    issued_at: issued,
    expires_at: issued + SESSION_DURATION_MS,
  }
  saveSession(session)
  return session
}

/** يعيد المستخدم الحالي إن كانت جلسته سارية وحسابه ما زال مصرّحاً. */
export function getCurrentUser(): SessionUser | null {
  if (typeof window === "undefined") return null
  const session = readStoredSession()
  if (!session) return null
  if (!Number.isFinite(session.expires_at) || session.expires_at <= Date.now()) {
    logoutUser()
    return null
  }
  const account = getAdminByEmail(session.email)
  if (
    account &&
    (!account.password_set_at || !account.password_hash) &&
    !session.server_verified
  ) {
    // الحساب موجود محلياً لكن لم تُعيَّن كلمة مروره بعد (وضع محلي فقط)
    logoutUser()
    return null
  }
  if (!account) {
    // جلسة أنشأها الخادم (كوكي HttpOnly) لحساب غير موجود في ذاكرة هذا المتصفح.
    // الصلاحيات الحقيقية تُفحص على الخادم في كل مسار حساس.
    return session
  }
  const synced: SessionUser = session.server_verified
    ? { ...session, brand_id: BRAND_ID }
    : {
        ...session,
        role: account.role,
        full_name_ar: account.full_name_ar,
        brand_id: BRAND_ID,
      }
  if (
    synced.role !== session.role ||
    synced.full_name_ar !== session.full_name_ar ||
    synced.brand_id !== session.brand_id
  ) {
    saveSession(synced)
  }
  return synced
}

/** تسجيل الخروج وإزالة الجلسة فقط (لا يمس الحساب أو كلمة المرور). */
export function logoutUser(): void {
  if (typeof window === "undefined") return
  void postJsonResult("/api/auth/logout", {})
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // تجاهل
  }
  window.dispatchEvent(new Event("mirad:auth-updated"))
}

// ============================================================
// الدخول وأول تعيين لكلمة المرور
// ============================================================

function publicAccountInfo(account: AdminAccount) {
  return {
    email: account.email,
    full_name_ar: account.full_name_ar,
    role: account.role,
    is_primary: account.is_primary,
  }
}

/**
 * تسجيل الدخول بالبريد وكلمة المرور.
 * يعيد `needsSetup` إذا كان الحساب مصرّحاً به ولم تُعيَّن كلمة مروره بعد.
 */
export async function loginUser(email: string, password: string): Promise<LoginResult> {
  const target = normalizeEmail(email)
  if (!target) {
    return { success: false, user: null, error: "يرجى إدخال البريد الإلكتروني." }
  }

  // 1) جلسة الخادم (Vercel + Neon) إن كانت قاعدة البيانات مربوطة.
  const remote = await postJsonResult<LoginResult>("/api/auth/login", {
    email: target,
    password,
  })
  if (remote.status !== 0 && remote.status !== 503) {
    const data = remote.data
    if (data?.needsSetup) {
      return {
        success: false,
        user: null,
        error: null,
        needsSetup: true,
        account: data.account,
      }
    }
    if (remote.ok && data?.success && data.user) {
      saveSession(data.user)
      return { success: true, user: data.user, error: null }
    }
    return {
      success: false,
      user: null,
      error: data?.error ?? "تعذّر تسجيل الدخول.",
    }
  }

  // 2) الوضع المحلي الاحتياطي (تطوير بلا قاعدة بيانات).
  const account = getAdminByEmail(target)
  if (!account) {
    return {
      success: false,
      user: null,
      error: "هذا البريد الإلكتروني غير مصرّح له بالدخول إلى لوحة التحكم.",
    }
  }

  if (!account.password_hash || !account.password_salt) {
    return {
      success: false,
      user: null,
      error: null,
      needsSetup: true,
      account: publicAccountInfo(account),
    }
  }

  if (!password) {
    return { success: false, user: null, error: "يرجى إدخال كلمة المرور." }
  }

  try {
    const iterations = account.password_iterations ?? PBKDF2_ITERATIONS
    const candidate = await derivePasswordHash(password, account.password_salt, iterations)
    if (!safeEqual(candidate, account.password_hash)) {
      return { success: false, user: null, error: "كلمة المرور غير صحيحة." }
    }
  } catch (error) {
    return {
      success: false,
      user: null,
      error: error instanceof Error ? error.message : "تعذّر التحقق من كلمة المرور.",
    }
  }

  return { success: true, user: createSession(account), error: null }
}

/**
 * أول دخول: تعيين كلمة المرور وتأكيدها ثم تثبيت التجزئة.
 * لا يمكن استخدامها لإعادة تعيين كلمة مرور account سبق تعيينها.
 */
export async function setupAdminPassword(input: {
  email: string
  password: string
  confirmPassword: string
  fullName?: string
}): Promise<LoginResult> {
  const target = normalizeEmail(input.email)

  // 1) الخادم أولاً إن كانت قاعدة البيانات مربوطة.
  const remote = await postJsonResult<LoginResult>("/api/auth/setup", {
    email: target,
    password: input.password ?? "",
    confirmPassword: input.confirmPassword,
    fullName: input.fullName,
  })
  if (remote.status !== 0 && remote.status !== 503) {
    const data = remote.data
    if (remote.ok && data?.success && data.user) {
      saveSession(data.user)
      return { success: true, user: data.user, error: null }
    }
    return {
      success: false,
      user: null,
      error: data?.error ?? "تعذّر إتمام أول دخول.",
    }
  }

  // 2) الوضع المحلي الاحتياطي.
  const account = getAdminByEmail(target)
  if (!account) {
    return {
      success: false,
      user: null,
      error: "هذا البريد الإلكتروني غير مصرّح له بالدخول إلى لوحة التحكم.",
    }
  }

  if (account.password_hash || account.password_set_at) {
    return {
      success: false,
      user: null,
      error: "تم تعيين كلمة مرور هذا الحساب مسبقاً. لا تتوفر خاصية إعادة التعيين.",
    }
  }

  const password = input.password ?? ""
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      success: false,
      user: null,
      error: `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
    }
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { success: false, user: null, error: "كلمة المرور طويلة جداً." }
  }
  if (password !== input.confirmPassword) {
    return { success: false, user: null, error: "تأكيد كلمة المرور غير مطابق." }
  }

  try {
    const salt = createSalt()
    const passwordHash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS)
    const accounts = listAdmins().map((entry) => {
      if (entry.email !== target) return entry
      return {
        ...entry,
        full_name_ar:
          input.fullName?.trim() || entry.full_name_ar,
        password_hash: passwordHash,
        password_salt: salt,
        password_iterations: PBKDF2_ITERATIONS,
        password_set_at: nowIso(),
        updated_at: nowIso(),
      }
    })
    writeAccounts(accounts)
    const updated = accounts.find((entry) => entry.email === target)
    if (!updated) {
      return { success: false, user: null, error: "تعذّر حفظ بيانات الحساب." }
    }
    return { success: true, user: createSession(updated), error: null }
  } catch (error) {
    return {
      success: false,
      user: null,
      error: error instanceof Error ? error.message : "تعذّر حفظ كلمة المرور بأمان.",
    }
  }
}

// ============================================================
// إدارة المشرفين — للمدير العام فقط
// ============================================================

export type AdminMutationResult = {
  success: boolean
  error: string | null
  account?: AdminAccount
}

/** مزامنة خلفية مع /api/auth/admins (الخادم يتحقق من صلاحية Super Admin). */
function mirrorAdminAction(
  method: "POST" | "PATCH" | "DELETE",
  body: Record<string, unknown>,
): void {
  void requestJson("/api/auth/admins", { method, body: JSON.stringify(body) })
}

/** إضافة حساب مشرف جديد (يُعيَّن على أول دخول). */
export function addAdmin(input: {
  email: string
  full_name_ar: string
  role: AdminRole
}): AdminMutationResult {
  const email = normalizeEmail(input.email)
  const name = input.full_name_ar.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: "البريد الإلكتروني غير صالح." }
  }
  if (name.length < 3) {
    return { success: false, error: "اسم المشرفة يجب أن يكون 3 أحرف على الأقل." }
  }
  if (!isAdminRole(input.role)) {
    return { success: false, error: "الدور غير صالح." }
  }

  const accounts = listAdmins()
  if (accounts.some((account) => account.email === email)) {
    return { success: false, error: "هذا البريد الإلكتروني مضاف بالفعل." }
  }

  const now = nowIso()
  const account: AdminAccount = {
    email,
    full_name_ar: name,
    role: input.role,
    is_primary: email === PRIMARY_ADMIN_EMAIL,
    password_hash: null,
    password_salt: null,
    password_iterations: null,
    password_set_at: null,
    created_at: now,
    updated_at: now,
  }
  accounts.push(account)
  writeAccounts(accounts)
  mirrorAdminAction("POST", { email, full_name_ar: name, role: input.role })
  return { success: true, error: null, account }
}

/** تعديل دور حساب إداري (لا يمكن تعديل الحساب الأساسي). */
export function updateAdminRole(email: string, role: AdminRole): AdminMutationResult {
  const target = normalizeEmail(email)
  if (target === PRIMARY_ADMIN_EMAIL) {
    return { success: false, error: "لا يمكن تغيير دور الحساب الأساسي." }
  }
  if (!isAdminRole(role)) {
    return { success: false, error: "الدور غير صالح." }
  }

  let updated: AdminAccount | undefined
  const accounts = listAdmins().map((account) => {
    if (account.email !== target) return account
    updated = { ...account, role, updated_at: nowIso() }
    return updated
  })
  if (!updated) {
    return { success: false, error: "الحساب غير موجود." }
  }
  writeAccounts(accounts)
  mirrorAdminAction("PATCH", { email: target, role })
  return { success: true, error: null, account: updated }
}

/** حذف حساب إداري (لا يمكن حذف الحساب الأساسي). */
export function removeAdmin(email: string): AdminMutationResult {
  const target = normalizeEmail(email)
  if (target === PRIMARY_ADMIN_EMAIL) {
    return { success: false, error: "لا يمكن حذف الحساب الأساسي." }
  }
  const accounts = listAdmins()
  const exists = accounts.some((account) => account.email === target)
  if (!exists) {
    return { success: false, error: "الحساب غير موجود." }
  }
  writeAccounts(accounts.filter((account) => account.email !== target))
  mirrorAdminAction("DELETE", { email: target })
  const current = readStoredSession()
  if (current && normalizeEmail(current.email) === target) {
    logoutUser()
  }
  return { success: true, error: null }
}

// ============================================================
// فحص الصلاحيات
// ============================================================

export function hasPermission(
  user: SessionUser | null,
  permission: Permission,
): boolean {
  if (!user) return false
  const allowedRoles = permissionRequirements[permission] ?? []
  return allowedRoles.includes(user.role)
}

export function getUserPermissions(role: UserRole): Permission[] {
  const permissions: Permission[] = []
  for (const perm of Object.keys(permissionRequirements) as Permission[]) {
    if (permissionRequirements[perm].includes(role)) {
      permissions.push(perm)
    }
  }
  return permissions
}

/** المسار المطلوب لحماية صفحات الإدارة. */
export function permissionForAdminPath(pathname: string): Permission | null {
  const clean = pathname.replace(/\/+$/, "") || "/admin"
  if (clean.startsWith("/admin/settings")) return "financial_settings"
  if (clean.startsWith("/admin/coupons")) return "manage_coupons"
  if (clean.startsWith("/admin/products")) return "manage_catalog"
  if (clean.startsWith("/admin/packages")) return "manage_catalog"
  if (clean.startsWith("/admin/catalog")) return "manage_catalog"
  if (clean.startsWith("/admin/reviews")) return "manage_reviews"
  if (clean.startsWith("/admin/marketing")) return "manage_marketing"
  if (clean.startsWith("/admin/live-editor")) return "manage_live_editor"
  if (clean.startsWith("/admin/media")) return "manage_live_editor"
  if (clean.startsWith("/admin/admins")) return "manage_admins"
  if (clean.startsWith("/admin/orders")) return "view_orders"
  if (clean.startsWith("/admin/customers")) return "view_customers"
  if (clean.startsWith("/admin/followups")) return "view_customers"
  if (clean === "/admin") return "view_dashboard"
  return "view_dashboard"
}

// ============================================================
// AuthGuard — للتوافق مع الاستخدام القديم
// ============================================================

export type AuthGuardProps = {
  permission: Permission
  children: React.ReactNode
  loginPath?: string
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  permission,
  children,
}) => {
  const user = getCurrentUser()
  if (!user || !hasPermission(user, permission)) return null
  return children
}
