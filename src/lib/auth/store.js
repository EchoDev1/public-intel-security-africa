import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '../supabase/server';
import { isSupabaseConfigured } from '../supabase/client';
import { getContent, saveContent } from '../contentStore';

// Resilient fallback storage path
const DATA_DIR = path.join(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const VERIFY_FILE = path.join(DATA_DIR, 'verifications.json');

// Ensure local fallback storage directory exists
function ensureStorage() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify({}, null, 2));
    }
    if (!fs.existsSync(VERIFY_FILE)) {
      fs.writeFileSync(VERIFY_FILE, JSON.stringify({}, null, 2));
    }
  } catch (err) {
    console.warn('Local auth file store init note:', err.message);
  }
}

// In-memory cache for speed
const memoryUsers = new Map();
const memoryVerifications = new Map();

// Helper to hash passwords securely
export function hashPassword(password) {
  if (!password) return '';
  return crypto.createHash('sha256').update(password + 'pi-sec-salt-2026').digest('hex');
}

// Helper to generate a secure 6-digit OTP
export function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * 1. Store Pending Email Verification (Sign-up only)
 */
export async function savePendingVerification({ email, fullName, password, code, expiresAt }) {
  ensureStorage();
  const cleanEmail = email.trim().toLowerCase();
  const record = {
    email: cleanEmail,
    fullName: fullName || cleanEmail.split('@')[0],
    passwordHash: hashPassword(password),
    rawPassword: password, // preserved temporarily until 6-digit code verification activates account
    code,
    expiresAt: expiresAt || Date.now() + 15 * 60 * 1000, // 15 minutes
    createdAt: Date.now()
  };

  memoryVerifications.set(cleanEmail, record);

  try {
    let all = {};
    if (fs.existsSync(VERIFY_FILE)) {
      all = JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf-8'));
    }
    all[cleanEmail] = record;
    fs.writeFileSync(VERIFY_FILE, JSON.stringify(all, null, 2));
  } catch (_) {}

  // Attempt Supabase sync if table exists
  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('email_verifications').upsert({
        email: cleanEmail,
        code,
        full_name: record.fullName,
        expires_at: new Date(record.expiresAt).toISOString()
      }, { onConflict: 'email' });
    } catch (_) {}
  }

  return record;
}

/**
 * 2. Get Pending Verification Record
 */
export async function getPendingVerification(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return null;
  
  // Check memory
  if (memoryVerifications.has(cleanEmail)) {
    return memoryVerifications.get(cleanEmail);
  }

  // Check file storage
  try {
    ensureStorage();
    if (fs.existsSync(VERIFY_FILE)) {
      const all = JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf-8'));
      if (all[cleanEmail]) {
        memoryVerifications.set(cleanEmail, all[cleanEmail]);
        return all[cleanEmail];
      }
    }
  } catch (_) {}

  // Check Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      const { data } = await supabase.from('email_verifications').select('*').eq('email', cleanEmail).single();
      if (data) {
        return {
          email: data.email,
          fullName: data.full_name,
          code: data.code,
          expiresAt: new Date(data.expires_at).getTime()
        };
      }
    } catch (_) {}
  }

  return null;
}

/**
 * 3. Remove Verification Record
 */
export async function removePendingVerification(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return;
  memoryVerifications.delete(cleanEmail);
  try {
    ensureStorage();
    if (fs.existsSync(VERIFY_FILE)) {
      const all = JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf-8'));
      delete all[cleanEmail];
      fs.writeFileSync(VERIFY_FILE, JSON.stringify(all, null, 2));
    }
  } catch (_) {}

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('email_verifications').delete().eq('email', cleanEmail);
    } catch (_) {}
  }
}

/**
 * 4. Save Verified User Account (after successful OTP code verification)
 */
