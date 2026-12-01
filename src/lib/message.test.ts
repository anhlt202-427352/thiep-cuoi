import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import { heroMessage, resolveMaxAttendees } from './message';
import type { Guest } from '../types';

const base: Guest = { id: 'x', token: 'tok', displayName: 'Anh Minh', guestGroup: 'groom', invitedEventIds: [], maxAttendees: 1 };
const groomEv = wedding.events.filter((e) => e.audience === 'groom');
const brideEv = wedding.events.filter((e) => e.audience === 'bride');

describe('resolveMaxAttendees', () => {
  it('dùng mặc định khi trống', () => {
    expect(resolveMaxAttendees(undefined, wedding)).toBe(wedding.rsvp.defaultMaxAttendees);
    expect(resolveMaxAttendees(3, wedding)).toBe(3);
  });
});

describe('heroMessage', () => {
  it('đổi cách xưng hô theo khách', () => {
    expect(heroMessage({ ...base, pronoun: 'anh' }, groomEv, wedding)).toBe('Trân trọng kính mời anh đến chung vui cùng Trang và Tuấn Anh nhé!');
    expect(heroMessage(base, groomEv, wedding)).toBe('Trân trọng kính mời bạn đến chung vui cùng Trang và Tuấn Anh nhé!');
    expect(heroMessage({ ...base, pronoun: 'anh', displaySuffix: 'cùng gia đình' }, groomEv, wedding)).toBe('Trân trọng kính mời anh cùng gia đình đến chung vui cùng Trang và Tuấn Anh nhé!');
  });
  it('ưu tiên câu riêng của khách và thay biến', () => {
    expect(heroMessage({ ...base, heroMessage: 'Mời {name}!' }, groomEv, wedding)).toBe('Mời Anh Minh!');
  });
  it('dùng theo cấu hình từng nhà (hiện cả hai nhà dùng chung một câu)', () => {
    const cfg = { ...wedding, texts: { ...wedding.texts, hero: { ...wedding.texts.hero, invitationByHouse: { groom: 'Nhà trai {pronoun}', bride: 'Nhà gái {pronoun}' } } } };
    expect(heroMessage(base, groomEv, cfg)).toBe('Nhà trai bạn');
    expect(heroMessage(base, brideEv, cfg)).toBe('Nhà gái bạn');
  });
  it('chèn {display_suffix} và dọn khoảng trắng khi khách không có', () => {
    const tpl = '{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!';
    const withSuffix = { ...base, salutation: 'Thân mời', pronoun: 'em', displaySuffix: 'và người thương', heroMessage: tpl };
    expect(heroMessage(withSuffix, brideEv, wedding)).toBe('Thân mời em và người thương đến chung vui cùng Trang và Tuấn Anh nhé!');
    const without = { ...withSuffix, displaySuffix: undefined };
    expect(heroMessage(without, brideEv, wedding)).toBe('Thân mời em đến chung vui cùng Trang và Tuấn Anh nhé!');
  });
});
