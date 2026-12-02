import { useMemo, useState, type FormEvent } from 'react';
import { wedding } from '../../config/wedding';
import {
  GROUP_LABEL,
  defaultEventIdsForGroup,
  eventsForGroup,
  groupForEvents,
  findDuplicates,
  houseForGroup,
  validateGuestForm,
  type AdminGuest,
  type GuestForm as GuestFormValues,
  type House,
} from '../../lib/guestAdmin';
import type { GuestGroup } from '../../types';
import { Modal } from './adminUi';

const PRONOUNS = ['anh', 'chị', 'em', 'bạn', 'cô', 'chú', 'cô chú', 'bác', 'hai bạn', 'anh chị', 'chị cùng gia đình'];

/** Form thêm / sửa khách. Khi sửa, mã khách và token (link thiệp) giữ nguyên, chỉ đổi thông tin hiển thị. */
export function GuestForm({
  mode,
  initial,
  guests,
  editing,
  onSubmit,
  onClose,
}: {
  mode: 'create' | 'edit';
  initial: GuestFormValues;
  guests: AdminGuest[];
  editing?: AdminGuest;
  onSubmit: (form: GuestFormValues) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<ReturnType<typeof validateGuestForm>>({});
  const [busy, setBusy] = useState(false);
  const [dupAck, setDupAck] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const set = <K extends keyof GuestFormValues>(key: K, value: GuestFormValues[K]) => setForm((f) => ({ ...f, [key]: value }));
  const duplicates = useMemo(() => findDuplicates([form.displayName, form.internalName], guests, editing?.id), [form.displayName, form.internalName, guests, editing?.id]);

  // Luôn hiện mọi sự kiện đã xác nhận của cả hai nhà (cộng sự kiện nháp khách đang có, để không làm mất khi sửa)
  const confirmed = eventsForGroup('both', form.house, wedding.events);
  const extra = wedding.events.filter((e) => form.eventIds.includes(e.id) && !confirmed.some((h) => h.id === e.id));
  const selectable = [...confirmed, ...extra];
  const effectiveGroup = groupForEvents(form.guestGroup, form.eventIds, wedding.events);
  const HOUSE_TAG = { groom: 'Nhà trai', bride: 'Nhà gái', both: 'Cả hai nhà' } as const;

  /**
   * Chọn nhanh bộ sự kiện. Khi THÊM khách mới: thay bằng bộ sự kiện của nhà đó.
   * Khi SỬA khách: chỉ bổ sung (không bao giờ bỏ sự kiện khách đang được mời) để không làm mất dữ liệu.
   */
  function preset(kind: House | 'both') {
    setForm((f) => {
      const group: GuestGroup = kind === 'both' ? 'both' : kind;
      const house = kind === 'both' ? f.house : kind;
      const ids = defaultEventIdsForGroup(group, house, guests, wedding.events);
      const eventIds = mode === 'edit' ? [...new Set([...f.eventIds, ...ids])] : ids;
      return { ...f, guestGroup: mode === 'edit' && f.guestGroup === 'both' ? 'both' : group, house, eventIds };
    });
  }
  function changeGroup(group: GuestGroup) {
    setForm((f) => {
      const house = houseForGroup(group, f.house);
      // Khi sửa khách: đổi nhóm không được tự đổi danh sách sự kiện đã mời
      if (mode === 'edit') return { ...f, guestGroup: group, house };
      const same = group === f.guestGroup || (group !== 'both' && f.guestGroup !== 'both' && house === f.house);
      return { ...f, guestGroup: group, house, eventIds: same ? f.eventIds : defaultEventIdsForGroup(group, house, guests, wedding.events) };
    });
  }
  function toggleEvent(id: string) {
    setForm((f) => ({ ...f, eventIds: f.eventIds.includes(id) ? f.eventIds.filter((x) => x !== id) : [...f.eventIds, id] }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = validateGuestForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (mode === 'create' && duplicates.length > 0 && !dupAck) {
      setDupAck(true); // lần bấm đầu: chỉ cảnh báo; bấm lần hai mới thêm thật
      return;
    }
    setBusy(true);
    setSubmitError('');
    try {
      await onSubmit({ ...form, guestGroup: effectiveGroup });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không lưu được, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  const err = (k: keyof GuestFormValues) => errors[k] && <p className="mt-1 text-sm text-wine" role="alert">{errors[k]}</p>;

  return (
    <Modal title={mode === 'create' ? 'Thêm khách mời' : 'Sửa thông tin khách'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="gf-display" className="mb-1 block text-sm text-ink-soft">Tên hiển thị trên thiệp *</label>
          <input id="gf-display" className="field" value={form.displayName} onChange={(e) => { set('displayName', e.target.value); setDupAck(false); }} placeholder="Ví dụ: Anh Minh, Vợ chồng Phương – An" autoComplete="off" maxLength={90} />
          {err('displayName')}
        </div>
        <div>
          <label htmlFor="gf-internal" className="mb-1 block text-sm text-ink-soft">Tên khách mời (nội bộ, không bắt buộc)</label>
          <input id="gf-internal" className="field" value={form.internalName} onChange={(e) => { set('internalName', e.target.value); setDupAck(false); }} placeholder="Họ tên đầy đủ để bạn dễ tìm" autoComplete="off" maxLength={90} />
          {err('internalName')}
        </div>

        {duplicates.length > 0 && (
          <div role="status" className="rounded-xl border border-champagne bg-champagne-light/50 px-4 py-3 text-sm text-ink">
            <p className="font-medium">Có thể bị trùng với khách đã có:</p>
            <ul className="mt-1 list-disc pl-5">
              {duplicates.slice(0, 4).map((d) => <li key={d.id}>{d.displayName}{d.internalName ? ` (${d.internalName})` : ''}</li>)}
            </ul>
            {mode === 'create' && dupAck && <p className="mt-2 font-medium text-wine">Bấm "Vẫn thêm khách này" nếu đây là người khác.</p>}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="gf-group" className="mb-1 block text-sm text-ink-soft">Nhóm khách</label>
            <select id="gf-group" className="field" value={form.guestGroup} onChange={(e) => changeGroup(e.target.value as GuestGroup)}>
              {(Object.keys(GROUP_LABEL) as GuestGroup[]).map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="gf-max" className="mb-1 block text-sm text-ink-soft">Số người tối đa</label>
            <input id="gf-max" className="field" inputMode="numeric" value={form.maxAttendees} onChange={(e) => set('maxAttendees', e.target.value.replace(/[^\d]/g, ''))} />
            {err('maxAttendees')}
          </div>
        </div>

        <fieldset>
          <legend className="mb-1 text-sm text-ink-soft">Được mời các sự kiện</legend>
          <div className="flex gap-2" role="group" aria-label="Chọn nhanh">
            {([['groom', 'Nhà trai'], ['bride', 'Nhà gái'], ['both', 'Cả hai nhà']] as const).map(([k, label]) => (
              <button key={k} type="button" onClick={() => preset(k)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-champagne/60 bg-white/60 px-2 text-[0.9rem] hover:bg-champagne-light/50">
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-soft">{mode === 'edit' ? 'Các nút trên chỉ thêm sự kiện vào danh sách đang chọn, không bỏ sự kiện nào. Muốn bỏ thì bỏ tích từng sự kiện bên dưới.' : 'Các nút trên chỉ để chọn nhanh; bạn vẫn tích hoặc bỏ tích từng sự kiện bên dưới.'}</p>
          <div className="mt-3 space-y-2">
            {selectable.map((e) => (
              <label key={e.id} className="flex min-h-11 items-start gap-3 rounded-xl border border-champagne/40 bg-white/60 px-3 py-2.5 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#6e0e27]" checked={form.eventIds.includes(e.id)} onChange={() => toggleEvent(e.id)} />
                <span>
                  <span className="font-medium text-ink">{e.title}</span>
                  <span className="block text-ink-soft">{e.time} · {e.date.split('-').reverse().join('/')} · {HOUSE_TAG[e.audience]}</span>
                </span>
              </label>
            ))}
            {selectable.length === 0 && <p className="text-sm text-ink-soft">Chưa có sự kiện nào đã xác nhận.</p>}
          </div>
          {effectiveGroup !== form.guestGroup && (
            <p className="mt-2 rounded-xl bg-champagne-light/50 px-3 py-2 text-xs text-ink-soft" role="status">Khách được mời sự kiện của cả hai nhà nên sẽ được xếp vào nhóm "Cả hai nhà" để thấy đủ các sự kiện trên thiệp.</p>
          )}
          {err('eventIds')}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="gf-pronoun" className="mb-1 block text-sm text-ink-soft">Cách xưng hô</label>
            <input id="gf-pronoun" className="field" list="gf-pronouns" value={form.pronoun} onChange={(e) => set('pronoun', e.target.value)} placeholder="anh, chị, cô chú…" autoComplete="off" />
            <datalist id="gf-pronouns">{PRONOUNS.map((p) => <option key={p} value={p} />)}</datalist>
            {err('pronoun')}
          </div>
          <div>
            <label htmlFor="gf-sal" className="mb-1 block text-sm text-ink-soft">Lời mở đầu</label>
            <input id="gf-sal" className="field" value={form.salutation} onChange={(e) => set('salutation', e.target.value)} placeholder="Thân mời, Kính mời…" autoComplete="off" />
            {err('salutation')}
          </div>
        </div>

        <div>
          <label htmlFor="gf-notes" className="mb-1 block text-sm text-ink-soft">Ghi chú (chỉ bạn nhìn thấy)</label>
          <textarea id="gf-notes" className="field min-h-20 resize-y" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Ví dụ: bạn đại học, đi cùng gia đình…" maxLength={520} />
          {err('notes')}
        </div>

        <details className="rounded-xl border border-champagne/40 bg-white/50 px-4 py-3">
          <summary className="cursor-pointer text-sm text-wine">Tuỳ chọn nâng cao (hiển thị trên thiệp)</summary>
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="gf-suffix" className="mb-1 block text-sm text-ink-soft">Dòng phụ dưới tên (ví dụ: và người thương)</label>
              <input id="gf-suffix" className="field" value={form.displaySuffix} onChange={(e) => set('displaySuffix', e.target.value)} />
              {err('displaySuffix')}
            </div>
            <div>
              <label htmlFor="gf-hero" className="mb-1 block text-sm text-ink-soft">Câu chào ở ảnh bìa (để trống = câu mặc định)</label>
              <textarea id="gf-hero" className="field min-h-20 resize-y" rows={2} value={form.heroMessage} onChange={(e) => set('heroMessage', e.target.value)} />
              {err('heroMessage')}
            </div>
            <div>
              <label htmlFor="gf-custom" className="mb-1 block text-sm text-ink-soft">Lời nhắn riêng trong thẻ lời mời</label>
              <textarea id="gf-custom" className="field min-h-20 resize-y" rows={2} value={form.customMessage} onChange={(e) => set('customMessage', e.target.value)} />
              {err('customMessage')}
            </div>
          </div>
        </details>

        {mode === 'edit' && <p className="text-sm text-ink-soft">Link thiệp của khách này được giữ nguyên khi bạn sửa thông tin.</p>}
        {submitError && <p role="alert" className="rounded-xl bg-wine/10 px-4 py-3 text-sm text-wine">{submitError}</p>}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Huỷ</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Đang lưu…' : mode === 'edit' ? 'Lưu thay đổi' : dupAck && duplicates.length > 0 ? 'Vẫn thêm khách này' : 'Thêm khách'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
