import { createServer } from 'node:http';
import { randomBytes, randomUUID, createHash, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const scrypt = promisify(scryptCb);
const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const port = Number(process.env.PORT || 3000);
const siteOrigin = (process.env.SITE_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');
const frontendOrigin = (process.env.FRONTEND_ORIGIN || 'https://zooky1777-creator.github.io').replace(/\/$/, '');
const production = process.env.NODE_ENV === 'production';
const trustProxy = process.env.TRUST_PROXY === 'true';
const cookieName = production ? '__Host-ikhmongol_session' : 'ikhmongol_session';
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 });
const rateLimits = new Map();
const LIMIT_WINDOW = 15 * 60 * 1000;

function hashToken(token) { return createHash('sha256').update(token).digest('hex'); }
function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
function serializeUser(row) {
  return { id: row.id, name: row.name, email: row.email, country: row.country, company: row.company, role: row.role, approvalStatus: row.approval_status || 'approved', createdAt: row.created_at };
}
function send(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers });
  res.end(body);
}
function setCookie(res, token, maxAge = 7 * 24 * 60 * 60) {
  const secure = production ? '; Secure' : '';
  const sameSite = production ? '; SameSite=None' : '; SameSite=Lax';
  res.setHeader('Set-Cookie', cookieName + '=' + encodeURIComponent(token) + '; Path=/; HttpOnly' + sameSite + '; Max-Age=' + maxAge + secure);
}
function getCookie(req, name) {
  const parts = String(req.headers.cookie || '').split(';');
  for (const part of parts) {
    const i = part.indexOf('=');
    if (i >= 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}
function requestIp(req) {
  if (trustProxy && req.headers['x-forwarded-for']) return String(req.headers['x-forwarded-for']).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}
function isRateLimited(req, scope, max = 12) {
  const now = Date.now();
  const key = scope + ':' + requestIp(req);
  const old = rateLimits.get(key) || { start: now, count: 0 };
  if (now - old.start > LIMIT_WINDOW) { old.start = now; old.count = 0; }
  old.count += 1;
  rateLimits.set(key, old);
  return old.count > max;
}
async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64 * 1024) throw Object.assign(new Error('Request too large'), { status: 413 });
  }
  try { return JSON.parse(raw || '{}'); }
  catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
