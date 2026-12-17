"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { scorecard } from "../scorecard";
import { parseBasis } from "../score-basis";
import { FeasibilityResult } from "./FeasibilityResult";
import { FeasibilityWizard } from "./FeasibilityWizard";
import { HEADER_LINK } from "./ItemHeader";

/** 17ז: "בדיקת כדאיות" in the item page: the result, or an invitation; the wizard does the asking. */
export function ScorecardSection({ item, canEdit }: { item: ItemRow; canEdit: boolean }) {
  const s = he.scorecard;
  const card = scorecard(item);
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-4">
      {card.answered ? (
        <FeasibilityResult
          card={card}
          itemId={item.id}
          canEdit={canEdit}
          basis={parseBasis(item.score_basis)}
        />
      ) : (
        <>
          <p className="text-muted">{s.empty}</p>
          <p className="text-muted text-sm">{s.intro}</p>
        </>
      )}
      {canEdit ? (
        <>
          <Button variant={card.answered ? "secondary" : "primary"} onClick={() => setOpen(true)}>
            {card.answered ? s.edit : s.fill}
          </Button>
          <FeasibilityWizard
            itemId={item.id}
            itemName={item.name}
            initial={card.values}
            initialBasis={parseBasis(item.score_basis)}
            open={open}
            onClose={() => setOpen(false)}
          />
        </>
      ) : null}
    </div>
  );
}

/**
 * The prominent "בדיקת כדאיות" button in the item's header band. `autoOpen`: the ranking's
 * "לבדוק עכשיו" link (?check=1) opens the wizard right away.
 */
export function FeasibilityButton({ item, autoOpen }: { item: ItemRow; autoOpen: boolean }) {
  const [open, setOpen] = useState(autoOpen);
  return (
    <>
      <button
        type="button"
        data-tour="item-check"
        className={HEADER_LINK}
        onClick={() => setOpen(true)}
      >
        {he.scorecard.open}
      </button>
      <FeasibilityWizard
        itemId={item.id}
        itemName={item.name}
        initial={scorecard(item).values}
        initialBasis={parseBasis(item.score_basis)}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
