import {
    DataTypes,
    ForeignKey,
    Model,
    NonAttribute,
    type CreationOptional,
    type InferAttributes,
    type InferCreationAttributes,
} from 'sequelize';

import { sequelize } from '../db';

export type TaskStatus = 'todo' | 'doing' | 'done';

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare email: string;
}

export class Project extends Model<InferAttributes<Project>, InferCreationAttributes<Project>> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare openTaskCount: CreationOptional<number>;
}

export class Task extends Model<InferAttributes<Task>, InferCreationAttributes<Task>> {
    declare id: CreationOptional<number>;
    declare title: string;
    declare status: CreationOptional<TaskStatus>;
    declare projectId: ForeignKey<Project['id']>;
    declare assigneeId: ForeignKey<User['id']> | null;

    declare assignee?: NonAttribute<User>;
    declare tags?: NonAttribute<Tag[]>;
}

export class Tag extends Model<InferAttributes<Tag>, InferCreationAttributes<Tag>> {
    declare id: CreationOptional<number>;
    declare name: string;
}

export class TaskTag extends Model<InferAttributes<TaskTag>, InferCreationAttributes<TaskTag>> {
    declare taskId: ForeignKey<Task['id']>;
    declare tagId: ForeignKey<Tag['id']>;
}

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: 'users',
        timestamps: false,
    },
);

Project.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        openTaskCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        sequelize,
        tableName: 'projects',
        timestamps: false,
    },
);

Task.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM('todo', 'doing', 'done'),
            allowNull: false,
            defaultValue: 'todo',
        },
    },
    {
        sequelize,
        tableName: 'tasks',
        timestamps: false,
        indexes: [
            {
                fields: ['projectId', 'status'],
            },
            {
                fields: ['assigneeId'],
            },
        ],
    },
);

Tag.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: 'tags',
        timestamps: false,
    },
);

TaskTag.init(
    {
        taskId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true,
        },
        tagId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true,
        },
    },
    {
        sequelize,
        tableName: 'task_tags',
        timestamps: false,
    },
);

Project.hasMany(Task, {
    foreignKey: {
        name: 'projectId',
        allowNull: false,
    },
    onDelete: 'CASCADE',
});
Task.belongsTo(Project, {
    foreignKey: {
        name: 'projectId',
        allowNull: false,
    },
});

User.hasMany(Task, {
    foreignKey: 'assigneeId',
    onDelete: 'SET NULL',
});
Task.belongsTo(User, {
    foreignKey: 'assigneeId',
    as: 'assignee',
});

Task.belongsToMany(Tag, {
    through: TaskTag,
    foreignKey: 'taskId',
    otherKey: 'tagId',
});
Tag.belongsToMany(Task, {
    through: TaskTag,
    foreignKey: 'tagId',
    otherKey: 'taskId',
});
