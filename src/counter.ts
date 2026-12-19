import { sequelize } from './db';
import { Project, Task } from './models/good';
import { reconcile } from './reconcile';

const CONCURRENT = 200;

async function freshProject(name: string): Promise<Project> {
    return Project.create({ name });
}

async function actualOpen(projectId: number): Promise<number> {
    return Task.count({
        where: {
            projectId,
            status: ['todo', 'doing'],
        },
    });
}

async function report(label: string, projectId: number): Promise<void> {
    const project = await Project.findByPk(projectId);
    const actual = await actualOpen(projectId);
    const stored = project?.openTaskCount ?? -1;
    const verdict = stored === actual ? 'correct' : `incorrect (${actual} - ${stored})`;

    console.log(
        `${label.padEnd(34)} counter = ${String(stored).padStart(3)} actual = ${actual} ${verdict}`,
    );
}

async function naive(projectId: number): Promise<void> {
    await Task.create({
        title: 'naive',
        projectId,
        assigneeId: null,
    });

    const project = await Project.findByPk(projectId);
    if (!project) {
        throw new Error(`Project ${projectId} not found`);
    }

    project.openTaskCount = project.openTaskCount + 1;
    await project.save();
}

async function atomic(projectId: number): Promise<void> {
    await sequelize.transaction(async (t) => {
        await Task.create(
            {
                title: 'atomic',
                projectId,
                assigneeId: null,
            },
            { transaction: t },
        );
        await Project.increment('openTaskCount', {
            by: 1,
            where: {
                id: projectId,
            },
            transaction: t,
        });
    });
}

async function bulkImport(projectId: number, count: number): Promise<void> {
    await Task.bulkCreate(
        Array.from({ length: count }, (_, i) => ({
            title: `imported #${i + 1}`,
            projectId,
            assigneeId: null,
        })),
    );
}

async function main() {
    await sequelize.sync({ force: true });
    console.log(`\n ${CONCURRENT} "create task + counter + 1" at once:\n`);

    const a = await freshProject('Naive');
    await Promise.all(Array.from({ length: CONCURRENT }, () => naive(a.id)));
    await report('a. read-modify-write', a.id);

    const b = await freshProject('Atomic');
    await Promise.all(Array.from({ length: CONCURRENT }, () => atomic(b.id)));
    await report('b. atomic increment', b.id);

    await bulkImport(b.id, 50);
    await report('c. 50 bulk imports after b', b.id);

    const fixed = await reconcile();

    console.log(`ran reconcile() - ${fixed} projects had a wrong counter, fixed \n`);

    await report('a. (after reconcile)', a.id);
    await report('b+c. (after reconcile)', b.id);
    console.log('');

    await sequelize.close();
}

main().catch(async (error: unknown) => {
    console.error('counter failed:', error instanceof Error ? error.message : String(error));
    await sequelize.close();
    process.exit(1);
});
