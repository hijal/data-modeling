import {
    DataTypes,
    Model,
    type CreationOptional,
    type InferAttributes,
    type InferCreationAttributes,
} from 'sequelize';

import { sequelize } from '../db';

export class BadTask extends Model<InferAttributes<BadTask>, InferCreationAttributes<BadTask>> {
    declare id: CreationOptional<number>;
    declare title: string;
    declare projectName: string;
    declare assigneeEmail: string;
    declare assigneeName: string;
    declare tags: string;
}

BadTask.init(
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
        projectName: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        assigneeEmail: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        assigneeName: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        tags: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'bad_tasks',
        timestamps: false,
    },
);
