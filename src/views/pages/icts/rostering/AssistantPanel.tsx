/* The Roster Assistant's list: every open post still to come, its best cover and why.
   A person presses the button; the assistant never assigns on its own. */
import { useState } from "react";
import type { Db, Role } from "../../../../icts/model";
import { coverage, shiftLabel, suggestCover } from "../../../../icts/derive";
import { assignShift, logAgent } from "../../../../icts/store";
import { Btn, Card } from "../../../../components/ui";
import { AgentLine } from "../shared";
import { PassedChips, lowerFirst, whyText } from "./Cover";
import { onceProposed, whenText } from "./rosterModel";

export function AssistantPanel({ db, role, onOpen }: { db: Db; role: Role; onOpen: (id: string) => void }) {
  const [done, setDone] = useState<{ id: string; text: string }[]>([]);
  const open = coverage(db).open.filter((s) => s.start > db.now);
  const canEdit = role.can.editRoster;
  const propose = (shiftId: string, personId: string, name: string, why: string) => {
    if (onceProposed(shiftId + ":" + personId)) {
      const s = db.shifts.find((x) => x.id === shiftId);
      if (s) logAgent("Roster Assistant", "Rostering", "Proposed cover", shiftLabel(db, s), name + ": " + why);
    }
  };

  return (
    <Card
      className="rs-assist"
      title="Cover for open posts"
      meta={
        open.length
          ? "Roster Assistant · " + open.length + " open post" + (open.length === 1 ? "" : "s") + " still to come. Each suggestion waits for a person to confirm."
          : "Roster Assistant · every post still to come is covered."
      }
    >
      {!canEdit && open.length > 0 && <p className="rs-dw-note rs-assist-ro">Read only for the {role.title}. The Roster Administrator or Director of Operations confirms cover.</p>}
      <div className="rs-assist-list">
        {done.map((d) => (
          <div key={d.id} className="rs-done" role="status">{d.text}</div>
        ))}
        {!open.length && (
          <AgentLine agent="Roster Assistant" state="complete">
            Every post from now to Sunday has an officer. New gaps, leave and ad hoc requests will show here with a suggestion.
          </AgentLine>
        )}
        {open.map((s) => {
          const ranked = suggestCover(db, s.id);
          const top = ranked[0];
          const clean = !!top && !top.checks.some((c) => c.level !== "ok");
          const usable = !!top && !top.checks.some((c) => c.level === "conflict");
          const site = db.sites.find((x) => x.id === s.siteId);
          const head = shiftLabel(db, s) + " is open" + (s.openReason ? " (" + lowerFirst(s.openReason) + ")" : "") + ". ";
          return (
            <AgentLine
              key={s.id}
              agent="Roster Assistant"
              state={usable ? "waiting" : "attention"}
              action={
                <>
                  <Btn size="sm" variant="ghost" onClick={() => { if (top && usable) propose(s.id, top.person.id, top.person.name, whyText(top.why)); onOpen(s.id); }}>
                    Review
                  </Btn>
                  {clean && (
                    <Btn
                      size="sm"
                      variant="primary"
                      disabled={!canEdit}
                      onClick={() => {
                        propose(s.id, top.person.id, top.person.name, whyText(top.why));
                        assignShift(s.id, top.person.id, { via: "assistant" });
                        setDone((d) => [{ id: s.id, text: top.person.name + " is on " + shiftLabel(db, s) + " as a draft. Publish the roster to issue it." }].concat(d).slice(0, 3));
                      }}
                    >
                      Assign {top.person.first}
                    </Btn>
                  )}
                </>
              }
            >
              <span className="rs-assist-text">
                <b className="rs-assist-when">{whenText(s)}{s.adhoc ? " · ad hoc" : ""}</b>
                {head}
                {top && usable
                  ? (clean ? "Suggest " : "Best fit is ") + top.person.name + ": " + whyText(top.why).replace(/^./, (c) => c.toLowerCase()) + "." +
                    (clean ? "" : " Has flags to review first.")
                  : "No relief officer is free. Review to search the wider team for " + (site ? site.code : "this site") + "."}
                {ranked.length > 1 && usable && (
                  <small> Next: {ranked.slice(1, 3).map((c) => c.person.name + (c.checks.some((x) => x.level !== "ok") ? " (" + lowerFirst(c.checks.filter((x) => x.level !== "ok")[0].text) + ")" : "")).join(", ")}.</small>
                )}
              </span>
              {top && usable && <PassedChips db={db} checks={top.checks} />}
            </AgentLine>
          );
        })}
      </div>
    </Card>
  );
}
