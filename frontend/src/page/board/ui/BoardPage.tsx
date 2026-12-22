'use client'

import {useState} from "react";
import {useBoard, useBoardChangesWs} from "@/entities/board";
import cls from "./BoardPage.module.css";
import {
    DndContext,
    DragOverlay,
    type DragEndEvent,
    type DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
    closestCenter,
} from '@dnd-kit/core';
import {SortableContext, horizontalListSortingStrategy} from '@dnd-kit/sortable';
import {SortableColumn, useReorderColumn} from "@/features/column/reorder-column";
import {AddColumnButton} from "@/features/column/add-column";
import {EditBoardTitle} from "@/features/board/edit-board";
import {BoardStage} from "@/features/board/advance-stage";
import {BoardColumn} from "@/widgets/board-column";
import {BoardMembersPanel} from "@/widgets/board-members";
import {type StickerVoting, VotesBudget} from "@/features/sticker/vote-sticker";
import {SortByVotesToggle, useSortByVotes, sortStickersByVotes} from "@/features/sticker/sort-by-votes";
import {useMe} from "@/entities/user";
import {canManageBoard} from "@/shared/lib/permissions";
import {describeApiError} from "@/shared/lib/describe-api-error";
import {Button, StatusMessage} from "@/shared/ui";
import Link from "next/link";

interface BoardPageProps {
    id: string;
}

export const BoardPage = (props: BoardPageProps) => {
    const {id} = props;
    const {data: boardData, isPending, isError, error, refetch, isFetching} = useBoard(id);
    const {data: me} = useMe();
    useBoardChangesWs(id);
    const reorderMutation = useReorderColumn();

    const [activeId, setActiveId] = useState<string | null>(null);
    const sortByVotes = useSortByVotes();

    const sensors = useSensors(
        useSensor(PointerSensor, {activationConstraint: {distance: 5}}),
    );

    if (isError) {
        return (
            <main className={cls.wrapper}>
                <StatusMessage
                    tone="error"
                    title={describeApiError(error, {
                        forbidden: "You don't have access to this board.",
                        notFound: "This board no longer exists.",
                    })}
                    actions={
                        <>
                            <Button intent="primary" onClick={() => void refetch()} disabled={isFetching}>
                                {isFetching ? 'Retrying…' : 'Try again'}
                            </Button>
                            <Link href="/"><Button outline>Back to boards</Button></Link>
                        </>
                    }
                />
            </main>
        );
    }

    if (isPending || !boardData || !me) {
        return (
            <main className={cls.wrapper}>
                <StatusMessage title="Loading board…"/>
            </main>
        );
    }

    const isOwner = canManageBoard(boardData.myRole);
    const isCollecting = boardData.currentStage === 'DATA_COLLECTING';
    const voting: StickerVoting = boardData.currentStage === 'VOTING'
        ? boardData.myVotes
        : boardData.currentStage === 'FINISH' ? 'results' : 'hidden';
    // View-only re-rank; the persisted sticker `order` is never touched.
    const columns = voting !== 'hidden' && sortByVotes.active
        ? boardData.columns.map((c) => ({...c, stickers: sortStickersByVotes(c.stickers)}))
        : boardData.columns;
    const columnIds = columns.map((c) => c.id);
    const activeColumn = columns.find((c) => c.id === activeId) ?? null;

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(String(event.active.id));
    };

    const handleDragEnd = (event: DragEndEvent) => {
        setActiveId(null);
        const {active, over} = event;
        if (!over || active.id === over.id) return;

        const oldIndex = columns.findIndex((c) => c.id === active.id);
        const newIndex = columns.findIndex((c) => c.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        reorderMutation.mutate({
            boardId: id,
            columnId: String(active.id),
            newOrder: newIndex,
        });
    };

    return (
        <main className={cls.wrapper}>
            <div className={cls.header}>
                <div className={cls.titleRow}>
                    {isOwner
                        ? <EditBoardTitle id={boardData.id} title={boardData.title} />
                        : <h1 className={cls.plainTitle}>{boardData.title}</h1>}
                    <BoardMembersPanel boardId={id} myRole={boardData.myRole} />
                </div>
                <BoardStage boardId={id} stage={boardData.currentStage} isOwner={isOwner} />
                <div className={cls.toolbar}>
                    {isOwner && <AddColumnButton boardId={id} order={columns.length} />}
                    <div className={cls.voting}>
                        {isCollecting && (
                            <span className={cls.content} data-testid="collection-notice">
                                Other people’s stickers are hidden until voting starts.
                            </span>
                        )}
                        {boardData.currentStage === 'VOTING' && (
                            <VotesBudget left={boardData.myVotes.left} max={boardData.myVotes.max} />
                        )}
                        {voting !== 'hidden' && (
                            <SortByVotesToggle active={sortByVotes.active} onToggle={sortByVotes.toggle} />
                        )}
                    </div>
                </div>
            </div>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveId(null)}
            >
                <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
                    <div className={cls.columnsWrapper} data-testid="board-scroll">
                        {columns.map((column) => (
                            <SortableColumn key={`column-${column.id}`} id={column.id} disabled={!isOwner}>
                                <BoardColumn column={column} myRole={boardData.myRole} userId={me.id} voting={voting} />
                            </SortableColumn>
                        ))}
                    </div>
                </SortableContext>
                <DragOverlay dropAnimation={null}>
                    {activeColumn ? <BoardColumn column={activeColumn} myRole={boardData.myRole} userId={me.id} voting={voting} /> : null}
                </DragOverlay>
            </DndContext>
        </main>
    );
};
