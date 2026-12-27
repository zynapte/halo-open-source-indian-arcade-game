import { describe, expect, it } from 'vitest';
import { checkBundle } from '../lib/bundle-check.mjs';
import { PLATFORMS } from '../lib/platforms.mjs';

const MODULE = '<script type="module" src="./assets/index-abc.js"></script>';
const file = (path, size = 1000) => ({ path, size });
const MIB = 1024 * 1024;

const html = (platform, extra = '') => {
  const tags = {
    youtube: '<script src="https://www.youtube.com/game_api/v1"></script>',
    telegram: '<script src="https://telegram.org/js/telegram-web-app.js"></script>',
    facebook: '<script src="https://connect.facebook.net/en_US/fbinstant.7.1.js"></script>',
  };
  return tags[platform] + MODULE + extra;
};

describe('youtube rules', () => {
  const rules = PLATFORMS.youtube.rules;

  it('accepts a small relative bundle', () => {
    expect(
      checkBundle([file('index.html'), file('assets/index-abc.js')], html('youtube'), rules).errors,
    ).toEqual([]);
  });

  it('requires the SDK script before game code', () => {
    const late = MODULE + '<script src="https://www.youtube.com/game_api/v1"></script>';
    expect(checkBundle([file('index.html')], late, rules).errors.join()).toMatch(
      /before game code/,
    );
    expect(checkBundle([file('index.html')], MODULE, rules).errors.join()).toMatch(/Playables SDK/);
  });

  it('rejects absolute paths and bad file names', () => {
    const bad = html('youtube', '<link href="/assets/x.css">');
    expect(checkBundle([file('index.html')], bad, rules).errors.join()).toMatch(/absolute/);
    expect(
      checkBundle([file('index.html'), file('my file.png')], html('youtube'), rules).errors.join(),
    ).toMatch(/File name/);
  });

  it('flags oversize files and warns on big ones', () => {
    const big = checkBundle([file('index.html'), file('a.bin', 31 * MIB)], html('youtube'), rules);
    expect(big.errors.join()).toMatch(/file limit/);
    const warn = checkBundle(
      [file('index.html'), file('a.js', 600 * 1024)],
      html('youtube'),
      rules,
    );
    expect(warn.errors).toEqual([]);
    expect(warn.warnings.join()).toMatch(/recommended/);
  });
});

describe('telegram rules', () => {
  const rules = PLATFORMS.telegram.rules;

  it('accepts a bundle with the Telegram SDK', () => {
    expect(checkBundle([file('index.html')], html('telegram'), rules).errors).toEqual([]);
  });

  it('allows file names with spaces but still requires the SDK', () => {
    expect(
      checkBundle([file('index.html'), file('a b.png')], html('telegram'), rules).errors,
    ).toEqual([]);
    expect(checkBundle([file('index.html')], MODULE, rules).errors.join()).toMatch(
      /Telegram Web App SDK/,
    );
  });
});

describe('facebook rules', () => {
  const rules = PLATFORMS.facebook.rules;
  const files = [file('index.html'), file('fbapp-config.json')];

  it('requires a valid fbapp-config.json', () => {
    const good = { 'fbapp-config.json': '{"instant_games":{}}' };
    expect(checkBundle(files, html('facebook'), rules, good).errors).toEqual([]);
    expect(checkBundle([file('index.html')], html('facebook'), rules).errors.join()).toMatch(
      /fbapp-config/,
    );
    expect(
      checkBundle(files, html('facebook'), rules, { 'fbapp-config.json': '{}' }).errors.join(),
    ).toMatch(/instant_games/);
    expect(
      checkBundle(files, html('facebook'), rules, { 'fbapp-config.json': 'nope' }).errors.join(),
    ).toMatch(/valid JSON/);
  });

  it('warns above 5 MiB and fails above 200 MiB', () => {
    const texts = { 'fbapp-config.json': '{"instant_games":{}}' };
    const warn = checkBundle([...files, file('a.bin', 6 * MIB)], html('facebook'), rules, texts);
    expect(warn.errors).toEqual([]);
    expect(warn.warnings.join()).toMatch(/Initial load/);
    const big = checkBundle([...files, file('a.bin', 201 * MIB)], html('facebook'), rules, texts);
    expect(big.errors.join()).toMatch(/Total size/);
  });
});