export async function saveVerifiedUser({ email, fullName, passwordHash, rawPassword }) {
  ensureStorage();
  const cleanEmail = email.trim().toLowerCase();
  const namePart = cleanEmail.split('@')[0];
  const displayName = fullName || (namePart.charAt(0).toUpperCase() + namePart.slice(1));

  const user = {
    id: 'user_' + crypto.randomUUID().slice(0, 8),
    email: cleanEmail,
    fullName: fullName || displayName,
    displayName,
    passwordHash: passwordHash || '',
    role: 'reader',
    isVerified: true,
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    bio: 'Reader Member',
    avatarInitial: displayName.charAt(0).toUpperCase(),
    verifiedAt: new Date().toISOString()
  };

  memoryUsers.set(cleanEmail, user);

  // 1. Write to local fallback storage
  try {
    let all = {};
    if (fs.existsSync(USERS_FILE)) {
      all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
    }
    all[cleanEmail] = user;
    fs.writeFileSync(USERS_FILE, JSON.stringify(all, null, 2));
  } catch (_) {}

  // 2. Sync to Supabase reader_accounts table
  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('reader_accounts').upsert({
        email: cleanEmail,
        full_name: user.fullName,
        display_name: user.displayName,
        role: user.role,
        is_verified: true,
        verified_at: user.verifiedAt
      }, { onConflict: 'email' });
    } catch (_) {}

    // 3. Sync into Supabase Auth with bcrypt password if password available
    if (rawPassword) {
      try {
        const supabase = createServerSupabaseClient();
        // Check if user already exists in Supabase Auth
        const { data: listData } = await supabase.auth.admin.listUsers();
        const existingAuthUser = listData?.users?.find(u => u.email?.toLowerCase() === cleanEmail);

        if (existingAuthUser) {
          await supabase.auth.admin.updateUserById(existingAuthUser.id, {
            password: rawPassword,
            email_confirm: true,
            user_metadata: { full_name: user.fullName }
          });
        } else {
          await supabase.auth.admin.createUser({
            email: cleanEmail,
            password: rawPassword,
            email_confirm: true,
            user_metadata: { full_name: user.fullName }
          });
        }
      } catch (err) {
        console.warn('Supabase auth sync notice:', err.message);
      }
    }
  }

  // 4. Remove pending verification since account is now verified
  await removePendingVerification(cleanEmail);

  return user;
}

export async function getUserProfileOverrides() {
  try {
    const profiles = await getContent('user_profiles', {});
    return profiles && typeof profiles === 'object' ? profiles : {};
  } catch (_) {
    return {};
  }
}

/**
 * 5. Get User by Email
 */
export async function getUserByEmail(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  const overrides = await getUserProfileOverrides();
  const override = overrides[cleanEmail] || null;

  // Super Admin predefined profile (merged with any saved profile edits)
  if (cleanEmail === 'ekpendudakore@gmail.com') {
    const baseAdmin = {
      displayName: 'Dakore Ekpendu',
      fullName: 'Dakore Ekpendu',
      email: 'Ekpendudakore@gmail.com',
      role: 'admin',
      isVerified: true,
      joinedDate: 'September 2026',
      bio: 'Executive Director & Chief Editor',
      avatar: '',
      avatarInitial: 'D'
    };
    const merged = override ? { ...baseAdmin, ...override, role: 'admin', email: 'Ekpendudakore@gmail.com' } : baseAdmin;
    merged.avatarInitial = (merged.displayName || merged.fullName || 'D').charAt(0).toUpperCase();
    return merged;
  }

  let foundUser = null;

  if (memoryUsers.has(cleanEmail)) {
    foundUser = memoryUsers.get(cleanEmail);
  }

  if (!foundUser) {
    try {
      ensureStorage();
      if (fs.existsSync(USERS_FILE)) {
        const all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
        if (all[cleanEmail]) {
          memoryUsers.set(cleanEmail, all[cleanEmail]);
          foundUser = all[cleanEmail];
        }
      }
    } catch (_) {}
  }

  // Check Supabase reader_accounts table
  if (!foundUser && isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase.from('reader_accounts').select('*').eq('email', cleanEmail).single();
      if (!error && data) {
        const namePart = cleanEmail.split('@')[0];
        foundUser = {
          id: data.id || ('user_' + crypto.randomUUID().slice(0, 8)),
          email: cleanEmail,
          fullName: data.full_name || namePart,
          displayName: data.display_name || data.full_name || namePart,
          role: data.role || 'reader',
          isVerified: Boolean(data.is_verified),
          joinedDate: data.created_at ? new Date(data.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recently Joined',
          bio: 'Reader Member',
          avatar: '',
          avatarInitial: (data.display_name || data.full_name || namePart).charAt(0).toUpperCase(),
          verifiedAt: data.verified_at
        };
        memoryUsers.set(cleanEmail, foundUser);
      }
    } catch (_) {}
  }

  if (!foundUser && override) {
    foundUser = {
      id: override.id || ('user_' + crypto.randomUUID().slice(0, 8)),
      email: cleanEmail,
      fullName: override.fullName || cleanEmail.split('@')[0],
      displayName: override.displayName || override.fullName || cleanEmail.split('@')[0],
      role: override.role || 'reader',
      isVerified: true,
      joinedDate: override.joinedDate || 'Recently Joined',
      bio: override.bio || 'Reader Member',
      avatar: override.avatar || '',
      avatarInitial: (override.displayName || override.fullName || cleanEmail).charAt(0).toUpperCase()
    };
  }

  if (foundUser && override) {
    const merged = { ...foundUser, ...override, email: foundUser.email };
    merged.avatarInitial = (merged.displayName || merged.fullName || cleanEmail).charAt(0).toUpperCase();
    return merged;
  }

  return foundUser;
}

