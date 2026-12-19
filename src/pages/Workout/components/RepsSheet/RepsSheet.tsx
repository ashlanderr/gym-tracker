import { MdRefresh, MdTune } from "react-icons/md";
import {
  type ModalProps,
  useModalStack,
  useStore,
} from "../../../../components";
import {
  DEFAULT_EXERCISE_REPS,
  updateExercise,
  updateSet,
} from "../../../../db";
import { defaultReps, type RepRange } from "../../../../domain";
import { SheetAction, StepSheet } from "../StepSheet";
import { CustomRepsModal } from "../CustomRepsModal";
import { formatRepRange } from "../SetRow/utils.ts";
import { RepsPicker } from "../RepsPicker";
import { REPS_PICKER_MAX } from "../constants.ts";
import { useLivePerformance, usePerformanceSets } from "../../hooks.ts";
import type { SetSheetData } from "../SetRow/types.ts";

const FALLBACK_REPS = 8;

export function RepsSheet({ data, onCancel }: ModalProps<SetSheetData, null>) {
  const store = useStore();
  const { pushModal } = useModalStack();
  const performance = useLivePerformance(data.performance) ?? data.performance;
  const { exercise, rows } = usePerformanceSets(performance);
  const row = rows.find((r) => r.set.id === data.setId);

  if (!row) return null;

  const { set, recSet, number, prevSet } = row;
  const exerciseReps = exercise?.reps ?? DEFAULT_EXERCISE_REPS;
  const range: RepRange = recSet?.reps ?? exerciseReps;
  const target = set.type !== "warm-up" ? range : undefined;
  const reps =
    set.reps ?? defaultReps(set.weight ?? recSet?.weight, prevSet, recSet?.reps);
  const base = reps ?? target?.min ?? FALLBACK_REPS;

  const saveReps = (newReps: number | undefined) => {
    if (set.completed || (newReps !== undefined && newReps < 1)) return;
    updateSet(store, { ...set, reps: newReps });
  };

  const pickHandler = (newReps: number) => {
    saveReps(newReps);
    onCancel();
  };

  const resetHandler = () => {
    saveReps(undefined);
    onCancel();
  };

  const rangeHandler = async () => {
    if (!exercise) return;
    const result = await pushModal(CustomRepsModal, exerciseReps);
    if (result) updateExercise(store, { ...exercise, reps: result });
  };

  return (
    <StepSheet
      title={`${set.type === "warm-up" ? "Разминка" : `Подход ${number}`} · повторы`}
      value={reps?.toString() ?? "–"}
      onDecrease={() => saveReps(base - 1)}
      onIncrease={() => saveReps(reps !== undefined ? reps + 1 : base)}
      onClose={onCancel}
      actions={
        <>
          <SheetAction onClick={resetHandler}>
            <MdRefresh />
            Сбросить
          </SheetAction>
          <SheetAction onClick={rangeHandler}>
            <MdTune />
            {range ? `Диапазон ${formatRepRange(range)}` : "Диапазон"}
          </SheetAction>
        </>
      }
    >
      <RepsPicker
        center={Math.min(Math.max(base, 1), REPS_PICKER_MAX)}
        selected={reps}
        target={target}
        onPick={pickHandler}
      />
    </StepSheet>
  );
}
