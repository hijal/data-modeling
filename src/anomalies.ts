import z from 'zod';
import { BadTask } from './models/bad';
import { Op, QueryTypes } from 'sequelize';
import { sequelize } from './db';
import { Project, Tag, Task, TaskTag, User } from './models/good';

const nameRows = z.array(z.object({ assigneeName: z.string() }));
const projectRows = z.array(z.object({ projectName: z.string() }));

function heading(text: string): void {
    console.log(`\n-${text} ${'-'.repeat(Math.max(0, 60 - text.length))}`);
}

async function denormalized(): Promise<void> {
    heading('Denormalized(bad_tasks) - everything in one table');
    await BadTask.bulkCreate([
        {
            title: 'Fix the login bug',
            projectName: 'Website',
            assigneeEmail: 'rahim@taskflow.app',
            assigneeName: 'Rahim',
            tags: 'bug,urgent',
        },
        {
            title: 'Add logging',
            projectName: 'Website',
            assigneeEmail: 'rahim@taskflow.app',
            assigneeName: 'Rahim',
            tags: 'debug',
        },
        {
            title: 'Q3 campaign plan',
            projectName: 'Marketing',
            assigneeEmail: 'karim@taskflow.app',
            assigneeName: 'Karim',
            tags: 'planning',
        },
    ]);

    // update anomaly
    await BadTask.update(
        { assigneeName: 'Rahim Uddin' },
        {
            where: {
                id: 1,
            },
        },
    );

    const names = nameRows.parse(
        await sequelize.query(
            `SELECT DISTINCT "assigneeName" FROM "bad_tasks" WHERE "assigneeEmail"='rahim@taskflow.app'`,
            { type: QueryTypes.SELECT },
        ),
    );

    // 3NF broken: assigneeName depends on assigneeEmail, not the key (transitive dependency)
    console.log(`
        1. how many names does rahim@taskflow.app have? ${names.length} -> ${names.map((n) => n.assigneeName).join(', ')}
    `);

    // 1NF broken: tags is a non-atomic comma-separated value
    const bugTasks = await BadTask.findAll({
        where: {
            tags: {
                [Op.like]: '%bug%',
            },
        },
    });

    console.log(
        `2. how many tasks are tagged as bug? ${bugTasks.length} -> ${bugTasks.map((t) => t.title).join(', ')}`,
    );

    // delete anomaly
    await BadTask.destroy({
        where: {
            projectName: 'Marketing',
        },
    });
    const projects = projectRows.parse(
        await sequelize.query(`SELECT DISTINCT "projectName" FROM "bad_tasks"`, {
            type: QueryTypes.SELECT,
        }),
    );

    // 3NF broken
    console.log(`
        3. how many projects after deleting the task? ${projects.length} -> ${projects.map((p) => p.projectName).join(', ')} (Marketing is gone)
    `);
}

async function normalized(): Promise<void> {
    heading('Normalized(users/projects/tasks/tags)');

    const [rahim, karim] = await User.bulkCreate([
        { name: 'Rahim', email: 'rahim@taskflow.app' },
        { name: 'Karim', email: 'karim@taskflow.app' },
    ]);

    const [website, marketing] = await Project.bulkCreate([
        { name: 'Website' },
        { name: 'Marketing' },
    ]);

    const [bug, urgent, debugTag, planning] = await Tag.bulkCreate([
        { name: 'bug' },
        { name: 'urgent' },
        { name: 'debug' },
        { name: 'planning' },
    ]);

    if (!rahim || !karim || !website || !marketing || !bug || !urgent || !debugTag || !planning) {
        throw new Error('Failed to create initial data');
    }

    const login = await Task.create({
        title: 'Fix the login bug',
        projectId: website.id,
        assigneeId: rahim.id,
    });

    const logging = await Task.create({
        title: 'Add logging',
        projectId: website.id,
        assigneeId: rahim.id,
    });

    const campaign = await Task.create({
        title: 'Q3 campaign plan',
        projectId: marketing.id,
        assigneeId: karim.id,
    });

    await TaskTag.bulkCreate([
        { taskId: login.id, tagId: bug.id },
        { taskId: login.id, tagId: urgent.id },
        { taskId: logging.id, tagId: debugTag.id },
        { taskId: campaign.id, tagId: planning.id },
    ]);

    await User.update(
        {
            name: 'Rahim Uddin',
        },
        {
            where: {
                id: rahim.id,
            },
        },
    );

    const rahimTasks = await Task.findAll({
        where: {
            assigneeId: rahim.id,
        },
        include: [
            {
                model: User,
                as: 'assignee',
            },
        ],
    });

    const seen = [...new Set(rahimTasks.map((t) => t.assignee?.name ?? '?'))];
    console.log(`
        1. how many names does rahim@taskflow.app have? ${seen.length} (${seen.join(', ')})
    `);

    const bugTasks = await Task.findAll({
        include: [
            {
                model: Tag,
                where: {
                    name: 'bug',
                },
            },
        ],
    });

    console.log(`
        2. how many tasks with the "bug" tag? ${bugTasks.length} -> ${bugTasks.map((t) => t.title).join(', ')}`);

    await Task.destroy({
        where: {
            id: campaign.id,
        },
    });
    const allProjects = await Project.findAll({
        order: [['name', 'ASC']],
    });
    console.log(`
        3. how many projects after deleting the task? ${allProjects.length} (${allProjects.map((p) => p.name).join(', ')})  
    `);
}

async function main(): Promise<void> {
    await sequelize.sync({ force: true });
    await denormalized();
    await normalized();
    console.log('\nAll done!');
    await sequelize.close();
}

main().catch(async (error: unknown): Promise<void> => {
    console.error('anomalies faild', error instanceof Error ? error.message : String(error));
    await sequelize.close();
    process.exit(1);
});