/**
 * 6. Authenticate User Credentials (Strict Password Verification)
 * Validates either via Supabase Auth (bcrypt) or local salted SHA-256 store.
 * Returns { valid: boolean, user: Object, error?: string }
 */
export async function verifyUserCredentials(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { valid: false, error: 'Email and password are required.' };
  }

  // 1. Super Admin Credentials Check
  if (cleanEmail === 'ekpendudakore@gmail.com') {
    if (password === 'ladydakore@artellium90') {
      const adminUser = await getUserByEmail(cleanEmail);
      return { valid: true, user: adminUser, isAdmin: true };
    }
    return { valid: false, error: 'Invalid email or password.' };
  }

  // 2. Check Supabase Auth (Native Cloud Engine)
  if (isSupabaseConfigured()) {
    try {
      const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mbzovjtwyjgnosehpakd.supabase.co';
      const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1iem92anR3eWpnbm9zZWhwYWtkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTExOTk2MzYsImV4cCI6MjEwNjc3NTYzNn0.RNK3p_6EGc0jMosRADRDm617jep-7e7ng_WbSlh_9gk';

      const anonClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
      const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (!authError && authData?.user) {
        let userProfile = await getUserByEmail(cleanEmail);
        if (!userProfile) {
          userProfile = {
            id: authData.user.id,
            email: cleanEmail,
            fullName: authData.user.user_metadata?.full_name || cleanEmail.split('@')[0],
            displayName: authData.user.user_metadata?.full_name || cleanEmail.split('@')[0],
            role: 'reader',
            isVerified: true,
            joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            bio: 'Reader Member',
            avatarInitial: cleanEmail.charAt(0).toUpperCase()
          };
        }
        return { valid: true, user: userProfile, isAdmin: false };
      }
    } catch (_) {}
  }

  // 3. Fallback Check against Local Store
  const localUser = await getUserByEmail(cleanEmail);
  if (localUser && localUser.passwordHash) {
    const hashedAttempt = hashPassword(password);
    if (localUser.passwordHash === hashedAttempt) {
      // Lazy-sync password to Supabase Auth for future sign-ins
      if (isSupabaseConfigured()) {
        try {
          const supabase = createServerSupabaseClient();
          const { data: listData } = await supabase.auth.admin.listUsers();
          const existing = listData?.users?.find(u => u.email?.toLowerCase() === cleanEmail);
          if (existing) {
            await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
          } else {
            await supabase.auth.admin.createUser({
              email: cleanEmail,
              password,
              email_confirm: true,
              user_metadata: { full_name: localUser.fullName }
            });
          }
        } catch (_) {}
      }
      return { valid: true, user: localUser, isAdmin: false };
    }
  }

  // 4. No valid credentials matched
  return { valid: false, error: 'Invalid email or password. Please verify your credentials or create an account.' };
}

/**
 * 7. Update any user's profile (displayName, fullName, bio, avatar, role)
 * Persists to memory, local .data/users.json, Supabase reader_accounts, and user_profiles cloud store.
 */
