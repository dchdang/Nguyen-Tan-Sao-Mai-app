import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_DATE_MS,
  calculateGrowth,
  computeTotalPostLikes,
  extractYouTubeId,
  formatNumber,
  getAdminRole,
  getDisplayPostText,
  getSeededRandom,
  mergeSongsWithDefaults,
  sortPostsNewestFirst,
  sortSongsByOrder,
} from './musicLogic';

test('extractYouTubeId handles watch, short, embed, and raw 11-char IDs', () => {
  assert.equal(
    extractYouTubeId('https://www.youtube.com/watch?v=fj0zgARAJ2E'),
    'fj0zgARAJ2E'
  );
  assert.equal(
    extractYouTubeId('https://youtu.be/4FbCZJRVhjQ?t=42'),
    '4FbCZJRVhjQ'
  );
  assert.equal(
    extractYouTubeId('https://www.youtube.com/embed/T8-apPoGQHc?enablejsapi=1'),
    'T8-apPoGQHc'
  );
  assert.equal(extractYouTubeId('  67UpU5Rc6Ls  '), '67UpU5Rc6Ls');
});

test('getAdminRole enforces super admin and sub admin permissions case-insensitively', () => {
  assert.deepEqual(getAdminRole('Khuedang0711@gmail.com'), {
    isAdmin: true,
    isSuperAdmin: true,
  });
  assert.deepEqual(getAdminRole('dshaiytedn@gmail.com'), {
    isAdmin: true,
    isSuperAdmin: false,
  });
  assert.deepEqual(getAdminRole('listener@example.com'), {
    isAdmin: false,
    isSuperAdmin: false,
  });
  assert.deepEqual(getAdminRole(null), {
    isAdmin: false,
    isSuperAdmin: false,
  });
});

test('calculateGrowth returns zero before START_DATE and matches exact deterministic seeded math after', () => {
  assert.deepEqual(calculateGrowth(START_DATE_MS - 1000, 0), {
    views: 0,
    likes: 0,
  });

  const fiveMinutesAfter = START_DATE_MS + 5 * 60_000;
  const growth = calculateGrowth(fiveMinutesAfter, 0);

  let expectedViews = 0;
  let expectedLikes = 0;
  for (let i = 0; i < 5; i++) {
    expectedViews += getSeededRandom(i * 2, 50, 75);
    expectedLikes += getSeededRandom(i * 2 + 1, 25, 30);
  }
  assert.equal(growth.views, expectedViews);
  assert.equal(growth.likes, expectedLikes);
});

test('formatNumber formats thousands cleanly and clamps negatives', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(15420), '15,420');
  assert.equal(formatNumber(1234567), '1,234,567');
  assert.equal(formatNumber(-50), '0');
});

test('mergeSongsWithDefaults and sortSongsByOrder preserve all 7 default songs and append custom ones', () => {
  const merged = mergeSongsWithDefaults({
    fj0zgARAJ2E: {views: 20000},
    custom12345: {
      title: 'Ca Khúc Mới',
      meta: 'Trữ tình',
      date: '05/12/2026',
      views: 500,
      likes: 80,
      order: 8,
    },
  });

  const sorted = sortSongsByOrder(merged);
  assert.equal(sorted.length, 8);
  assert.equal(sorted[0].id, 'fj0zgARAJ2E');
  assert.equal(sorted[0].views, 20000);
  assert.equal(sorted[7].id, 'custom12345');
  assert.equal(sorted[7].title, 'Ca Khúc Mới');
});

test('posts sorting, like totals, and 350-char truncation match original behavior', () => {
  const posts = sortPostsNewestFirst({
    old: {title: 'Old', createdAt: 1000},
    newest: {title: 'New', createdAt: 5000},
  });
  assert.equal(posts[0].id, 'newest');
  assert.equal(posts[1].id, 'old');

  assert.equal(
    computeTotalPostLikes({baseLikes: 86, likes: {u1: true, u2: true}}),
    88
  );
  assert.equal(computeTotalPostLikes({baseLikes: -10, likes: {}}), 0);

  const longText = 'a'.repeat(400);
  const collapsed = getDisplayPostText(longText, false, 350);
  assert.equal(collapsed.isLong, true);
  assert.equal(collapsed.text.length, 353);

  const expanded = getDisplayPostText(longText, true, 350);
  assert.equal(expanded.isLong, true);
  assert.equal(expanded.text.length, 400);
});