function text(value, max = 4000) { return String(value ?? '').trim().slice(0, max); }
function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254; }
function validUuid(value) { return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(String(value || '')); }
async function passwordHash(password, salt = randomBytes(16)) {
  const derived = await scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { salt: salt.toString('hex'), hash: Buffer.from(derived).toString('hex') };
}
async function createSession(res, userId) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await pool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)', [hashToken(token), userId, expires]);
  setCookie(res, token);
}
async function currentUser(req) {
  const token = getCookie(req, cookieName);
  if (!token) return null;
  const result = await pool.query('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>NOW()', [hashToken(token)]);
  return result.rows[0] || null;
}
async function requireRole(req, res, roles) {
  const user = await currentUser(req);
  if (!user) { send(res, 401, { error: 'Нэвтэрнэ үү.' }); return null; }
  if (!roles.includes(user.role)) { send(res, 403, { error: 'Энэ үйлдэлд эрх хүрэхгүй байна.' }); return null; }
  return user;
}
function requireSameOrigin(req, res) {
  const origin = req.headers.origin;
  if (!origin || (origin !== siteOrigin && origin !== frontendOrigin)) { send(res, 403, { error: 'Хүсэлтийн эх үүсвэр зөвшөөрөгдсөнгүй.' }); return false; }
  return true;
}
function securityHeaders(res) {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('content-security-policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
}
async function bootstrapAdmin() {
  const email = text(process.env.ADMIN_EMAIL, 254).toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const existing = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
  if (existing.rowCount) return;
  if (!email || !password) {
    console.warn('No administrator is configured. Set ADMIN_EMAIL and ADMIN_PASSWORD before opening admin access.');
    return;
  }
  if (!validEmail(email) || password.length < 16) throw new Error('Initial admin email is invalid or ADMIN_PASSWORD is shorter than 16 characters.');
  const { salt, hash } = await passwordHash(password);
  await pool.query('INSERT INTO users (id,name,email,country,company,role,password_salt,password_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [randomUUID(), 'Administrator', email, '', '', 'admin', salt, hash]);
  console.info('Initial administrator configured from environment. Remove ADMIN_PASSWORD from the runtime environment after provisioning.');
}
async function init() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      country TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('investor','company','admin')),
      password_salt TEXT NOT NULL, password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved';
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS projects (
      id UUID PRIMARY KEY, owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL, category TEXT NOT NULL, location TEXT NOT NULL,
      budget TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT '', instrument TEXT NOT NULL DEFAULT '',
      registry TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')) DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), reviewed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS projects_public_idx ON projects(status, created_at DESC);
    CREATE TABLE IF NOT EXISTS investment_requests (
      id UUID PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      regions JSONB NOT NULL DEFAULT '[]'::jsonb, type TEXT NOT NULL, amount TEXT NOT NULL DEFAULT '',
      instrument TEXT NOT NULL DEFAULT '', timeline TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS project_interests (
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (project_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS investor_applications (
      id UUID PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      investment_amount TEXT NOT NULL, interested_sector TEXT NOT NULL,
      investment_experience TEXT NOT NULL, cooperation_terms TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('new','under_review','approved','rejected','matched')) DEFAULT 'new',
      admin_notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS investor_applications_admin_idx ON investor_applications(status, created_at DESC);
    CREATE TABLE IF NOT EXISTS company_project_applications (
      id UUID PRIMARY KEY, organization_or_project_name TEXT NOT NULL, contact_person_name TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT NOT NULL, requested_amount TEXT NOT NULL, sector TEXT NOT NULL,
      short_description TEXT NOT NULL, investment_purpose TEXT NOT NULL,
      proposed_return_terms TEXT NOT NULL, cooperation_type TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('new','under_review','approved','rejected','matched')) DEFAULT 'new',
      admin_notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS company_applications_admin_idx ON company_project_applications(status, created_at DESC);
    CREATE TABLE IF NOT EXISTS application_matches (
      id UUID PRIMARY KEY,
      investor_id UUID NOT NULL REFERENCES investor_applications(id) ON DELETE CASCADE,
      company_project_id UUID NOT NULL REFERENCES company_project_applications(id) ON DELETE CASCADE,
      match_status TEXT NOT NULL CHECK (match_status IN ('proposed','contacted','in_discussion','closed')) DEFAULT 'proposed',
      admin_note TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (investor_id, company_project_id)
    );
    CREATE INDEX IF NOT EXISTS application_matches_created_idx ON application_matches(created_at DESC);
  `);
  await bootstrapAdmin();
}
async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const pathname = url.pathname;
  if (method === 'GET' && pathname === '/api/health') return send(res, 200, { status: 'ok' });
  if (['POST','PUT','PATCH','DELETE'].includes(method) && !requireSameOrigin(req, res)) return;
  if (method === 'GET' && pathname === '/api/me') {
    const user = await currentUser(req);
    return send(res, 200, { user: user ? serializeUser(user) : null });
  }
  if (method === 'POST' && pathname === '/api/applications/investor') {
    if (isRateLimited(req, 'investor-application', 8)) return send(res, 429, { error: 'Хэт олон хүсэлт илгээлээ. Дараа дахин оролдоно уу.' });
    const b = await readJson(req);
    if (text(b.website, 200)) return send(res, 201, { ok: true });
    const fullName=text(b.fullName,120), email=text(b.email,254).toLowerCase(), phone=text(b.phone,40);
    const investmentAmount=text(b.investmentAmount,120), interestedSector=text(b.interestedSector,100);
    const investmentExperience=text(b.investmentExperience,2000), cooperationTerms=text(b.cooperationTerms,2000), notes=text(b.notes,3000);
    if (b.privacyConsent !== true) return send(res, 400, { error: 'Мэдээлэл ашиглах зөвшөөрлөө баталгаажуулна уу.' });
    if (!fullName || !validEmail(email) || phone.length < 5 || !investmentAmount || !interestedSector || !investmentExperience || !cooperationTerms) {
      return send(res, 400, { error: 'Шаардлагатай мэдээллийг шалгаж, бүх талбарыг бөглөнө үү.' });
    }
    await pool.query('INSERT INTO investor_applications (id,full_name,email,phone,investment_amount,interested_sector,investment_experience,cooperation_terms,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [randomUUID(),fullName,email,phone,investmentAmount,interestedSector,investmentExperience,cooperationTerms,notes]);
    return send(res, 201, { ok: true });
  }
  if (method === 'POST' && pathname === '/api/applications/company-project') {
    if (isRateLimited(req, 'company-application', 8)) return send(res, 429, { error: 'Хэт олон хүсэлт илгээлээ. Дараа дахин оролдоно уу.' });
    const b = await readJson(req);
    if (text(b.website, 200)) return send(res, 201, { ok: true });
    const organizationOrProjectName=text(b.organizationOrProjectName,160), contactPersonName=text(b.contactPersonName,120);
    const email=text(b.email,254).toLowerCase(), phone=text(b.phone,40), requestedAmount=text(b.requestedAmount,120);
    const sector=text(b.sector,100), shortDescription=text(b.shortDescription,5000), investmentPurpose=text(b.investmentPurpose,2000);
    const proposedReturnTerms=text(b.proposedReturnTerms,2000), cooperationType=text(b.cooperationType,120);
    if (b.privacyConsent !== true) return send(res, 400, { error: 'Мэдээлэл ашиглах зөвшөөрлөө баталгаажуулна уу.' });
    if (!organizationOrProjectName || !contactPersonName || !validEmail(email) || phone.length < 5 || !requestedAmount || !sector || !shortDescription || !investmentPurpose || !proposedReturnTerms || !cooperationType) {
      return send(res, 400, { error: 'Шаардлагатай мэдээллийг шалгаж, бүх талбарыг бөглөнө үү.' });
    }
    await pool.query('INSERT INTO company_project_applications (id,organization_or_project_name,contact_person_name,email,phone,requested_amount,sector,short_description,investment_purpose,proposed_return_terms,cooperation_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [randomUUID(),organizationOrProjectName,contactPersonName,email,phone,requestedAmount,sector,shortDescription,investmentPurpose,proposedReturnTerms,cooperationType]);
    return send(res, 201, { ok: true });
  }
  if (method === 'POST' && pathname === '/api/register') {
    if (isRateLimited(req, 'register', 8)) return send(res, 429, { error: 'Хэт олон удаа оролдлоо. Дараа дахин оролдоно уу.' });
    const b = await readJson(req);
    const role = b.role === 'company' ? 'company' : b.role === 'investor' ? 'investor' : '';
    const name = text(b.name, 100), email = text(b.email, 254).toLowerCase(), country = text(b.country, 80), company = text(b.company, 140), password = String(b.password || '');
    if (!role || !name || !validEmail(email) || !country || (role === 'company' && !company) || password.length < 12 || password.length > 200) return send(res, 400, { error: 'Бүртгэлийн мэдээллээ шалгана уу. Нууц үг 12-оос доошгүй тэмдэгт байна.' });
    const { salt, hash } = await passwordHash(password);
    const id = randomUUID();
    try {
      const result = await pool.query("INSERT INTO users (id,name,email,country,company,role,password_salt,password_hash,approval_status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending') RETURNING *", [id,name,email,country,company,role,salt,hash]);
      return send(res, 201, { pending: true, user: serializeUser(result.rows[0]) });
    } catch (error) { if (error.code === '23505') return send(res, 409, { error: 'Энэ и-мэйлээр бүртгэл үүссэн байна.' }); throw error; }
  }
  if (method === 'POST' && pathname === '/api/login') {
    if (isRateLimited(req, 'login', 10)) return send(res, 429, { error: 'Хэт олон удаа нэвтрэхийг оролдлоо. 15 минутын дараа дахин оролдоно уу.' });
    const b = await readJson(req), email = text(b.email, 254).toLowerCase(), password = String(b.password || '');
    const result = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    const user = result.rows[0];
    const candidate = user ? await passwordHash(password, Buffer.from(user.password_salt, 'hex')) : { hash: '0'.repeat(128) };
    if (!user || !safeEqual(candidate.hash, user.password_hash) || (b.adminOnly && user.role !== 'admin')) return send(res, 401, { error: 'Нэвтрэх мэдээлэл буруу байна.' });
    if (user.role !== 'admin' && (user.approval_status || 'approved') !== 'approved') {
      return send(res, 403, { error: user.approval_status === 'rejected' ? 'Таны бүртгэлийг админ татгалзсан байна.' : 'Таны бүртгэл админы баталгаажуулалтыг хүлээж байна.' });
    }
    await createSession(res, user.id);
    return send(res, 200, { user: serializeUser(user) });
  }
  if (method === 'POST' && pathname === '/api/logout') {
    const token = getCookie(req, cookieName);
    if (token) await pool.query('DELETE FROM sessions WHERE token_hash=$1', [hashToken(token)]);
    setCookie(res, '', 0);
    return send(res, 200, { ok: true });
  }
  if (method === 'GET' && pathname === '/api/projects') {
    const params = [ ];
    let query = "SELECT p.id,p.title,p.category,p.location,p.budget,p.stage,p.instrument,p.registry,p.summary,p.created_at,u.company,u.name AS owner_name FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.status='approved'";
    const sector = text(url.searchParams.get('sector'), 80), location = text(url.searchParams.get('location'), 120);
    if (sector) { params.push(sector); query += ' AND p.category=$' + params.length; }
    if (location) { params.push('%' + location.replace(/[\\%_]/g, '\\$&') + '%'); query += ' AND p.location ILIKE $' + params.length; }
    query += ' ORDER BY p.created_at DESC LIMIT 100';
    const result = await pool.query(query, params);
    return send(res, 200, { projects: result.rows });
  }
  if (method === 'GET' && pathname === '/api/dashboard') {
    const user = await requireRole(req, res, ['investor','company']); if (!user) return;
    if (user.role === 'company') {
      const projects = await pool.query('SELECT * FROM projects WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]);
      return send(res, 200, { projects: projects.rows });
    }
    const requests = await pool.query('SELECT * FROM investment_requests WHERE user_id=$1 ORDER BY created_at DESC', [user.id]);
    const interests = await pool.query('SELECT p.* FROM project_interests i JOIN projects p ON p.id=i.project_id WHERE i.user_id=$1 ORDER BY i.created_at DESC', [user.id]);
    return send(res, 200, { requests: requests.rows, interests: interests.rows });
  }
  if (method === 'POST' && pathname === '/api/projects') {
    const user = await requireRole(req, res, ['company']); if (!user) return;
    const b = await readJson(req), title = text(b.title, 120), category = text(b.category, 80), location = text(b.location, 120), summary = text(b.summary, 5000);
    if (!title || !category || !location || !summary) return send(res, 400, { error: 'Төслийн нэр, салбар, байршил, дэлгэрэнгүй танилцуулгыг бөглөнө үү.' });
    const result = await pool.query('INSERT INTO projects (id,owner_id,title,category,location,budget,stage,instrument,registry,summary) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *', [randomUUID(),user.id,title,category,location,text(b.budget,120),text(b.stage,100),text(b.instrument,120),text(b.registry,100),summary]);
    return send(res, 201, { project: result.rows[0] });
  }
  if (method === 'POST' && pathname === '/api/requests') {
    const user = await requireRole(req, res, ['investor']); if (!user) return;
    const b = await readJson(req), regions = Array.isArray(b.regions) ? b.regions.map(x=>text(x,80)).filter(Boolean).slice(0,5) : [];
    const type = text(b.type, 100);
    if (!regions.length || !type) return send(res, 400, { error: 'Сонирхож буй бүс болон хөрөнгө оруулах чиглэлээ сонгоно уу.' });
    const result = await pool.query('INSERT INTO investment_requests (id,user_id,regions,type,amount,instrument,timeline,notes) VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8) RETURNING *', [randomUUID(),user.id,JSON.stringify(regions),type,text(b.amount,120),text(b.instrument,120),text(b.timeline,80),text(b.notes,2000)]);
    return send(res, 201, { request: result.rows[0] });
  }
  const interestMatch = pathname.match(/^\/api\/projects\/([0-9a-f-]{36})\/interest$/i);
  if (method === 'POST' && interestMatch) {
    const user = await requireRole(req, res, ['investor']); if (!user) return;
    const project = await pool.query("SELECT id FROM projects WHERE id=$1 AND status='approved'", [interestMatch[1]]);
    if (!project.rowCount) return send(res, 404, { error: 'Төсөл олдсонгүй.' });
    await pool.query('INSERT INTO project_interests (project_id,user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [interestMatch[1],user.id]);
    return send(res, 201, { ok: true });
  }
  if (method === 'GET' && pathname === '/api/admin/dashboard') {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    const [counts,pending,approved,users,requests,investorApplications,companyApplications,matches] = await Promise.all([
      pool.query("SELECT COUNT(*) FILTER (WHERE role<>'admin') AS users,(SELECT COUNT(*) FROM projects) AS projects,(SELECT COUNT(*) FROM projects WHERE status='pending') AS pending,(SELECT COUNT(*) FROM investment_requests) AS requests,(SELECT COUNT(*) FROM investor_applications) AS investor_applications,(SELECT COUNT(*) FROM company_project_applications) AS company_applications,(SELECT COUNT(*) FROM application_matches) AS matches FROM users"),
      pool.query("SELECT p.*,u.company,u.name AS owner_name FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.status='pending' ORDER BY p.created_at ASC"),
      pool.query("SELECT p.*,u.company,u.name AS owner_name FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.status='approved' ORDER BY p.created_at DESC"),
      pool.query("SELECT id,name,email,country,company,role,approval_status,created_at FROM users WHERE role<>'admin' ORDER BY created_at DESC LIMIT 200"),
      pool.query("SELECT r.id,r.regions,r.type,r.amount,r.instrument,r.timeline,r.notes,r.status,r.created_at,u.name AS investor_name,u.email,u.country,u.company FROM investment_requests r JOIN users u ON u.id=r.user_id ORDER BY r.created_at DESC LIMIT 500"),
      pool.query('SELECT * FROM investor_applications ORDER BY created_at DESC LIMIT 500'),
      pool.query('SELECT * FROM company_project_applications ORDER BY created_at DESC LIMIT 500'),
      pool.query('SELECT m.*,i.full_name AS investor_name,i.email AS investor_email,c.organization_or_project_name,c.contact_person_name,c.email AS company_email FROM application_matches m JOIN investor_applications i ON i.id=m.investor_id JOIN company_project_applications c ON c.id=m.company_project_id ORDER BY m.created_at DESC LIMIT 500')
    ]);
    return send(res, 200, { counts: counts.rows[0], pending: pending.rows, approved: approved.rows, users: users.rows, requests: requests.rows, investorApplications: investorApplications.rows, companyApplications: companyApplications.rows, matches: matches.rows });
  }
  const userReviewMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/status$/i);
  if (method === 'PATCH' && userReviewMatch) {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    if (!validUuid(userReviewMatch[1])) return send(res, 400, { error: 'Хэрэглэгчийн дугаар буруу байна.' });
    const b = await readJson(req), status = text(b.status, 20);
    if (!['approved','rejected'].includes(status)) return send(res, 400, { error: 'Бүртгэлийн төлөв буруу байна.' });
    const result = await pool.query("UPDATE users SET approval_status=$1 WHERE id=$2 AND role<>'admin' RETURNING id,name,email,role,approval_status", [status,userReviewMatch[1]]);
    if (!result.rowCount) return send(res, 404, { error: 'Хэрэглэгч олдсонгүй.' });
    return send(res, 200, { user: result.rows[0] });
  }
  const applicationReviewMatch = pathname.match(/^\/api\/admin\/applications\/(investor|company-project)\/([0-9a-f-]{36})$/i);
  if (method === 'PATCH' && applicationReviewMatch) {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    if (!validUuid(applicationReviewMatch[2])) return send(res, 400, { error: 'Хүсэлтийн дугаар буруу байна.' });
    const b = await readJson(req), status = text(b.status, 20), adminNotes = text(b.adminNotes, 5000);
    if (!['new','under_review','approved','rejected','matched'].includes(status)) return send(res, 400, { error: 'Хүсэлтийн төлөв буруу байна.' });
    const table = applicationReviewMatch[1].toLowerCase() === 'investor' ? 'investor_applications' : 'company_project_applications';
    const result = await pool.query(`UPDATE ${table} SET status=$1,admin_notes=$2 WHERE id=$3 RETURNING id,status,admin_notes`, [status,adminNotes,applicationReviewMatch[2]]);
    if (!result.rowCount) return send(res, 404, { error: 'Хүсэлт олдсонгүй.' });
    return send(res, 200, { application: result.rows[0] });
  }
  if (method === 'POST' && pathname === '/api/admin/matches') {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    const b = await readJson(req), investorId=text(b.investorId,36), companyProjectId=text(b.companyProjectId,36), adminNote=text(b.adminNote,3000);
    if (!validUuid(investorId) || !validUuid(companyProjectId)) return send(res, 400, { error: 'Хөрөнгө оруулагч болон төслийг сонгоно уу.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const investor = await client.query("SELECT id,status FROM investor_applications WHERE id=$1 FOR UPDATE", [investorId]);
      const company = await client.query("SELECT id,status FROM company_project_applications WHERE id=$1 FOR UPDATE", [companyProjectId]);
      if (!investor.rowCount || !company.rowCount) { await client.query('ROLLBACK'); return send(res, 404, { error: 'Сонгосон хүсэлтүүдийн аль нэг олдсонгүй.' }); }
      if (!['approved','matched'].includes(investor.rows[0].status) || !['approved','matched'].includes(company.rows[0].status)) { await client.query('ROLLBACK'); return send(res, 400, { error: 'Тааруулахын өмнө хоёр хүсэлтийг админ баталсан байх шаардлагатай.' }); }
      const inserted = await client.query("INSERT INTO application_matches (id,investor_id,company_project_id,match_status,admin_note) VALUES ($1,$2,$3,'proposed',$4) ON CONFLICT (investor_id,company_project_id) DO NOTHING RETURNING *", [randomUUID(),investorId,companyProjectId,adminNote]);
      if (!inserted.rowCount) { await client.query('ROLLBACK'); return send(res, 409, { error: 'Энэ хөрөнгө оруулагч ба төсөлд өмнө нь тааруулалт үүсгэсэн байна.' }); }
      await client.query("UPDATE investor_applications SET status='matched' WHERE id=$1", [investorId]);
      await client.query("UPDATE company_project_applications SET status='matched' WHERE id=$1", [companyProjectId]);
      await client.query('COMMIT');
      return send(res, 201, { match: inserted.rows[0] });
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  const matchReviewMatch = pathname.match(/^\/api\/admin\/matches\/([0-9a-f-]{36})$/i);
  if (method === 'PATCH' && matchReviewMatch) {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    if (!validUuid(matchReviewMatch[1])) return send(res, 400, { error: 'Тааруулалтын дугаар буруу байна.' });
    const b = await readJson(req), status=text(b.matchStatus,20), adminNote=text(b.adminNote,3000);
    if (!['proposed','contacted','in_discussion','closed'].includes(status)) return send(res, 400, { error: 'Тааруулалтын төлөв буруу байна.' });
    const result = await pool.query('UPDATE application_matches SET match_status=$1,admin_note=$2,updated_at=NOW() WHERE id=$3 RETURNING id,match_status,admin_note,updated_at', [status,adminNote,matchReviewMatch[1]]);
    if (!result.rowCount) return send(res, 404, { error: 'Тааруулалт олдсонгүй.' });
    return send(res, 200, { match: result.rows[0] });
  }
  const reviewMatch = pathname.match(/^\/api\/admin\/projects\/([0-9a-f-]{36})\/status$/i);
  if (method === 'POST' && reviewMatch) {
    const user = await requireRole(req, res, ['admin']); if (!user) return;
    const b = await readJson(req), status = b.status;
    if (!['approved','rejected'].includes(status)) return send(res, 400, { error: 'Төслийн төлөв буруу байна.' });
    const result = await pool.query('UPDATE projects SET status=$1,reviewed_at=NOW() WHERE id=$2 AND status=\'pending\' RETURNING id,status', [status,reviewMatch[1]]);
    if (!result.rowCount) return send(res, 404, { error: 'Хүлээгдэж буй төсөл олдсонгүй.' });
    return send(res, 200, { project: result.rows[0] });
  }
  return send(res, 404, { error: 'Хүссэн зам олдсонгүй.' });
}
async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
  const name = url.pathname === '/' || url.pathname === '/index.html' ? 'index.html' : url.pathname === '/production-client.js' ? 'production-client.js' : url.pathname === '/workflow-client.js' ? 'workflow-client.js' : '';
  if (!name) return send(res, 404, { error: 'Not found' });
  try {
    const contents = await readFile(path.join(publicDir, name));
    securityHeaders(res);
    res.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'cache-control': name === 'index.html' ? 'no-cache' : 'public, max-age=300' });
    res.end(req.method === 'HEAD' ? undefined : contents);
  } catch { send(res, 404, { error: 'Not found' }); }
}

await init();
const server = createServer(async (req, res) => {
  securityHeaders(res);
  const requestOrigin = req.headers.origin;
  if (requestOrigin === frontendOrigin || requestOrigin === siteOrigin) {
    res.setHeader('access-control-allow-origin', requestOrigin);
    res.setHeader('access-control-allow-credentials', 'true');
    res.setHeader('vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('access-control-allow-methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('access-control-allow-headers', 'Content-Type');
    res.writeHead(204);
    return res.end();
  }
  try {
    if (production && trustProxy && req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
      const host = req.headers.host || new URL(siteOrigin).host;
      res.writeHead(308, { location: 'https://' + host + (req.url || '/') });
      return res.end();
    }
    const url = new URL(req.url || '/', siteOrigin);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return await serveStatic(req, res, url);
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error('Request failed:', error.message);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Системийн алдаа гарлаа.' : error.message });
    else res.destroy();
  }
});
server.listen(port, '0.0.0.0', () => console.info('Ikh Mongol site listening on port ' + port));
process.on('SIGTERM', async () => { server.close(); await pool.end(); process.exit(0); });
