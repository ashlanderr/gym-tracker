import type { ChooseExerciseProps } from "./types.ts";
import {
  deleteExercise,
  exerciseImage,
  type Exercise,
  useQueryAllExercises,
  useQueryExerciseById,
  useQueryLivePerformances,
} from "../../../../db";
import s from "./styles.module.scss";
import { MdAdd } from "react-icons/md";
import { MUSCLES_TRANSLATION } from "../../../constants.ts";
import { type MouseEvent, useMemo, useState } from "react";
import {
  HeaderButton,
  MuscleFigure,
  PageHeader,
  useStore,
  useModalStack,
} from "../../../../components";
import { clsx } from "clsx";
import { rankExercises, type ExerciseUsage } from "../../../../domain";
import { AddExercise } from "../AddExercise";
import { DeleteExerciseModal } from "../DeleteExerciseModal";
import { ExerciseActionsSheet } from "../ExerciseActionsSheet";

export function ChooseExercise({
  exerciseId,
  onCancel,
  onSubmit,
}: ChooseExerciseProps) {
  const store = useStore();
  const { pushModal } = useModalStack();
  const exercises = useQueryAllExercises(store);
  const performances = useQueryLivePerformances(store);
  const target = useQueryExerciseById(store, exerciseId ?? "");
  const [search, setSearch] = useState("");
  const searchLower = search.toLowerCase();

  const usage = useMemo(() => {
    const usage = new Map<string, ExerciseUsage>();
    for (const performance of performances) {
      const previous = usage.get(performance.exercise);
      usage.set(performance.exercise, {
        lastAt: Math.max(previous?.lastAt ?? 0, performance.startedAt),
        count: (previous?.count ?? 0) + 1,
      });
    }
    return usage;
  }, [performances]);

  const visibleExercises = useMemo(() => {
    const filtered = exercises.filter(
      (e) =>
        e.name.toLowerCase().includes(searchLower) ||
        e.muscles.some((m) =>
          MUSCLES_TRANSLATION[m]?.toLowerCase()?.includes(searchLower),
        ),
    );
    return rankExercises(filtered, usage, target);
  }, [exercises, usage, target, searchLower]);

  const addHandler = async () => {
    const newExercise = await pushModal(AddExercise, null);
    if (newExercise) {
      onSubmit(newExercise);
    }
  };

  const exerciseActionsHandler = async (
    event: MouseEvent,
    exercise: Exercise,
  ) => {
    event.stopPropagation();
    event.preventDefault();

    const action = await pushModal(ExerciseActionsSheet, exercise);
    if (action === "edit") {
      await pushModal(AddExercise, exercise);
    } else if (action === "delete") {
      const confirmed = await pushModal(DeleteExerciseModal, null);
      if (confirmed) deleteExercise(store, exercise);
    }
  };

  return (
    <div className={s.root}>
      <PageHeader
        title="Выбрать упражнение"
        onBack={onCancel}
        right={
          <HeaderButton onClick={addHandler}>
            <MdAdd />
          </HeaderButton>
        }
      >
        <input
          className={s.search}
          value={search}
          placeholder="Поиск..."
          onChange={(e) => setSearch(e.target.value)}
        />
      </PageHeader>
      <div className={s.exercises}>
        {visibleExercises.map((exercise) => {
          const image = exerciseImage(exercise);
          return (
            <div
              key={exercise.id}
              className={s.row}
              onClick={() => onSubmit(exercise)}
              onContextMenu={(event) => exerciseActionsHandler(event, exercise)}
            >
              <div className={clsx(s.cell, !image && s.placeholder)}>
                {image ? (
                  <img className={s.image} src={image} alt="" loading="lazy" />
                ) : (
                  <div className={s.figure}>
                    <MuscleFigure muscles={exercise.muscles} />
                  </div>
                )}
              </div>
              <div className={s.info}>
                <div className={s.name}>{exercise.name}</div>
                <div className={s.muscles}>
                  {exercise.muscles.map((muscle, index) => (
                    <span key={muscle}>
                      {index > 0 && ", "}
                      <span className={index === 0 ? s.muscleMain : undefined}>
                        {MUSCLES_TRANSLATION[muscle] ?? muscle}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
