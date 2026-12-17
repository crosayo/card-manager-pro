import { describe, expect, it } from 'vitest';
import { normalizeCardName, normalizeForStorage, toSearchKey, toSearchTokens } from './utils';

// 検索の正規化（05 B5 の残り）。
// toSearchKey の期待値は、DB 関数 public.normalize_search（supabase/schema.sql）を
// ローカル PostgreSQL 16 で実行した結果をそのまま写したもの（2026-12-18）。
// どちらかの規則を変えてこのテストが落ちたら、もう一方もそろえ、items の search_key を再計算すること。
describe('toSearchKey（DB の normalize_search と同じ結果）', () => {
  const cases: [string, string][] = [
    ['青眼の白龍', '青眼ノ白龍'],
    ['ブルーアイズ・ホワイト・ドラゴン', 'ブルーアイズホワイトドラゴン'],
    ['Ｅ・ＨＥＲＯ　エアーマン', 'eheroエアーマン'],
    ['E・HERO エアーマン', 'eheroエアーマン'],
    ['《ブラック・マジシャン》', 'ブラックマジシャン'],
    ['SPYRAL－ダブルヘリックス', 'spyralダブルヘリックス'],
    ['ＲＯＴＤ－ＪＰ０４６', 'rotdjp046'],
    ['rotd-jp046', 'rotdjp046'],
    ['WW-アイスベル', 'wwアイスベル'],
    ['WW－アイスベル', 'wwアイスベル'],
    ['No.39 希望皇ホープ', 'no39希望皇ホープ'],
    ['CNo.39 希望皇ホープレイV', 'cno39希望皇ホープレイv'],
    ['ＳＲ☆ベイゴマックス', 'srベイゴマックス'],
    ['♡ゆうぎおう♪', 'ユウギオウ'],
    ['「ハーピィの羽根帚」', 'ハーピィノ羽根帚'],
    ['ヴァレット★', 'ヴァレット'],
  ];
  it.each(cases)('%s → %s', (input, expected) => {
    expect(toSearchKey(input)).toBe(expected);
  });

  it('空文字は空文字', () => {
    expect(toSearchKey('')).toBe('');
  });
});

describe('toSearchTokens（AND 検索の語）', () => {
  it('全角空白・連続した空白で区切る', () => {
    expect(toSearchTokens('青眼　白龍')).toEqual(['青眼', '白龍']);
    expect(toSearchTokens('E・HERO   エアーマン')).toEqual(['ehero', 'エアーマン']);
  });
  it('記号だけの語は捨てる', () => {
    expect(toSearchTokens('・ ★ 青眼')).toEqual(['青眼']);
  });
  it('空文字は空の配列', () => {
    expect(toSearchTokens('')).toEqual([]);
  });
});

describe('normalizeForStorage（保存用。ひらがなは変えない）', () => {
  it('カード名の記号と前後の空白を取り、全角英数を半角にする', () => {
    expect(normalizeForStorage('《ブラック・マジシャン》')).toBe('ブラックマジシャン');
    expect(normalizeForStorage('Ｅ・ＨＥＲＯ　エアーマン')).toBe('EHERO エアーマン');
    expect(normalizeForStorage('  青眼の白龍  ')).toBe('青眼の白龍');
    expect(normalizeForStorage('ハーピィの羽根帚！')).toBe('ハーピィの羽根帚');
    expect(normalizeForStorage('ＲＯＴＤ－ＪＰ０４６')).toBe('ROTD-JP046');
  });
  it('ひらがなをカタカナにしない（2026-07-05 のカタカナ化不具合の再発防止）', () => {
    expect(normalizeForStorage('青眼の白龍')).toBe('青眼の白龍');
    expect(normalizeForStorage('ゔぁ')).toBe('ゔぁ');
  });
  it('空文字は空文字', () => {
    expect(normalizeForStorage('')).toBe('');
  });
});

describe('normalizeCardName（比較用。ひらがなをカタカナに）', () => {
  it('保存用の正規化に加えてひらがなをカタカナにする', () => {
    expect(normalizeCardName('  青眼の白龍  ')).toBe('青眼ノ白龍');
    expect(normalizeCardName('ハーピィの羽根帚！')).toBe('ハーピィノ羽根帚');
    expect(normalizeCardName('ゔぁ')).toBe('ヴァ');
  });
  it('表記ゆれのある2つの名前が同じになる', () => {
    expect(normalizeCardName('《ハーピィの羽根帚》')).toBe(normalizeCardName('ハーピィノ羽根帚'));
  });
});
