import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTinyAsrCacheKey,
  DEFAULT_TINY_ASR_CONFIG,
  formatBytesCompact,
  getTinyAsrPack,
  getTotalTinyAsrBytes,
  isTierDownloaded,
  mergeTinyAsrConfig,
  recordInstalledPackTier,
  shouldUseTinyAsrOffline,
  switchInstalledPackTier,
  TINY_ASR_LANGUAGE_PACKS,
} from './tinyAsrOffline';
import { mergeAiVoiceHubConfig } from './aiVoiceHub';

test('TINY_ASR_LANGUAGE_PACKS includes Bengali, English, Hindi, and Arabic with valid HTTPS urls', () => {
  const ids = TINY_ASR_LANGUAGE_PACKS.map((p) => p.id);
  assert.deepEqual(ids, ['bn-BD', 'en-US', 'hi-IN', 'ar-SA']);

  for (const pack of TINY_ASR_LANGUAGE_PACKS) {
    assert.ok(pack.fastFiles.length >= 2);
    assert.ok(pack.fullFiles.length >= 3);
    for (const f of [...pack.fastFiles, ...pack.fullFiles]) {
      assert.ok(f.url.startsWith('https://'), `Expected HTTPS url for ${f.key}`);
    }
  }
});

test('mergeTinyAsrConfig, formatting, cache keys, and offline selection work cleanly', () => {
  const merged = mergeTinyAsrConfig({
    enabled: true,
    activeLanguage: 'bn-BD',
    installedPacks: {
      'bn-BD': {
        langId: 'bn-BD',
        tier: 'fast',
        installedAt: 1000,
        bytesDownloaded: 2_450_000,
        fileCount: 3,
        modelName: 'tinyASR',
      },
    },
  });

  assert.equal(merged.enabled, true);
  assert.equal(merged.autoFallbackOffline, DEFAULT_TINY_ASR_CONFIG.autoFallbackOffline);
  assert.equal(getTotalTinyAsrBytes(merged.installedPacks), 2_450_000);
  assert.equal(formatBytesCompact(2_048), '2.0 KB');
  assert.equal(formatBytesCompact(2 * 1024 * 1024), '2.00 MB');
  assert.equal(getTinyAsrPack('en-US').nativeName, 'English');
  assert.ok(buildTinyAsrCacheKey('bn-BD', 'config.json').includes('bn-BD'));

  assert.equal(shouldUseTinyAsrOffline(merged, 'bn-BD', false), true);
  assert.equal(shouldUseTinyAsrOffline(merged, 'bn-BD', true), true);
  assert.equal(shouldUseTinyAsrOffline(DEFAULT_TINY_ASR_CONFIG, 'bn-BD', false), false);
});

test('mergeAiVoiceHubConfig preserves tinyAsr config and Fast/Full switching works seamlessly', () => {
  const fastMeta = recordInstalledPackTier(undefined, {
    langId: 'bn-BD',
    tier: 'fast',
    installedAt: 1000,
    bytesDownloaded: 2_500_000,
    fileCount: 3,
    modelName: 'tinyASR',
  });
  assert.equal(isTierDownloaded(fastMeta, 'fast'), true);
  assert.equal(isTierDownloaded(fastMeta, 'full'), false);

  const upgraded = recordInstalledPackTier(fastMeta, {
    langId: 'bn-BD',
    tier: 'full',
    installedAt: 2000,
    bytesDownloaded: 41_000_000,
    fileCount: 4,
    modelName: 'tinyASR',
  });
  assert.equal(isTierDownloaded(upgraded, 'fast'), true);
  assert.equal(isTierDownloaded(upgraded, 'full'), true);

  const backToFast = switchInstalledPackTier(upgraded, 'fast');
  assert.equal(backToFast.tier, 'fast');
  assert.equal(isTierDownloaded(backToFast, 'full'), true);

  const hubMerged = mergeAiVoiceHubConfig({
    voiceEngine: 'tinyasr_offline',
    tinyAsr: {
      enabled: true,
      autoFallbackOffline: true,
      activeLanguage: 'bn-BD',
      installedPacks: { 'bn-BD': backToFast },
    },
  });
  assert.ok(hubMerged.tinyAsr, 'mergeAiVoiceHubConfig must preserve tinyAsr');
  assert.equal(hubMerged.tinyAsr?.enabled, true);
  assert.equal(hubMerged.tinyAsr?.installedPacks['bn-BD']?.tier, 'fast');
  assert.equal(isTierDownloaded(hubMerged.tinyAsr?.installedPacks['bn-BD'], 'full'), true);
});
