const ACCOUNTS_KEY = 'kairos_accounts'
const ITERATIONS = 210000

interface Account {
  name: string
  email: string
  salt: string
  hash: string
}

const normalize = (email: string) => email.trim().toLowerCase()
const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

function readAccounts(): Account[] {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]') as Account[]
  } catch {
    return []
  }
}

async function hashPassword(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256)
  return toB64(bits)
}

export async function signUp(name: string, email: string, password: string) {
  const accounts = readAccounts()
  const mail = normalize(email)
  if (accounts.some((a) => a.email === mail)) throw new Error('An account with this email already exists. Log in instead.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await hashPassword(password, salt)
  accounts.push({ name, email: mail, salt: toB64(salt.buffer), hash })
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  return { name, email: mail }
}

export async function signIn(email: string, password: string) {
  const mail = normalize(email)
  const account = readAccounts().find((a) => a.email === mail)
  if (!account) throw new Error('No account found for this email. Sign up first.')
  const hash = await hashPassword(password, fromB64(account.salt))
  if (hash !== account.hash) throw new Error('Wrong password.')
  return { name: account.name, email: account.email }
}