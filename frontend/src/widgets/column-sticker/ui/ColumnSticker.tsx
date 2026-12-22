import {EditStickerCard} from "@/features/sticker/edit-sticker";
import {DeleteStickerButton} from "@/features/sticker/delete-sticker";
import {VoteControl, type StickerVoting} from "@/features/sticker/vote-sticker";
import {canTouchSticker, type StickerWithVotes, StickerCard} from "@/entities/sticker";
import type {EffectiveRole} from "@/shared/api";

type ColumnStickerProps = {
    sticker: StickerWithVotes;
    boardId: string;
    myRole: EffectiveRole;
    userId: string;
    voting: StickerVoting;
}

export const ColumnSticker = ({sticker, boardId, myRole, userId, voting}: ColumnStickerProps) => {
    const canTouch = canTouchSticker(myRole, userId, sticker.author.id);
    return (
        <StickerCard
            content={sticker.content}
            author={sticker.author}
            contentSlot={
                canTouch ? <EditStickerCard id={sticker.id} boardId={boardId} content={sticker.content} /> : undefined
            }
            actions={canTouch ? <DeleteStickerButton boardId={boardId} stickerId={sticker.id} /> : undefined}
            votesSlot={voting !== 'hidden' && (
                <VoteControl
                    stickerId={sticker.id}
                    boardId={boardId}
                    total={sticker.votes.total}
                    mine={sticker.votes.mine}
                    voting={voting}
                />
            )}
        />
    )
}
