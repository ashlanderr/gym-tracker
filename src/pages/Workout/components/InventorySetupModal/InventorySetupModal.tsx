import { type ModalProps, PageModal } from "../../../../components";
import type { PerformanceWeights } from "../../../../db";
import { InventorySetup } from "../InventorySetup";
import type { InventorySetupModalData } from "./types.ts";

export function InventorySetupModal({
  data,
  onCancel,
  onSubmit,
}: ModalProps<InventorySetupModalData, PerformanceWeights>) {
  return (
    <PageModal>
      <InventorySetup
        exercise={data.exercise}
        performance={data.performance}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />
    </PageModal>
  );
}
