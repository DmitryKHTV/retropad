import {useMutation, useQueryClient} from '@tanstack/react-query';
import {type Board, boardQueryKey} from '@/entities/board';
import {apiClient} from '@/shared/api';

export const useAdvanceStage = (boardId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => apiClient<Board>(`/boards/${boardId}/next-stage`, {method: 'POST'}),
        // Keep the action pending until the board shows the new stage.
        onSettled: () => queryClient.invalidateQueries({queryKey: boardQueryKey(boardId)}),
    });
};
