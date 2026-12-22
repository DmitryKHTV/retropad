'use client'

import {Button} from "@/shared/ui";
import {useVoteSticker, useUnvoteSticker} from "../api";
import cls from "./VoteControl.module.css";

const MAX_DOTS = 7;

export type StickerVoting = 'hidden' | 'results' | {left: number};

type VoteControlProps = {
    stickerId: string;
    boardId: string;
    total: number;
    mine: number;
    voting: Exclude<StickerVoting, 'hidden'>;
};

export const VoteControl = ({stickerId, boardId, total, mine, voting}: VoteControlProps) => {
    const {mutate: vote, isPending: adding} = useVoteSticker();
    const {mutate: unvote, isPending: removing} = useUnvoteSticker();
    const pending = adding || removing;

    const shown = Math.min(total, MAX_DOTS);
    const overflow = total - shown;

    return (
        <div className={cls.wrapper}>
            <div className={cls.dots} aria-label={`${total} votes, ${mine} of them yours`}>
                {total === 0 && <span className={cls.empty}>No votes</span>}
                {Array.from({length: shown}, (_, i) => (
                    <span key={i} className={i < mine ? cls.dotMine : cls.dot} aria-hidden />
                ))}
                {overflow > 0 && <span className={cls.overflow}>+{overflow}</span>}
            </div>
            {voting !== 'results' && (
                <div className={cls.buttons}>
                    {mine > 0 && (
                        <Button
                            onClick={() => unvote({stickerId, boardId})}
                            disabled={pending}
                            aria-label="Remove your vote"
                        >
                            −
                        </Button>
                    )}
                    <Button
                        intent="success"
                        onClick={() => vote({stickerId, boardId})}
                        disabled={pending || voting.left <= 0}
                        aria-label="Vote"
                        data-testid="vote-sticker"
                    >
                        Vote
                    </Button>
                </div>
            )}
        </div>
    );
};
