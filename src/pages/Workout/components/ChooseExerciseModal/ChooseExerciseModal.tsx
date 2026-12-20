import { type ModalProps, PageModal } from "../../../../components";
import type { Exercise } from "../../../../db";
import { ChooseExercise } from "../ChooseExercise";

export function ChooseExerciseModal({
  data: exerciseId,
  onCancel,
  onSubmit,
}: ModalProps<string | null, Exercise>) {
  return (
    <PageModal>
      <ChooseExercise
        exerciseId={exerciseId}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />
    </PageModal>
  );
}
