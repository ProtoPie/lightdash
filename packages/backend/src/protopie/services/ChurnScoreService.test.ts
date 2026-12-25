import { Ability } from '@casl/ability';
import { type SessionUser } from '@lightdash/common';
import { EVENT_USAGE_MART } from './churnScore/buildAggregationQuery';
import { ChurnScoreService } from './ChurnScoreService';

type ServiceArguments = ConstructorParameters<typeof ChurnScoreService>[0];

const user = {
    userUuid: 'user-uuid',
    organizationUuid: 'org-uuid',
    ability: new Ability([{ subject: 'all', action: 'manage' }]),
} as unknown as SessionUser;

describe('ChurnScoreService.listEventNames', () => {
    test('lists names from the mart the score is computed from', async () => {
        const runQuery = jest.fn(async () => ({
            rows: [{ event_name: 'session_start' }, { event_name: null }],
        }));
        const disconnect = jest.fn(async () => undefined);
        const service = new ChurnScoreService({
            projectModel: {
                getWarehouseCredentialsForProject: async () => ({
                    schema: 'warehouse_prod',
                }),
            },
            projectService: {
                _getWarehouseClient: async () => ({
                    warehouseClient: { runQuery },
                    sshTunnel: { disconnect },
                }),
            },
        } as unknown as ServiceArguments);

        await expect(
            service.listEventNames({
                projectUuid: 'project-uuid',
                search: 'session',
                user,
            }),
        ).resolves.toEqual(['session_start']);

        expect(runQuery).toHaveBeenCalledWith(
            expect.stringContaining(`FROM warehouse_prod.${EVENT_USAGE_MART}`),
            expect.anything(),
            undefined,
            ['%session%'],
        );
        expect(disconnect).toHaveBeenCalled();
    });
});
