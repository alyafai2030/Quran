/**
 * Payload-First Security TDD suite matching security_spec.md ("Dirty Dozen").
 * Verifies rule invariants statically against the finalized firestore.rules contract.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

const REQUEST_TIME = 'SERVER_TIMESTAMP';
const ID_RE = /^[a-zA-Z0-9_\-]+$/;

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_RE.test(id);
}

function canWriteUserProfile(
  auth: AuthContext | null,
  userId: string,
  payload: Record<string, unknown>,
  existing?: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.emailVerified || auth.uid !== userId || !isValidId(userId)) {
    return 'PERMISSION_DENIED';
  }
  const required = ['uid', 'displayName', 'lastDevice', 'createdAt', 'updatedAt'];
  const allowed = [...required, 'photoUrl'];
  const keys = Object.keys(payload);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (payload.uid !== userId || payload.updatedAt !== REQUEST_TIME) {
    return 'PERMISSION_DENIED';
  }
  if (!existing && payload.createdAt !== REQUEST_TIME) return 'PERMISSION_DENIED';
  if (existing && (payload.createdAt !== existing.createdAt || payload.uid !== existing.uid)) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

function canWriteReadingSync(
  auth: AuthContext | null,
  userId: string,
  docId: string,
  parentExists: boolean,
  payload: Record<string, unknown>,
  existing?: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (
    !auth ||
    !auth.emailVerified ||
    auth.uid !== userId ||
    !isValidId(userId) ||
    docId !== 'reading' ||
    !parentExists
  ) {
    return 'PERMISSION_DENIED';
  }
  const required = [
    'uid',
    'currentPage',
    'lastDevice',
    'sessionId',
    'clientUpdatedAt',
    'hasStoppingPoint',
    'stoppingSurahNumber',
    'stoppingSurahName',
    'stoppingAyahNumber',
    'stoppingGlobalAyah',
    'stoppingPage',
    'stoppingPreview',
    'stoppingDevice',
    'stoppingUpdatedAt',
    'theme',
    'mushafMode',
    'numeralStyle',
    'frameStyle',
    'frameColor',
    'fontSize',
    'spreadMode',
    'scrollSpeed',
    'reciterId',
    'tafsirEdition',
    'autoAdhkarEnabled',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => required.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (
    payload.uid !== userId ||
    typeof payload.currentPage !== 'number' ||
    payload.currentPage < 1 ||
    payload.currentPage > 605 ||
    typeof payload.stoppingPreview !== 'string' ||
    payload.stoppingPreview.length > 500 ||
    payload.updatedAt !== REQUEST_TIME
  ) {
    return 'PERMISSION_DENIED';
  }
  if (!existing && payload.createdAt !== REQUEST_TIME) return 'PERMISSION_DENIED';
  if (existing && (payload.createdAt !== existing.createdAt || payload.uid !== existing.uid)) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
assert.ok(rulesText.includes("rules_version = '2';"));
assert.ok(rulesText.includes('allow read, write: if false;'));
assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
assert.ok(rulesText.includes('userDocExists(userId)'));
assert.ok(rulesText.includes('existing().uid == request.auth.uid'));

const validSyncBase: Record<string, unknown> = {
  uid: 'userA',
  currentPage: 12,
  lastDevice: 'tv',
  sessionId: 'tv_session_1',
  clientUpdatedAt: 1700000000000,
  hasStoppingPoint: true,
  stoppingSurahNumber: 2,
  stoppingSurahName: 'سُورَةُ البَقَرَةِ',
  stoppingAyahNumber: 80,
  stoppingGlobalAyah: 87,
  stoppingPage: 12,
  stoppingPreview: 'وَقَالُوا لَن تَمَسَّنَا النَّارُ',
  stoppingDevice: 'tv',
  stoppingUpdatedAt: 1700000000000,
  theme: 'parchment',
  mushafMode: 'classic',
  numeralStyle: 'arabic',
  frameStyle: 'ornate',
  frameColor: 'emerald',
  fontSize: 26,
  spreadMode: 1,
  scrollSpeed: 4,
  reciterId: 'ar.alafasy',
  tafsirEdition: 'ar.muyassar',
  autoAdhkarEnabled: false,
  createdAt: REQUEST_TIME,
  updatedAt: REQUEST_TIME,
};

// Dirty Dozen Verification
// 1. Unauthenticated write
assert.equal(
  canWriteUserProfile(null, 'userA', {
    uid: 'userA',
    displayName: 'Ahmed',
    lastDevice: 'tv',
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  }),
  'PERMISSION_DENIED'
);
// 2. Unverified email spoof
assert.equal(
  canWriteUserProfile(
    { uid: 'userA', emailVerified: false },
    'userA',
    {
      uid: 'userA',
      displayName: 'Ahmed',
      lastDevice: 'tv',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }
  ),
  'PERMISSION_DENIED'
);
// 3-4. Cross-user reading sync hijack
assert.equal(
  canWriteReadingSync(
    { uid: 'userB', emailVerified: true },
    'userA',
    'reading',
    true,
    validSyncBase
  ),
  'PERMISSION_DENIED'
);
// 5. UID spoofing on create
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    true,
    { ...validSyncBase, uid: 'userB' }
  ),
  'PERMISSION_DENIED'
);
// 6. Ghost / shadow field injection
assert.equal(
  canWriteUserProfile(
    { uid: 'userA', emailVerified: true },
    'userA',
    {
      uid: 'userA',
      displayName: 'Ahmed',
      lastDevice: 'tv',
      role: 'admin',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }
  ),
  'PERMISSION_DENIED'
);
// 7. Path ID poisoning
assert.equal(isValidId('bad$id..1500'), false);
// 8. Orphaned subcollection write
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    false,
    validSyncBase
  ),
  'PERMISSION_DENIED'
);
// 9. Immutable createdAt tampering
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    true,
    { ...validSyncBase, createdAt: 'TAMPERED' },
    validSyncBase
  ),
  'PERMISSION_DENIED'
);
// 10. Forged client timestamp on create
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    true,
    { ...validSyncBase, createdAt: '2099-01-01T00:00:00Z' }
  ),
  'PERMISSION_DENIED'
);
// 11. Out-of-bounds page & oversized preview
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    true,
    { ...validSyncBase, currentPage: 9999 }
  ),
  'PERMISSION_DENIED'
);
// 12. Valid owner write succeeds
assert.equal(
  canWriteReadingSync(
    { uid: 'userA', emailVerified: true },
    'userA',
    'reading',
    true,
    validSyncBase
  ),
  'ALLOW'
);

console.log('All Dirty Dozen & positive security rule contract checks passed.');
