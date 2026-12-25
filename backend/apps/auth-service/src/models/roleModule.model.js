import { DataTypes } from "sequelize";

export default (sequelize) => {
  const RoleModule = sequelize.define(
    "RoleModule",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      role: {
        type: DataTypes.ENUM("super_admin", "admin", "user"),
        allowNull: false,
      },
      moduleId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "module_id",
      },
    },
    {
      tableName: "role_modules",
      timestamps: true,
      underscored: true,
    }
  );

  RoleModule.associate = (models) => {
    RoleModule.belongsTo(models.Module, { foreignKey: { name: "moduleId", field: "module_id" }, as: "module" });
  };

  return RoleModule;
};
