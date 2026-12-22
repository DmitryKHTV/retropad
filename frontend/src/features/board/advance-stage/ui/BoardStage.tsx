import type {Board} from '@/entities/board';
import {Button} from '@/shared/ui';
import {useAdvanceStage} from '../api/use-advance-stage';
import cls from './BoardStage.module.css';

const stages = {
    PREPARE: {label: 'Preparation', action: 'Start collecting feedback'},
    DATA_COLLECTING: {label: 'Collecting feedback', action: 'Start voting'},
    VOTING: {label: 'Voting', action: 'Finish retro'},
    FINISH: {label: 'Finished', action: null},
};

interface BoardStageProps {
    boardId: string;
    stage: Board['currentStage'];
    isOwner: boolean;
}

export const BoardStage = ({boardId, stage, isOwner}: BoardStageProps) => {
    const {mutate, isPending} = useAdvanceStage(boardId);
    const {label, action} = stages[stage];

    return (
        <div className={cls.stage}>
            <span role="status" data-testid="board-stage">{label}</span>
            {isOwner && action && (
                <Button intent="primary" data-testid="next-stage" disabled={isPending} onClick={() => mutate()}>
                    {isPending ? 'Updating…' : action}
                </Button>
            )}
        </div>
    );
};
