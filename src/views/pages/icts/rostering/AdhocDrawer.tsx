/* Add an ad hoc shift: an extra post a client asked for. It starts open and as a draft. */
import { useState } from "react";
import { DAY, dayLabel, type Db, type Role, type ShiftKind } from "../../../../icts/model";
import { addAdhocShift } from "../../../../icts/store";
import { Btn, Drawer, Seg } from "../../../../components/ui";

export function AdhocDrawer({ db, role, open, onClose, onCreated }: { db: Db; role: Role; open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [siteId, setSiteId] = useState(db.sites[0]?.id || "");
  const firstDay = Math.min(6, Math.floor(db.now / DAY) + 1);
  const [day, setDay] = useState(firstDay);
  const [kind, setKind] = useState<ShiftKind>("night");
  const [reason, setReason] = useState("");
  const start = day * DAY + (kind === "day" ? 7 * 60 : 19 * 60);
  const late = start <= db.now;
  const ok = role.can.editRoster && !!siteId && !late && reason.trim().length >= 4;
  const groups = ["Corporate", "Aviation"] as const;

  return (
    <Drawer open={open} onClose={onClose} width={460} title="Add ad hoc shift" sub="An extra post on top of the usual cover. It starts open, as a draft.">
      <label className="rs-field">
        <span>Site</span>
        <select className="rs-input" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {db.sites.filter((s) => s.division === g).map((s) => (
                <option key={s.id} value={s.id}>{s.code}, {s.sector.toLowerCase()}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="rs-field">
        <span>Day</span>
        <select className="rs-input" value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {Array.from({ length: 7 }, (_, d) => (
            <option key={d} value={d} disabled={d * DAY + 19 * 60 <= db.now}>{dayLabel(d)}</option>
          ))}
        </select>
      </label>
      <div className="rs-field">
        <span>Shift</span>
        <Seg label="Day or night" size="sm" value={kind} onPick={(v) => setKind(v as ShiftKind)} items={[{ id: "day", label: "Day, 07:00 to 19:00" }, { id: "night", label: "Night, 19:00 to 07:00" }]} />
      </div>
      <label className="rs-field">
        <span>Reason</span>
        <textarea className="rs-textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: client asked for one extra officer during planned works" />
      </label>
      {late && <p className="rs-dw-note">That shift has already started. Pick a later day or the night shift.</p>}
      {!role.can.editRoster && <p className="rs-dw-note">Read only for the {role.title}. Ad hoc shifts are added by the Roster Administrator or the Director of Operations.</p>}
      <div className="rs-confirm-row">
        <Btn size="sm" variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn
          size="sm"
          variant="primary"
          disabled={!ok}
          onClick={() => {
            const id = addAdhocShift(siteId, day, kind, reason.trim());
            setReason("");
            if (id) onCreated(id);
          }}
        >
          Add shift and find cover
        </Btn>
      </div>
    </Drawer>
  );
}
