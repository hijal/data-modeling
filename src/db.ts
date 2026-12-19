import { Sequelize } from 'sequelize';

const DATABASE_URL =
    process.env.DATABASE_URL ?? 'postgres://taskflow:taskflow@localhost:5434/taskflow';

export const sequelize = new Sequelize(DATABASE_URL, {
    logging: false,
    pool: {
        max: 10,
        min: 0,
        idle: 10_000,
    },
});
