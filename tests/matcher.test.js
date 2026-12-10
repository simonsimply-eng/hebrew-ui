const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, createMatcher } = require('../extension/core/matcher.js');

const dict = {
  _comment: 'ignored',
  'New chat': "צ'אט חדש",
  'Save': 'שמירה',
  'Loading...': 'טוען...',
  "What's new?": 'מה חדש?',
  'How can I help you today?': 'איך אפשר לעזור היום?',
  '{n} messages': '{n} הודעות',
  'Good morning, {name}': 'בוקר טוב, {name}',
  'Resets in {time}': 'מתאפס בעוד {time}',
  'Last message {time}': 'הודעה אחרונה {time}',
  '{n} days ago': 'לפני {n} ימים',
  'Today': 'היום',
  'Empty': '   '
};
const m = createMatcher(dict, { keep: ['^(Claude )?(Opus|Sonnet|Haiku)( [\\d.]+)?$', '^(API|MCP)$'] });

test('normalize: whitespace, quotes, ellipsis, invisible marks', () => {
  assert.equal(normalize('  New  chat\n'), 'New chat');
  assert.equal(normalize('What’s new?'), "What's new?");
  assert.equal(normalize('Loading…'), 'Loading...');
  assert.equal(normalize('‏Save‎'), 'Save');
});

test('exact match', () => {
  assert.equal(m.translate('New chat'), "צ'אט חדש");
});

test('extra whitespace and line breaks still match, outer spacing is kept', () => {
  assert.equal(m.translate('New   chat'), "צ'אט חדש");
  assert.equal(m.translate('  New\n chat '), "  צ'אט חדש ");
});

test('case differences still match', () => {
  assert.equal(m.translate('NEW CHAT'), "צ'אט חדש");
  assert.equal(m.translate('new chat'), "צ'אט חדש");
});

test('curly apostrophe matches straight apostrophe in the dictionary', () => {
  assert.equal(m.translate('What’s new?'), 'מה חדש?');
});

test('trailing punctuation added by the site', () => {
  assert.equal(m.translate('Save:'), 'שמירה:');
  assert.equal(m.translate('Save...'), 'שמירה...');
  assert.equal(m.translate('Save…'), 'שמירה...');
});

test('trailing punctuation dropped by the site', () => {
  assert.equal(m.translate('Loading'), 'טוען');
  assert.equal(m.translate('Loading…'), 'טוען...');
});

test('patterns with a number or a name', () => {
  assert.equal(m.translate('12 messages'), '12 הודעות');
  assert.equal(m.translate('Good morning, Dana'), 'בוקר טוב, Dana');
  assert.equal(m.translate('Resets in 3 hr 12 min'), 'מתאפס בעוד 3 hr 12 min');
});

test('a captured value is translated when the dictionary knows it', () => {
  assert.equal(m.translate('Last message Today'), 'הודעה אחרונה היום');
});

test('an exact entry wins over a pattern', () => {
  const mm = createMatcher({ '{n} messages': '{n} הודעות', '1 messages': 'הודעה אחת' });
  assert.equal(mm.translate('1 messages'), 'הודעה אחת');
});

test('unknown strings return null and stay in English', () => {
  assert.equal(m.translate('Completely unknown label'), null);
  assert.equal(m.translate(''), null);
  assert.equal(m.translate('   '), null);
  assert.equal(m.translate(null), null);
});

test('Hebrew text is never touched', () => {
  assert.equal(m.translate('שמירה'), null);
  assert.equal(m.translate('Save שמירה'), null);
});

test('model names and technical terms are kept in English', () => {
  assert.equal(m.translate('Claude Opus 5.5'), null);
  assert.equal(m.translate('Sonnet 5.5'), null);
  assert.equal(m.isMissingCandidate('Claude Opus 5.5'), false);
  assert.equal(m.isMissingCandidate('API'), false);
});

test('empty translations in a dictionary are ignored', () => {
  assert.equal(m.translate('Empty'), null);
});

test('missing list: short English UI text is collected', () => {
  assert.equal(m.isMissingCandidate('Completely unknown label'), true);
  assert.equal(m.isMissingCandidate('Delete workspace'), true);
});

test('missing list: translated, technical or long text is not collected', () => {
  assert.equal(m.isMissingCandidate('New chat'), false);          // already translated
  assert.equal(m.isMissingCandidate('https://example.com/docs'), false);
  assert.equal(m.isMissingCandidate('src/app/main.ts'), false);
  assert.equal(m.isMissingCandidate('npm run build --watch=true'), false);
  assert.equal(m.isMissingCandidate('getUserName'), false);
  assert.equal(m.isMissingCandidate('report_final.pdf'), false);
  assert.equal(m.isMissingCandidate('user@example.com'), false);
  assert.equal(m.isMissingCandidate('12:45'), false);
  assert.equal(m.isMissingCandidate('x'), false);
  assert.equal(m.isMissingCandidate('word '.repeat(13)), false);
  assert.equal(m.isMissingCandidate('a'.repeat(95)), false);
});