export async function updateUserProfile(email, updates = {}) {
  ensureStorage();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) throw new Error('Email is required.');

  const existing = (await getUserByEmail(cleanEmail)) || {
    id: 'user_' + crypto.randomUUID().slice(0, 8),
    email: cleanEmail,
    fullName: cleanEmail.split('@')[0],
    displayName: cleanEmail.split('@')[0],
    role: cleanEmail === 'ekpendudakore@gmail.com' ? 'admin' : 'reader',
    isVerified: true,
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    bio: 'Reader Member',
    avatar: ''
  };

  const nextProfile = {
    ...existing,
    ...(updates.displayName !== undefined ? { displayName: String(updates.displayName).trim() } : {}),
    ...(updates.fullName !== undefined ? { fullName: String(updates.fullName).trim() } : {}),
    ...(updates.bio !== undefined ? { bio: String(updates.bio).trim() } : {}),
    ...(updates.avatar !== undefined ? { avatar: String(updates.avatar).trim() } : {}),
    ...(updates.role !== undefined && cleanEmail !== 'ekpendudakore@gmail.com'
      ? { role: updates.role === 'journalist' ? 'journalist' : 'reader' }
      : {}),
  };

  nextProfile.avatarInitial = (nextProfile.displayName || nextProfile.fullName || cleanEmail).charAt(0).toUpperCase();
  if (cleanEmail === 'ekpendudakore@gmail.com') {
    nextProfile.role = 'admin';
    nextProfile.email = 'Ekpendudakore@gmail.com';
  }

  if (cleanEmail !== 'ekpendudakore@gmail.com') {
    memoryUsers.set(cleanEmail, nextProfile);
    try {
      let all = {};
      if (fs.existsSync(USERS_FILE)) {
        all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
      }
      all[cleanEmail] = { ...(all[cleanEmail] || {}), ...nextProfile };
      fs.writeFileSync(USERS_FILE, JSON.stringify(all, null, 2));
    } catch (_) {}
  }

  // Persist overrides in cloud-backed user_profiles store (and track previous names for propagation)
  const overrides = await getUserProfileOverrides();
  const prevOverride = overrides[cleanEmail] || {};
  const previousNamesSet = new Set(
    Array.isArray(prevOverride.previousNames) ? prevOverride.previousNames : []
  );
  if (existing.fullName && existing.fullName !== nextProfile.fullName) {
    previousNamesSet.add(existing.fullName);
  }
  if (existing.displayName && existing.displayName !== nextProfile.displayName) {
    previousNamesSet.add(existing.displayName);
  }
  if (cleanEmail === 'ekpendudakore@gmail.com') {
    previousNamesSet.add('Lady Dakore Ekpendu');
    previousNamesSet.add('Lady Dakore');
  }
  previousNamesSet.delete(nextProfile.fullName);
  previousNamesSet.delete(nextProfile.displayName);

  overrides[cleanEmail] = {
    ...prevOverride,
    displayName: nextProfile.displayName,
    fullName: nextProfile.fullName,
    bio: nextProfile.bio,
    avatar: nextProfile.avatar || '',
    role: nextProfile.role,
    previousNames: Array.from(previousNamesSet).filter(Boolean),
    updatedAt: new Date().toISOString()
  };
  await saveContent('user_profiles', overrides, { name: 'User & Admin Profile Overrides' });

  // Sync to Supabase reader_accounts if applicable
  if (isSupabaseConfigured() && cleanEmail !== 'ekpendudakore@gmail.com') {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('reader_accounts').upsert({
        email: cleanEmail,
        full_name: nextProfile.fullName,
        display_name: nextProfile.displayName,
        role: nextProfile.role,
        is_verified: true
      }, { onConflict: 'email' });
    } catch (_) {}
  }

  return nextProfile;
}

/**
 * 8. List all registered users (Readers & Journalists) for Admin management
 */
export async function listAllUsers() {
  ensureStorage();
  const userMap = new Map();

  // 1. Local .data/users.json
  try {
    if (fs.existsSync(USERS_FILE)) {
      const all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
      Object.values(all).forEach((u) => {
        if (u?.email && u.email.toLowerCase() !== 'ekpendudakore@gmail.com') {
          userMap.set(u.email.toLowerCase(), u);
        }
      });
    }
  } catch (_) {}

  // 2. Supabase reader_accounts
  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      const { data } = await supabase.from('reader_accounts').select('*').order('created_at', { ascending: false });
      if (Array.isArray(data)) {
        data.forEach((row) => {
          const clean = (row.email || '').trim().toLowerCase();
          if (!clean || clean === 'ekpendudakore@gmail.com') return;
          const prev = userMap.get(clean) || {};
          userMap.set(clean, {
            ...prev,
            id: row.id || prev.id || ('user_' + crypto.randomUUID().slice(0, 8)),
            email: clean,
            fullName: row.full_name || prev.fullName || clean.split('@')[0],
            displayName: row.display_name || prev.displayName || row.full_name || clean.split('@')[0],
            role: row.role || prev.role || 'reader',
            isVerified: Boolean(row.is_verified ?? prev.isVerified ?? true),
            joinedDate: row.created_at
              ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
              : (prev.joinedDate || 'Recently Joined'),
            bio: prev.bio || (row.role === 'journalist' ? 'Verified Journalist' : 'Reader Member'),
            avatar: prev.avatar || ''
          });
        });
      }
    } catch (_) {}
  }

  // 3. Apply cloud profile overrides (avatars, names, roles)
  const overrides = await getUserProfileOverrides();
  Object.entries(overrides).forEach(([cleanEmail, ov]) => {
    if (cleanEmail === 'ekpendudakore@gmail.com' || ov?.deleted) return;
    const prev = userMap.get(cleanEmail) || {
      id: 'user_' + crypto.randomUUID().slice(0, 8),
      email: cleanEmail,
      isVerified: true,
      joinedDate: 'Recently Joined'
    };
    userMap.set(cleanEmail, {
      ...prev,
      ...ov,
      email: cleanEmail
    });
  });

  // Remove any deleted entries
  for (const [cleanEmail, ov] of Object.entries(overrides)) {
    if (ov?.deleted) {
      userMap.delete(cleanEmail);
    }
  }

  return Array.from(userMap.values()).map((u) => {
    const { passwordHash, rawPassword, ...safe } = u;
    return safe;
  });
}

