import {expect, test} from '@playwright/test';
import {setupBoard} from './helpers/board';

test('only the owner can advance the retro and members see each stage live', async ({page, browser}) => {
    const {boardId} = await setupBoard(page, {withStickers: false});
    const member = await browser.newPage();
    try {
        const {email} = await setupBoard(member, {withStickers: false});
        const api = `http://localhost:3000/boards/${boardId}`;
        const added = await page.request.post(`${api}/members`, {data: {email, role: 'EDITOR'}});
        expect(added.ok()).toBeTruthy();
        expect((await member.request.post(`${api}/next-stage`)).status()).toBe(403);

        const url = `/board/${boardId}`;
        await Promise.all([page.goto(url), member.goto(url)]);
        const next = page.getByTestId('next-stage');
        for (const [stage, action] of [
            ['Preparation', 'Start collecting feedback'],
            ['Collecting feedback', 'Start voting'],
            ['Voting', 'Finish retro'],
        ]) {
            await expect(page.getByTestId('board-stage')).toHaveText(stage);
            await expect(member.getByTestId('board-stage')).toHaveText(stage);
            await expect(member.getByTestId('next-stage')).toHaveCount(0);
            await expect(next).toHaveText(action);
            if (stage === 'Preparation') {
                await expect(page.getByText('Votes left')).toHaveCount(0);
                await expect(page.getByText('Sort by votes')).toHaveCount(0);
                await expect(page.getByTestId('collection-notice')).toHaveCount(0);
            }

            if (stage === 'Collecting feedback') {
                for (const [participant, text] of [[page, 'Owner idea'], [member, 'Editor idea']] as const) {
                    await expect(participant.getByTestId('collection-notice')).toBeVisible();
                    await expect(participant.getByText('Votes left')).toHaveCount(0);
                    await expect(participant.getByRole('button', {name: 'Sort by votes'})).toHaveCount(0);
                    const column = participant.getByTestId('board-column').first();
                    // The non-draggable editor column inherits aria-disabled from dnd-kit.
                    await column.getByRole('button', {name: '+ Add Sticker'}).press('Enter');
                    await column.getByPlaceholder('Enter sticker text').pressSequentially(text);
                    await column.getByRole('button', {name: 'Create', exact: true}).press('Enter');
                    await expect(column.getByText(text)).toBeVisible();
                    await expect(participant.getByTestId('vote-sticker')).toHaveCount(0);
                    await expect(participant.getByText('No votes')).toHaveCount(0);
                }
                await expect(page.getByText('Editor idea')).toHaveCount(0);
                await expect(member.getByText('Owner idea')).toHaveCount(0);
            }

            if (stage === 'Voting') {
                for (const participant of [page, member]) {
                    await expect(participant.getByTestId('collection-notice')).toHaveCount(0);
                    await expect(participant.getByText('Owner idea')).toBeVisible();
                    await expect(participant.getByText('Editor idea')).toBeVisible();
                    await expect(participant.getByTestId('vote-sticker')).toHaveCount(2);
                    await expect(participant.getByText('Votes left')).toBeVisible();
                    await expect(participant.getByRole('button', {name: 'Sort by votes'})).toBeVisible();
                }
                await page.getByTestId('vote-sticker').first().click();
                await expect(page.getByLabel('Remove your vote')).toBeVisible();
                await page.getByLabel('Remove your vote').click();
                await expect(page.getByLabel('Remove your vote')).toHaveCount(0);
                await page.getByTestId('vote-sticker').first().click();
                await expect(page.getByLabel('Remove your vote')).toBeVisible();
            }

            await next.click();
        }

        await expect(member.getByTestId('board-stage')).toHaveText('Finished');
        await expect(page.getByTestId('board-stage')).toHaveText('Finished');
        await expect(next).toHaveCount(0);
        for (const participant of [page, member]) {
            await expect(participant.getByTestId('vote-sticker')).toHaveCount(0);
            await expect(participant.getByLabel('Remove your vote')).toHaveCount(0);
            await expect(participant.getByText('Votes left')).toHaveCount(0);
            await expect(participant.getByText('Sort by votes')).toBeVisible();
            await expect(participant.getByLabel(/^1 votes?,/)).toHaveCount(1);
        }
        await page.reload();
        await expect(page.getByTestId('board-stage')).toHaveText('Finished');
    } finally {
        await member.close();
    }
});
