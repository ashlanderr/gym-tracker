import type { ReactNode } from "react";
import s from "./styles.module.scss";
import { PiBarbell, PiCopySimple, PiWrenchFill } from "react-icons/pi";
import { MdAutoAwesome } from "react-icons/md";
import { clsx } from "clsx";
import {
  Marquee,
  PageHeader,
  useModalStack,
  useStore,
} from "../../../../components";
import { DEFAULT_WEIGHT_UNITS, useQueryPreviousPerformances } from "../../../../db";
import { defaultWeights } from "../WeightsSelector/utils.ts";
import { WeightsSelectorModal } from "../WeightsSelectorModal";
import {
  COPY_CHOICE,
  DEFAULT_CHOICE,
  MANUAL_CHOICE,
  SETUP_NOTE,
  SETUP_TEXT,
  SETUP_TITLE,
} from "./constants.ts";
import type { InventorySetupProps } from "./types.ts";
import { findCopySource, summarizeWeights, toCopyWeights } from "./utils.ts";

export function InventorySetup({
  exercise,
  performance,
  onCancel,
  onSubmit,
}: InventorySetupProps) {
  const store = useStore();
  const { pushModal } = useModalStack();
  const equipment = exercise.equipment ?? "none";

  const defaults = defaultWeights(equipment, DEFAULT_WEIGHT_UNITS);

  const history = useQueryPreviousPerformances(store, performance.startedAt);
  const source = findCopySource(history, equipment);

  const manualHandler = async () => {
    const weights = await pushModal(WeightsSelectorModal, {
      equipment,
      weights: undefined,
    });
    if (weights) onSubmit(weights);
  };

  return (
    <div className={s.root}>
      <PageHeader
        kicker="Инвентарь"
        title={<Marquee>{exercise.name}</Marquee>}
        onBack={onCancel}
      />
      <div className={s.body}>
        <div className={s.hero}>
          <div className={s.emblem}>
            <PiBarbell />
          </div>
          <div className={s.heading}>{SETUP_TITLE}</div>
        </div>
        <div className={s.text}>{SETUP_TEXT}</div>
        <div className={s.note}>{SETUP_NOTE}</div>
        <div className={s.choices}>
          {defaults && (
            <Choice
              recommended
              icon={<MdAutoAwesome />}
              title={DEFAULT_CHOICE.title}
              text={DEFAULT_CHOICE.text}
              summary={summarizeWeights(defaults)}
              onClick={() => onSubmit(defaults)}
            />
          )}
          {source?.weights && (
            <Choice
              icon={<PiCopySimple />}
              title={COPY_CHOICE.title}
              text={COPY_CHOICE.text}
              summary={summarizeWeights(toCopyWeights(source.weights))}
              onClick={() => onSubmit(toCopyWeights(source.weights!))}
            />
          )}
          <Choice
            icon={<PiWrenchFill />}
            title={MANUAL_CHOICE.title}
            text={MANUAL_CHOICE.text}
            onClick={manualHandler}
          />
        </div>
      </div>
    </div>
  );
}

interface ChoiceProps {
  recommended?: boolean;
  icon: ReactNode;
  title: string;
  text: string;
  summary?: string;
  onClick: () => void;
}

function Choice({
  recommended,
  icon,
  title,
  text,
  summary,
  onClick,
}: ChoiceProps) {
  return (
    <button
      className={clsx(s.choice, recommended && s.recommended)}
      onClick={onClick}
    >
      <span className={s.choiceIcon}>{icon}</span>
      <span className={s.choiceBody}>
        <span className={s.choiceTitle}>{title}</span>
        <span className={s.choiceText}>{text}</span>
        {summary && <span className={s.choiceSummary}>{summary}</span>}
      </span>
    </button>
  );
}