/**
 * 9. Admin: Create a new verified Journalist or upgrade/downgrade an existing user
 */
export async function createOrUpdateJournalist({ email, fullName, password, role = 'journalist' }) {
  ensureStorage();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) throw new Error('Email is required.');
  if (cleanEmail === 'ekpendudakore@gmail.com') {
    throw new Error('Cannot modify Super Admin role.');
  }

  const existing = await getUserByEmail(cleanEmail);
  if (existing) {
    return await updateUserProfile(cleanEmail, {
      role: role === 'journalist' ? 'journalist' : 'reader',
      ...(fullName ? { fullName, displayName: fullName } : {}),
      bio: role === 'journalist' ? 'Verified Field Journalist' : 'Reader Member'
    });
  }

  const displayName = (fullName || cleanEmail.split('@')[0]).trim();
  const rawPassword = password || crypto.randomBytes(6).toString('hex');
  const newUser = {
    id: 'user_' + crypto.randomUUID().slice(0, 8),
    email: cleanEmail,
    fullName: displayName,
    displayName,
    passwordHash: hashPassword(rawPassword),
    role: role === 'journalist' ? 'journalist' : 'reader',
    isVerified: true,
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    bio: role === 'journalist' ? 'Verified Field Journalist' : 'Reader Member',
    avatar: '',
    avatarInitial: displayName.charAt(0).toUpperCase(),
    verifiedAt: new Date().toISOString()
  };

  memoryUsers.set(cleanEmail, newUser);

  try {
    let all = {};
    if (fs.existsSync(USERS_FILE)) {
      all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
    }
    all[cleanEmail] = newUser;
    fs.writeFileSync(USERS_FILE, JSON.stringify(all, null, 2));
  } catch (_) {}

  const overrides = await getUserProfileOverrides();
  overrides[cleanEmail] = {
    displayName: newUser.displayName,
    fullName: newUser.fullName,
    bio: newUser.bio,
    avatar: '',
    role: newUser.role,
    updatedAt: new Date().toISOString()
  };
  await saveContent('user_profiles', overrides, { name: 'User & Admin Profile Overrides' });

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('reader_accounts').upsert({
        email: cleanEmail,
        full_name: newUser.fullName,
        display_name: newUser.displayName,
        role: newUser.role,
        is_verified: true,
        verified_at: newUser.verifiedAt
      }, { onConflict: 'email' });

      const { data: listData } = await supabase.auth.admin.listUsers();
      const existingAuth = listData?.users?.find(u => u.email?.toLowerCase() === cleanEmail);
      if (!existingAuth) {
        await supabase.auth.admin.createUser({
          email: cleanEmail,
          password: rawPassword,
          email_confirm: true,
          user_metadata: { full_name: newUser.fullName }
        });
      }
    } catch (_) {}
  }

  const { passwordHash, ...safeUser } = newUser;
  return safeUser;
}

/**
 * 10. Admin: Delete a user / dummy profile permanently
 */
export async function deleteUserAccount(email) {
  ensureStorage();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || cleanEmail === 'ekpendudakore@gmail.com') {
    throw new Error('Cannot delete Super Admin account.');
  }

  memoryUsers.delete(cleanEmail);

  try {
    if (fs.existsSync(USERS_FILE)) {
      const all = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
      delete all[cleanEmail];
      fs.writeFileSync(USERS_FILE, JSON.stringify(all, null, 2));
    }
  } catch (_) {}

  const overrides = await getUserProfileOverrides();
  overrides[cleanEmail] = { deleted: true, updatedAt: new Date().toISOString() };
  await saveContent('user_profiles', overrides, { name: 'User & Admin Profile Overrides' });

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.from('reader_accounts').delete().eq('email', cleanEmail);
      const { data: listData } = await supabase.auth.admin.listUsers();
      const existingAuth = listData?.users?.find(u => u.email?.toLowerCase() === cleanEmail);
      if (existingAuth?.id) {
        await supabase.auth.admin.deleteUser(existingAuth.id);
      }
    } catch (_) {}
  }

  return { success: true };
}
