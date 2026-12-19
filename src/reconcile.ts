import { QueryTypes } from 'sequelize';
import { sequelize } from './db';

export async function reconcile() {
    const [, affected] = await sequelize.query(
        `
        UPDATE projects p SET "openTaskCount" = fresh.open 
        FROM (
            SELECT p2.id, count(t.id) AS open
            FROM projects p2
            LEFT JOIN tasks t ON t."projectId" = p2.id and t.status <> 'done'
            GROUP BY p2.id
        ) fresh
         WHERE fresh.id = p.id AND p."openTaskCount" <> fresh.open
        `,
        {
            type: QueryTypes.UPDATE,
        },
    );
    return affected;
}
